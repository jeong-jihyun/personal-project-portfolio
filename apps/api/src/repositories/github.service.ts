/**
 * GitHub 가져오기: 내 GitHub 계정의 저장소(공개+비공개)를 읽어 저장소 관리에 등록한다.
 * - GITHUB_TOKEN 이 있으면 /user/repos 로 비공개까지, 없으면 GITHUB_USERNAME 의 공개 저장소만 읽는다.
 * - 등록 시 프로젝트를 고르지 않으면 저장소 이름으로 새 프로젝트를 '비공개·비게시'로 만들어 붙인다.
 * - 이미 같은 주소로 등록된 저장소는 건너뛴다(여러 번 눌러도 중복이 생기지 않음).
 *
 * 동기화(sync): 프로젝트 1개 = GitHub 저장소 1개.
 * - GitHub 에 있는데 사이트에 없는 저장소 → 프로젝트를 비공개·비게시로 새로 만든다.
 * - 연결된 프로젝트의 요약(설명)·URL(홈페이지)·시작일(만든 날)·마지막 push 시각은 GitHub 값으로 맞춘다.
 * - 개요를 고정한 프로젝트(summary_locked)는 요약을 GitHub 값으로 덮어쓰지 않는다.
 * - 프로젝트명은 처음 만들 때만 저장소 이름으로 채우고(projectInput), 그 뒤로는 동기화가 쓰지 않는다(직접 수정 가능).
 * - GitHub 에 없는 프로젝트(직접 만든 것, 지운 저장소)는 건드리지 않는다.
 */
import { Inject, Injectable } from '@nestjs/common';
import { and, eq, sql } from 'drizzle-orm';
import {
  projectCreateSchema,
  repositoryCreateSchema,
  type GithubImportResult,
  type GithubSyncResult,
  type GithubReposResponse,
  type githubImportSchema,
} from '@ppp/shared';
import type { z } from 'zod';
import { AppError, badRequest } from '../common/errors.js';
import { DB } from '../common/tokens.js';
import type { Database } from '../db/database.js';
import { categories, projects, repositories } from '../db/schema.js';
import { SHEET_REPO_CATEGORY } from '../categories/sheet-categories.js';
import { ProjectsService } from '../projects/projects.service.js';
import { RepositoriesService } from './repositories.service.js';

interface GhRepo {
  full_name: string;
  name: string;
  description: string | null;
  html_url: string;
  clone_url: string;
  private: boolean;
  archived: boolean;
  fork: boolean;
  language: string | null;
  topics?: string[];
  default_branch: string | null;
  homepage: string | null;
  created_at: string | null;
  pushed_at: string | null;
  owner: { login: string };
}

const norm = (url: string) => url.trim().toLowerCase().replace(/\.git$/, '').replace(/\/+$/, '');

@Injectable()
export class GithubService {
  constructor(
    @Inject(DB) private readonly db: Database,
    @Inject(ProjectsService) private readonly projects: ProjectsService,
    @Inject(RepositoriesService) private readonly repos: RepositoriesService,
  ) {}

  private get token(): string {
    return (process.env.GITHUB_TOKEN ?? '').trim();
  }

  private async gh<T>(path: string): Promise<T> {
    const res = await fetch(`https://api.github.com${path}`, {
      headers: {
        Accept: 'application/vnd.github+json',
        'X-GitHub-Api-Version': '2022-11-28',
        'User-Agent': 'personal-project-portfolio',
        ...(this.token ? { Authorization: `Bearer ${this.token}` } : {}),
      },
    });
    if (res.status === 401) throw badRequest('GITHUB_TOKEN_INVALID', 'GitHub 토큰이 만료되었거나 잘못되었습니다. Vercel 환경변수 GITHUB_TOKEN 을 확인하세요.');
    if (res.status === 403 || res.status === 429) throw new AppError(429, 'GITHUB_RATE_LIMIT', 'GitHub 요청 한도를 넘었습니다. 잠시 후 다시 시도하세요.');
    if (!res.ok) throw new AppError(502, 'GITHUB_ERROR', `GitHub 응답 오류 (${res.status})`);
    return res.json() as Promise<T>;
  }

  /** GitHub 저장소 전체 (100개씩 끝까지) */
  private async fetchAll(): Promise<{ login: string; includesPrivate: boolean; list: GhRepo[] }> {
    let base: string;
    let login: string;
    if (this.token) {
      login = (await this.gh<{ login: string }>('/user')).login;
      base = '/user/repos?affiliation=owner&visibility=all&sort=pushed';
    } else {
      login = (process.env.GITHUB_USERNAME ?? '').trim();
      if (!login) throw badRequest('GITHUB_NOT_CONFIGURED', 'GitHub 연동 설정이 없습니다. Vercel 환경변수에 GITHUB_TOKEN 을 넣어 주세요.');
      base = `/users/${encodeURIComponent(login)}/repos?type=owner&sort=pushed`;
    }
    const list: GhRepo[] = [];
    for (let page = 1; page <= 10; page++) {
      const batch = await this.gh<GhRepo[]>(`${base}&per_page=100&page=${page}`);
      list.push(...batch);
      if (batch.length < 100) break;
    }
    return { login, includesPrivate: !!this.token, list };
  }

  /** 이미 등록된 저장소 주소 → 프로젝트 */
  private async registered(ownerId: string): Promise<Map<string, { id: string; title: string }>> {
    const rows = await this.db
      .select({ url: repositories.url, id: projects.id, title: projects.title })
      .from(repositories)
      .innerJoin(projects, eq(projects.id, repositories.projectId))
      .where(eq(projects.ownerId, ownerId));
    return new Map(rows.map((r) => [norm(r.url), { id: r.id, title: r.title }]));
  }

  async list(ownerId: string): Promise<GithubReposResponse> {
    const [{ login, includesPrivate, list }, reg] = await Promise.all([this.fetchAll(), this.registered(ownerId)]);
    return {
      login,
      includesPrivate,
      items: list.map((r) => ({
        fullName: r.full_name,
        name: r.name,
        description: r.description,
        url: r.html_url,
        private: r.private,
        archived: r.archived,
        fork: r.fork,
        language: r.language,
        defaultBranch: r.default_branch,
        pushedAt: r.pushed_at,
        registeredProject: reg.get(norm(r.html_url)) ?? null,
      })),
    };
  }

  async import(ownerId: string, input: z.output<typeof githubImportSchema>): Promise<GithubImportResult> {
    // 저장소 정보는 화면이 보낸 값이 아니라 GitHub 에서 다시 읽은 값을 쓴다.
    const [{ list }, reg] = await Promise.all([this.fetchAll(), this.registered(ownerId)]);
    const byName = new Map(list.map((r) => [r.full_name.toLowerCase(), r]));
    const result: GithubImportResult = { created: 0, skipped: 0, newProjects: 0, errors: [] };

    for (const item of input.items) {
      const r = byName.get(item.fullName.toLowerCase());
      if (!r) {
        result.errors.push({ fullName: item.fullName, message: 'GitHub 에서 찾을 수 없습니다.' });
        continue;
      }
      if (reg.has(norm(r.html_url))) {
        result.skipped++;
        continue;
      }
      try {
        let projectId = item.projectId ?? null;
        let isPrimary = false;
        if (projectId) {
          const existing = await this.repos.listForProject(ownerId, projectId); // 소유권 확인 포함
          isPrimary = !existing.some((x) => x.isPrimary);
        } else {
          const project = await this.projects.create(ownerId, this.projectInput(r, await this.sheetCategoryId(ownerId, r.name)));
          projectId = project.id;
          isPrimary = true;
          result.newProjects++;
        }
        const homepage = r.homepage && /^https?:\/\//.test(r.homepage) ? r.homepage : null;
        await this.repos.create(
          ownerId,
          projectId,
          repositoryCreateSchema.parse({
            provider: 'GITHUB',
            name: r.name,
            url: r.html_url,
            cloneUrl: r.clone_url,
            defaultBranch: r.default_branch,
            visibility: r.private ? 'PRIVATE' : 'PUBLIC',
            readmeUrl: `${r.html_url}#readme`,
            deploymentUrl: homepage,
            isPrimary,
          }),
        );
        reg.set(norm(r.html_url), { id: projectId, title: '' });
        result.created++;
      } catch (e) {
        result.errors.push({ fullName: r.full_name, message: e instanceof Error ? e.message : '등록하지 못했습니다.' });
      }
    }
    return result;
  }

  /** GitHub 전체 동기화 (목록 열 때·하루 1번·버튼) */
  async sync(ownerId: string): Promise<GithubSyncResult> {
    const { list } = await this.fetchAll();
    const now = new Date();
    const result: GithubSyncResult = { total: list.length, created: 0, updated: 0, errors: [], syncedAt: now.toISOString() };

    const projRows = await this.db.select().from(projects).where(eq(projects.ownerId, ownerId));
    const repoRows = await this.db
      .select({ repo: repositories })
      .from(repositories)
      .innerJoin(projects, eq(projects.id, repositories.projectId))
      .where(eq(projects.ownerId, ownerId));
    const byGithub = new Map(projRows.filter((p) => p.githubRepo).map((p) => [p.githubRepo!.toLowerCase(), p]));
    const byId = new Map(projRows.map((p) => [p.id, p]));
    const repoByUrl = new Map(repoRows.map((r) => [norm(r.repo.url), r.repo]));

    for (const r of list) {
      const key = r.full_name.toLowerCase();
      try {
        const homepage = r.homepage && /^https?:\/\//.test(r.homepage) ? r.homepage : null;
        let project = byGithub.get(key);
        let repoRow = repoByUrl.get(norm(r.html_url));

        if (!project && repoRow) {
          const owner = byId.get(repoRow.projectId);
          // 저장소 주소로 이미 붙어 있던 프로젝트: 아직 다른 저장소와 연결되지 않았으면 그대로 연결
          if (owner && !owner.githubRepo) project = owner;
        }
        const isNew = !project;
        if (!project) {
          const created = await this.projects.create(ownerId, this.projectInput(r, await this.sheetCategoryId(ownerId, r.name)));
          [project] = await this.db.select().from(projects).where(eq(projects.id, created.id));
          result.created++;
          if (repoRow) {
            // 1 프로젝트 = 1 저장소: 다른 프로젝트에 붙어 있던 같은 저장소는 새 프로젝트로 옮긴다
            await this.db.update(repositories).set({ projectId: project!.id, isPrimary: true, updatedAt: now }).where(eq(repositories.id, repoRow.id));
            repoRow = { ...repoRow, projectId: project!.id };
          }
        }
        const p = project!;

        // 프로젝트: GitHub 값으로 맞춤 (바뀐 것이 있을 때만 저장·수정 시각 갱신)
        // GitHub 값으로 맞추는 칸만 쓴다. 프로젝트명·문제·역할 등 사용자가 고치는 칸은 동기화가 절대 쓰지 않는다.
        // (처음 읽어 둔 값으로 덮어쓰면 동기화 도중에 사용자가 고친 내용이 되돌아가므로)
        const startDate = r.created_at?.slice(0, 10) ?? null;
        const next = {
          // 개요를 짧게 따로 적어 고정한 프로젝트는 그대로 둔다
          summary: p.summaryLocked ? p.summary : (r.description?.slice(0, 300) ?? null),
          // GitHub의 Website가 비어 있으면 이미 적은 주소를 지우지 않는다
          projectUrl: homepage ?? p.projectUrl,
          startDate: !p.endDate || !startDate || startDate <= p.endDate ? startDate : p.startDate,
          githubRepo: r.full_name,
          githubPushedAt: r.pushed_at ? new Date(r.pushed_at) : null,
        };
        const changed =
          p.summary !== next.summary ||
          p.projectUrl !== next.projectUrl ||
          p.startDate !== next.startDate ||
          p.githubRepo !== next.githubRepo ||
          (p.githubPushedAt?.getTime() ?? null) !== (next.githubPushedAt?.getTime() ?? null);
        if (changed) {
          await this.db
            .update(projects)
            .set({ ...next, githubSyncedAt: now }) // 수정일(updatedAt)은 사이트에서 고칠 때만 바뀐다
            .where(and(eq(projects.id, p.id), eq(projects.ownerId, ownerId)));
          if (!isNew) result.updated++;
        }

        // 저장소 행: 없으면 만들고, 있으면 GitHub 값으로 맞춤
        const repoValues = {
          provider: 'GITHUB' as const,
          name: r.name,
          url: r.html_url,
          cloneUrl: r.clone_url,
          defaultBranch: r.default_branch,
          visibility: r.private ? ('PRIVATE' as const) : ('PUBLIC' as const),
          readmeUrl: `${r.html_url}#readme`,
          deploymentUrl: homepage ?? repoRow?.deploymentUrl ?? null,
        };
        if (repoRow) {
          const same = (Object.keys(repoValues) as (keyof typeof repoValues)[]).every((k) => repoRow![k] === repoValues[k]);
          if (!same) await this.db.update(repositories).set({ ...repoValues, updatedAt: now }).where(eq(repositories.id, repoRow.id));
        } else {
          await this.db.insert(repositories).values({ ...repoValues, projectId: p.id, isPrimary: true, displayOrder: 1 });
        }
        byGithub.set(key, { ...p, ...next });
      } catch (e) {
        result.errors.push({ fullName: r.full_name, message: e instanceof Error ? e.message : '동기화하지 못했습니다.' });
      }
    }
    return result;
  }

  /** 새 프로젝트: 공개 화면에 나가지 않도록 비공개·비게시(기본값) */
  /** 구글 시트에 이 저장소의 분류가 있고, 같은 이름의 카테고리가 등록되어 있으면 그 ID */
  private async sheetCategoryId(ownerId: string, repoName: string): Promise<string | null> {
    const name = SHEET_REPO_CATEGORY[repoName.toLowerCase()];
    if (!name) return null;
    const [row] = await this.db
      .select({ id: categories.id })
      .from(categories)
      .where(and(eq(categories.ownerId, ownerId), sql`lower(${categories.name}) = ${name.toLowerCase()}`));
    return row?.id ?? null;
  }

  private projectInput(r: GhRepo, categoryId: string | null = null) {
    const keywords = [r.language, ...(r.topics ?? [])].filter((k): k is string => !!k).slice(0, 10);
    const homepage = r.homepage && /^https?:\/\//.test(r.homepage) ? r.homepage : null;
    const base = {
      title: r.name.slice(0, 120),
      summary: r.description?.slice(0, 300) ?? null,
      status: r.archived ? 'COMPLETED' : 'IN_PROGRESS',
      visibility: 'PRIVATE',
      startDate: r.created_at?.slice(0, 10) ?? null,
      projectUrl: homepage,
      categoryId,
    } as const;
    const parsed = projectCreateSchema.safeParse({ ...base, keywords });
    return parsed.success ? parsed.data : projectCreateSchema.parse(base);
  }
}
