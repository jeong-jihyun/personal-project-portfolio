import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { loginAgent, setupApp, type TestContext } from './helpers.js';

describe('카테고리 — 관리자 등록 · 프로젝트 지정 · 공개 선택 상자', () => {
  let ctx: TestContext;
  let agent: Awaited<ReturnType<typeof loginAgent>>;

  beforeAll(async () => {
    ctx = await setupApp({ sampleData: true });
    agent = await loginAgent(ctx);
  });
  afterAll(async () => {
    await ctx.close();
  });

  it('requires login', async () => {
    expect((await ctx.http.get('/api/v1/admin/categories')).status).toBe(401);
  });

  it('creates, rejects duplicates, renames and lists categories', async () => {
    const a = await agent.post('/api/v1/admin/categories').send({ name: '업무자동화' });
    expect(a.status).toBe(201);
    expect((await agent.post('/api/v1/admin/categories').send({ name: ' 업무자동화 ' })).status).toBe(400);
    expect((await agent.post('/api/v1/admin/categories').send({ name: '' })).status).toBe(400);

    const b = await agent.post('/api/v1/admin/categories').send({ name: '임시' });
    expect((await agent.patch(`/api/v1/admin/categories/${b.body.id}`).send({ name: 'AI활용' })).status).toBe(200);

    const list = await agent.get('/api/v1/admin/categories');
    expect(list.body.items.map((c: { name: string }) => c.name)).toEqual(['업무자동화', 'AI활용']);

    await agent.put('/api/v1/admin/categories/order').send({ ids: [b.body.id, a.body.id] });
    const again = await agent.get('/api/v1/admin/categories');
    expect(again.body.items.map((c: { name: string }) => c.name)).toEqual(['AI활용', '업무자동화']);
  });

  it('assigns a category to a project and shows it in the public list + category box', async () => {
    const cats = (await agent.get('/api/v1/admin/categories')).body.items as { id: string; name: string }[];
    const ai = cats.find((c) => c.name === 'AI활용')!;
    const project = (await agent.get('/api/v1/admin/projects?q=portfolio-platform')).body.items[0];

    const upd = await agent.patch(`/api/v1/admin/projects/${project.id}`).send({ categoryId: ai.id });
    expect(upd.status).toBe(200);
    expect(upd.body).toMatchObject({ categoryId: ai.id, categoryName: 'AI활용' });

    // 없는 카테고리는 거부
    const bad = await agent.patch(`/api/v1/admin/projects/${project.id}`).send({ categoryId: '00000000-0000-4000-8000-000000000000' });
    expect(bad.status).toBe(400);

    // 관리자 목록 필터
    const filtered = await agent.get(`/api/v1/admin/projects?category=${ai.id}`);
    expect(filtered.body.items.map((p: { id: string }) => p.id)).toEqual([project.id]);

    const pub = await ctx.http.get('/api/v1/public/projects');
    const card = pub.body.items.find((p: { slug: string }) => p.slug === 'portfolio-platform');
    expect(card.category).toBe('AI활용');

    // 공개 카테고리 목록: 게시된 프로젝트가 있는 것만
    const pc = await ctx.http.get('/api/v1/public/categories');
    expect(pc.body.items).toEqual([{ name: 'AI활용', count: 1 }]);

    // 빈 값이면 카테고리 해제
    const clear = await agent.patch(`/api/v1/admin/projects/${project.id}`).send({ categoryId: '' });
    expect(clear.body.categoryId).toBeNull();
  });

  it('imports the sheet categories (9개) without duplicating existing ones', async () => {
    const res = await agent.post('/api/v1/admin/categories/import-sheet');
    expect(res.status).toBe(201);
    expect(res.body.createdCategories).toBe(7); // 업무자동화·AI활용은 이미 있음
    const list = (await agent.get('/api/v1/admin/categories')).body.items;
    expect(list).toHaveLength(9);
    const again = await agent.post('/api/v1/admin/categories/import-sheet');
    expect(again.body.createdCategories).toBe(0);
  });

  it('deleting a category leaves its projects without a category', async () => {
    const cats = (await agent.get('/api/v1/admin/categories')).body.items as { id: string; name: string }[];
    const c = cats[0]!;
    const project = (await agent.get('/api/v1/admin/projects?q=portfolio-platform')).body.items[0];
    await agent.patch(`/api/v1/admin/projects/${project.id}`).send({ categoryId: c.id });
    expect((await agent.delete(`/api/v1/admin/categories/${c.id}`)).status).toBe(204);
    const after = await agent.get(`/api/v1/admin/projects/${project.id}`);
    expect(after.body.categoryId).toBeNull();
  });
});
