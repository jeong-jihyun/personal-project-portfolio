import { eq } from 'drizzle-orm';
import { afterEach, expect, it, vi } from 'vitest';
import { ActivityService } from '../src/activity/activity.service.js';
import { createDatabase } from '../src/db/database.js';
import { projects } from '../src/db/schema.js';
import { seed } from '../src/db/seed.js';
import { ProjectsService } from '../src/projects/projects.service.js';
import { GithubService } from '../src/repositories/github.service.js';
import { RepositoriesService } from '../src/repositories/repositories.service.js';

afterEach(() => {
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
});

const repo = (name: string) => ({
  full_name: `me/${name}`, name, description: 'GitHub의 긴 설명', html_url: `https://github.com/me/${name}`, clone_url: `https://github.com/me/${name}.git`,
  private: false, archived: false, fork: false, language: null, topics: [], default_branch: 'main', homepage: 'https://new.example.com', created_at: '2026-01-01T00:00:00Z', pushed_at: '2026-01-02T00:00:00Z', owner: { login: 'me' },
});

it('개요를 고정한 프로젝트는 동기화가 개요만 그대로 두고, 나머지는 GitHub 값으로 맞춘다', async () => {
  const h = await createDatabase({ pgliteDataDir: 'memory://' });
  await h.migrate();
  const { userId } = await seed(h.db, { email: 'o@example.com', password: 'x'.repeat(12) });
  await h.db.insert(projects).values([
    { ownerId: userId, title: '고정', slug: 'locked', summary: '짧은 개요', summaryLocked: true, githubRepo: 'me/locked' },
    { ownerId: userId, title: '보통', slug: 'normal', summary: '옛 개요', githubRepo: 'me/normal' },
  ]);
  vi.stubEnv('GITHUB_TOKEN', '');
  vi.stubEnv('GITHUB_USERNAME', 'me');
  vi.stubGlobal('fetch', async () => new Response(JSON.stringify([repo('locked'), repo('normal')]), { status: 200 }));
  const activity = new ActivityService(h.db);
  const ps = new ProjectsService(h.db, activity, {} as never);
  const sync = new GithubService(h.db, ps, new RepositoriesService(h.db, ps, activity));
  for (let i = 0; i < 2; i++) expect((await sync.sync(userId)).errors).toEqual([]);
  const get = async (slug: string) => (await h.db.select().from(projects).where(eq(projects.slug, slug)))[0]!;
  expect((await get('locked')).summary).toBe('짧은 개요');
  expect((await get('locked')).projectUrl).toBe('https://new.example.com');
  expect((await get('normal')).summary).toBe('GitHub의 긴 설명');
  await h.close();
});
