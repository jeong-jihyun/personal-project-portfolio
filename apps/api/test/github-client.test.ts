import { afterEach, describe, expect, it, vi } from 'vitest';
import { updateRepoHomepage } from '../src/common/github-client.js';
describe('updateRepoHomepage', () => {
  afterEach(() => vi.unstubAllGlobals());
  it('GitHub PATCH 로 homepage 를 보낸다', async () => {
    process.env.GITHUB_TOKEN = 't';
    const f = vi.fn(async () => new Response('{}', { status: 200 }));
    vi.stubGlobal('fetch', f);
    await updateRepoHomepage('jeong-jihyun/demo', 'https://x.dev');
    const [url, init] = f.mock.calls[0] as unknown as [string, RequestInit];
    expect(url).toBe('https://api.github.com/repos/jeong-jihyun/demo');
    expect(init.method).toBe('PATCH');
    expect(JSON.parse(init.body as string)).toEqual({ homepage: 'https://x.dev' });
  });
  it('권한 없으면 알아듣기 쉬운 오류', async () => {
    process.env.GITHUB_TOKEN = 't';
    vi.stubGlobal('fetch', vi.fn(async () => new Response('{}', { status: 403 })));
    await expect(updateRepoHomepage('a/b', null)).rejects.toThrow(/Administration/);
  });
});
