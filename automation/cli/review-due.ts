// 며칠 안에 확인 기한이 끝나는 글을 보여 줍니다. 기한이 지난 글이 하나라도 있으면 배포가 막힙니다.
// 사용: npm run review:due -- [일수, 기본 7]
import { loadPosts } from '../lib/content.ts';
import { reviewProblems } from '../lib/publication.ts';

const days = Number(process.argv[2] ?? 7);
if (!Number.isFinite(days) || days < 0) {
  console.error('일수는 0 이상의 숫자여야 합니다.');
  process.exit(2);
}
const later = new Date(Date.now() + days * 86400000);
const due: string[] = [];
for (const post of loadPosts({ includeDrafts: false })) {
  const expired = (when: Date) => reviewProblems(post, when).filter((p) => /확인한 기록 필요|reviewBy|확인한 날짜/.test(p));
  const now = expired(new Date());
  const soon = expired(later);
  if (now.length) due.push(`지남: ${post.slug} — ${now.join('; ')}`);
  else if (soon.length) due.push(`${days}일 안: ${post.slug} — ${soon.join('; ')}`);
}
due.sort();
due.forEach((line) => console.log(line));
console.log(`다시 확인할 글: ${due.length}편`);
