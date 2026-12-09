/**
 * 스크린샷 자르기 대화상자 (cropper.js). 비율은 선택 상자로 고른다(기본: 자유).
 * - 올리기 전: '자르기 적용' / '원본 그대로 올리기' / '이 사진 빼기'
 * - 올린 뒤: '자르기 적용' / '취소'
 * PC는 마우스로 테두리를 끌고, 폰은 손가락으로 끌거나 두 손가락으로 확대한다.
 */
import { useEffect, useRef, useState } from "react";
import Cropper from "cropperjs";
import "cropperjs/dist/cropper.css";

/** 자르기 비율 (값 NaN = 자유) */
const RATIOS: { label: string; value: number }[] = [
  { label: "자유 비율", value: NaN },
  { label: "16:10 (카드)", value: 16 / 10 },
  { label: "16:9 (와이드)", value: 16 / 9 },
  { label: "4:3", value: 4 / 3 },
  { label: "3:2", value: 3 / 2 },
  { label: "1:1 (정사각형)", value: 1 },
  { label: "3:4 (세로)", value: 3 / 4 },
  { label: "9:16 (폰 화면)", value: 9 / 16 },
];

export interface CropDialogProps {
  /** 이미지 주소 (blob: URL 또는 같은 출처 주소) */
  src: string;
  title: string;
  /** 'before' = 올리기 전(원본 그대로 올리기 가능), 'after' = 이미 올린 이미지 */
  mode: "before" | "after";
  /** 여러 장일 때 "2 / 3" */
  progress?: string;
  busy?: boolean;
  onApply(blob: Blob): void;
  onSkip?(): void;
  onCancel(): void;
}

export function CropDialog({
  src,
  title,
  mode,
  progress,
  busy,
  onApply,
  onSkip,
  onCancel,
}: CropDialogProps) {
  const imgRef = useRef<HTMLImageElement>(null);
  const cropperRef = useRef<Cropper | null>(null);
  const [ready, setReady] = useState(false);
  const [size, setSize] = useState<{ w: number; h: number } | null>(null);
  const [ratio, setRatio] = useState(0); // RATIOS 의 순번

  const changeRatio = (i: number) => {
    setRatio(i);
    cropperRef.current?.setAspectRatio(RATIOS[i]!.value);
  };

  useEffect(() => {
    const img = imgRef.current;
    if (!img) return;
    setReady(false);
    let cropper: Cropper | null = null;
    let cancelled = false;
    // 대화상자가 자리를 잡은 뒤(다음 화면 그리기 이후)에 크기를 재서 만든다 — 폰에서 열리는 애니메이션 중에 재면 사진이 칸 밖으로 넘친다
    const start = () => {
      if (cancelled) return;
      cropper = new Cropper(img, {
        viewMode: 1, // 자르는 상자가 사진 밖으로 나가지 않게
        autoCropArea: 0.9, // 처음엔 사진 대부분을 선택 (모서리 손잡이가 가장자리에 숨지 않게)
        responsive: true,
        background: false,
        zoomOnWheel: true,
        toggleDragModeOnDblclick: true,
        ready: () => {
          setReady(true);
          // 폰에서 처음 잰 칸 크기가 실제와 다를 수 있어, 자리 잡은 뒤 한 번 더 맞춘다 (cropper는 창 크기 변경 때 다시 잰다)
          requestAnimationFrame(() =>
            window.dispatchEvent(new Event("resize")),
          );
        },
        crop: (e) =>
          setSize({
            w: Math.round(e.detail.width),
            h: Math.round(e.detail.height),
          }),
      });
      cropperRef.current = cropper;
    };
    const stage = img.parentElement;
    const ro = stage
      ? new ResizeObserver(
          () => cropperRef.current && window.dispatchEvent(new Event("resize")),
        )
      : null;
    if (stage) ro!.observe(stage);
    let raf = requestAnimationFrame(
      () => (raf = requestAnimationFrame(() => setTimeout(start, 120))),
    );
    return () => {
      cancelled = true;
      ro?.disconnect();
      cancelAnimationFrame(raf);
      cropper?.destroy();
      cropperRef.current = null;
    };
  }, [src]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape" && !busy) onCancel();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [busy, onCancel]);

  const apply = () => {
    const canvas = cropperRef.current?.getCroppedCanvas({
      imageSmoothingEnabled: true,
      imageSmoothingQuality: "high",
      maxWidth: 4096,
      maxHeight: 4096,
    });
    if (!canvas) return;
    canvas.toBlob((blob) => blob && onApply(blob), "image/png");
  };

  return (
    <div
      className="dialog-backdrop crop-backdrop"
      onMouseDown={(e) => e.target === e.currentTarget && !busy && onCancel()}
    >
      <div
        className="dialog crop-dialog"
        role="dialog"
        aria-modal="true"
        aria-labelledby="crop-title"
      >
        <div className="dialog-head">
          <h2 id="crop-title">
            ✂ 사진 자르기{" "}
            {progress && <span className="caption">({progress})</span>}
          </h2>
          <span className="caption crop-name" title={title}>
            {title}
          </span>
        </div>

        <div className="crop-stage">
          <img ref={imgRef} src={src} alt="자를 사진" />
        </div>

        <div className="crop-tools">
          <label className="sr-only" htmlFor="crop-ratio">
            자르기 비율
          </label>
          <select
            id="crop-ratio"
            className="input crop-ratio"
            value={ratio}
            onChange={(e) => changeRatio(Number(e.target.value))}
            disabled={!ready || busy}
          >
            {RATIOS.map((r, i) => (
              <option key={r.label} value={i}>
                {r.label}
              </option>
            ))}
          </select>
          <button
            type="button"
            className="btn btn-secondary btn-sm"
            onClick={() => cropperRef.current?.rotate(-90)}
            disabled={!ready || busy}
            aria-label="왼쪽으로 돌리기"
          >
            ⟲ 회전
          </button>
          <button
            type="button"
            className="btn btn-secondary btn-sm"
            onClick={() => cropperRef.current?.rotate(90)}
            disabled={!ready || busy}
            aria-label="오른쪽으로 돌리기"
          >
            ⟳ 회전
          </button>
          <button
            type="button"
            className="btn btn-secondary btn-sm"
            onClick={() => {
              cropperRef.current?.reset();
              changeRatio(0);
            }}
            disabled={!ready || busy}
          >
            처음대로
          </button>
          {size && (
            <span className="caption crop-size">
              {size.w} × {size.h}px
            </span>
          )}
        </div>
        <p className="help crop-help">
          테두리나 모서리를 끌어 남길 부분을 고르세요. 사진을 끌면 위치가, 휠·두
          손가락으로 크기가 바뀝니다.
        </p>

        <div className="dialog-actions crop-actions">
          {mode === "before" ? (
            <>
              <button
                type="button"
                className="btn btn-tertiary"
                onClick={onCancel}
                disabled={busy}
              >
                이 사진 빼기
              </button>
              <button
                type="button"
                className="btn btn-secondary"
                onClick={onSkip}
                disabled={busy}
              >
                원본 그대로 올리기
              </button>
            </>
          ) : (
            <button
              type="button"
              className="btn btn-secondary"
              onClick={onCancel}
              disabled={busy}
            >
              취소
            </button>
          )}
          <button
            type="button"
            className="btn btn-primary"
            onClick={apply}
            disabled={!ready || busy}
          >
            {busy
              ? "저장 중…"
              : mode === "before"
                ? "자르고 올리기"
                : "자르기 적용"}
          </button>
        </div>
      </div>
    </div>
  );
}
