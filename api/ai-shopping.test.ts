import { describe, expect, it, vi } from 'vitest';
import handler from './ai-shopping';

function responseRecorder() {
  const state: { code: number; headers: Record<string, string>; body?: unknown } = {
    code: 200, headers: {},
  };
  const response = {
    status(code: number) { state.code = code; return response; },
    setHeader(name: string, value: string) { state.headers[name] = value; },
    json(body: unknown) { state.body = body; },
  };
  return { state, response };
}

describe('AI shopping HTTP boundary', () => {
  it('rejects non-POST methods and sets safe response headers', async () => {
    const { state, response } = responseRecorder();
    await handler({ method: 'GET' }, response);
    expect(state.code).toBe(405);
    expect(state.headers['X-Content-Type-Options']).toBe('nosniff');
    expect(state.headers.Allow).toBe('POST');
  });

  it('rejects invalid request bodies before provider access', async () => {
    const { state, response } = responseRecorder();
    await handler({ method: 'POST', body: { query: '' } }, response);
    expect(state.code).toBe(400);
    expect(state.body).toMatchObject({ error: 'invalid_request' });
  });

  it('returns an honest empty-catalogue response without calling an AI provider', async () => {
    const { state, response } = responseRecorder();
    await handler({ method: 'POST', body: { query: 'headphones under 5000' } }, response);
    expect(state.code).toBe(200);
    expect(state.body).toMatchObject({
      status: 'no_verified_matches', provider: 'not_called', products: [],
    });
  });

  it('rejects a mismatched configured origin', async () => {
    const previous = process.env.VELMORA_ALLOWED_ORIGIN;
    process.env.VELMORA_ALLOWED_ORIGIN = 'https://shop.example';
    try {
      const { state, response } = responseRecorder();
      await handler({
        method: 'POST',
        headers: { origin: 'https://attacker.example' },
        body: { query: 'headphones' },
      }, response);
      expect(state.code).toBe(403);
      expect(state.body).toMatchObject({ error: 'origin_not_allowed' });
    } finally {
      if (previous === undefined) delete process.env.VELMORA_ALLOWED_ORIGIN;
      else process.env.VELMORA_ALLOWED_ORIGIN = previous;
    }
  });
});
