/** 관리자 레이아웃: 데스크톱 좌측 사이드바, 모바일 하단 탐색 (UI 설계서 §1, §5). */
import { useEffect, useRef, useState } from 'react';
import { NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../auth';
import { useToast } from './Toast';

/** 현재 완료된 개발 단계. 이 값보다 큰 단계의 메뉴는 '준비 중'으로 표시한다. */
export const CURRENT_STEP = 10;

export interface NavItem {
  path: string;
  label: string;
  icon: string;
  screen: string;
  /** 이 메뉴가 실제로 동작하게 되는 단계 */
  step: number;
  description: string;
  mobile?: boolean;
}

export const NAV_ITEMS: NavItem[] = [
  { path: '/', label: '대시보드', icon: '▦', screen: 'ADM-01', step: 5, description: '프로젝트 현황과 최근 활동', mobile: true },
  { path: '/projects', label: '프로젝트 관리', icon: '▤', screen: 'ADM-02~04', step: 6, description: '프로젝트 목록·검색·등록·수정·삭제, 상태와 기간·역할·성과 관리', mobile: true },
  { path: '/categories', label: '카테고리', icon: '▥', screen: 'ADM-09', step: 10, description: '프로젝트 카테고리 등록·이름 변경·순서·삭제, 구글 시트 분류 불러오기' },
  { path: '/downloads', label: '다운로드 파일', icon: '⇩', screen: 'ADM-10', step: 10, description: '실행파일·APK·iOS·크롬 확장 zip 등록·삭제 (GitHub app-downloads 릴리스)' },
  { path: '/repositories', label: 'Git 저장소', icon: '⌘', screen: 'ADM-05', step: 7, description: '프로젝트별 여러 저장소 등록, 브랜치·README·배포 URL, 대표 저장소와 공개 여부', mobile: true },
  { path: '/careers', label: '경력 및 키워드', icon: '▣', screen: 'ADM-06', step: 8, description: '경력(회사·직무·기간), 키워드 정리(이름 변경·병합·삭제), 산출물 링크' },
  { path: '/portfolio', label: '포트폴리오 설정', icon: '◎', screen: 'ADM-07', step: 9, description: '프로필, 대표 프로젝트, 노출 순서, 게시/비게시와 공개 화면 미리보기', mobile: true },
  { path: '/settings', label: '설정', icon: '⚙', screen: 'ADM-08', step: 10, description: '계정, 공개 URL, 기본 메타 정보' },
];

/** 하단바는 폭이 좁아 짧은 이름으로 (8개 모두 표시) */
const MOBILE_LABEL: Record<string, string> = {
  '/projects': '프로젝트',
  '/downloads': '다운로드',
  '/repositories': '저장소',
  '/careers': '경력',
  '/portfolio': '공개설정',
};

export function Layout() {
  const { user, logout } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();
  const location = useLocation();
  const barRef = useRef<HTMLElement>(null);
  const [edge, setEdge] = useState({ left: false, right: true });

  // 하단바: 옆으로 넘기기 — 양 끝에 더 있으면 흐리게 표시, 지금 메뉴는 보이는 곳으로
  const updateEdge = () => {
    const el = barRef.current;
    if (!el) return;
    setEdge({ left: el.scrollLeft > 4, right: el.scrollLeft + el.clientWidth < el.scrollWidth - 4 });
  };
  useEffect(() => {
    const el = barRef.current;
    el?.querySelector<HTMLElement>('a.active')?.scrollIntoView({ inline: 'center', block: 'nearest' });
    updateEdge();
    window.addEventListener('resize', updateEdge);
    return () => window.removeEventListener('resize', updateEdge);
  }, [location.pathname]);

  const onLogout = async () => {
    await logout();
    toast('로그아웃되었습니다.');
    navigate('/login', { replace: true });
  };

  return (
    <div className="app">
      <a className="skip-link" href="#main">
        본문으로 건너뛰기
      </a>
      <header className="topbar">
        <NavLink to="/" className="brand" aria-label="Portfolio Studio 대시보드">
          <img src={`${import.meta.env.BASE_URL}logo.webp`} alt="Portfolio Studio" width={220} height={22} />
        </NavLink>
        <div className="topbar-right">
          <a className="btn btn-secondary btn-sm" href="/portfolio/" target="_blank" rel="noopener">
            공개 화면 ↗
          </a>
          <span className="user-name" title={user?.email}>
            {user?.displayName}
          </span>
          <button className="btn btn-tertiary btn-sm" onClick={onLogout}>
            로그아웃
          </button>
        </div>
      </header>
      <div className="layout">
        <nav className="sidebar" aria-label="관리자 메뉴">
          <small>WORKSPACE</small>
          {NAV_ITEMS.slice(0, 7).map((n) => (
            <SideLink key={n.path} item={n} />
          ))}
          <small>SETTINGS</small>
          <SideLink item={NAV_ITEMS[7]!} />
        </nav>
        <main id="main" className="main" tabIndex={-1}>
          <div className="wrap">
            <Outlet />
          </div>
        </main>
      </div>
      <nav
        ref={barRef}
        className={`mobilebar${edge.left ? ' more-left' : ''}${edge.right ? ' more-right' : ''}`}
        aria-label="모바일 메뉴"
        onScroll={updateEdge}
      >
        {NAV_ITEMS.map((n) => (
          <NavLink key={n.path} to={n.path} end={n.path === '/'} title={n.label}>
            <span aria-hidden="true">{n.icon}</span>
            <span className="mobilebar-label">{MOBILE_LABEL[n.path] ?? n.label}</span>
          </NavLink>
        ))}
      </nav>
    </div>
  );
}

function SideLink({ item }: { item: NavItem }) {
  return (
    <NavLink to={item.path} end={item.path === '/'} className="nav">
      <span aria-hidden="true" className="nav-icon">
        {item.icon}
      </span>
      <span>{item.label}</span>
      {item.step > CURRENT_STEP && <span className="nav-soon">{item.step}단계</span>}
    </NavLink>
  );
}
