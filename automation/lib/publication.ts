import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { runGate } from '../quality/gate.ts';
import { readResearch, evidenceNumbers } from './research-file.ts';
import { type PostFile } from './content.ts';
import { ROOT } from './paths.ts';

// Windows와 GitHub Linux의 줄바꿈 차이로 실제 내용이 같은 승인을 무효화하지 않습니다.
export const contentHash = (text: string) => crypto.createHash('sha256').update(text.replace(/\r\n/g, '\n')).digest('hex');
export interface PublishingFreeze { frozen: boolean; since: string; reason: string }
/** 새 글 발행 중지 설정. 파일이 없거나 형식이 잘못되면 오류로 배포를 멈춥니다. */
export function readPublishingFreeze(): PublishingFreeze {
  const value = JSON.parse(fs.readFileSync(path.join(ROOT, 'automation', 'config', 'publishing-freeze.json'), 'utf8'));
  if (typeof value.frozen !== 'boolean' || !Number.isFinite(Date.parse(value.since))) throw new Error('publishing-freeze.json 형식 오류');
  return value;
}
/** 발행 중지 시각 뒤에 발행일이 잡힌 글은 누가 push했더라도 배포하지 않습니다. */
export function freezeProblems(pubDate: string | Date, freeze: PublishingFreeze): string[] {
  if (!freeze.frozen) return [];
  const published = new Date(pubDate).getTime();
  return Number.isFinite(published) && published <= Date.parse(freeze.since) ? [] : ['신규 발행 중지 중 (automation/config/publishing-freeze.json)'];
}

// 확인한 날부터 다시 확인해야 하는 날까지. 자주 바뀌는 글일수록 짧습니다.
// (예전에는 모든 글이 7일이라, 바뀐 내용이 없어도 날짜만 새로 적게 되는 문제가 있었습니다.)
export const REVIEW_DAYS = { high: 30, medium: 90, low: 180 } as const;

export function reviewExpired(checkedAt: string, data: { volatility?: string; reviewBy?: string | Date }, now = new Date()): string | null {
  const checked = Date.parse(checkedAt);
  const days = (now.getTime() - checked) / 86400000;
  const limit = REVIEW_DAYS[(data.volatility ?? 'medium') as keyof typeof REVIEW_DAYS] ?? REVIEW_DAYS.high;
  if (!Number.isFinite(days) || days < 0) return '확인한 날짜가 잘못됨';
  if (days > limit) return `${limit}일 안에 확인한 기록 필요`;
  // 글마다 정해 둔 재확인 날짜가 지났다면 그 뒤에 다시 확인했어야 합니다.
  const due = data.reviewBy ? new Date(data.reviewBy).getTime() + 86400000 : Infinity;
  if (now.getTime() > due && checked < due) return '글에 적힌 재확인 날짜(reviewBy)가 지남';
  return null;
}

export function reviewProblems(post: PostFile, now = new Date()): string[] {
  const problems: string[] = [];
  const research = readResearch(post.slug);
  if (!research || research.slug !== post.slug || !research.facts?.length) problems.push('조사 기록 없음');
  if (research?.conflicts?.some((c) => c.resolution?.status !== 'resolved')) problems.push('미해결 출처 충돌');
  const file = path.join(ROOT, 'automation', 'reviews', `${post.slug}.json`);
  try {
    const review = JSON.parse(fs.readFileSync(file, 'utf8'));
    if (review.approved !== true || typeof review.reviewer !== 'string' || !review.reviewer.trim() || review.factsVerified !== true) problems.push('사실 검증 승인 없음');
    const expired = reviewExpired(review.checkedAt, post.data as { volatility?: string; reviewBy?: string }, now);
    if (expired) problems.push(expired);
    if (review.contentSha256 !== contentHash(fs.readFileSync(post.file, 'utf8'))) problems.push('검증 이후 본문 변경');
    const researchText = fs.readFileSync(path.join(ROOT, 'automation', 'research', `${post.slug}.json`), 'utf8');
    if (review.researchSha256 !== contentHash(researchText)) problems.push('검증 이후 조사 기록 변경');
  } catch { problems.push('검증 승인 기록 없음 또는 형식 오류'); }
  return problems;
}

export async function evaluatePublication(post: PostFile, allPosts: PostFile[], online: boolean) {
  const problems = reviewProblems(post);
  if (!online) problems.push('출처 온라인 확인을 생략한 실행에서는 발행 금지');
  const report = await runGate(post, {
    allPosts, forAutoPublish: true, online,
    evidenceNumbers: evidenceNumbers(readResearch(post.slug)),
  });
  if (!report.pass) problems.push(...report.failures);
  // 응답 없음·차단·서버 오류도 자동 발행에서는 검증 성공으로 처리하지 않습니다.
  if (report.checks.some((c) => c.id.startsWith('sources-') && c.status !== 'pass')) problems.push('출처 검사 미통과');
  return { pass: problems.length === 0, problems, report };
}
