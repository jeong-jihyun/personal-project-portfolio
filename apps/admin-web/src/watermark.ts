/**
 * 워터마크 합성 (브라우저 canvas): 사진 오른쪽 아래에 PORTFOLIO·STUDIO 로고를 반투명 흰 바탕과 함께 넣는다.
 * 원본은 서버에 따로 보관되므로 언제든 뺄 수 있다.
 */
function load(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error('이미지를 열 수 없습니다.'));
    img.src = src;
  });
}

export async function addLogoWatermark(source: Blob): Promise<Blob> {
  const srcUrl = URL.createObjectURL(source);
  try {
    const [photo, logo] = await Promise.all([load(srcUrl), load(`${import.meta.env.BASE_URL}logo.webp`)]);
    const w = photo.naturalWidth;
    const h = photo.naturalHeight;
    const canvas = document.createElement('canvas');
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext('2d')!;
    ctx.drawImage(photo, 0, 0);

    // 로고 크기: 사진 폭의 26% (너무 작거나 크지 않게)
    const lw = Math.round(Math.min(Math.max(w * 0.26, 110), 640, w * 0.6));
    const lh = Math.round((lw * logo.naturalHeight) / logo.naturalWidth);
    const pad = Math.round(lh * 0.45);
    const margin = Math.round(Math.max(Math.min(w, h) * 0.03, 8));
    const bw = lw + pad * 2;
    const bh = lh + pad * 2;
    const x = w - bw - margin;
    const y = h - bh - margin;

    // 어두운 사진에서도 보이게 반투명 흰 바탕
    ctx.globalAlpha = 0.72;
    ctx.fillStyle = '#ffffff';
    const r = Math.round(bh * 0.28);
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + bw, y, x + bw, y + bh, r);
    ctx.arcTo(x + bw, y + bh, x, y + bh, r);
    ctx.arcTo(x, y + bh, x, y, r);
    ctx.arcTo(x, y, x + bw, y, r);
    ctx.closePath();
    ctx.fill();

    ctx.globalAlpha = 0.92;
    ctx.drawImage(logo, x + pad, y + pad, lw, lh);
    ctx.globalAlpha = 1;

    return await new Promise<Blob>((resolve, reject) => canvas.toBlob((b) => (b ? resolve(b) : reject(new Error('워터마크를 만들지 못했습니다.'))), 'image/png'));
  } finally {
    URL.revokeObjectURL(srcUrl);
  }
}
