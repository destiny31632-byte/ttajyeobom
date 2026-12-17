// 확인 기록(automation/reviews/<slug>.json)을 남깁니다. 본문과 조사 기록의 해시를 함께 적어서,
// 확인한 뒤에 내용이 바뀌면 publication:check가 막습니다.
// 사용: npm run review:record -- <slug> --reviewer "누가" --method "무엇을 어떻게 대조했는지" [--limits "확인하지 못한 것"]
import fs from 'node:fs';
import path from 'node:path';
import { ROOT } from '../lib/paths.ts';
import { contentHash } from '../lib/publication.ts';

const [slug, ...rest] = process.argv.slice(2);
const option = (name: string) => {
  const i = rest.indexOf(`--${name}`);
  return i >= 0 && rest[i + 1] && !rest[i + 1].startsWith('--') ? rest[i + 1].trim() : undefined;
};
const reviewer = option('reviewer');
const method = option('method');

if (!slug || slug.startsWith('--') || !reviewer || !method) {
  console.error('사용: npm run review:record -- <slug> --reviewer "누가" --method "무엇을 어떻게 대조했는지" [--limits "확인하지 못한 것"]');
  process.exit(2);
}
const postFile = path.join(ROOT, 'src', 'content', 'posts', `${slug}.md`);
const researchFile = path.join(ROOT, 'automation', 'research', `${slug}.json`);
for (const file of [postFile, researchFile]) {
  if (!fs.existsSync(file)) {
    console.error(`파일이 없습니다: ${path.relative(ROOT, file)}`);
    process.exit(2);
  }
}
const research = JSON.parse(fs.readFileSync(researchFile, 'utf8'));
if (research.slug !== slug || !Array.isArray(research.facts) || research.facts.length === 0) {
  console.error('조사 기록의 slug가 다르거나 facts가 비어 있습니다.');
  process.exit(2);
}

const record = {
  approved: true,
  factsVerified: true,
  reviewer,
  checkedAt: new Date().toISOString(),
  contentSha256: contentHash(fs.readFileSync(postFile, 'utf8')),
  researchSha256: contentHash(fs.readFileSync(researchFile, 'utf8')),
  method,
  limits: option('limits') ?? '사람 전문가(세무사·노무사)의 감수는 받지 않았어요.',
};
fs.writeFileSync(path.join(ROOT, 'automation', 'reviews', `${slug}.json`), JSON.stringify(record, null, 2) + '\n');
console.log(`확인 기록 저장: automation/reviews/${slug}.json`);
