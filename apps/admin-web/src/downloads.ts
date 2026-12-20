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
const PARALLEL = 3;

/** 화면이 다시 보일 때까지 기다린다 (다른 앱으로 가면 브라우저가 전송을 멈추므로) */
const whenVisible = () =>
  document.visibilityState === 'visible'
    ? Promise.resolve()
    : new Promise<void>((res) => {
        const on = () => {
          if (document.visibilityState === 'visible') {
            document.removeEventListener('visibilitychange', on);
            res();
          }
        };
        document.addEventListener('visibilitychange', on);
      });

interface Saved { uploadId: string; urls: (string | null)[] }
const keyOf = (f: File) => `dl-upload:${f.name}:${f.size}:${f.lastModified}`;
const loadSaved = (f: File, total: number): Saved | null => {
  try {
    const v = JSON.parse(localStorage.getItem(keyOf(f)) ?? 'null') as Saved | null;
    return v && v.urls.length === total ? v : null;
  } catch {
    return null;
  }
};
const save = (f: File, v: Saved) => {
  try {
    localStorage.setItem(keyOf(f), JSON.stringify(v));
  } catch {
    /* 저장 못 해도 올리기는 계속 */
  }
};

/** 파일 하나를 3MB 조각으로 나눠 우리 서버(Vercel)에 3개씩 동시에 보내고, 서버가 모아서 GitHub 릴리스에 등록한다.
 *  - 다른 앱으로 가면 멈췄다가, 돌아오면 끊긴 조각부터 자동으로 이어서 보낸다.
 *  - 페이지가 닫혀도 같은 파일을 다시 고르면 이미 보낸 조각은 건너뛴다.
 *  - 올리는 동안 화면이 꺼지지 않게 한다(지원하는 기기). */
export async function uploadDownload(
  file: File,
  meta: { slug: string; title: string; version: string; notes?: string },
  onProgress: (text: string) => void,
): Promise<DownloadFileRef> {
  const total = Math.max(1, Math.ceil(file.size / CHUNK));
  const saved = loadSaved(file, total) ?? {
    uploadId: `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`,
    urls: Array<string | null>(total).fill(null),
  };
  const started = Date.now();
  let phase = '';
  const done = () => saved.urls.filter(Boolean).length;
  const setPhase = () => {
    const n = done();
    const resumed = n > 0 && phase === '' ? ' (이어서)' : '';
    phase = `올리는 중 ${Math.round((n / total) * 100)}% (${fileSize(Math.min(file.size, n * CHUNK))} / ${fileSize(file.size)})${resumed}`;
  };
  const clock = () => {
    const sec = Math.floor((Date.now() - started) / 1000);
    const paused = document.visibilityState !== 'visible' ? ' · 일시정지' : '';
    onProgress(`${phase} · ${Math.floor(sec / 60)}:${String(sec % 60).padStart(2, '0')}${paused}`);
  };
  setPhase();
  clock();
  const timer = setInterval(clock, 1000);

  let wake: { release: () => Promise<void> } | null = null;
  const lock = async () => {
    try {
      const nav = navigator as Navigator & { wakeLock?: { request: (t: 'screen') => Promise<{ release: () => Promise<void> }> } };
      wake = (await nav.wakeLock?.request('screen')) ?? null;
    } catch {
      wake = null;
    }
  };
  const relock = () => {
    if (document.visibilityState === 'visible') void lock();
  };
  void lock();
  document.addEventListener('visibilitychange', relock);

  const sendOne = async (i: number) => {
    const part = file.slice(i * CHUNK, Math.min(file.size, (i + 1) * CHUNK));
    let failures = 0;
    for (;;) {
      await whenVisible();
      try {
        const r = await api<{ url: string }>(`/admin/downloads/chunk?uploadId=${saved.uploadId}&index=${i}`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/octet-stream' },
          body: part,
        });
        saved.urls[i] = r.url;
        save(file, saved);
        setPhase();
        clock();
        return;
      } catch (e) {
        // 다른 앱으로 가서 끊긴 경우는 실패로 세지 않고, 돌아오면 다시 보낸다
        if (document.visibilityState !== 'visible') continue;
        if (++failures >= 4) throw new Error(`${i + 1}번째 조각을 보내지 못했습니다. 올리기를 다시 누르면 이어서 올립니다. (${errMsg(e, '전송 실패')})`);
        await new Promise((res) => setTimeout(res, 1500 * failures));
      }
    }
  };

  try {
    save(file, saved);
    const queue = saved.urls.map((u, i) => (u ? -1 : i)).filter((i) => i >= 0);
    await Promise.all(
      Array.from({ length: Math.min(PARALLEL, queue.length) }, async () => {
        for (let i = queue.shift(); i !== undefined; i = queue.shift()) await sendOne(i);
      }),
    );
    phase = 'GitHub에 등록하는 중';
    clock();
    await whenVisible();
    const r = await api<{ tag: string; file: { name: string; size: number; kind: string; url: string } }>('/admin/downloads', {
      method: 'POST',
      body: JSON.stringify({ ...meta, notes: meta.notes || undefined, chunkUrls: saved.urls, size: file.size, fileName: file.name }),
    });
    try {
      localStorage.removeItem(keyOf(file));
    } catch {
      /* 무시 */
    }
    onProgress('등록 완료');
    return toRef(r.file, meta.version.replace(/^v/i, ''));
  } finally {
    clearInterval(timer);
    document.removeEventListener('visibilitychange', relock);
    void (wake as { release: () => Promise<void> } | null)?.release().catch(() => undefined);
  }
}
