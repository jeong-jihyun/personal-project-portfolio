/** API 호출 래퍼: 같은 출처의 /api/v1 로 요청하고, 표준 오류 응답을 ApiRequestError로 바꾼다. */
import type { ApiError } from '@ppp/shared';

export class ApiRequestError extends Error {
  constructor(
    readonly status: number,
    readonly body: ApiError,
  ) {
    super(body.message);
  }
}

/** timeoutMs: 이 시간 안에 응답이 없으면 끊고 TIMEOUT 오류로 (지정한 요청만) */
export async function api<T>(path: string, init: RequestInit & { timeoutMs?: number } = {}): Promise<T> {
  const { timeoutMs, ...rest } = init;
  const ctrl = timeoutMs ? new AbortController() : null;
  const timer = ctrl ? setTimeout(() => ctrl.abort(), timeoutMs) : undefined;
  let res: Response;
  try {
    res = await fetch(`/api/v1${path}`, {
      credentials: 'same-origin',
      ...rest,
      ...(ctrl ? { signal: ctrl.signal } : {}),
      headers: { 'Content-Type': 'application/json', ...(rest.headers ?? {}) },
    });
  } catch {
    if (ctrl?.signal.aborted) throw new ApiRequestError(0, { code: 'TIMEOUT', message: '서버 응답이 늦어 멈췄습니다.', traceId: '-' });
    throw new ApiRequestError(0, { code: 'NETWORK_ERROR', message: '서버에 연결할 수 없습니다.', traceId: '-' });
  } finally {
    clearTimeout(timer);
  }
  if (res.status === 204) return undefined as T;
  const body = await res.json().catch(() => null);
  if (!res.ok) {
    throw new ApiRequestError(
      res.status,
      body ?? { code: 'HTTP_ERROR', message: `요청에 실패했습니다 (${res.status}).`, traceId: '-' },
    );
  }
  return body as T;
}
