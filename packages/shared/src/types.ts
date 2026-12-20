/** API 응답 DTO 타입. Admin DTO와 Public DTO를 분리해 비공개 필드가 공개 응답에 섞이지 않게 한다. */
import type {
  ActivityAction,
  AssetType,
  EntityType,
  ProjectStatus,
  PublicationStatus,
  RepositoryProvider,
  SkillCategory,
  Visibility,
} from './enums.js';

/** 오류 응답 표준 구조 (API 설계서 §2). */
export interface ApiError {
  code: string;
  message: string;
  details?: unknown;
  traceId: string;
}

export interface Paginated<T> {
  items: T[];
  page: number;
  pageSize: number;
  total: number;
}

export interface UserDto {
  id: string;
  email: string;
  displayName: string;
}

export interface SkillDto {
  id: string;
  name: string;
  category: SkillCategory;
  proficiencyLabel: string | null;
  displayOrder: number;
  projectCount?: number;
}

/** 프로젝트 카테고리 (관리자 등록, 공개 화면 선택 상자) */
export interface CategoryDto {
  id: string;
  name: string;
  displayOrder: number;
  projectCount: number;
}

/** 시트 분류 불러오기 결과 */
export interface CategoryImportResult {
  /** 새로 만든 카테고리 수 */
  createdCategories: number;
  /** 카테고리를 지정한 프로젝트 수 */
  assignedProjects: number;
  /** 시트에서 찾지 못한 GitHub 프로젝트 수 */
  unmatchedProjects: number;
}

/** 프로젝트에 연결한 다운로드 파일 (실행파일·APK·iOS·크롬 확장 zip 등) */
export interface DownloadFileRef {
  name: string;
  /** android | ios | windows | mac | linux | chrome | zip | file */
  kind: string;
  size: number;
  url: string;
  version?: string | null;
}

export interface RepositoryDto {
  id: string;
  projectId: string;
  provider: RepositoryProvider;
  name: string;
  url: string;
  cloneUrl: string | null;
  defaultBranch: string | null;
  developmentBranch: string | null;
  visibility: Visibility;
  readmeUrl: string | null;
  deploymentUrl: string | null;
  isPrimary: boolean;
  displayOrder: number;
  createdAt: string;
  updatedAt: string;
}

/** 저장소 전체 목록(ADM-05)용: 소속 프로젝트명 포함. */
export interface RepositoryWithProjectDto extends RepositoryDto {
  projectTitle: string;
}

export interface AssetDto {
  id: string;
  projectId: string;
  type: AssetType;
  title: string;
  url: string;
  /** 업로드한 이미지면 true */
  uploaded: boolean;
  /** 워터마크를 넣은 상태 (원본은 따로 보관) */
  watermarked: boolean;
  width: number | null;
  height: number | null;
  visibility: Visibility;
  displayOrder: number;
  createdAt: string;
}

export interface ProjectSummaryDto {
  id: string;
  title: string;
  slug: string;
  summary: string | null;
  /** 서비스·데모 주소 */
  projectUrl: string | null;
  /** 안드로이드 APK 다운로드 주소 */
  apkUrl: string | null;
  /** 연결한 다운로드 파일 */
  downloads: DownloadFileRef[];
  /** 대표 스크린샷 (첫 번째 이미지) */
  coverImageUrl: string | null;
  status: ProjectStatus;
  visibility: Visibility;
  publicationStatus: PublicationStatus;
  isFeatured: boolean;
  startDate: string | null;
  endDate: string | null;
  sortOrder: number;
  repositoryCount: number;
  skills: Pick<SkillDto, 'id' | 'name'>[];
  /** 카테고리 (없으면 null) */
  categoryId: string | null;
  categoryName: string | null;
  /** 연결된 GitHub 저장소(owner/repo). 있으면 제목·요약·URL·시작일은 GitHub 값으로 고정 */
  githubRepo: string | null;
  /** GitHub 마지막 push 시각 */
  githubPushedAt: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface ProjectDetailDto extends ProjectSummaryDto {
  problem: string | null;
  description: string | null;
  role: string | null;
  outcome: string | null;
  repositories: RepositoryDto[];
  assets: AssetDto[];
}

export interface CareerDto {
  id: string;
  company: string;
  position: string;
  startDate: string;
  endDate: string | null;
  description: string | null;
  visibility: Visibility;
  displayOrder: number;
}

export interface ProfileLink {
  label: string;
  url: string;
}

export interface ProfileDto {
  displayName: string;
  headline: string | null;
  bio: string | null;
  contactEmail: string | null;
  location: string | null;
  links: ProfileLink[];
  publicationStatus: PublicationStatus;
  /** 경력 마크다운 */
  careerMarkdown: string | null;
  updatedAt: string | null;
}

export interface ActivityDto {
  id: string;
  entityType: EntityType;
  entityId: string | null;
  action: ActivityAction;
  summary: string | null;
  createdAt: string;
}

export interface DashboardDto {
  totalProjects: number;
  byStatus: Record<ProjectStatus, number>;
  publishedProjects: number;
  publicRepositories: number;
  totalRepositories: number;
  recentProjects: ProjectSummaryDto[];
  recentActivities: ActivityDto[];
  profilePublished: boolean;
}

/** 삭제 전 연관 데이터 영향 안내 (UI 설계서 §6). */
export interface ProjectDeleteImpactDto {
  repositories: number;
  assets: number;
  skills: number;
}

// ── Public DTO ──────────────────────────────────────
// 비공개 저장소·clone URL·내부 산출물·관리용 필드는 포함하지 않는다 (API 설계서 §5).

export interface PublicRepositoryDto {
  provider: RepositoryProvider;
  name: string;
  url: string;
  readmeUrl: string | null;
  deploymentUrl: string | null;
  isPrimary: boolean;
}

export interface PublicAssetDto {
  type: AssetType;
  title: string;
  url: string;
  width: number | null;
  height: number | null;
}

export interface PublicSkillDto {
  name: string;
  category: SkillCategory;
  proficiencyLabel: string | null;
}

export interface PublicProjectSummaryDto {
  slug: string;
  title: string;
  summary: string | null;
  projectUrl: string | null;
  /** 안드로이드 APK 다운로드 주소 */
  apkUrl: string | null;
  /** 연결한 다운로드 파일 */
  downloads: DownloadFileRef[];
  coverImageUrl: string | null;
  status: ProjectStatus;
  isFeatured: boolean;
  startDate: string | null;
  endDate: string | null;
  skills: string[];
  /** 카테고리 이름 (없으면 null) */
  category: string | null;
}

export interface PublicProjectDetailDto extends PublicProjectSummaryDto {
  problem: string | null;
  description: string | null;
  role: string | null;
  outcome: string | null;
  /** 저장소(GitHub) 주소는 공개 API에 넣지 않는다 — 관리자로 로그인하면 공개 화면이 관리자 API로 따로 불러온다 */
  assets: PublicAssetDto[];
}

export interface PublicCareerDto {
  company: string;
  position: string;
  startDate: string;
  endDate: string | null;
  description: string | null;
}

export interface PublicSkillGroupDto {
  category: SkillCategory;
  skills: (PublicSkillDto & { projects: { slug: string; title: string }[] })[];
}

export interface PublicProfileDto {
  displayName: string;
  headline: string | null;
  bio: string | null;
  contactEmail: string | null;
  location: string | null;
  links: ProfileLink[];
}

/** GitHub 가져오기: 내 계정 저장소 한 개 */
export interface GithubRepoDto {
  fullName: string;
  name: string;
  description: string | null;
  url: string;
  private: boolean;
  archived: boolean;
  fork: boolean;
  language: string | null;
  defaultBranch: string | null;
  pushedAt: string | null;
  /** 이미 등록된 경우 연결된 프로젝트 */
  registeredProject: { id: string; title: string } | null;
}

export interface GithubReposResponse {
  login: string;
  /** 토큰이 있어 비공개 저장소까지 포함했는지 */
  includesPrivate: boolean;
  items: GithubRepoDto[];
}

export interface GithubSyncResult {
  /** GitHub 저장소 수 */
  total: number;
  /** 새로 만든 프로젝트 */
  created: number;
  /** 정보가 바뀐 프로젝트 */
  updated: number;
  errors: { fullName: string; message: string }[];
  syncedAt: string;
}

export interface GithubImportResult {
  created: number;
  skipped: number;
  newProjects: number;
  errors: { fullName: string; message: string }[];
}
