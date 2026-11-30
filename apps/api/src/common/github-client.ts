/**
 * GitHub REST 호출 공용 도우미 (GITHUB_TOKEN 사용).
 * 프로젝트 URL 을 사이트에서 바꾸면 GitHub 저장소의 Website(homepage)에도 저장한다.
 */
import { AppError, badRequest } from './errors.js';

export async function githubFetch<T>(path: string, init: { method?: string; body?: unknown } = {}): Promise<T> {
  const token = (process.env.GITHUB_TOKEN ?? '').trim();
  const res = await fetch(`https://api.github.com${path}`, {
    method: init.method ?? 'GET',
    headers: {
      Accept: 'application/vnd.github+json',
      'X-GitHub-Api-Version': '2022-11-28',
      'User-Agent': 'personal-project-portfolio',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...(init.body !== undefined ? { 'Content-Type': 'application/json' } : {}),
    },
    body: init.body !== undefined ? JSON.stringify(init.body) : undefined,
  });
  if (res.status === 401) throw badRequest('GITHUB_TOKEN_INVALID', 'GitHub 토큰이 만료되었거나 잘못되었습니다. Vercel 환경변수 GITHUB_TOKEN 을 확인하세요.');
  if (res.status === 429) throw new AppError(429, 'GITHUB_RATE_LIMIT', 'GitHub 요청 한도를 넘었습니다. 잠시 후 다시 시도하세요.');
  if (res.status === 403 || res.status === 404) {
    const forWrite = (init.method ?? 'GET') !== 'GET';
    if (forWrite)
      throw badRequest(
        'GITHUB_PERMISSION',
        'GitHub 저장소를 수정할 권한이 없습니다. GitHub 토큰에 저장소 Administration(쓰기) 권한을 추가해 주세요.',
      );
    if (res.status === 403) throw new AppError(429, 'GITHUB_RATE_LIMIT', 'GitHub 요청 한도를 넘었습니다. 잠시 후 다시 시도하세요.');
  }
  if (!res.ok) throw new AppError(502, 'GITHUB_ERROR', `GitHub 응답 오류 (${res.status})`);
  return res.json() as Promise<T>;
}

/** 저장소 Website(homepage) 바꾸기. 빈 값이면 지운다. */
export async function updateRepoHomepage(fullName: string, homepage: string | null): Promise<void> {
  if (!(process.env.GITHUB_TOKEN ?? '').trim())
    throw badRequest('GITHUB_NOT_CONFIGURED', 'GitHub 토큰이 없어 저장소 Website를 바꿀 수 없습니다.');
  const [owner, repo] = fullName.split('/');
  await githubFetch(`/repos/${encodeURIComponent(owner!)}/${encodeURIComponent(repo!)}`, { method: 'PATCH', body: { homepage: homepage ?? '' } });
}
