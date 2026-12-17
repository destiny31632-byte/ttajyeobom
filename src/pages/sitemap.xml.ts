import type { APIContext } from 'astro';
import { CALCULATORS } from '../config/calculators';
import { CATEGORIES } from '../config/taxonomy';
import { categoryUrl, getPublishedPosts, lastModified, postUrl } from '../lib/posts';
import { STATIC_PAGES } from '../lib/static-pages';

// 직접 만든 sitemap.xml: 발행 글은 실제 수정일(updatedDate)을 lastmod 로 사용합니다.
// 검색과 404 페이지는 제외합니다.
export async function GET(context: APIContext) {
  const site = context.site!;
  const posts = (await getPublishedPosts()).filter((p) => !p.data.draft);
  const newest = new Date(Math.max(...posts.map((p) => lastModified(p).valueOf())));
  const abs = (path: string) => new URL(path, site).href;
  const iso = (d: Date) => d.toISOString();

  const entries: { loc: string; lastmod?: string }[] = [];
  entries.push({ loc: abs('/'), lastmod: iso(newest) });
  entries.push({ loc: abs('/posts/'), lastmod: iso(newest) });
  for (const c of CATEGORIES) {
    const list = posts.filter((p) => p.data.category === c.slug);
    if (list.length) entries.push({ loc: abs(categoryUrl(c.slug)), lastmod: iso(new Date(Math.max(...list.map((p) => lastModified(p).valueOf())))) });
  }
  entries.push({ loc: abs('/calc/'), lastmod: CALCULATORS.map((c) => c.updated).sort().at(-1) });
  for (const c of CALCULATORS) entries.push({ loc: abs(c.href), lastmod: c.updated });
  for (const page of STATIC_PAGES) entries.push({ loc: abs(page.href), lastmod: page.updated });
  for (const p of posts) entries.push({ loc: abs(postUrl(p)), lastmod: iso(lastModified(p)) });

  const xml =
    `<?xml version="1.0" encoding="UTF-8"?>\n` +
    `<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n` +
    entries
      .map((e) => `  <url><loc>${e.loc}</loc>${e.lastmod ? `<lastmod>${e.lastmod}</lastmod>` : ''}</url>`)
      .join('\n') +
    `\n</urlset>\n`;
  return new Response(xml, { headers: { 'Content-Type': 'application/xml; charset=utf-8' } });
}
