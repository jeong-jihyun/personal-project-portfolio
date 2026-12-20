import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { loginAgent, setupApp, type TestContext } from './helpers.js';

describe('프로젝트 다운로드 파일 연결', () => {
  let ctx: TestContext;
  let agent: Awaited<ReturnType<typeof loginAgent>>;
  beforeAll(async () => {
    ctx = await setupApp({ sampleData: true });
    agent = await loginAgent(ctx);
  });
  afterAll(async () => {
    await ctx.close();
  });

  it('saves several files and shows them on the public page', async () => {
    const project = (await agent.get('/api/v1/admin/projects?q=portfolio-platform')).body.items[0];
    const downloads = [
      { name: 'app.apk', kind: 'android', size: 1000, url: 'https://github.com/jeong-jihyun/app-downloads/releases/download/portfolio-platform-v1.0.0/app.apk', version: '1.0.0' },
      { name: 'app.ipa', kind: 'ios', size: 2000, url: 'https://github.com/jeong-jihyun/app-downloads/releases/download/portfolio-platform-v1.0.0/app.ipa', version: '1.0.0' },
      { name: 'ext-chrome.zip', kind: 'chrome', size: 300, url: 'https://example.com/ext-chrome.zip' },
    ];
    const res = await agent.patch(`/api/v1/admin/projects/${project.id}`).send({ downloads });
    expect(res.status).toBe(200);
    expect(res.body.downloads).toHaveLength(3);

    const pub = await ctx.http.get('/api/v1/public/projects/portfolio-platform');
    expect(pub.body.downloads.map((d: { name: string }) => d.name)).toEqual(['app.apk', 'app.ipa', 'ext-chrome.zip']);
    const list = await ctx.http.get('/api/v1/public/projects');
    expect(list.body.items.find((p: { slug: string }) => p.slug === 'portfolio-platform').downloads).toHaveLength(3);
  });

  it('rejects bad entries', async () => {
    const project = (await agent.get('/api/v1/admin/projects?q=portfolio-platform')).body.items[0];
    const bad = await agent.patch(`/api/v1/admin/projects/${project.id}`).send({ downloads: [{ name: 'x', kind: 'virus', size: 1, url: 'javascript:alert(1)' }] });
    expect(bad.status).toBe(400);
  });

  it('receives a raw 3MB file chunk (body reaches the handler)', async () => {
    const prev = process.env.BLOB_READ_WRITE_TOKEN;
    delete process.env.BLOB_READ_WRITE_TOKEN;
    const chunk = Buffer.alloc(3 * 1024 * 1024, 7);
    const res = await agent.post('/api/v1/admin/downloads/chunk?uploadId=test-upload-1&index=0').set('Content-Type', 'application/octet-stream').send(chunk);
    expect(res.status).toBe(400);
    expect(res.body.error?.code ?? res.body.code).toBe('STORAGE_NOT_CONFIGURED');
    const bad = await agent.post('/api/v1/admin/downloads/chunk?uploadId=x&index=0').set('Content-Type', 'application/octet-stream').send(Buffer.from('a'));
    expect(bad.status).toBe(400);
    const anon = await ctx.http.post('/api/v1/admin/downloads/chunk?uploadId=test-upload-1&index=0').set('Content-Type', 'application/octet-stream').send(Buffer.from('a'));
    expect(anon.status).toBe(401);
    if (prev) process.env.BLOB_READ_WRITE_TOKEN = prev;
  });
});
