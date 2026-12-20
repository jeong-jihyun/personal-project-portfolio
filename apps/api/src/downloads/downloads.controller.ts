/**
 * 다운로드 파일 관리 (관리자).
 * 파일 원본은 GitHub 저장소(기본 jeong-jihyun/app-downloads)의 릴리스에 둔다.
 *
 * 등록 흐름 (큰 파일 대응: Vercel 함수 요청 크기 4.5MB 제한을 피함)
 *  1) 브라우저가 Vercel Blob 에 임시로 바로 올린다 (POST /admin/downloads/blob 이 업로드 허가를 내줌)
 *  2) POST /admin/downloads 가 그 파일을 GitHub 릴리스로 옮기고(서버 간 전송) 임시 파일을 지운다
 *  3) 릴리스가 바뀌면 app-downloads 의 GitHub Actions 가 downloads.json 과 홈페이지를 갱신한다
 * 릴리스 태그: <프로젝트 slug>-v<버전>, 본문 첫 줄에 <!-- portfolio:slug --> 표시.
 */
import { Body, Controller, Delete, Get, HttpCode, Param, Post, Query, Req, UseGuards } from '@nestjs/common';
import { ApiCookieAuth, ApiTags } from '@nestjs/swagger';
import type { Request } from 'express';
import { z } from 'zod';
import { AuthGuard } from '../auth/auth.guard.js';
import { badRequest } from '../common/errors.js';
import { ZodPipe } from '../common/zod.pipe.js';

const STAGING_PREFIX = 'download-staging/';
const CHUNK_PREFIX = 'download-chunks/';
const MAX_BYTES = 2 * 1024 * 1024 * 1024; // GitHub 릴리스 파일 한 개 최대 2GB

const repo = () => (process.env.DOWNLOADS_REPO || 'jeong-jihyun/app-downloads').trim();
const token = () => (process.env.GITHUB_TOKEN ?? '').trim();

export function kindOf(name: string): string {
  const n = name.toLowerCase();
  if (n.endsWith('.apk') || n.endsWith('.aab')) return 'android';
  if (n.endsWith('.ipa')) return 'ios';
  if (n.endsWith('.exe') || n.endsWith('.msi') || n.endsWith('.msix')) return 'windows';
  if (n.endsWith('.dmg') || n.endsWith('.pkg')) return 'mac';
  if (n.endsWith('.appimage') || n.endsWith('.deb') || n.endsWith('.rpm')) return 'linux';
  if (n.endsWith('.crx') || (n.endsWith('.zip') && /(chrome|extension|확장)/.test(n))) return 'chrome';
  if (n.endsWith('.zip')) return 'zip';
  return 'file';
}

interface GhAsset { id: number; name: string; size: number; browser_download_url: string; download_count: number; updated_at: string }
interface GhRelease { id: number; tag_name: string; name: string | null; body: string | null; draft: boolean; published_at: string | null; upload_url: string; assets: GhAsset[] }

async function gh<T>(path: string, init: RequestInit = {}): Promise<T> {
  if (!token()) throw badRequest('GITHUB_NOT_CONFIGURED', 'GitHub 연동 설정이 없습니다. Vercel 환경변수 GITHUB_TOKEN 을 확인하세요.');
  const url = path.startsWith('https://') ? path : `https://api.github.com/repos/${repo()}${path}`;
  const res = await fetch(url, {
    ...init,
    headers: { Accept: 'application/vnd.github+json', Authorization: `Bearer ${token()}`, 'X-GitHub-Api-Version': '2022-11-28', ...(init.headers ?? {}) },
  });
  if (res.status === 204) return undefined as T;
  if (res.status === 401) throw badRequest('GITHUB_TOKEN_INVALID', 'GitHub 토큰이 만료되었거나 잘못되었습니다. Vercel 환경변수 GITHUB_TOKEN 을 확인하세요.');
  if (res.status === 403 || res.status === 404) {
    throw badRequest(
      'GITHUB_DOWNLOADS_FORBIDDEN',
      `GitHub 토큰으로 ${repo()} 저장소에 파일을 올릴 수 없습니다. 토큰에 이 저장소의 쓰기(Contents: Read and write) 권한이 있는지 확인하세요.`,
    );
  }
  if (!res.ok) throw badRequest('GITHUB_ERROR', `GitHub 요청이 실패했습니다 (${res.status}).`);
  return (await res.json()) as T;
}

const slugOf = (r: GhRelease) => r.body?.match(/<!--\s*portfolio:([a-z0-9-]+)\s*-->/)?.[1] ?? null;

async function allReleases(): Promise<GhRelease[]> {
  const out: GhRelease[] = [];
  for (let page = 1; page <= 5; page++) {
    const batch = await gh<GhRelease[]>(`/releases?per_page=100&page=${page}`);
    out.push(...batch);
    if (batch.length < 100) break;
  }
  return out;
}

/** 목록 갱신 작업 바로 돌리기 (권한이 없으면 조용히 넘어감 — 6시간마다 자동 갱신도 있음) */
async function refreshList() {
  await gh(`/actions/workflows/update-downloads.yml/dispatches`, { method: 'POST', body: JSON.stringify({ ref: 'main' }) }).catch(() => undefined);
}

const registerSchema = z.object({
  slug: z.string().trim().regex(/^[a-z0-9-]+$/, '프로젝트를 다시 고르세요.').max(80),
  title: z.string().trim().min(1).max(120),
  version: z
    .string()
    .trim()
    .transform((v) => v.replace(/^v/i, ''))
    .pipe(z.string().regex(/^[0-9A-Za-z.+-]{1,40}$/, '버전은 숫자·점으로 입력하세요 (예: 1.0.0).')),
  notes: z.string().max(2000).optional(),
  blobUrl: z.url().optional(),
  /** 조각으로 올린 경우: 순서대로 조각 주소, 전체 크기 */
  chunkUrls: z.array(z.url()).min(1).max(1400).optional(),
  size: z.number().int().min(1).max(MAX_BYTES).optional(),
  fileName: z
    .string()
    .trim()
    .min(1)
    .max(200)
    .refine((v) => !/[\\/]/.test(v), '파일 이름이 올바르지 않습니다.'),
});
type RegisterInput = z.output<typeof registerSchema>;

@ApiTags('admin')
@ApiCookieAuth('pps_session')
@UseGuards(AuthGuard)
@Controller('admin/downloads')
export class DownloadsController {
  /** 등록된 다운로드 파일 목록 (GitHub 릴리스 그대로, 바로 반영) */
  @Get()
  async list(@Query('slug') slug?: string) {
    const releases = await allReleases();
    const items = releases
      .map((r) => {
        const s = slugOf(r) ?? r.tag_name.replace(/-v[^-]*$/, '');
        return {
          releaseId: r.id,
          tag: r.tag_name,
          slug: s,
          version: r.tag_name.startsWith(`${s}-v`) ? r.tag_name.slice(s.length + 2) : r.tag_name,
          title: r.name ?? r.tag_name,
          draft: r.draft,
          publishedAt: r.published_at,
          files: r.assets.map((a) => ({ id: a.id, name: a.name, size: a.size, kind: kindOf(a.name), url: r.draft ? a.browser_download_url : `https://github.com/${repo()}/releases/download/${encodeURIComponent(r.tag_name)}/${encodeURIComponent(a.name)}`, downloads: a.download_count, updatedAt: a.updated_at })),
        };
      })
      .filter((r) => !slug || r.slug === slug);
    return { repo: repo(), homepage: `https://${repo().split('/')[0]}.github.io/${repo().split('/')[1]}/`, items };
  }

  /** 브라우저 → Vercel Blob 임시 업로드 허가 (@vercel/blob/client 의 upload() 가 호출) */
  @Post('blob')
  @HttpCode(200)
  async blob(@Req() req: Request) {
    const { handleUpload } = await import('@vercel/blob/client');
    if (!process.env.BLOB_READ_WRITE_TOKEN) throw badRequest('STORAGE_NOT_CONFIGURED', '파일 저장소(Vercel Blob)가 설정되지 않았습니다.');
    return handleUpload({
      body: req.body,
      request: req as unknown as import('node:http').IncomingMessage,
      onBeforeGenerateToken: async (pathname: string) => {
        console.log(`[downloads] 업로드 허가: ${pathname}`);
        if (!pathname.startsWith(STAGING_PREFIX)) throw new Error('잘못된 경로입니다.');
        return { maximumSizeInBytes: MAX_BYTES, addRandomSuffix: true, allowOverwrite: false };
      },
    });
  }

  /** 파일 조각 받기 (최대 3MB). 서버가 Vercel Blob 에 잠깐 보관하고 주소를 돌려준다 */
  @Post('chunk')
  @HttpCode(200)
  async chunk(@Req() req: Request, @Query('uploadId') uploadId?: string, @Query('index') index?: string) {
    if (!uploadId || !/^[a-z0-9-]{8,64}$/.test(uploadId) || !index || !/^\d{1,4}$/.test(index)) {
      throw badRequest('VALIDATION_ERROR', '조각 정보가 올바르지 않습니다.');
    }
    const body = req.body as unknown;
    if (!Buffer.isBuffer(body) || body.length === 0) throw badRequest('VALIDATION_ERROR', '조각 내용이 비어 있습니다.');
    if (!process.env.BLOB_READ_WRITE_TOKEN) throw badRequest('STORAGE_NOT_CONFIGURED', '파일 저장소(Vercel Blob)가 설정되지 않았습니다.');
    const { put } = await import('@vercel/blob');
    const r = await put(`${CHUNK_PREFIX}${uploadId}/${index.padStart(4, '0')}`, body, {
      access: 'public',
      addRandomSuffix: false,
      allowOverwrite: true,
      contentType: 'application/octet-stream',
    });
    if (index === '0') console.log(`[downloads] 조각 받기 시작: ${uploadId}`);
    return { url: r.url, size: body.length };
  }

  /** 임시 파일(또는 조각들)을 GitHub 릴리스로 옮겨 등록 (같은 이름 파일이 있으면 교체) */
  @Post()
  async register(@Body(new ZodPipe(registerSchema)) body: RegisterInput) {
    const isOurBlob = (u: string, prefix: string) => {
      const url = new URL(u);
      return url.hostname.endsWith('.blob.vercel-storage.com') && url.pathname.includes(`/${prefix}`);
    };
    if (body.chunkUrls ? !body.size || !body.chunkUrls.every((u) => isOurBlob(u, CHUNK_PREFIX)) : !body.blobUrl || !isOurBlob(body.blobUrl, STAGING_PREFIX)) {
      throw badRequest('VALIDATION_ERROR', '임시 파일 주소가 올바르지 않습니다.');
    }
    const tag = `${body.slug}-v${body.version}`;
    const started = Date.now();
    console.log(`[downloads] 등록 시작: ${tag} / ${body.fileName}`);
    const releases = await allReleases();
    let release = releases.find((r) => r.tag_name === tag);
    if (!release) {
      release = await gh<GhRelease>('/releases', {
        method: 'POST',
        body: JSON.stringify({
          tag_name: tag,
          target_commitish: 'main',
          name: `${body.title} v${body.version}`,
          body: `<!-- portfolio:${body.slug} -->\n${body.notes ?? ''}`.trim(),
          draft: true,
        }),
      });
    }
    // 교체: 같은 이름이 있으면 먼저 지운다
    const same = release.assets.find((a) => a.name === body.fileName);
    if (same) await gh(`/releases/assets/${same.id}`, { method: 'DELETE' });

    // 임시 파일(또는 조각들을 순서대로 이어서) → GitHub (서버 간 스트리밍)
    let stream: ReadableStream<Uint8Array>;
    let length: string | null;
    if (body.chunkUrls) {
      const urls = body.chunkUrls;
      let i = 0;
      length = String(body.size);
      stream = new ReadableStream<Uint8Array>({
        async pull(ctrl) {
          if (i >= urls.length) return ctrl.close();
          const r = await fetch(urls[i++]!);
          if (!r.ok) return ctrl.error(new Error(`조각 ${i}을(를) 읽지 못했습니다.`));
          ctrl.enqueue(new Uint8Array(await r.arrayBuffer()));
        },
      });
    } else {
      const src = await fetch(body.blobUrl!);
      if (!src.ok || !src.body) throw badRequest('UPLOAD_NOT_FOUND', '임시로 올린 파일을 찾을 수 없습니다. 다시 올려 주세요.');
      stream = src.body;
      length = src.headers.get('content-length');
    }
    const uploadUrl = release.upload_url.replace(/\{.*\}$/, '') + `?name=${encodeURIComponent(body.fileName)}`;
    const asset = await gh<GhAsset>(uploadUrl, {
      method: 'POST',
      body: stream as unknown as BodyInit,
      headers: { 'Content-Type': 'application/octet-stream', ...(length ? { 'Content-Length': length } : {}) },
      // Node fetch 로 스트림을 보낼 때 필요
      ...({ duplex: 'half' } as object),
    });

    console.log(`[downloads] GitHub 전송 완료: ${body.fileName} ${length ?? '?'}바이트, ${Date.now() - started}ms`);
    const { del } = await import('@vercel/blob');
    await del(body.chunkUrls ?? [body.blobUrl!]).catch(() => undefined);

    // 초안이면 공개(→ 목록 자동 갱신), 이미 공개된 릴리스면 갱신 작업을 직접 돌린다
    if (release.draft) await gh(`/releases/${release.id}`, { method: 'PATCH', body: JSON.stringify({ draft: false }) });
    else await refreshList();

    // 초안일 때 받은 주소(untagged-…)는 공개 후 바뀌므로, 태그 기준 고정 주소를 돌려준다
    const url = `https://github.com/${repo()}/releases/download/${encodeURIComponent(tag)}/${encodeURIComponent(asset.name)}`;
    return { tag, file: { id: asset.id, name: asset.name, size: asset.size, kind: kindOf(asset.name), url } };
  }

  /** 파일 삭제. 릴리스에 파일이 하나도 안 남으면 릴리스와 태그도 지운다 */
  @Delete('assets/:assetId')
  @HttpCode(204)
  async remove(@Param('assetId') assetId: string) {
    if (!/^\d+$/.test(assetId)) throw badRequest('VALIDATION_ERROR', '잘못된 파일입니다.');
    const releases = await allReleases();
    const release = releases.find((r) => r.assets.some((a) => String(a.id) === assetId));
    await gh(`/releases/assets/${assetId}`, { method: 'DELETE' });
    if (release && release.assets.length === 1) {
      await gh(`/releases/${release.id}`, { method: 'DELETE' });
      await gh(`/git/refs/tags/${encodeURIComponent(release.tag_name)}`, { method: 'DELETE' }).catch(() => undefined);
    }
    await refreshList();
  }
}
