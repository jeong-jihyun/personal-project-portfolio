/**
 * ADM-02 프로젝트 목록: 검색, 상태·공개 필터, 정렬, 페이지네이션. 데스크톱은 표, 모바일은 카드.
 * 프로젝트 = GitHub 저장소. 직접 등록하지 않고, 목록을 열 때 GitHub와 동기화한다(10분에 한 번).
 */
import { useCallback, useEffect, useRef, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { PROJECT_STATUSES, PROJECT_STATUS_LABEL, type CategoryDto, type GithubSyncResult, type Paginated, type ProjectSummaryDto } from '@ppp/shared';
import { api, ApiRequestError } from '../api';
import { useToast } from '../components/Toast';
import { ErrorState, Pagination, StatusBadge } from '../components/ui';

const PAGE_SIZE = 10;
const SYNC_KEY = 'ppp.githubSyncedAt';
const SYNC_INTERVAL_MS = 10 * 60 * 1000;
/** 기본: 공개 여부 '공개'만, 사이트에서 수정한 날 최신순 */
const DEFAULT_VISIBILITY = 'PUBLIC';
const DEFAULT_SORT = 'updatedAt:desc';
const SORTS = [
  { value: 'updatedAt:desc', label: '최근 수정순' },
  { value: 'githubPushedAt:desc', label: '깃 최근 변경순' },
  { value: 'createdAt:desc', label: '최근 등록순' },
  { value: 'title:asc', label: '이름순' },
  { value: 'startDate:desc', label: '시작일 최신순' },
];

/** 앱을 새로 연 뒤(로그인·새로고침·탭 복원) 처음 들어올 때는 주소에 남은 쪽 번호를 버리고 1쪽부터 보여 준다. */
let enteredThisLoad = false;

export function ProjectsPage() {
  const [params, setParams] = useSearchParams();
  const q = params.get('q') ?? '';
  const status = params.get('status') ?? '';
  const category = params.get('category') ?? ''; // 카테고리 ID 또는 'none'
  const visibility = params.get('visibility') ?? DEFAULT_VISIBILITY; // 'ALL' = 공개·비공개 전체
  const sort = params.get('sort') ?? DEFAULT_SORT;
  const [firstEntry, setFirstEntry] = useState(() => {
    const first = !enteredThisLoad;
    enteredThisLoad = true;
    return first && params.has('page');
  });
  const page = firstEntry && params.has('page') ? 1 : Number(params.get('page') ?? 1) || 1;
  useEffect(() => {
    if (!firstEntry) return;
    const next = new URLSearchParams(params);
    next.delete('page');
    setParams(next, { replace: true });
    setFirstEntry(false);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const [query, setQuery] = useState(q);
  const [data, setData] = useState<Paginated<ProjectSummaryDto> | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busyIds, setBusyIds] = useState<Set<string>>(new Set());
  const [syncing, setSyncing] = useState(false);
  const [syncedAt, setSyncedAt] = useState<string | null>(() => {
    try {
      return sessionStorage.getItem(SYNC_KEY);
    } catch {
      return null;
    }
  });
  const toast = useToast();
  const [categories, setCategories] = useState<CategoryDto[]>([]);
  useEffect(() => {
    api<{ items: CategoryDto[] }>('/admin/categories')
      .then((r) => setCategories(r.items))
      .catch(() => setCategories([]));
  }, []);

  /** 공개 화면 노출 스위치: 켜면 공개+게시, 끄면 비공개+게시 해제 (화면을 먼저 바꾸고 실패하면 되돌림) */
  const togglePublic = async (p: ProjectSummaryDto) => {
    const on = !(p.visibility === 'PUBLIC' && p.publicationStatus === 'PUBLISHED');
    const patch = on
      ? ({ visibility: 'PUBLIC', publicationStatus: 'PUBLISHED' } as const)
      : ({ visibility: 'PRIVATE', publicationStatus: 'DRAFT' } as const);
    const setRow = (v: Partial<ProjectSummaryDto>) =>
      setData((d) => (d ? { ...d, items: d.items.map((x) => (x.id === p.id ? { ...x, ...v } : x)) } : d));
    setRow(patch);
    setBusyIds((b) => new Set(b).add(p.id));
    try {
      await api(`/admin/projects/${p.id}/publication`, { method: 'PATCH', body: JSON.stringify(patch) });
      toast(on ? `'${p.title}' 공개 화면에 보입니다.` : `'${p.title}' 공개 화면에서 숨겼습니다.`);
    } catch (e) {
      setRow({ visibility: p.visibility, publicationStatus: p.publicationStatus });
      toast(e instanceof ApiRequestError ? e.message : '바꾸지 못했습니다. 다시 시도해 주세요.');
    } finally {
      setBusyIds((b) => {
        const n = new Set(b);
        n.delete(p.id);
        return n;
      });
    }
  };

  const update = (patch: Record<string, string>) => {
    const next = new URLSearchParams(params);
    for (const [k, v] of Object.entries(patch)) {
      // 기본값은 주소에 남기지 않는다
      if (v && !(k === 'visibility' && v === DEFAULT_VISIBILITY) && !(k === 'sort' && v === DEFAULT_SORT)) next.set(k, v);
      else next.delete(k);
    }
    if (!('page' in patch)) next.delete('page');
    setParams(next, { replace: true });
  };

  const loadSeq = useRef(0);
  const load = useCallback(() => {
    const [sortKey, order] = sort.split(':');
    const search = new URLSearchParams({ page: String(page), pageSize: String(PAGE_SIZE), sort: sortKey!, order: order! });
    if (q) search.set('q', q);
    if (status) search.set('status', status);
    if (category) search.set('category', category);
    if (visibility !== 'ALL') search.set('visibility', visibility);
    setError(null);
    setData(null);
    // 응답이 없어 멈춰 보이던 문제: 15초 안에 안 오면 한 번 더 요청하고, 늦게 온 이전 응답은 버린다
    const id = ++loadSeq.current;
    const get = () => api<Paginated<ProjectSummaryDto>>(`/admin/projects?${search}`, { timeoutMs: 15_000 });
    get()
      .catch((e) => {
        if (id !== loadSeq.current) throw e;
        if (e instanceof ApiRequestError && (e.status === 0 || e.status >= 500)) return get();
        throw e;
      })
      // 0개로 오면 바로 '없습니다'를 띄우지 않고 한 번 더 확인한다 (가끔 비어 보이던 문제 방어)
      .then((d) => (d.items.length === 0 && page === 1 ? new Promise((r) => setTimeout(r, 700)).then(get) : d))
      .then((d) => id === loadSeq.current && setData(d))
      .catch((e) => {
        if (id !== loadSeq.current) return;
        setError(e instanceof ApiRequestError ? `${e.message} 다시 시도해 주세요.` : '목록을 불러오지 못했습니다.');
      });
  }, [q, status, category, visibility, sort, page]);
  useEffect(load, [load]);
  // 동기화가 끝난 뒤에는 항상 '지금' 조건으로 다시 불러온다 (예전 조건으로 덮어쓰지 않게)
  const loadRef = useRef(load);
  loadRef.current = load;

  // 주소에 남은 쪽 번호가 범위를 넘으면(예: 전체에서 5쪽을 보다가 공개만 보기) 1쪽부터 다시 보여 준다
  useEffect(() => {
    if (!data || data.items.length > 0 || page <= 1) return;
    update({ page: '' });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [data, page]);

  /** GitHub 동기화: 새 저장소는 프로젝트로 만들고, 이름·설명·주소·최근 변경일을 맞춘다 */
  const sync = useCallback(
    async (manual: boolean) => {
      setSyncing(true);
      try {
        const r = await api<GithubSyncResult>('/admin/github/sync', { method: 'POST' });
        setSyncedAt(r.syncedAt);
        try {
          sessionStorage.setItem(SYNC_KEY, r.syncedAt);
        } catch {
          /* 저장 못 해도 동작에는 지장 없음 */
        }
        if (manual || r.created || r.updated || r.errors.length) {
          toast(
            `GitHub 동기화: 저장소 ${r.total}개${r.created ? ` · 새 프로젝트 ${r.created}개` : ''}${r.updated ? ` · 변경 ${r.updated}개` : ''}${
              r.errors.length ? ` · 실패 ${r.errors.length}개` : ''
            }`,
          );
        }
        if (r.created || r.updated) loadRef.current();
      } catch (e) {
        if (manual) toast(e instanceof ApiRequestError ? e.message : 'GitHub 동기화에 실패했습니다.');
      } finally {
        setSyncing(false);
      }
    },
    [toast],
  );

  // 목록을 열 때 자동 동기화 (최근 10분 안에 했으면 건너뜀)
  useEffect(() => {
    const last = syncedAt ? Date.parse(syncedAt) : 0;
    if (Date.now() - last > SYNC_INTERVAL_MS) void sync(false);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // 검색어 입력은 잠시 멈췄을 때 반영
  useEffect(() => {
    if (query === q) return;
    const t = setTimeout(() => update({ q: query.trim() }), 300);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [query]);

  const filtered = !!(q || status || category || visibility !== DEFAULT_VISIBILITY);
  const byGit = sort.startsWith('githubPushedAt');

  return (
    <>
      <div className="page-head">
        <div>
          <div className="eyebrow">ADM-02 · MANAGEMENT</div>
          <h1>프로젝트 관리</h1>
          <p className="muted">GitHub 저장소가 곧 프로젝트입니다. 이름·설명·주소는 GitHub에서 자동으로 맞춰집니다.</p>
        </div>
        <div className="sync-box">
          <button type="button" className="btn btn-secondary" onClick={() => sync(true)} disabled={syncing}>
            {syncing ? '동기화 중…' : '↻ GitHub 동기화'}
          </button>
          <span className="caption">{syncing ? 'GitHub 저장소를 확인하고 있습니다' : syncedAt ? `마지막 동기화 ${shortDate(syncedAt)}` : '아직 동기화 안 함'}</span>
        </div>
      </div>

      <section className="panel">
        <div className="toolbar" role="search">
          <label className="sr-only" htmlFor="q">
            프로젝트 검색
          </label>
          <input id="q" className="input" placeholder="프로젝트 이름, 요약 검색" value={query} onChange={(e) => setQuery(e.target.value)} />
          <label className="sr-only" htmlFor="status">
            상태
          </label>
          <select id="status" className="input" value={status} onChange={(e) => update({ status: e.target.value })}>
            <option value="">전체 상태</option>
            {PROJECT_STATUSES.map((s) => (
              <option key={s} value={s}>
                {PROJECT_STATUS_LABEL[s]}
              </option>
            ))}
          </select>
          {categories.length > 0 && (
            <>
              <label className="sr-only" htmlFor="category">
                카테고리
              </label>
              <select id="category" className="input" value={category} onChange={(e) => update({ category: e.target.value })}>
                <option value="">전체 카테고리</option>
                {categories.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name} ({c.projectCount})
                  </option>
                ))}
                <option value="none">카테고리 없음</option>
              </select>
            </>
          )}
          <label className="sr-only" htmlFor="visibility">
            공개 여부
          </label>
          <select id="visibility" className="input" value={visibility} onChange={(e) => update({ visibility: e.target.value })}>
            <option value="ALL">공개·비공개 전체</option>
            <option value="PUBLIC">공개</option>
            <option value="PRIVATE">비공개</option>
          </select>
          <label className="sr-only" htmlFor="sort">
            정렬
          </label>
          <select id="sort" className="input" value={sort} onChange={(e) => update({ sort: e.target.value })}>
            {SORTS.map((s) => (
              <option key={s.value} value={s.value}>
                {s.label}
              </option>
            ))}
          </select>
        </div>

        {error ? (
          <ErrorState message={error} onRetry={load} />
        ) : !data || (data.items.length === 0 && page > 1) ? (
          <div className="stack" aria-busy="true">
            {[0, 1, 2, 3].map((i) => (
              <div key={i} className="skeleton" style={{ height: 56 }} />
            ))}
          </div>
        ) : data.items.length === 0 ? (
          filtered ? (
            <div className="state">
              <h3>검색 결과가 없습니다</h3>
              <p>검색어나 필터를 바꿔 보세요.</p>
              <button
                className="btn btn-secondary"
                onClick={() => {
                  setQuery('');
                  setParams({}, { replace: true });
                }}
              >
                필터 초기화
              </button>
            </div>
          ) : (
            <div className="state">
              <h3>공개 프로젝트가 없습니다</h3>
              <p>기본으로 공개 여부가 '공개'인 프로젝트만 보여 줍니다. 전체를 보거나 GitHub에서 불러오세요.</p>
              <div className="head-actions" style={{ justifyContent: 'center' }}>
                <button type="button" className="btn btn-secondary" onClick={() => update({ visibility: 'ALL' })}>
                  전체 보기
                </button>
                <button type="button" className="btn btn-primary" onClick={() => sync(true)} disabled={syncing}>
                  {syncing ? '동기화 중…' : '↻ GitHub 동기화'}
                </button>
              </div>
            </div>
          )
        ) : (
          <>
            <p className="list-count caption">
              {visibility === 'PUBLIC' ? '공개 ' : visibility === 'PRIVATE' ? '비공개 ' : '전체 '}
              <b>{data.total}</b>개{q || status ? ' (검색 결과)' : ''} · {byGit ? '깃 최근 변경순' : '최근 수정순'}
            </p>
            <table className="table ptable">
              <colgroup>
                <col />
                <col style={{ width: 92 }} />
                <col style={{ width: 116 }} />
                <col style={{ width: 156 }} />
                <col style={{ width: 72 }} />
                <col style={{ width: 128 }} />
                <col style={{ width: 60 }} />
                <col style={{ width: 92 }} />
                <col style={{ width: 56 }} />
              </colgroup>
              <thead>
                <tr>
                  <th scope="col">프로젝트</th>
                  <th scope="col">상태</th>
                  <th scope="col">공개 화면</th>
                  <th scope="col">페이지 주소</th>
                  <th scope="col">다운로드</th>
                  <th scope="col">기간</th>
                  <th scope="col" className="num">저장소</th>
                  <th scope="col">{byGit ? '깃 변경' : '수정일'}</th>
                  <th scope="col">
                    <span className="sr-only">관리</span>
                  </th>
                </tr>
              </thead>
              <tbody>
                {data.items.map((p) => (
                  <tr key={p.id}>
                    <td data-label="프로젝트" className="cell-project-td">
                      <div className="cell-project">
                      <Link to={`/projects/${p.id}`} className="row-thumb" aria-hidden="true" tabIndex={-1}>
                        {p.coverImageUrl ? <img src={p.coverImageUrl} alt="" loading="lazy" /> : <span>{p.title.slice(0, 1)}</span>}
                      </Link>
                      <div className="row-main">
                        <Link to={`/projects/${p.id}`} className="row-title" title={p.title}>
                          {p.title}
                        </Link>
                        {p.summary && (
                          <span className="row-summary" title={p.summary}>
                            {p.summary}
                          </span>
                        )}
                        {(p.categoryName || p.skills.length > 0) && (
                          <span className="row-tags">
                            {p.categoryName && <span className="rtag rtag-cat">{p.categoryName}</span>}
                            {p.skills.slice(0, 3).map((s) => (
                              <span key={s.id} className="rtag">
                                #{s.name}
                              </span>
                            ))}
                            {p.skills.length > 3 && <span className="rtag rtag-more">+{p.skills.length - 3}</span>}
                          </span>
                        )}
                      </div>
                      </div>
                    </td>
                    <td data-label="상태">
                      <StatusBadge status={p.status} />
                    </td>
                    <td data-label="공개">
                      <PublicSwitch p={p} busy={busyIds.has(p.id)} onToggle={() => togglePublic(p)} />
                    </td>
                    <td data-label="주소" className="cell-url">
                      {p.projectUrl ? (
                        <a href={p.projectUrl} target="_blank" rel="noopener noreferrer" title={p.projectUrl}>
                          {shortUrl(p.projectUrl)} ↗
                        </a>
                      ) : (
                        <Link to={`/projects/${p.id}/edit`} className="muted url-empty" title="프로젝트 URL 입력하기">
                          주소 없음 · 입력
                        </Link>
                      )}
                    </td>
                    <td data-label="다운로드" className="cell-url cell-apk">
                      {p.downloads?.length ? (
                        p.downloads.length === 1 ? (
                          <a href={p.downloads[0]!.url} download title={p.downloads[0]!.name}>
                            ⬇ {(p.downloads[0]!.name.split('.').pop() ?? '파일').toUpperCase().slice(0, 4)}
                          </a>
                        ) : (
                          <Link to={`/projects/${p.id}`} title={p.downloads.map((f) => f.name).join(', ')}>
                            ⬇ {p.downloads.length}개
                          </Link>
                        )
                      ) : p.apkUrl ? (
                        <a href={p.apkUrl} download title={p.apkUrl}>
                          ⬇ APK
                        </a>
                      ) : (
                        <span className="muted">-</span>
                      )}
                    </td>
                    <td data-label="기간" className="cell-period">
                      {shortPeriod(p.startDate, p.endDate)}
                    </td>
                    <td data-label="저장소" className="num">
                      {p.repositoryCount ? `${p.repositoryCount}개` : <span className="muted">—</span>}
                    </td>
                    {byGit ? (
                      <td data-label="깃 변경" className="cell-date" title={p.githubRepo ?? 'GitHub 연결 없음'}>
                        {p.githubPushedAt ? shortDate(p.githubPushedAt) : <span className="muted">—</span>}
                      </td>
                    ) : (
                      <td data-label="수정일" className="cell-date" title={p.githubPushedAt ? `깃 변경 ${shortDate(p.githubPushedAt)}` : undefined}>
                        {shortDate(p.updatedAt)}
                      </td>
                    )}
                    <td className="cell-actions">
                      <Link to={`/projects/${p.id}/edit`} className="btn btn-tertiary btn-sm" aria-label={`${p.title} 수정`}>
                        수정
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            <Pagination page={data.page} pageSize={data.pageSize} total={data.total} onPage={(p) => update({ page: String(p) })} />
          </>
        )}
      </section>
    </>
  );
}

/** 2026-07-01 → 2026.07 (목록용 짧은 표기) */
function ym(d: string): string {
  return d.slice(0, 7).replace('-', '.');
}
function shortPeriod(start: string | null, end: string | null) {
  if (!start && !end) return <span className="muted">기간 미정</span>;
  return (
    <>
      {start ? ym(start) : '?'} ~ {end ? ym(end) : <span className="ongoing">진행 중</span>}
    </>
  );
}
function shortDate(iso: string): string {
  const d = new Date(iso);
  const today = new Date();
  const p = (n: number) => String(n).padStart(2, '0');
  if (d.toDateString() === today.toDateString()) return `오늘 ${p(d.getHours())}:${p(d.getMinutes())}`;
  return `${d.getFullYear()}.${p(d.getMonth() + 1)}.${p(d.getDate())}`;
}

/** 공개 화면 노출 스위치. 공개·게시 중 하나만 켜진 어중간한 상태는 '일부'로 알려 준다. */
function PublicSwitch({ p, busy, onToggle }: { p: ProjectSummaryDto; busy: boolean; onToggle(): void }) {
  const on = p.visibility === 'PUBLIC' && p.publicationStatus === 'PUBLISHED';
  const partial = !on && (p.visibility === 'PUBLIC' || p.publicationStatus === 'PUBLISHED');
  return (
    <label className={`pswitch${on ? ' pswitch-on' : ''}`} title={partial ? '공개 또는 게시 중 하나만 켜져 있어 공개 화면에는 보이지 않습니다. 켜면 둘 다 켜집니다.' : undefined}>
      <input type="checkbox" role="switch" checked={on} disabled={busy} onChange={onToggle} aria-label={`${p.title} 공개 화면 노출`} />
      <span className="pswitch-track" aria-hidden="true">
        <span className="pswitch-thumb" />
      </span>
      <span className="pswitch-text">{busy ? '저장 중' : on ? '공개' : partial ? '일부' : '비공개'}</span>
    </label>
  );
}

/** https://www.example.com/path/ → example.com/path (목록용 짧은 주소) */
function shortUrl(url: string): string {
  try {
    const u = new URL(url);
    const path = u.pathname.replace(/\/+$/, '');
    return u.hostname.replace(/^www\./, '') + (path && path !== '/' ? path : '');
  } catch {
    return url;
  }
}
