/** 공개 API 조회 (로그인 불필요) */
import type {
  PublicCareerDto,
  PublicProfileDto,
  PublicProjectDetailDto,
  PublicProjectSummaryDto,
  PublicSkillGroupDto,
  RepositoryProvider,
} from '@ppp/shared';

export class NotFoundError extends Error {}

/** 관리자가 방금 고친 내용이 있으면(ppp_v 쿠키) 그 값을 붙여 CDN의 옛 응답을 건너뛴다. */
function dataVersion(): string | null {
  const m = typeof document === 'undefined' ? null : document.cookie.match(/(?:^|;\s*)ppp_v=([a-z0-9]+)/);
  return m ? m[1] : null;
}

async function get<T>(path: string): Promise<T> {
  const v = dataVersion();
  const url = `/api/v1/public${path}${v ? `${path.includes('?') ? '&' : '?'}v=${v}` : ''}`;
  const res = await fetch(url);
  if (res.status === 404) throw new NotFoundError();
  if (!res.ok) throw new Error(`요청 실패 (${res.status})`);
  return res.json() as Promise<T>;
}

export const publicApi = {
  profile: () => get<PublicProfileDto>('/profile').catch((e) => (e instanceof NotFoundError ? null : Promise.reject(e))),
  projects: (keyword?: string) =>
    get<{ items: PublicProjectSummaryDto[] }>(`/projects${keyword ? `?keyword=${encodeURIComponent(keyword)}` : ''}`).then((r) => r.items),
  project: (slug: string) => get<PublicProjectDetailDto>(`/projects/${encodeURIComponent(slug)}`),
  careers: () => get<{ items: PublicCareerDto[]; markdown: string | null }>('/careers'),
  skills: () => get<{ items: PublicSkillGroupDto[] }>('/skills').then((r) => r.items),
  categories: () => get<{ items: { name: string; count: number }[] }>('/categories').then((r) => r.items),
};

/** 화면용 간단 데이터 로더 */
import { useEffect, useState } from 'react';
export function useLoad<T>(load: () => Promise<T>, deps: unknown[]): { data: T | undefined; error: unknown; loading: boolean } {
  const [state, setState] = useState<{ data: T | undefined; error: unknown; loading: boolean }>({ data: undefined, error: null, loading: true });
  useEffect(() => {
    let alive = true;
    setState((s) => ({ ...s, loading: true, error: null }));
    load()
      .then((data) => alive && setState({ data, error: null, loading: false }))
      .catch((error) => alive && setState({ data: undefined, error, loading: false }));
    return () => {
      alive = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps);
  return state;
}

export function period(start: string | null, end: string | null): string {
  const f = (d: string) => d.slice(0, 7).replace('-', '.');
  if (!start && !end) return '';
  return `${start ? f(start) : ''} — ${end ? f(end) : '진행 중'}`;
}

/** 관리자로 로그인한 상태인지 (한 번만 묻고 기억). 로그인 쿠키는 /api 경로라 공개 화면에서도 확인할 수 있다. */
let adminCheck: Promise<boolean> | null = null;
export function useIsAdmin(): boolean {
  const [admin, setAdmin] = useState(false);
  useEffect(() => {
    adminCheck ??= fetch('/api/v1/auth/session/status', { credentials: 'same-origin' })
      .then((r) => (r.ok ? r.json() : { loggedIn: false }))
      .then((d: { loggedIn?: boolean }) => !!d.loggedIn)
      .catch(() => false);
    let alive = true;
    void adminCheck.then((v) => alive && setAdmin(v));
    return () => {
      alive = false;
    };
  }, []);
  return admin;
}

/** 관리 기능(수정 버튼) 켜기/끄기 — 관리자가 화면 아래 스위치로 고르고, 이 브라우저에 기억한다 (기본: 켜짐) */
const TOOLS_KEY = 'ppp.adminTools';
const toolsListeners = new Set<(on: boolean) => void>();
function readTools(): boolean {
  try {
    return localStorage.getItem(TOOLS_KEY) !== 'off';
  } catch {
    return true;
  }
}
export function setAdminTools(on: boolean) {
  try {
    localStorage.setItem(TOOLS_KEY, on ? 'on' : 'off');
  } catch {
    /* 저장 못 해도 이번 화면에서는 동작 */
  }
  toolsListeners.forEach((f) => f(on));
}
/** isAdmin: 관리자 로그인 여부, on: 관리 기능 켜짐, show: 수정 버튼을 보여 줄지 */
export function useAdminTools(): { isAdmin: boolean; on: boolean; show: boolean; toggle(): void } {
  const isAdmin = useIsAdmin();
  const [on, setOn] = useState(readTools);
  useEffect(() => {
    toolsListeners.add(setOn);
    return () => {
      toolsListeners.delete(setOn);
    };
  }, []);
  return { isAdmin, on, show: isAdmin && on, toggle: () => setAdminTools(!on) };
}

/** 관리자 프로젝트 상세 화면 주소 (공개 화면 → 관리자 화면) */
export const adminEditUrl = (slug: string) => `/admin/projects/by-slug/${encodeURIComponent(slug)}`;

/** 관리자 전용: 이 프로젝트의 저장소(GitHub) 목록. 공개 API에는 저장소 주소가 없고, 관리자로 로그인했을 때만 관리자 API로 불러온다 */
export interface AdminRepository {
  id: string;
  provider: RepositoryProvider;
  name: string;
  url: string;
  readmeUrl: string | null;
  deploymentUrl: string | null;
  isPrimary: boolean;
}
export function useAdminRepositories(slug: string | undefined, isAdmin: boolean): AdminRepository[] {
  const [items, setItems] = useState<AdminRepository[]>([]);
  useEffect(() => {
    setItems([]);
    if (!isAdmin || !slug) return;
    let alive = true;
    const opts: RequestInit = { credentials: 'same-origin', cache: 'no-store' };
    fetch(`/api/v1/admin/projects/by-slug/${encodeURIComponent(slug)}`, opts)
      .then((r) => (r.ok ? (r.json() as Promise<{ id: string }>) : Promise.reject(new Error(`by-slug ${r.status}`))))
      .then(({ id }) => fetch(`/api/v1/admin/projects/${id}`, opts))
      .then((r) => (r.ok ? r.json() : Promise.reject(new Error(`project ${r.status}`))))
      .then((d: { repositories?: AdminRepository[]; githubRepo?: string | null; projectUrl?: string | null }) => {
        const list: AdminRepository[] = [...(d.repositories ?? [])];
        const has = (url: string) => list.some((r) => r.url.replace(/\/+$/, '').toLowerCase() === url.replace(/\/+$/, '').toLowerCase());
        // 저장소 목록이 비어 있어도 GitHub 연결(owner/repo)이 있으면 그 주소로 보여 준다
        if (d.githubRepo) {
          const url = `https://github.com/${d.githubRepo}`;
          if (!has(url)) list.push({ id: 'github-link', provider: 'GITHUB', name: d.githubRepo, url, readmeUrl: null, deploymentUrl: null, isPrimary: !list.some((r) => r.isPrimary) });
        }
        if (alive) setItems(list);
      })
      .catch((e) => {
        console.warn('[관리자 저장소] 불러오지 못했습니다', e);
      });
    return () => {
      alive = false;
    };
  }, [slug, isAdmin]);
  return items;
}
