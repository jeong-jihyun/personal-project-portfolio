/** 다운로드 파일 공통: 목록 불러오기 · 파일 올리기(브라우저 → 우리 서버에 조각으로 → 서버가 GitHub 릴리스로) */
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

const CHUNK = 3 * 1024 * 1024;

/** 파일 하나를 3MB 조각으로 나눠 우리 서버(Vercel)에 차례로 보내고, 서버가 모아서 GitHub 릴리스에 등록한다.
 *  조각마다 진행률이 올라가고, 실패한 조각은 3번까지 다시 보낸다. */
export async function uploadDownload(
  file: File,
  meta: { slug: string; title: string; version: string; notes?: string },
  onProgress: (text: string) => void,
): Promise<DownloadFileRef> {
  const total = Math.max(1, Math.ceil(file.size / CHUNK));
  const uploadId = `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
  const started = Date.now();
  let phase = '올리는 중 0%';
  const clock = () => {
    const sec = Math.floor((Date.now() - started) / 1000);
    onProgress(`${phase} · ${Math.floor(sec / 60)}:${String(sec % 60).padStart(2, '0')}`);
  };
  clock();
  const timer = setInterval(clock, 1000);
  try {
    const urls: string[] = [];
    for (let i = 0; i < total; i++) {
      const part = file.slice(i * CHUNK, Math.min(file.size, (i + 1) * CHUNK));
      let lastErr: unknown;
      for (let attempt = 0; attempt < 3; attempt++) {
        try {
          const r = await api<{ url: string }>(`/admin/downloads/chunk?uploadId=${uploadId}&index=${i}`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/octet-stream' },
            body: part,
          });
          urls.push(r.url);
          lastErr = undefined;
          break;
        } catch (e) {
          lastErr = e;
          await new Promise((res) => setTimeout(res, 1500 * (attempt + 1)));
        }
      }
      if (lastErr) throw new Error(`${i + 1}번째 조각을 보내지 못했습니다. 다시 올려 주세요. (${errMsg(lastErr, '전송 실패')})`);
      phase = `올리는 중 ${Math.round(((i + 1) / total) * 100)}% (${fileSize(Math.min(file.size, (i + 1) * CHUNK))} / ${fileSize(file.size)})`;
      clock();
    }
    phase = 'GitHub에 등록하는 중';
    clock();
    const r = await api<{ tag: string; file: { name: string; size: number; kind: string; url: string } }>('/admin/downloads', {
      method: 'POST',
      body: JSON.stringify({ ...meta, notes: meta.notes || undefined, chunkUrls: urls, size: file.size, fileName: file.name }),
    });
    onProgress('등록 완료');
    return toRef(r.file, meta.version.replace(/^v/i, ''));
  } finally {
    clearInterval(timer);
  }
}
