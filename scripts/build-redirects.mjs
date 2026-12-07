// 글 1편짜리 태그 페이지를 만들지 않으면서, 예전에 색인됐을 수 있는 그 URL들은
// 관련 글 1편으로 301 보냅니다. (얇은 태그 페이지 정리 + 404 양산 방지)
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
const posts = fs
  .readdirSync(dir)
  .filter((f) => f.endsWith('.md'))
  .map((f) => ({ slug: f.replace(/\.md$/, ''), data: frontmatter(path.join(dir, f)) }))
  .filter((p) => !p.data.draft);

const byTag = new Map();
for (const p of posts) for (const t of p.data.tags ?? []) {
  const list = byTag.get(t) ?? [];
  list.push(p);
  byTag.set(t, list);
}

const lines = [];
for (const [tag, list] of byTag) {
  if (list.length >= TAG_MIN_POSTS) continue;
  lines.push(`${tagPath(tag)} /posts/${list[0].slug}/ 301`);
}

fs.writeFileSync(path.join('dist', '_redirects'), lines.join('\n') + '\n');
console.log(`Redirects: ${lines.length} single-post tag URLs → 해당 글`);
