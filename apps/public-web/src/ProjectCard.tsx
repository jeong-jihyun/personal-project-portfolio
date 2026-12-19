import { Link } from 'react-router-dom';
import { PROJECT_STATUS_LABEL, isWebUrl, type PublicProjectSummaryDto } from '@ppp/shared';
import { adminEditUrl, period, useAdminTools, useDownloads } from './api';

/** 갤러리형 프로젝트 카드. onKeyword 가 있으면 카드 안 태그를 누를 때 같은 화면에서 거른다. */
export function ProjectCard({ p, onKeyword }: { p: PublicProjectSummaryDto; onKeyword?: (k: string) => void }) {
  const when = period(p.startDate, p.endDate);
  const { show: isAdmin } = useAdminTools();
  const dl = useDownloads()?.get(p.slug);
  return (
    <article className="pcard">
      {isAdmin && (
        <a href={adminEditUrl(p.slug)} className="pcard-edit" aria-label={`${p.title} 수정 (관리자)`} title="관리자 화면에서 수정">
          ✎ 수정
        </a>
      )}
      <Link to={`/projects/${p.slug}`} className="pcard-media" tabIndex={-1} aria-hidden="true">
        {p.coverImageUrl ? <img src={p.coverImageUrl} alt="" loading="lazy" /> : <span className="pcard-placeholder">{p.title.slice(0, 1)}</span>}
        <span className={`pcard-status status-${p.status.toLowerCase()}`}>{PROJECT_STATUS_LABEL[p.status]}</span>
      </Link>
      <div className="pcard-body">
        <h3>
          <Link to={`/projects/${p.slug}`}>{p.title}</Link>
        </h3>
        {(when || p.apkUrl || dl) && (
          <div className="pcard-meta">
            {when && <span>{when}</span>}
            {p.apkUrl && isWebUrl(p.apkUrl) && (
              <a href={p.apkUrl} target="_blank" rel="noopener noreferrer" className="pcard-apk" download title="안드로이드 앱(APK) 내려받기">
                ⬇ APK
              </a>
            )}
            {dl && (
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
