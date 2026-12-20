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

const STALL_MS = 60_000;

/** 파일 하나를 올려 GitHub 릴리스에 등록하고, 등록된 파일 정보를 돌려준다.
 *  진행이 1분 넘게 멈추면 '응답 없음'으로 실패 처리한다. */
export async function uploadDownload(
  file: File,
  meta: { slug: string; title: string; version: string; notes?: string },
  onProgress: (text: string) => void,
): Promise<DownloadFileRef> {
  const controller = new AbortController();
  let last = Date.now();
  let stalled = false;
  const tick = (text: string) => {
    last = Date.now();
    onProgress(text);
  };
  const watchdog = setInterval(() => {
    if (Date.now() - last > STALL_MS) {
      stalled = true;
      controller.abort();
    }
  }, 5_000);
  try {
    tick('업로드 허가 받는 중…');
    const blob = await upload(`download-staging/${file.name}`, file, {
      access: 'public',
      handleUploadUrl: '/api/v1/admin/downloads/blob',
      multipart: file.size > 20 * 1024 * 1024,
      abortSignal: controller.signal,
      onUploadProgress: ({ loaded, total, percentage }) =>
        tick(`올리는 중 ${Math.round(percentage)}% (${fileSize(loaded)} / ${fileSize(total || file.size)})`),
    });
    tick('GitHub에 등록하는 중… (큰 파일은 1분 정도 걸릴 수 있어요)');
    last = Date.now() + STALL_MS; // 서버 등록은 최대 60초 + 여유
    const r = await api<{ tag: string; file: { name: string; size: number; kind: string; url: string } }>('/admin/downloads', {
      method: 'POST',
      body: JSON.stringify({ ...meta, notes: meta.notes || undefined, blobUrl: blob.url, fileName: file.name }),
    });
    onProgress('등록 완료');
    return toRef(r.file, meta.version.replace(/^v/i, ''));
  } catch (err) {
    if (stalled) throw new Error('1분 넘게 응답이 없어 멈췄습니다. 인터넷 연결을 확인하고 다시 올려 주세요.');
    throw err;
  } finally {
    clearInterval(watchdog);
  }
}
