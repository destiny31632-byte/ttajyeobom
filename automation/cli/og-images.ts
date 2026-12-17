// 글마다 다른 공유 이미지 생성. 사용: npm run assets:og [-- slug ...]
// 제목(화제 검증은 주장과 판정)을 종이 한 장에 크게 보여 줍니다.
import fs from 'node:fs';
import path from 'node:path';
import sharp from 'sharp';
import { CATEGORIES } from '../../src/config/taxonomy.ts';
import { loadPosts } from '../lib/content.ts';
import { ROOT } from '../lib/paths.ts';
import { COLORS, shareSvg, textPng } from '../lib/share-image.ts';

const OUT_DIR = path.join(ROOT, 'public', 'images', 'og');

async function main() {
  const only = process.argv.slice(2).filter((a) => !a.startsWith('--'));
  const posts = loadPosts().filter((p) => (only.length ? only.includes(p.slug) : !p.data.draft));
  fs.mkdirSync(OUT_DIR, { recursive: true });
  for (const post of posts) {
    const { title, verdict, category } = post.data as { title: string; category: string; verdict?: { claim: string; result: string } };
    const label = CATEGORIES.find((c) => c.slug === category)?.name ?? '';
    const heading = verdict ? `“${verdict.claim}”` : title;
    let size = 76;
    let text = await textPng(heading, size, COLORS.ink, 1020, true);
    while (text.height > 300 && size > 48) text = await textPng(heading, (size -= 4), COLORS.ink, 1020, true);
    const top = 168;
    const below = top + text.height + 34;
    const stampColor = verdict?.result === '틀림' ? COLORS.red : verdict?.result === '맞음' ? COLORS.pen : COLORS.ink;
    const layers: sharp.OverlayOptions[] = [
      { input: (await textPng('따져봄', 34, COLORS.ink, 400, true)).data, left: 156, top: 76 },
      { input: text.data, left: 90, top },
      { input: (await textPng(`${label}  ·  ttajyeobom.com`, 28, COLORS.ink2, 900)).data, left: 90, top: 570 },
    ];
    if (verdict) {
      const stamp = await textPng(verdict.result, 46, stampColor, 500, true);
      const w = stamp.width + 56;
      const h = stamp.height + 40;
      const box = Buffer.from(
        `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}"><rect x="3" y="3" width="${w - 6}" height="${h - 6}" rx="8" fill="${verdict.result === '일부만 맞음' ? COLORS.mark : COLORS.paper}" stroke="${stampColor}" stroke-width="5"/></svg>`,
      );
      layers.push({ input: await sharp(box).composite([{ input: stamp.data, left: 28, top: 20 }]).png().toBuffer(), left: 90, top: Math.min(below, 440) });
    }
    await sharp(Buffer.from(shareSvg()))
      .composite(layers)
      .png({ compressionLevel: 9, palette: true })
      .toFile(path.join(OUT_DIR, `${post.slug}.png`));
  }
  console.log(`공유 이미지 ${posts.length}개 생성`);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
