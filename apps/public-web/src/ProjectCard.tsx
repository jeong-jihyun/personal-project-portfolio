import { useState } from 'react';
import { Link } from 'react-router-dom';
import { PROJECT_STATUS_LABEL, type PublicProjectSummaryDto } from '@ppp/shared';
import { adminEditUrl, period, useAdminTools } from './api';

/** 갤러리형 프로젝트 카드. onKeyword 가 있으면 카드 안 태그를 누를 때 같은 화면에서 거른다. */
export function ProjectCard({ p, onKeyword }: { p: PublicProjectSummaryDto; onKeyword?: (k: string) => void }) {
  const when = period(p.startDate, p.endDate);
  const { show: isAdmin } = useAdminTools();
  const hasDownloads = (p.downloads?.length ?? 0) > 0;
  // 등록된 스크린샷 비율로 틀을 고른다: 세로(앱) 화면은 휴대폰 틀, 가로(PC) 화면은 브라우저 창 틀
  const [wide, setWide] = useState(false);
  const host = hostOf(p.projectUrl);
  return (
    <article className="pcard">
      {isAdmin && (
        <a href={adminEditUrl(p.slug)} className="pcard-edit" aria-label={`${p.title} 수정 (관리자)`} title="관리자 화면에서 수정">
          ✎ 수정
        </a>
      )}
      <Link to={`/projects/${p.slug}`} className="pcard-media" tabIndex={-1} aria-hidden="true">
        {p.coverImageUrl ? (
          <span className={wide ? 'pcard-browser' : 'pcard-phone'}>
            {wide && (
              <span className="pcard-browser-bar">
                <i />
                <i />
                <i />
                {host && <span>{host}</span>}
              </span>
            )}
            <img
              src={p.coverImageUrl}
              alt=""
              loading="lazy"
              onLoad={(e) => setWide(e.currentTarget.naturalWidth > e.currentTarget.naturalHeight)}
            />
          </span>
        ) : (
          <span className="pcard-placeholder">{p.title.slice(0, 1)}</span>
        )}
        <span className={`pcard-status status-${p.status.toLowerCase()}`}>{PROJECT_STATUS_LABEL[p.status]}</span>
      </Link>
      <div className="pcard-body">
        <h3>
          <Link to={`/projects/${p.slug}`}>{p.title}</Link>
        </h3>
        {(when || hasDownloads) && (
          <div className="pcard-meta">
            {when && <span>{when}</span>}
            {hasDownloads && (
              <Link to={`/projects/${p.slug}#downloads`} className="pcard-apk" title="내려받을 수 있는 파일이 있습니다">
                ⬇ 다운로드
              </Link>
            )}
          </div>
        )}
        {p.summary && <p className="pcard-summary">{p.summary}</p>}
        {p.skills.length > 0 && (
          <p className="kw-row">
            {p.skills.slice(0, 4).map((s) =>
              onKeyword ? (
                <button key={s} type="button" className="kw kw-sm" onClick={() => onKeyword(s)}>
                  #{s}
                </button>
              ) : (
                <Link key={s} to={`/projects?keyword=${encodeURIComponent(s)}`} className="kw kw-sm">
                  #{s}
                </Link>
              ),
            )}
          </p>
        )}
      </div>
    </article>
  );
}

function hostOf(url: string | null | undefined): string | null {
  if (!url) return null;
  try {
    return new URL(url).host;
  } catch {
    return null;
  }
}
