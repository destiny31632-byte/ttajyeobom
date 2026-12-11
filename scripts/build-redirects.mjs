// 글 1편짜리 태그 페이지를 만들지 않으면서, 예전에 색인됐을 수 있는 그 URL들은
// 관련 글 1편으로 301 보냅니다. (얇은 태그 페이지 정리 + 404 양산 방지)
// 내린 글(2026-12-11 품질 대개편)은 src/data/retired-posts.json의 target으로 301 보냅니다.
// Cloudflare의 _redirects 규칙 파일을 dist 루트에 만듭니다. 지원하지 않는 호스팅이면 이 파일은 그냥 무시됩니다.
import fs from 'node:fs';
import path from 'node:path';
import yaml from 'yaml';

const TAG_MIN_POSTS = 2;

function frontmatter(file) {
  const raw = fs.readFileSync(file, 'utf8');
  const m = raw.match(/^---\n([\s\S]*?)\n---/);
  return m ? yaml.parse(m[1]) ?? {} : {};
}

const tagSlug = (tag) => tag.trim().replace(/\s+/g, '-');
const tagPath = (tag) => `/tags/${encodeURIComponent(tagSlug(tag))}/`;

const dir = 'src/content/posts';
const files = (fs.existsSync(dir) ? fs.readdirSync(dir) : []).filter((f) => f.endsWith('.md'));
const all = files.map((f) => ({ slug: f.replace(/\.md$/, ''), data: frontmatter(path.join(dir, f)) }));
const posts = all.filter((p) => !p.data.draft);

const byTag = new Map();
for (const p of posts) for (const t of p.data.tags ?? []) {
  const list = byTag.get(t) ?? [];
  list.push(p);
  byTag.set(t, list);
}

// 예전(내리기 전)에 태그 페이지가 실제로 만들어졌던 태그 = 2편 이상 붙어 있던 태그
const previousCount = new Map();
for (const p of all) for (const t of p.data.tags ?? []) {
  previousCount.set(t, (previousCount.get(t) ?? 0) + 1);
}

const lines = [];

// 1) 내린 글 → 대표 글/카테고리 허브 301 (404 양산 방지, 검색 유입은 남는 글로)
const retiredFile = 'src/data/retired-posts.json';
const retired = fs.existsSync(retiredFile) ? JSON.parse(fs.readFileSync(retiredFile, 'utf8')) : {};
const liveSlugs = new Set(posts.map((p) => p.slug));
let retiredCount = 0;
for (const [slug, meta] of Object.entries(retired)) {
  if (liveSlugs.has(slug)) continue; // 되살린 글은 규칙을 만들지 않는다
  const target = typeof meta === 'string' ? meta : meta?.target;
  if (!target) continue;
  lines.push(`/posts/${slug}/ ${target} 301`);
  lines.push(`/posts/${slug} ${target} 301`);
  retiredCount += 1;
}

// 2) 글 1편만 남은 태그인데 예전에는 페이지가 있던 경우 → 그 글 (얇은 페이지 대신)
let thinTags = 0;
for (const [tag, list] of byTag) {
  if (list.length >= TAG_MIN_POSTS) continue;
  if ((previousCount.get(tag) ?? 0) < TAG_MIN_POSTS) continue;
  lines.push(`${tagPath(tag)} /posts/${list[0].slug}/ 301`);
  thinTags += 1;
}

// 3) 글이 하나도 남지 않은 태그인데 예전에는 페이지가 있던 경우 → 태그 목록
let orphanTags = 0;
for (const [tag, count] of previousCount) {
  if (byTag.has(tag) || count < TAG_MIN_POSTS) continue;
  lines.push(`${tagPath(tag)} /tags/ 301`);
  orphanTags += 1;
}

fs.writeFileSync(path.join('dist', '_redirects'), lines.join('\n') + '\n');
console.log(
  `Redirects: 내린 글 ${retiredCount}개 → 대표 글/허브, 글 1편 태그 ${thinTags}개 → 해당 글, 빈 태그 ${orphanTags}개 → /tags/ (총 ${lines.length}줄)`,
);
