/**
 * 프로젝트 스크린샷 관리 (데스크톱·모바일).
 * - 데스크톱: 파일 선택, 끌어다 놓기, Ctrl+V 붙여넣기(캡처 화면) / 모바일: 사진 보관함 선택 또는 카메라 촬영
 * - 모바일 붙여넣기: '📋 붙여넣기' 버튼(클립보드 읽기). 브라우저가 막으면 '붙여넣기 칸'을 길게 눌러 붙여넣는다.
 * - 첫 번째 이미지가 대표 이미지(프로젝트 목록 썸네일)
 * - 워터마크: 사진마다 PORTFOLIO·STUDIO 로고 넣기/빼기 (원본은 서버에 보관)
 * - 자르기(cropper.js): 올리기 전에 한 장씩 자르기 창이 뜨고, 올린 뒤에도 '✂ 자르기'로 다시 자를 수 있다
 */
import { useEffect, useRef, useState, type ClipboardEvent as ReactClipboardEvent, type DragEvent } from 'react';
import { SCREENSHOT_MAX_PER_PROJECT, type AssetDto } from '@ppp/shared';
import { ApiRequestError } from '../api';
import { ImagePrepareError, prepareImage } from '../image';
import { addLogoWatermark } from '../watermark';
import { makeZip, safeName } from '../zip';
import { CropDialog } from './CropDialog';
import { useToast } from './Toast';
import { ConfirmDialog, VisibilityBadge } from './ui';

async function uploadFile(projectId: string, file: File): Promise<AssetDto> {
  const form = new FormData();
  form.append('file', file);
  const res = await fetch(`/api/v1/admin/projects/${projectId}/screenshots`, {
    method: 'POST',
    body: form,
    credentials: 'same-origin',
  });
  const body = await res.json().catch(() => null);
  if (!res.ok) {
    throw new ApiRequestError(res.status, body ?? { code: 'HTTP_ERROR', message: `업로드 실패 (${res.status})`, traceId: '-' });
  }
  return body as AssetDto;
}

async function replaceFile(assetId: string, file: File): Promise<AssetDto> {
  const form = new FormData();
  form.append('file', file);
  const res = await fetch(`/api/v1/admin/screenshots/${assetId}/file`, { method: 'PUT', body: form, credentials: 'same-origin' });
  const body = await res.json().catch(() => null);
  if (!res.ok) throw new ApiRequestError(res.status, body ?? { code: 'HTTP_ERROR', message: `저장 실패 (${res.status})`, traceId: '-' });
  return body as AssetDto;
}

async function sendWatermark(assetId: string, file: File): Promise<AssetDto> {
  const form = new FormData();
  form.append('file', file);
  const res = await fetch(`/api/v1/admin/screenshots/${assetId}/watermark`, { method: 'PUT', body: form, credentials: 'same-origin' });
  const body = await res.json().catch(() => null);
  if (!res.ok) throw new ApiRequestError(res.status, body ?? { code: 'HTTP_ERROR', message: `워터마크 저장 실패 (${res.status})`, traceId: '-' });
  return body as AssetDto;
}

/** 원본(워터마크 없는) 이미지 받기 */
async function fetchOriginal(assetId: string): Promise<Blob> {
  const res = await fetch(`/api/v1/admin/screenshots/${assetId}/file?original=1`, { credentials: 'same-origin' });
  if (!res.ok) throw new Error('이미지를 불러오지 못했습니다.');
  return res.blob();
}

/** 자르기 결과 파일 이름: 원래 이름을 살리고 확장자만 png */
const croppedFile = (blob: Blob, name: string) => new File([blob], `${name.replace(/\.[^.]+$/, '') || '스크린샷'}.png`, { type: blob.type || 'image/png' });

type CropRequest =
  | { mode: 'before'; file: File; src: string; progress: string; resolve(f: File | null): void }
  | { mode: 'after'; asset: AssetDto; src: string };

async function json<T>(url: string, method: string, data?: unknown): Promise<T> {
  const res = await fetch(url, {
    method,
    credentials: 'same-origin',
    headers: { 'Content-Type': 'application/json' },
    body: data === undefined ? undefined : JSON.stringify(data),
  });
  const body = res.status === 204 ? null : await res.json().catch(() => null);
  if (!res.ok) throw new ApiRequestError(res.status, body ?? { code: 'HTTP_ERROR', message: '요청 실패', traceId: '-' });
  return body as T;
}

const EXT: Record<string, string> = { 'image/png': 'png', 'image/jpeg': 'jpg', 'image/webp': 'webp', 'image/gif': 'gif' };

export function ScreenshotsPanel({
  projectId,
  projectName,
  assets,
  onChanged,
}: {
  projectId: string;
  projectName?: string;
  assets: AssetDto[];
  onChanged(): void;
}) {
  const toast = useToast();
  const images = assets.filter((a) => a.type === 'IMAGE');
  const [zipping, setZipping] = useState<{ done: number; total: number } | null>(null);

  /** 이 프로젝트의 스크린샷을 화면에 보이는 순서대로 zip 하나로 내려받기 */
  async function downloadAll() {
    const list = [...images].sort((a, b) => a.displayOrder - b.displayOrder);
    if (!list.length) return;
    setZipping({ done: 0, total: list.length });
    const files: { name: string; data: Uint8Array<ArrayBuffer> }[] = [];
    let failed = 0;
    for (const [i, a] of list.entries()) {
      try {
        const res = await fetch(`/api/v1/admin/screenshots/${a.id}/file`, { credentials: 'same-origin' });
        if (!res.ok) throw new Error(String(res.status));
        const blob = await res.blob();
        const ext = EXT[blob.type] ?? 'png';
        files.push({ name: `${String(i + 1).padStart(2, '0')}-${safeName(a.title)}.${ext}`, data: new Uint8Array(await blob.arrayBuffer()) });
      } catch {
        failed++;
      }
      setZipping({ done: i + 1, total: list.length });
    }
    setZipping(null);
    if (!files.length) {
      toast('스크린샷을 불러오지 못했습니다. 잠시 뒤 다시 해 보세요.', 'error');
      return;
    }
    const url = URL.createObjectURL(makeZip(files));
    const link = document.createElement('a');
    link.href = url;
    link.download = `${safeName(projectName ?? '프로젝트')}-스크린샷.zip`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    setTimeout(() => URL.revokeObjectURL(url), 10_000);
    toast(failed ? `${files.length}장을 내려받았습니다 (${failed}장은 불러오지 못함).` : `스크린샷 ${files.length}장을 내려받았습니다.`, failed ? 'error' : undefined);
  }
  const [uploading, setUploading] = useState<{ done: number; total: number } | null>(null);
  const [dragOver, setDragOver] = useState(false);
  /** 터치 기기: 사진을 누르면 그 사진의 버튼을 보여 준다 (마우스는 올리면 보임) */
  const [openShot, setOpenShot] = useState<string | null>(null);
  const isTouch = typeof window !== 'undefined' && window.matchMedia('(hover: none)').matches;
  const [viewing, setViewing] = useState<AssetDto | null>(null);
  const [deleting, setDeleting] = useState<AssetDto | null>(null);
  const [busy, setBusy] = useState(false);
  const pickRef = useRef<HTMLInputElement>(null);
  const cameraRef = useRef<HTMLInputElement>(null);
  const pasteBoxRef = useRef<HTMLDivElement>(null);
  const [pasteBox, setPasteBox] = useState(false);
  const [crop, setCrop] = useState<CropRequest | null>(null);
  const [cropBusy, setCropBusy] = useState(false);

  /** 올리기 전 자르기: 한 장씩 창을 띄우고, 사용자가 고른 결과(자른 파일·원본·빼기=null)를 돌려준다 */
  const askCrop = (file: File, progress: string) =>
    new Promise<File | null>((resolve) => {
      // 움직이는 GIF는 자르면 애니메이션이 사라지므로 묻지 않고 그대로
      if (file.type === 'image/gif') return resolve(file);
      const src = URL.createObjectURL(file);
      setCrop({
        mode: 'before',
        file,
        src,
        progress,
        resolve: (f) => {
          URL.revokeObjectURL(src);
          setCrop(null);
          resolve(f);
        },
      });
    });

  /** 올린 뒤 자르기: 같은 주소로 원본을 받아 창을 연다 */
  const openCropAfter = async (asset: AssetDto) => {
    try {
      // 워터마크를 넣은 사진은 원본을 잘라야 로고가 잘리지 않는다 (자른 뒤 다시 넣음)
      const src = URL.createObjectURL(await fetchOriginal(asset.id));
      setCrop({ mode: 'after', asset, src });
    } catch {
      toast('이미지를 불러오지 못했습니다. 잠시 후 다시 시도하세요.', 'error');
    }
  };

  const [wmBusy, setWmBusy] = useState<string | null>(null);
  const toggleWatermark = async (asset: AssetDto) => {
    setWmBusy(asset.id);
    try {
      if (asset.watermarked) {
        await json(`/api/v1/admin/screenshots/${asset.id}/watermark`, 'DELETE');
        toast('워터마크를 뺐습니다. (원본으로 되돌림)');
      } else {
        const marked = await addLogoWatermark(await fetchOriginal(asset.id));
        await sendWatermark(asset.id, await prepareImage(croppedFile(marked, asset.title)));
        toast('워터마크를 넣었습니다.');
      }
      onChanged();
    } catch (e) {
      toast(e instanceof ApiRequestError || e instanceof ImagePrepareError || e instanceof Error ? e.message : '바꾸지 못했습니다.', 'error');
    } finally {
      setWmBusy(null);
    }
  };

  const closeCropAfter = () => {
    if (crop?.mode === 'after') URL.revokeObjectURL(crop.src);
    setCrop(null);
  };

  const applyCropAfter = async (blob: Blob) => {
    if (crop?.mode !== 'after') return;
    setCropBusy(true);
    try {
      await replaceFile(crop.asset.id, await prepareImage(croppedFile(blob, crop.asset.title)));
      if (crop.asset.watermarked) {
        await sendWatermark(crop.asset.id, await prepareImage(croppedFile(await addLogoWatermark(blob), crop.asset.title)));
      }
      toast(crop.asset.watermarked ? '잘라서 저장했습니다. 워터마크도 다시 넣었습니다.' : '잘라서 저장했습니다.');
      closeCropAfter();
      onChanged();
    } catch (e) {
      toast(e instanceof ApiRequestError || e instanceof ImagePrepareError ? e.message : '저장하지 못했습니다.', 'error');
    } finally {
      setCropBusy(false);
    }
  };
  const remaining = SCREENSHOT_MAX_PER_PROJECT - images.length;

  const handleFiles = async (list: FileList | File[] | null) => {
    const files = Array.from(list ?? []).filter((f) => !f.type || f.type.startsWith('image/'));
    if (files.length === 0) return;
    if (files.length > remaining) {
      toast(`스크린샷은 프로젝트당 ${SCREENSHOT_MAX_PER_PROJECT}장까지입니다. (${remaining}장 더 가능)`, 'error');
      files.splice(remaining);
      if (files.length === 0) return;
    }
    // 올리기 전에 한 장씩 자르기 (자르기·원본 그대로·빼기)
    const picked: File[] = [];
    for (const [i, f] of files.entries()) {
      const r = await askCrop(f, files.length > 1 ? `${i + 1} / ${files.length}` : '');
      if (r) picked.push(r);
    }
    files.splice(0, files.length, ...picked);
    if (files.length === 0) return;

    setUploading({ done: 0, total: files.length });
    let ok = 0;
    for (const [i, f] of files.entries()) {
      try {
        await uploadFile(projectId, await prepareImage(f));
        ok++;
      } catch (e) {
        toast(e instanceof ApiRequestError || e instanceof ImagePrepareError ? e.message : `'${f.name}' 업로드 실패`, 'error');
      }
      setUploading({ done: i + 1, total: files.length });
    }
    setUploading(null);
    if (ok) toast(`스크린샷 ${ok}장을 올렸습니다.`);
    onChanged();
  };

  // Ctrl+V: 클립보드의 캡처 이미지(Win+Shift+S, Print Screen 등)를 바로 올린다. 글자 입력칸에 붙여넣을 때는 무시.
  const handleFilesRef = useRef(handleFiles);
  handleFilesRef.current = handleFiles;
  useEffect(() => {
    const onPaste = (e: ClipboardEvent) => {
      const t = e.target as HTMLElement | null;
      if (t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA' || t.isContentEditable)) return;
      const files = Array.from(e.clipboardData?.items ?? [])
        .filter((i) => i.kind === 'file' && i.type.startsWith('image/'))
        .map((i) => i.getAsFile())
        .filter((f): f is File => !!f)
        .map((f, i) => (f.name && f.name !== 'image.png' ? f : new File([f], `붙여넣은 캡처 ${new Date().toLocaleString('ko-KR')}${i ? ` (${i + 1})` : ''}.png`, { type: f.type })));
      if (files.length === 0) return;
      e.preventDefault();
      void handleFilesRef.current(files);
    };
    window.addEventListener('paste', onPaste);
    return () => window.removeEventListener('paste', onPaste);
  }, []);

  const pastedName = (i: number) => `붙여넣은 캡처 ${new Date().toLocaleString('ko-KR')}${i ? ` (${i + 1})` : ''}`;

  const openPasteBox = () => {
    setPasteBox(true);
    setTimeout(() => pasteBoxRef.current?.focus(), 50);
  };

  /** '📋 붙여넣기' 버튼: 클립보드의 이미지를 읽어 올린다 (iOS는 '붙여넣기' 말풍선, 안드로이드는 권한 허용이 한 번 뜸) */
  const pasteFromClipboard = async () => {
    if (!navigator.clipboard?.read) {
      openPasteBox();
      return;
    }
    try {
      const items = await navigator.clipboard.read();
      const files: File[] = [];
      for (const item of items) {
        const type = item.types.find((t) => t.startsWith('image/'));
        if (!type) continue;
        const blob = await item.getType(type);
        files.push(new File([blob], `${pastedName(files.length)}.${type.split('/')[1] || 'png'}`, { type }));
      }
      if (files.length) {
        setPasteBox(false);
        void handleFiles(files);
      } else {
        toast('클립보드에 이미지가 없습니다. 스크린샷 미리보기에서 "복사"를 누른 뒤 다시 시도하세요.', 'error');
      }
    } catch {
      // 권한 거부·지원 안 함 → 길게 눌러 붙여넣는 칸으로 안내
      toast('아래 칸을 길게 눌러 "붙여넣기"를 선택하세요.');
      openPasteBox();
    }
  };

  /** 붙여넣기 칸(길게 눌러 붙여넣기): 이미지만 받아 올리고 칸에는 아무것도 남기지 않는다 */
  const onPasteBox = (e: ReactClipboardEvent<HTMLDivElement>) => {
    e.preventDefault();
    const files = Array.from(e.clipboardData.items)
      .filter((i) => i.kind === 'file' && i.type.startsWith('image/'))
      .map((i) => i.getAsFile())
      .filter((f): f is File => !!f)
      .map((f, i) => new File([f], `${pastedName(i)}.${f.type.split('/')[1] || 'png'}`, { type: f.type }));
    if (files.length === 0) {
      toast('붙여넣은 내용에 이미지가 없습니다. 스크린샷을 "복사"한 뒤 다시 붙여넣으세요.', 'error');
      return;
    }
    setPasteBox(false);
    void handleFiles(files);
  };

  const onDrop = (e: DragEvent) => {
    e.preventDefault();
    setDragOver(false);
    void handleFiles(e.dataTransfer.files);
  };

  const makeCover = async (img: AssetDto) => {
    try {
      await json(`/api/v1/admin/projects/${projectId}/screenshots/order`, 'PATCH', { assetIds: [img.id] });
      toast('대표 이미지로 지정했습니다.');
      onChanged();
    } catch (e) {
      toast(e instanceof ApiRequestError ? e.message : '변경하지 못했습니다.', 'error');
    }
  };

  const toggleVisibility = async (img: AssetDto) => {
    try {
      await json(`/api/v1/admin/screenshots/${img.id}`, 'PATCH', { visibility: img.visibility === 'PUBLIC' ? 'PRIVATE' : 'PUBLIC' });
      onChanged();
    } catch (e) {
      toast(e instanceof ApiRequestError ? e.message : '변경하지 못했습니다.', 'error');
    }
  };

  const doDelete = async () => {
    if (!deleting) return;
    setBusy(true);
    try {
      await json(`/api/v1/admin/screenshots/${deleting.id}`, 'DELETE');
      toast('스크린샷을 삭제했습니다.');
      setDeleting(null);
      setViewing(null);
      onChanged();
    } catch (e) {
      toast(e instanceof ApiRequestError ? e.message : '삭제하지 못했습니다.', 'error');
    } finally {
      setBusy(false);
    }
  };

  return (
    <section className="panel" aria-labelledby="shots-title">
      <div className="panel-head">
        <div className="shots-title-row">
          <h2 id="shots-title">스크린샷 ({images.length})</h2>
          <ShotTypeHint />
        </div>
        <span className="caption">첫 번째 이미지 = 대표</span>
        {images.length > 0 && (
          <button type="button" className="btn btn-secondary btn-sm shots-zip" onClick={downloadAll} disabled={!!zipping} aria-live="polite">
            {zipping ? `묶는 중… ${zipping.done}/${zipping.total}` : '⬇ 모두 내려받기 (zip)'}
          </button>
        )}
      </div>

      <div
        className={`dropzone${dragOver ? ' dropzone-over' : ''}`}
        onDragOver={(e) => {
          e.preventDefault();
          setDragOver(true);
        }}
        onDragLeave={() => setDragOver(false)}
        onDrop={onDrop}
      >
        {uploading ? (
          <p role="status" className="dropzone-status">
            올리는 중… {uploading.done} / {uploading.total}
          </p>
        ) : (
          <>
            <div className="dropzone-actions">
              <button type="button" className="btn btn-primary" onClick={() => pickRef.current?.click()} disabled={remaining <= 0}>
                ＋ 이미지 선택
              </button>
              <button type="button" className="btn btn-secondary" onClick={pasteFromClipboard} disabled={remaining <= 0}>
                📋 붙여넣기
              </button>
              <button type="button" className="btn btn-secondary only-touch" onClick={() => cameraRef.current?.click()} disabled={remaining <= 0}>
                📷 촬영
              </button>
            </div>
            {pasteBox && (
              <div
                ref={pasteBoxRef}
                className="paste-box"
                contentEditable
                suppressContentEditableWarning
                role="textbox"
                aria-label="이미지 붙여넣기 칸"
                inputMode="none"
                onPaste={onPasteBox}
                onInput={(e) => {
                  e.currentTarget.textContent = '';
                }}
                onBlur={() => setTimeout(() => setPasteBox(false), 300)}
              />
            )}
            <p className="caption">
              <span className="only-pointer">
                캡처 후 <kbd>Ctrl</kbd>+<kbd>V</kbd>로 붙여넣기 또는 여기로 끌어다 놓기 ·{' '}
              </span>
              <span className="only-touch">스크린샷 미리보기에서 "복사" → 📋 붙여넣기 ·{' '}</span>
              PNG·JPG·WebP·GIF, 여러 장 가능 · 자동으로 크기를 줄여 올립니다
            </p>
          </>
        )}
        <input
          ref={pickRef}
          type="file"
          accept="image/*"
          multiple
          hidden
          onChange={(e) => {
            void handleFiles(e.target.files);
            e.target.value = '';
          }}
        />
        <input
          ref={cameraRef}
          type="file"
          accept="image/*"
          capture="environment"
          hidden
          onChange={(e) => {
            void handleFiles(e.target.files);
            e.target.value = '';
          }}
        />
      </div>

      {images.length > 0 && (
        <ul className="shots">
          {images.map((img, i) => (
            <li key={img.id} className={`shot${openShot === img.id ? ' shot-open' : ''}`}>
              <button
                type="button"
                className="shot-thumb"
                onClick={() => (isTouch ? setOpenShot(openShot === img.id ? null : img.id) : setViewing(img))}
                aria-label={isTouch ? `${img.title} 메뉴 열기` : `${img.title} 크게 보기`}
              >
                <img src={img.url} alt={img.title} loading="lazy" />
                {i === 0 && <span className="badge badge-featured shot-cover">★ 대표</span>}
                {img.watermarked && <span className="badge shot-wm">워터마크</span>}
              </button>
              <div className="shot-meta">
                <span className="shot-title" title={img.title}>
                  {img.title}
                </span>
                <VisibilityBadge visibility={img.visibility} />
              </div>
              <div className="shot-actions" onClick={(e) => e.target === e.currentTarget && (isTouch ? setOpenShot(null) : setViewing(img))}>
                <button type="button" className="btn btn-secondary btn-sm" onClick={() => setViewing(img)}>
                  크게 보기
                </button>
                {i > 0 && (
                  <button type="button" className="btn btn-secondary btn-sm" onClick={() => makeCover(img)}>
                    ★ 대표로
                  </button>
                )}
                <button type="button" className="btn btn-secondary btn-sm" onClick={() => openCropAfter(img)} disabled={!!crop}>
                  ✂ 자르기
                </button>
                <button type="button" className="btn btn-secondary btn-sm" onClick={() => toggleWatermark(img)} disabled={wmBusy === img.id}>
                  {wmBusy === img.id ? '처리 중…' : img.watermarked ? '워터마크 빼기' : '워터마크 넣기'}
                </button>
                <button type="button" className="btn btn-secondary btn-sm" onClick={() => toggleVisibility(img)}>
                  {img.visibility === 'PUBLIC' ? '비공개로' : '공개로'}
                </button>
                <button type="button" className="btn btn-danger btn-sm" onClick={() => setDeleting(img)} aria-label={`${img.title} 삭제`}>
                  삭제
                </button>
              </div>
            </li>
          ))}
        </ul>
      )}

      {crop?.mode === 'before' && (
        <CropDialog
          src={crop.src}
          title={crop.file.name}
          mode="before"
          progress={crop.progress}
          onApply={(blob) => crop.resolve(croppedFile(blob, crop.file.name))}
          onSkip={() => crop.resolve(crop.file)}
          onCancel={() => crop.resolve(null)}
        />
      )}
      {crop?.mode === 'after' && (
        <CropDialog src={crop.src} title={crop.asset.title} mode="after" busy={cropBusy} onApply={applyCropAfter} onCancel={closeCropAfter} />
      )}
      {viewing && <Lightbox image={viewing} onClose={() => setViewing(null)} />}
      {deleting && (
        <ConfirmDialog
          title="스크린샷을 삭제할까요?"
          confirmLabel="삭제"
          danger
          busy={busy}
          onConfirm={doDelete}
          onCancel={() => setDeleting(null)}
        >
          <p>
            <b>{deleting.title}</b> 이미지를 삭제합니다. 저장된 파일도 함께 지워지며 되돌릴 수 없습니다.
          </p>
        </ConfirmDialog>
      )}
    </section>
  );
}

function Lightbox({ image, onClose }: { image: AssetDto; onClose(): void }) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);
  return (
    <div className="lightbox" role="dialog" aria-modal="true" aria-label={image.title} onClick={onClose}>
      <img src={image.url} alt={image.title} onClick={(e) => e.stopPropagation()} />
      <div className="lightbox-bar" onClick={(e) => e.stopPropagation()}>
        <span>
          {image.title}
          {image.width && image.height ? ` · ${image.width}×${image.height}` : ''}
        </span>
        <button type="button" className="btn btn-secondary btn-sm" onClick={onClose} autoFocus>
          닫기
        </button>
      </div>
    </div>
  );
}

/** 느낌표 아이콘: 앱/웹 구분 규칙 안내 (마우스 올리기·키보드 포커스·탭으로 열림) */
function ShotTypeHint() {
  const [open, setOpen] = useState(false);
  return (
    <span className={`hint${open ? ' hint-open' : ''}`} onMouseLeave={() => setOpen(false)}>
      <button
        type="button"
        className="hint-btn"
        aria-label="앱·웹 화면 구분 안내"
        aria-describedby="shots-type-hint"
        aria-expanded={open}
        onClick={() => setOpen((v) => !v)}
        onBlur={() => setOpen(false)}
        onKeyDown={(e) => e.key === 'Escape' && setOpen(false)}
      >
        !
      </button>
      <span role="tooltip" id="shots-type-hint" className="hint-tip">
        공개 화면에서 앱·웹 구분은 이미지 모양으로 자동 결정됩니다.
        <br />· 세로가 더 길면 <b>App Screens</b> (폰 틀)
        <br />· 가로가 더 길면 <b>Web Pages</b> (브라우저 틀)
        <br />웹페이지는 PC 크기(가로로 긴 화면)로 찍어 올리세요.
      </span>
    </span>
  );
}
