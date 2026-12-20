/** 다운로드 파일 공통: 목록 불러오기 · 파일 올리기(브라우저 → Vercel Blob 임시 → 서버가 GitHub 릴리스로) */
import { upload } from '@vercel/blob/client';
import type { DownloadFileRef } from '@ppp/shared';
import { api, ApiRequestError } from './api';

export interface DlFile { id: number; name: string; size: number; kind: string; url: string; downloads: number }
export interface DlRelease { releaseId: number; tag: string; slug: string; version: string; title: string; draft: boolean; publishedAt: string | null; files: DlFile[] }
export interface DlList { repo: string; homepage: string; items: DlRelease[] }

export const KIND_LABEL: Record<string, string> = {
  android: '안드로이드', ios: 'iOS', windows: '윈도우', mac: '맥', linux: '리눅스', chrome: '크롬 확장', zip: '압축 파일', file: '파일',
};
export const fileSize = (n: number) => (n >= 1048576 ? `${(n / 1048576).toFixed(1)}MB` : `${Math.max(1, Math.round(n / 1024))}KB`);
export const errMsg = (e: unknown, f: string) => (e instanceof ApiRequestError ? e.message : e instanceof Error && e.message ? e.message : f);

export const loadDownloads = () => api<DlList>('/admin/downloads');

export const toRef = (f: DlFile | { name: string; size: number; kind: string; url: string }, version?: string | null): DownloadFileRef => ({
  name: f.name,
  kind: f.kind,
  size: f.size,
  url: f.url,
  version: version ?? null,
});

/** 파일 하나를 올려 GitHub 릴리스에 등록하고, 등록된 파일 정보를 돌려준다.
 *  진행률(스트리밍 업로드)은 일부 기기에서 전송이 시작되지 않아 쓰지 않고, 경과 시간을 보여 준다.
 *  시간 제한: 최소 3분, 큰 파일은 초당 50KB 기준으로 늘림. */
export async function uploadDownload(
  file: File,
  meta: { slug: string; title: string; version: string; notes?: string },
  onProgress: (text: string) => void,
): Promise<DownloadFileRef> {
  const controller = new AbortController();
  const limitMs = Math.max(180_000, Math.ceil(file.size / 50_000) * 1000);
  const started = Date.now();
  let phase = '올리는 중';
  const clock = () => {
    const sec = Math.floor((Date.now() - started) / 1000);
    onProgress(`${phase}… ${Math.floor(sec / 60)}:${String(sec % 60).padStart(2, '0')}`);
  };
  clock();
  const timer = setInterval(clock, 1000);
  const timeout = setTimeout(() => controller.abort(), limitMs);
  try {
    const blob = await upload(`download-staging/${file.name}`, file, {
      access: 'public',
      handleUploadUrl: '/api/v1/admin/downloads/blob',
      multipart: file.size > 100 * 1024 * 1024,
      abortSignal: controller.signal,
    });
    phase = 'GitHub에 등록하는 중';
    clock();
    const r = await api<{ tag: string; file: { name: string; size: number; kind: string; url: string } }>('/admin/downloads', {
      method: 'POST',
      body: JSON.stringify({ ...meta, notes: meta.notes || undefined, blobUrl: blob.url, fileName: file.name }),
    });
    clearInterval(timer);
    onProgress('등록 완료');
    return toRef(r.file, meta.version.replace(/^v/i, ''));
  } catch (err) {
    if (controller.signal.aborted) throw new Error(`${Math.round(limitMs / 60000)}분 안에 끝나지 않아 멈췄습니다. 와이파이에서 다시 올려 주세요.`);
    throw err;
  } finally {
    clearInterval(timer);
    clearTimeout(timeout);
  }
}
