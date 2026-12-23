/**
 * 핵심 데이터 모델 (API 설계서 §4).
 * - 모든 소유 리소스는 ownerId(직접 또는 project를 통해)로 격리해 다중 사용자 확장 여지를 둔다.
 * - 대표 저장소 1개 제한, slug 고유, 기간 검증은 DB 제약으로도 이중 보장한다.
 * - 삭제 정책: hard delete + 연관 저장소·기술 연결·산출물 cascade (기능정의서 §3 결정사항).
 */
import { sql } from 'drizzle-orm';
import {
  boolean,
  check,
  date,
  index,
  integer,
  jsonb,
  pgEnum,
  pgTable,
  primaryKey,
  text,
  timestamp,
  uniqueIndex,
  uuid,
} from 'drizzle-orm/pg-core';
import {
  ACTIVITY_ACTIONS,
  ASSET_TYPES,
  ENTITY_TYPES,
  PROJECT_STATUSES,
  PUBLICATION_STATUSES,
  REPOSITORY_PROVIDERS,
  SKILL_CATEGORIES,
  VISIBILITIES,
  type DownloadFileRef,
  type ProfileLink,
} from '@ppp/shared';

export const projectStatusEnum = pgEnum('project_status', PROJECT_STATUSES);
export const visibilityEnum = pgEnum('visibility', VISIBILITIES);
export const publicationStatusEnum = pgEnum('publication_status', PUBLICATION_STATUSES);
export const repositoryProviderEnum = pgEnum('repository_provider', REPOSITORY_PROVIDERS);
export const assetTypeEnum = pgEnum('asset_type', ASSET_TYPES);
export const skillCategoryEnum = pgEnum('skill_category', SKILL_CATEGORIES);
export const activityActionEnum = pgEnum('activity_action', ACTIVITY_ACTIONS);
export const entityTypeEnum = pgEnum('entity_type', ENTITY_TYPES);

const createdAt = () => timestamp('created_at', { withTimezone: true }).notNull().defaultNow();
const updatedAt = () => timestamp('updated_at', { withTimezone: true }).notNull().defaultNow();

export const users = pgTable('users', {
  id: uuid('id').primaryKey().defaultRandom(),
  email: text('email').notNull().unique(),
  displayName: text('display_name').notNull(),
  authProvider: text('auth_provider').notNull().default('LOCAL'),
  passwordHash: text('password_hash'),
  createdAt: createdAt(),
});

/** 서버 측 세션. 토큰 원문은 쿠키에만 있고 DB에는 SHA-256 해시만 저장한다. */
export const sessions = pgTable(
  'sessions',
  {
    id: text('id').primaryKey(),
    userId: uuid('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    expiresAt: timestamp('expires_at', { withTimezone: true }).notNull(),
    createdAt: createdAt(),
  },
  (t) => [index('sessions_user_idx').on(t.userId)],
);

export const profiles = pgTable('profiles', {
  userId: uuid('user_id')
    .primaryKey()
    .references(() => users.id, { onDelete: 'cascade' }),
  displayName: text('display_name').notNull(),
  headline: text('headline'),
  bio: text('bio'),
  contactEmail: text('contact_email'),
  location: text('location'),
  links: jsonb('links').$type<ProfileLink[]>().notNull().default([]),
  publicationStatus: publicationStatusEnum('publication_status').notNull().default('DRAFT'),
  /** 경력 전체를 마크다운 한 덩어리로 (공개 화면 경력 영역에 그대로 표시) */
  careerMarkdown: text('career_markdown'),
  updatedAt: updatedAt(),
});

/** 프로젝트 카테고리 (구글 시트 '분류'를 옮겨 온 값 + 관리자 직접 등록) */
export const categories = pgTable(
  'categories',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    ownerId: uuid('owner_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    name: text('name').notNull(),
    displayOrder: integer('display_order').notNull().default(0),
    createdAt: createdAt(),
  },
  (t) => [uniqueIndex('categories_owner_name_unique').on(t.ownerId, sql`lower(${t.name})`)],
);

export const projects = pgTable(
  'projects',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    ownerId: uuid('owner_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    title: text('title').notNull(),
    slug: text('slug').notNull(),
    summary: text('summary'),
    /** true면 개요를 따로 적은 프로젝트. GitHub 동기화가 개요를 덮어쓰지 않는다 */
    summaryLocked: boolean('summary_locked').notNull().default(false),
    problem: text('problem'),
    description: text('description'),
    status: projectStatusEnum('status').notNull().default('PLANNED'),
    visibility: visibilityEnum('visibility').notNull().default('PRIVATE'),
    publicationStatus: publicationStatusEnum('publication_status').notNull().default('DRAFT'),
    isFeatured: boolean('is_featured').notNull().default(false),
    startDate: date('start_date', { mode: 'string' }),
    endDate: date('end_date', { mode: 'string' }),
    role: text('role'),
    outcome: text('outcome'),
    /** 서비스·데모 주소 (선택) */
    projectUrl: text('project_url'),
    /** 안드로이드 APK 다운로드 주소 (선택) */
    apkUrl: text('apk_url'),
    /** 연결한 다운로드 파일 [{name, kind, size, url, version}] */
    downloads: jsonb('downloads').$type<DownloadFileRef[]>().notNull().default([]),
    sortOrder: integer('sort_order').notNull().default(0),
    /** 카테고리 (지우면 '카테고리 없음'으로) */
    categoryId: uuid('category_id').references(() => categories.id, { onDelete: 'set null' }),
    /** 연결된 GitHub 저장소 (owner/repo). 있으면 제목·소개·주소·시작일은 GitHub 값으로 동기화되고 화면에서 고칠 수 없다. */
    githubRepo: text('github_repo'),
    /** GitHub 마지막 push 시각 (목록 '깃 최근 변경순' 정렬) */
    githubPushedAt: timestamp('github_pushed_at', { withTimezone: true }),
    githubSyncedAt: timestamp('github_synced_at', { withTimezone: true }),
    createdAt: createdAt(),
    updatedAt: updatedAt(),
  },
  (t) => [
    uniqueIndex('projects_slug_unique').on(t.slug),
    uniqueIndex('projects_owner_github_repo_unique').on(t.ownerId, t.githubRepo).where(sql`${t.githubRepo} IS NOT NULL`),
    index('projects_owner_idx').on(t.ownerId),
    index('projects_category_idx').on(t.categoryId),
    check('projects_period_check', sql`${t.endDate} IS NULL OR ${t.startDate} IS NULL OR ${t.endDate} >= ${t.startDate}`),
  ],
);

export const repositories = pgTable(
  'repositories',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    projectId: uuid('project_id')
      .notNull()
      .references(() => projects.id, { onDelete: 'cascade' }),
    provider: repositoryProviderEnum('provider').notNull().default('GITHUB'),
    name: text('name').notNull(),
    url: text('url').notNull(),
    cloneUrl: text('clone_url'),
    defaultBranch: text('default_branch'),
    developmentBranch: text('development_branch'),
    visibility: visibilityEnum('visibility').notNull().default('PRIVATE'),
    readmeUrl: text('readme_url'),
    deploymentUrl: text('deployment_url'),
    isPrimary: boolean('is_primary').notNull().default(false),
    displayOrder: integer('display_order').notNull().default(0),
    createdAt: createdAt(),
    updatedAt: updatedAt(),
  },
  (t) => [
    index('repositories_project_idx').on(t.projectId),
    // 프로젝트당 대표 저장소 최대 1개 (기능정의서 §3)
    uniqueIndex('repositories_one_primary_per_project').on(t.projectId).where(sql`${t.isPrimary} = true`),
  ],
);

export const skills = pgTable(
  'skills',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    ownerId: uuid('owner_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    name: text('name').notNull(),
    category: skillCategoryEnum('category').notNull().default('OTHER'),
    proficiencyLabel: text('proficiency_label'),
    displayOrder: integer('display_order').notNull().default(0),
    createdAt: createdAt(),
  },
  (t) => [uniqueIndex('skills_owner_name_unique').on(t.ownerId, sql`lower(${t.name})`)],
);

export const projectSkills = pgTable(
  'project_skills',
  {
    projectId: uuid('project_id')
      .notNull()
      .references(() => projects.id, { onDelete: 'cascade' }),
    skillId: uuid('skill_id')
      .notNull()
      .references(() => skills.id, { onDelete: 'cascade' }),
  },
  (t) => [primaryKey({ columns: [t.projectId, t.skillId] }), index('project_skills_skill_idx').on(t.skillId)],
);

export const careers = pgTable(
  'careers',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    ownerId: uuid('owner_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    company: text('company').notNull(),
    position: text('position').notNull(),
    startDate: date('start_date', { mode: 'string' }).notNull(),
    endDate: date('end_date', { mode: 'string' }),
    description: text('description'),
    visibility: visibilityEnum('visibility').notNull().default('PUBLIC'),
    displayOrder: integer('display_order').notNull().default(0),
    createdAt: createdAt(),
    updatedAt: updatedAt(),
  },
  (t) => [
    index('careers_owner_idx').on(t.ownerId),
    check('careers_period_check', sql`${t.endDate} IS NULL OR ${t.endDate} >= ${t.startDate}`),
  ],
);

export const assets = pgTable(
  'assets',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    projectId: uuid('project_id')
      .notNull()
      .references(() => projects.id, { onDelete: 'cascade' }),
    type: assetTypeEnum('type').notNull().default('DOCUMENT'),
    title: text('title').notNull(),
    url: text('url').notNull(),
    /** 업로드 파일의 저장소 키 (외부 링크 산출물은 null). 삭제 시 파일도 함께 지운다. */
    storageKey: text('storage_key'),
    /** 워터마크를 넣었을 때 보관하는 원본 (빼면 이 파일로 되돌린다) */
    originalUrl: text('original_url'),
    originalStorageKey: text('original_storage_key'),
    watermarked: boolean('watermarked').notNull().default(false),
    width: integer('width'),
    height: integer('height'),
    visibility: visibilityEnum('visibility').notNull().default('PRIVATE'),
    displayOrder: integer('display_order').notNull().default(0),
    createdAt: createdAt(),
    updatedAt: updatedAt(),
  },
  (t) => [index('assets_project_idx').on(t.projectId)],
);

/** 관리자 변경 감사 이력 (F-008). */
export const activities = pgTable(
  'activities',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    actorId: uuid('actor_id').references(() => users.id, { onDelete: 'set null' }),
    entityType: entityTypeEnum('entity_type').notNull(),
    entityId: uuid('entity_id'),
    action: activityActionEnum('action').notNull(),
    summary: text('summary'),
    createdAt: createdAt(),
  },
  (t) => [index('activities_actor_created_idx').on(t.actorId, t.createdAt)],
);

export const schema = {
  users,
  sessions,
  profiles,
  categories,
  projects,
  repositories,
  skills,
  projectSkills,
  careers,
  assets,
  activities,
};
