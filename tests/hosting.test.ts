import { expect, test, vi } from 'vitest';
import * as entry from '../worker/index.js';
import { canonicalRedirect } from '../worker/redirect.js';
import { freezeProblems, reviewExpired } from '../automation/lib/publication.ts';

test('workers.dev 주소는 경로와 검색어를 유지한 채 대표 도메인으로 보낸다', () => {
  expect(canonicalRedirect('https://ttajyeobom.destiny31632.workers.dev/posts/a/?q=1')).toBe('https://ttajyeobom.com/posts/a/?q=1');
  expect(canonicalRedirect('https://ttajyeobom.com/posts/a/')).toBeNull();
  expect(canonicalRedirect('https://workers.dev.example.com/')).toBeNull();
});
test('대표 도메인 요청은 정적 파일 응답을 그대로 돌려준다', async () => {
  const asset = new Response('ok');
  const ASSETS = { fetch: vi.fn().mockResolvedValue(asset) };
  expect(await entry.default.fetch(new Request('https://ttajyeobom.com/'), { ASSETS })).toBe(asset);
  const moved = await entry.default.fetch(new Request('https://ttajyeobom.destiny31632.workers.dev/'), { ASSETS });
  expect(moved.status).toBe(301);
  expect(ASSETS.fetch).toHaveBeenCalledTimes(1);
});
test('발행 중지 뒤의 새 글만 막는다', () => {
  const freeze = { frozen: true, since: '2026-12-17T13:00:00+09:00', reason: '' };
  expect(freezeProblems('2026-12-17T08:15:00+09:00', freeze)).toEqual([]);
  expect(freezeProblems('2026-12-18T08:15:00+09:00', freeze)).toHaveLength(1);
  expect(freezeProblems('날짜 아님', freeze)).toHaveLength(1);
  expect(freezeProblems('2026-12-18T08:15:00+09:00', { ...freeze, frozen: false })).toEqual([]);
});
test('Worker 진입 파일은 default만 내보낸다', () => {
  expect(Object.keys(entry)).toEqual(['default']);
});
test('확인 기록은 글이 바뀌기 쉬운 정도에 따라 만료된다', () => {
  const now = new Date('2026-12-18T09:00:00+09:00');
  expect(reviewExpired('2026-12-01T09:00:00+09:00', { volatility: 'high' }, now)).toBeNull();
  expect(reviewExpired('2026-11-01T09:00:00+09:00', { volatility: 'high' }, now)).toContain('30일');
  expect(reviewExpired('2026-11-01T09:00:00+09:00', { volatility: 'medium' }, now)).toBeNull();
  expect(reviewExpired('2026-12-19T09:00:00+09:00', { volatility: 'low' }, now)).toContain('잘못');
  expect(reviewExpired('2026-12-01T09:00:00+09:00', { volatility: 'low', reviewBy: '2026-12-10' }, now)).toContain('reviewBy');
  expect(reviewExpired('2026-12-15T09:00:00+09:00', { volatility: 'low', reviewBy: '2026-12-10' }, now)).toBeNull();
});
