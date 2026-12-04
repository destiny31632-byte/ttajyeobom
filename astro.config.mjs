// @ts-check
import path from 'node:path';
import { defineConfig } from 'astro/config';
import { unified } from '@astrojs/markdown-remark';
import remarkGfm from 'remark-gfm';
import { loadEnv } from 'vite';
import { rehypeArticle } from './src/plugins/rehype-article.mjs';
import { readAdConfig } from './src/lib/ads-markup.mjs';
import { resolveSiteUrl } from './src/config/site-url.mjs';

// .env + 실제 환경 변수(Vercel/GitHub Actions)를 함께 읽음
const env = { ...loadEnv(process.env.NODE_ENV ?? 'production', process.cwd(), ''), ...process.env };
const site = resolveSiteUrl(env);
const ads = readAdConfig(env);

export default defineConfig({
  site,
  trailingSlash: 'always',
  build: {
    format: 'directory',
    inlineStylesheets: 'auto',
  },
  // Astro 7 기본값('jsx')은 인라인 요소 사이 공백을 지우므로 HTML 규칙을 유지
  compressHTML: true,
  markdown: {
    syntaxHighlight: false,
    processor: unified({
      // GFM은 그대로 쓰되 단일 물결표(~)를 취소선으로 보지 않게 한다.
      // 기본값(singleTilde: true)이면 '18,000~48,000' 같은 범위 표기가 <del>로 렌더링된다.
      // Astro가 자동으로 넣는 remark-gfm을 끄고(gfm: false) 옵션을 준 remark-gfm을 직접 넣는다.
      gfm: false,
      remarkPlugins: [[remarkGfm, { singleTilde: false }]],
      rehypePlugins: [
        [
          rehypeArticle,
          {
            publicDir: path.resolve('public'),
            siteHost: new URL(site).host,
            ads,
          },
        ],
      ],
    }),
  },
});
