// 없어진 주소를 남은 페이지로 301 보내는 Cloudflare _redirects 파일을 dist 루트에 만듭니다.
// - 내린 글: src/data/retired-posts.json 의 target
// - 없앤 태그 목록, 예전 분야, 예전 안내 페이지: 아래 고정 규칙
import fs from 'node:fs';
import path from 'node:path';

const FIXED = [
  ['/tags/*', '/posts/'],
  ['/category/public/*', '/category/tax/'],
  ['/category/living/*', '/category/bills/'],
  ['/category/home/*', '/category/bills/'],
  ['/category/it/*', '/posts/'],
  ['/category/travel/*', '/posts/'],
  ['/guides/home-energy/', '/category/bills/'],
  ['/guides/home-energy', '/category/bills/'],
  ['/manage/', '/'],
  ['/manage', '/'],
];

const dir = 'src/content/posts';
const live = new Set(fs.readdirSync(dir).filter((f) => f.endsWith('.md')).map((f) => f.replace(/\.md$/, '')));
const retired = JSON.parse(fs.readFileSync('src/data/retired-posts.json', 'utf8'));

const exists = (target) => fs.existsSync(path.join('dist', ...target.split('/').filter(Boolean), 'index.html'));
const lines = [];
const problems = [];
for (const [slug, { target }] of Object.entries(retired)) {
  if (live.has(slug)) continue; // 되살린 글은 규칙을 만들지 않는다
  if (!exists(target)) problems.push(`${slug} → ${target}`);
  // Cloudflare는 끝 슬래시를 구분하므로 두 주소를 모두 적습니다
  lines.push(`/posts/${slug}/ ${target} 301`, `/posts/${slug} ${target} 301`);
}
for (const [from, to] of FIXED) {
  if (!exists(to)) problems.push(`${from} → ${to}`);
  lines.push(`${from} ${to} 301`);
}
if (problems.length) throw new Error(`이동할 페이지가 없는 규칙:\n${problems.join('\n')}`);

fs.writeFileSync(path.join('dist', '_redirects'), lines.join('\n') + '\n');
console.log(`Redirects: ${lines.length}줄 (내린 글 ${Object.keys(retired).length}편, 없앤 목록 ${FIXED.length}개)`);
