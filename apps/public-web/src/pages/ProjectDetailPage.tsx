/** PUB-03 프로젝트 상세: 스크린샷, 문제/목표 → 담당 역할 → 수행 내용 → 결과, 키워드, 서비스 링크. 저장소(GitHub)는 관리자에게만 */
import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ASSET_TYPE_LABEL, PROJECT_STATUS_LABEL, REPOSITORY_PROVIDER_LABEL, isWebUrl, type PublicAssetDto } from '@ppp/shared';
import { NotFoundError, adminEditUrl, period, publicApi, useAdminRepositories, useAdminTools, useLoad, DOWNLOADS_HOME, DOWNLOAD_KIND_LABEL, fileSize, useDownloads } from '../api';
import { NotFound } from '../App';

export function ProjectDetailPage() {
  const { slug = '' } = useParams();
  const { data: p, error, loading } = useLoad(() => publicApi.project(slug), [slug]);
  const { show: isAdmin, isAdmin: loggedInAdmin } = useAdminTools();
  // GitHub 저장소 주소는 관리자 권한이 있는 사람(로그인)에게만 — 관리 스위치와 상관없이 보인다
  const repos = useAdminRepositories(slug, loggedInAdmin);
  const dl = useDownloads()?.get(slug ?? '');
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
          {p.apkUrl && isWebUrl(p.apkUrl) && (
            <a href={p.apkUrl} target="_blank" rel="noopener noreferrer" className="btn btn-secondary btn-apk" download>
              ⬇ APK 다운로드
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
        {dl && (
          <section className="downloads" id="downloads" aria-labelledby="downloads-title">
            <div className="downloads-head">
              <h2 id="downloads-title">다운로드</h2>
              <span className="caption">v{dl.releases[0]!.version}</span>
            </div>
            <ul className="downloads-list">
              {dl.releases[0]!.files.map((f) => (
                <li key={f.url}>
                  <a href={f.url} className="dl-file" download rel="noopener noreferrer">
                    <span className="dl-kind">{DOWNLOAD_KIND_LABEL[f.kind] ?? '파일'}</span>
                    <span className="dl-name" title={f.name}>{f.name}</span>
                    <span className="dl-size">{fileSize(f.size)}</span>
                  </a>
                </li>
              ))}
            </ul>
            <a className="dl-more" href={`${DOWNLOADS_HOME}?app=${encodeURIComponent(slug ?? '')}`} target="_blank" rel="noopener noreferrer">
              이전 버전·전체 다운로드 보기 ↗
            </a>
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

      {/* 사진 겹치기(모자이크): 큰 사진 1장 + 오른쪽 작은 사진 2장, 더 있으면 전체 장수 표시. 누르면 크게 넘겨 보기 */}
      {images.length > 0 && (
        <section className={`mosaic mosaic-${Math.min(images.length, 3)}`} aria-label={`스크린샷 ${images.length}장`}>
          {images.slice(0, 3).map((img, i) => (
            <button
              key={img.url}
              type="button"
              className={`mosaic-tile${i === 0 ? ' mosaic-main' : ''}`}
              onClick={() => setView(i)}
              aria-label={`${img.title} 크게 보기`}
            >
              <img src={img.url} alt={img.title} loading={i === 0 ? 'eager' : 'lazy'} />
              {i === Math.min(images.length, 3) - 1 && images.length > 1 && (
                <span className="mosaic-count" aria-hidden="true">
                  <svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" strokeWidth="2" strokeLinejoin="round">
                    <rect x="7" y="3" width="14" height="14" rx="2" />
                    <path d="M3 7v12a2 2 0 0 0 2 2h12" />
                  </svg>
                  {images.length}
                </span>
              )}
            </button>
          ))}
        </section>
      )}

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
