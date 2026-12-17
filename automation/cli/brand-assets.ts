// 파비콘·로고·기본 공유 이미지 생성. 한 번 실행해 결과를 커밋합니다. 사용: npm run assets:brand
import fs from 'node:fs';
import path from 'node:path';
import sharp from 'sharp';
import { COLORS, HEIGHT, WIDTH, shareSvg, textPng } from '../lib/share-image.ts';

const pub = path.resolve('public');

const logoSvg = (size: number, rx = 4) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32" width="${size}" height="${size}">
  <rect width="32" height="32" rx="${rx}" fill="${COLORS.mark}"/>
  <path d="M7 16.5l6.2 6.3L25.5 9" fill="none" stroke="${COLORS.ink}" stroke-width="4.2" stroke-linecap="square" stroke-linejoin="miter"/>
</svg>`;

async function main() {
  fs.writeFileSync(path.join(pub, 'favicon.svg'), logoSvg(32));
  await sharp(Buffer.from(logoSvg(32))).png().toFile(path.join(pub, 'favicon-32.png'));
  // 아이폰 홈 화면 아이콘은 기기가 모서리를 자르므로 꽉 채웁니다.
  await sharp(Buffer.from(logoSvg(180, 0))).png().toFile(path.join(pub, 'apple-touch-icon.png'));
  await sharp(Buffer.from(logoSvg(512, 0))).png().toFile(path.join(pub, 'logo-512.png'));

  const title = await textPng('내 월급, 통장에는\n얼마 들어올까?', 86, COLORS.ink, 1020, true);
  const sub = await textPng('월급 · 세금 · 공과금 계산', 36, COLORS.ink2, 1020);
  await sharp(Buffer.from(shareSvg({ markFrom: 354, markWidth: 590 })))
    .composite([
      { input: title.data, left: 88, top: 190 },
      { input: sub.data, left: 90, top: 452 },
      { input: (await textPng('따져봄', 40, COLORS.ink, 400, true)).data, left: 154, top: 70 },
    ])
    .png({ compressionLevel: 9, palette: true })
    .toFile(path.join(pub, 'og-default.png'));
  console.log(`브랜드 이미지 생성 완료 (${WIDTH}x${HEIGHT})`);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
