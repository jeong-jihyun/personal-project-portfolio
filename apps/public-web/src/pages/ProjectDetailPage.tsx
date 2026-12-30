/** PUB-03 프로젝트 상세: 스크린샷, 문제/목표 → 담당 역할 → 수행 내용 → 결과, 키워드, 서비스 링크. 저장소(GitHub)는 관리자에게만 */
import { useEffect, useState, type SyntheticEvent } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ASSET_TYPE_LABEL, PROJECT_STATUS_LABEL, REPOSITORY_PROVIDER_LABEL, isWebUrl, type PublicAssetDto } from '@ppp/shared';
import { NotFoundError, adminEditUrl, period, publicApi, useAdminRepositories, useAdminTools, useLoad, DOWNLOAD_KIND_LABEL, fileSize } from '../api';
import { NotFound } from '../App';
import { ProjectCard } from '../ProjectCard';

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

      <SiblingProjects slug={p.slug} />

      {view !== null && <Viewer images={images} index={view} onIndex={setView} onClose={() => setView(null)} />}
    </article>
  );
}

/** 맨 아래 이전·다음 프로젝트 카드: 메인 화면 목록 순서(최근 수정순) 기준 */
function SiblingProjects({ slug }: { slug: string }) {
  const { data } = useLoad(() => publicApi.projects(), []);
  const list = data ?? [];
  const i = list.findIndex((x) => x.slug === slug);
  if (i < 0) return null;
  const prev = list[i - 1];
  const next = list[i + 1];
  if (!prev && !next) return null;
  return (
    <nav className="siblings" aria-label="이전·다음 프로젝트">
      {prev ? (
        <div className="sibling">
          <p className="sibling-label">← 이전 프로젝트</p>
          <ProjectCard p={prev} />
        </div>
      ) : (
        <div className="sibling sibling-empty" aria-hidden="true" />
      )}
      {next ? (
        <div className="sibling">
          <p className="sibling-label sibling-label-next">다음 프로젝트 →</p>
          <ProjectCard p={next} />
        </div>
      ) : (
        <div className="sibling sibling-empty" aria-hidden="true" />
      )}
    </nav>
  );
}

/** 가로 화면(PC 홈페이지)인지: 등록된 크기가 있으면 그것으로, 없으면 불러온 뒤 실제 크기로 판단 */
function ShotShowcase({ images, host, onOpen }: { images: PublicAssetDto[]; host: string | null; onOpen(i: number): void }) {
  const [measured, setMeasured] = useState<Record<string, boolean>>({});
  const isWide = (a: PublicAssetDto) => measured[a.url] ?? (a.width && a.height ? a.width > a.height : false);
  const indexed = images.map((a, i) => ({ a, i }));
  const app = indexed.filter(({ a }) => !isWide(a));
  const web = indexed.filter(({ a }) => isWide(a));
  const onLoad = (a: PublicAssetDto) => (e: SyntheticEvent<HTMLImageElement>) => {
    const wide = e.currentTarget.naturalWidth > e.currentTarget.naturalHeight;
    if (measured[a.url] !== wide) setMeasured((m) => ({ ...m, [a.url]: wide }));
  };
  const group = (kind: 'app' | 'web', list: typeof indexed) =>
    list.length > 0 && (
      <div className="show-group">
        <h2 className="show-label">
          {kind === 'app' ? 'App Screens' : 'Web Pages'} <span>{list.length}</span>
        </h2>
        <div className={`show-row show-row-${kind}`}>
          {list.map(({ a, i }) => (
            <button key={a.url} type="button" className="show-item" onClick={() => onOpen(i)} aria-label={`${a.title} 크게 보기`}>
              {kind === 'app' ? (
                <span className="show-phone">
                  <img src={a.url} alt={a.title} loading={i < 3 ? 'eager' : 'lazy'} onLoad={onLoad(a)} />
                </span>
              ) : (
                <span className="show-browser">
                  <span className="show-browser-bar">
                    <i />
                    <i />
                    <i />
                    {host && <span>{host}</span>}
                  </span>
                  <img src={a.url} alt={a.title} loading={i < 3 ? 'eager' : 'lazy'} onLoad={onLoad(a)} />
                </span>
              )}
              <span className="show-caption">{a.title}</span>
            </button>
          ))}
        </div>
      </div>
    );
  return (
    <section className="showcase" aria-label={`스크린샷 ${images.length}장`}>
      {group('app', app)}
      {group('web', web)}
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
