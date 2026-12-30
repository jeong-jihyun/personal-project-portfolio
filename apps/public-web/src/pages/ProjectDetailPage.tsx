/** PUB-03 프로젝트 상세: 스크린샷, 문제/목표 → 담당 역할 → 수행 내용 → 결과, 키워드, 서비스 링크. 저장소(GitHub)는 관리자에게만 */
import { useEffect, useState, type SyntheticEvent } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ASSET_TYPE_LABEL, PROJECT_STATUS_LABEL, REPOSITORY_PROVIDER_LABEL, isWebUrl, type PublicAssetDto } from '@ppp/shared';
import { NotFoundError, adminEditUrl, period, publicApi, useAdminRepositories, useAdminTools, useLoad, DOWNLOAD_KIND_LABEL, fileSize } from '../api';
import { NotFound } from '../App';

export function ProjectDetailPage() {
  const { slug = '' } = useParams();
  const { data: p, error, loading } = useLoad(() => publicApi.project(slug), [slug]);
  const { show: isAdmin, isAdmin: loggedInAdmin } = useAdminTools();
  // GitHub 저장소 주소는 관리자 권한이 있는 사람(로그인)에게만 — 관리 스위치와 상관없이 보인다
  const repos = useAdminRepositories(slug, loggedInAdmin);
  const [view, setView] = useState<number | null>(null);

  useEffect(() => {
    if (p) document.title = `${p.title} · 포트폴리오`;
  }, [p]);

  if (error instanceof NotFoundError) return <NotFound />;
  if (error) return <p className="pub-section first muted">프로젝트를 불러오지 못했습니다. 잠시 후 다시 시도해 주세요.</p>;
  if (loading || !p) {
    return (
      <div className="pub-section first">
        <div className="skeleton" style={{ height: 48, maxWidth: 480 }} />
        <div className="skeleton" style={{ height: 360, marginTop: 24 }} />
      </div>
    );
  }

  const images = p.assets.filter((a) => a.type === 'IMAGE');
  const links = p.assets.filter((a) => a.type !== 'IMAGE');
  const sections: [string, string | null][] = [
    ['문제 / 목표', p.problem],
    ['담당 역할', p.role],
    ['수행 내용', p.description],
    ['결과', p.outcome],
  ];

  return (
    <article className="pub-section first detail">
      <Link to="/projects" className="back">
        ← 프로젝트 목록
      </Link>
      <header className="detail-head">
        <div className="pcard-meta">
          <span>{PROJECT_STATUS_LABEL[p.status]}</span>
          {period(p.startDate, p.endDate) && <span>{period(p.startDate, p.endDate)}</span>}
        </div>
        <h1 className="page-title">{p.title}</h1>
        {p.summary && <p className="hero-lead">{p.summary}</p>}
        <div className="detail-actions">
          {isAdmin && (
            <a href={adminEditUrl(slug)} className="btn btn-secondary admin-edit" title="관리자 화면에서 이 프로젝트 관리">
              ✎ 수정
            </a>
          )}
          {p.projectUrl && isWebUrl(p.projectUrl) && (
            <a href={p.projectUrl} target="_blank" rel="noopener noreferrer" className="btn btn-primary">
              서비스 바로가기 ↗
            </a>
          )}
          {/* 관리자에게만: 대표 저장소 버튼 (대표가 없으면 첫 번째 저장소) */}
          {[repos.find((r) => r.isPrimary && isWebUrl(r.url)) ?? repos.find((r) => isWebUrl(r.url))]
            .filter((r): r is NonNullable<typeof r> => !!r)
            .map((r) => (
              <a key={r.id} href={r.url} target="_blank" rel="noopener noreferrer" className="btn btn-secondary" title="관리자에게만 보입니다">
                {REPOSITORY_PROVIDER_LABEL[r.provider]} 저장소 ↗
              </a>
            ))}
        </div>
        {p.downloads.length > 0 && (
          <section className="downloads" id="downloads" aria-labelledby="downloads-title">
            <div className="downloads-head">
              <h2 id="downloads-title">다운로드</h2>
            </div>
            <ul className="downloads-list">
              {p.downloads.map((f) => (
                <li key={f.url}>
                  <a href={f.url} className="dl-file" download rel="noopener noreferrer">
                    <span className="dl-kind">{DOWNLOAD_KIND_LABEL[f.kind] ?? '파일'}</span>
                    <span className="dl-name" title={f.name}>
                      {f.name}
                    </span>
                    <span className="dl-size">{[f.version ? `v${f.version}` : '', f.size ? fileSize(f.size) : ''].filter(Boolean).join(' · ')}</span>
                  </a>
                </li>
              ))}
            </ul>
          </section>
        )}
        {p.skills.length > 0 && (
          <p className="kw-row">
            {p.skills.map((s) => (
              <Link key={s} to={`/projects?keyword=${encodeURIComponent(s)}`} className="kw">
                #{s}
              </Link>
            ))}
          </p>
        )}
      </header>

      {/* 스크린샷: 앱(세로) 화면은 휴대폰 틀, 홈페이지(가로) 화면은 브라우저 창 틀로 나눠 작게 보여 준다. 누르면 크게 넘겨 보기 */}
      {images.length > 0 && <ShotShowcase images={images} host={hostOf(p.projectUrl)} onOpen={setView} />}

      <div className="story">
        {sections
          .filter(([, v]) => v)
          .map(([label, v]) => (
            <section key={label}>
              <h2>{label}</h2>
              <p className="prewrap">{v}</p>
            </section>
          ))}
      </div>

      {(repos.length > 0 || links.length > 0) && (
        <section className="story-links">
          <h2>{repos.length > 0 ? '저장소 · 자료' : '자료'}</h2>
          {repos.length > 0 && <p className="caption admin-only-note">저장소 주소는 관리자에게만 보입니다.</p>}
          <ul>
            {repos.map((r) => (
              <li key={r.id}>
                {isWebUrl(r.url) ? (
                  <a href={r.url} target="_blank" rel="noopener noreferrer">
                    {r.name}
                  </a>
                ) : (
                  <span>{r.name}</span>
                )}
                <span className="muted"> · {REPOSITORY_PROVIDER_LABEL[r.provider]}{r.isPrimary ? ' · 대표' : ''}</span>
                {r.deploymentUrl && (
                  <a href={r.deploymentUrl} target="_blank" rel="noopener noreferrer" className="small-link">
                    배포 ↗
                  </a>
                )}
                {r.readmeUrl && (
                  <a href={r.readmeUrl} target="_blank" rel="noopener noreferrer" className="small-link">
                    README ↗
                  </a>
                )}
              </li>
            ))}
            {links.map((a) => (
              <li key={a.url}>
                <a href={a.url} target="_blank" rel="noopener noreferrer">
                  {a.title}
                </a>
                <span className="muted"> · {ASSET_TYPE_LABEL[a.type]}</span>
              </li>
            ))}
          </ul>
        </section>
      )}

      {view !== null && <Viewer images={images} index={view} onIndex={setView} onClose={() => setView(null)} />}
    </article>
  );
}

/**
 * 스크린샷 모자이크 (스크롤 없음, 잘림 없음).
 * - 모두 세로(앱) 화면: 한 판에 휴대폰 틀을 나란히 — PC 5대, 펼친 폴더블 4대, 폰 3대까지. 남은 장수는 배지
 * - 가로(홈페이지) 화면이 있으면: 큰 칸 1 + 작은 칸 2. 가로는 브라우저 창 틀, 세로는 휴대폰 틀로 칸 안에 맞춰 넣는다
 * - 누르면 크게 넘겨 보기
 */
function ShotShowcase({ images, host, onOpen }: { images: PublicAssetDto[]; host: string | null; onOpen(i: number): void }) {
  const [measured, setMeasured] = useState<Record<string, boolean>>({});
  const isWide = (a: PublicAssetDto) => measured[a.url] ?? (a.width && a.height ? a.width > a.height : false);
  const onLoad = (a: PublicAssetDto) => (e: SyntheticEvent<HTMLImageElement>) => {
    const wide = e.currentTarget.naturalWidth > e.currentTarget.naturalHeight;
    if (measured[a.url] !== wide) setMeasured((m) => ({ ...m, [a.url]: wide }));
  };
  const frame = (a: PublicAssetDto, i: number) =>
    isWide(a) ? (
      <span className="mz-browser">
        <span className="mz-browser-bar">
          <i />
          <i />
          <i />
          {host && <span>{host}</span>}
        </span>
        <img src={a.url} alt={a.title} loading={i < 3 ? 'eager' : 'lazy'} onLoad={onLoad(a)} />
      </span>
    ) : (
      <span className="mz-phone">
        <img src={a.url} alt={a.title} loading={i < 5 ? 'eager' : 'lazy'} onLoad={onLoad(a)} />
      </span>
    );
  const badge = (
    <span className="mosaic-count" aria-hidden="true">
      <svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" strokeWidth="2" strokeLinejoin="round">
        <rect x="7" y="3" width="14" height="14" rx="2" />
        <path d="M3 7v12a2 2 0 0 0 2 2h12" />
      </svg>
      {images.length}
    </span>
  );

  if (!images.some(isWide)) {
    return (
      <section className="mosaic-app" aria-label={`앱 화면 ${images.length}장`}>
        {images.slice(0, 5).map((a, i) => (
          <button key={a.url} type="button" className="mz-app-item" onClick={() => onOpen(i)} aria-label={`${a.title} 크게 보기`}>
            {frame(a, i)}
          </button>
        ))}
        {images.length > 1 && badge}
      </section>
    );
  }

  // 홈페이지(가로) 화면을 큰 칸에 먼저
  const order = [...images.keys()].sort((x, y) => Number(isWide(images[y]!)) - Number(isWide(images[x]!)) || x - y);
  const shown = order.slice(0, 3);
  return (
    <section className={`mosaic mosaic-${shown.length}`} aria-label={`스크린샷 ${images.length}장`}>
      {shown.map((i, k) => (
        <button
          key={images[i]!.url}
          type="button"
          className={`mosaic-tile${k === 0 ? ' mosaic-main' : ''}`}
          onClick={() => onOpen(i)}
          aria-label={`${images[i]!.title} 크게 보기`}
        >
          {frame(images[i]!, i)}
          {k === shown.length - 1 && images.length > 1 && badge}
        </button>
      ))}
    </section>
  );
}

function hostOf(url: string | null): string | null {
  if (!url) return null;
  try {
    return new URL(url).host;
  } catch {
    return null;
  }
}

function Viewer({ images, index, onIndex, onClose }: { images: PublicAssetDto[]; index: number; onIndex(i: number): void; onClose(): void }) {
  const img = images[index]!;
  const prev = () => onIndex((index - 1 + images.length) % images.length);
  const next = () => onIndex((index + 1) % images.length);
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
      if (e.key === 'ArrowLeft') prev();
      if (e.key === 'ArrowRight') next();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });
  return (
    <div className="viewer" role="dialog" aria-modal="true" aria-label={img.title} onClick={onClose}>
      <img src={img.url} alt={img.title} onClick={(e) => e.stopPropagation()} />
      <div className="viewer-bar" onClick={(e) => e.stopPropagation()}>
        {images.length > 1 && (
          <button type="button" className="btn btn-secondary btn-sm" onClick={prev} aria-label="이전 이미지">
            ‹
          </button>
        )}
        <span>
          {img.title} · {index + 1}/{images.length}
        </span>
        {images.length > 1 && (
          <button type="button" className="btn btn-secondary btn-sm" onClick={next} aria-label="다음 이미지">
            ›
          </button>
        )}
        <button type="button" className="btn btn-secondary btn-sm" onClick={onClose} autoFocus>
          닫기
        </button>
      </div>
    </div>
  );
}
