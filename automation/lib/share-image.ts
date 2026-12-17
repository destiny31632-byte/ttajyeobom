// 공유 이미지(1200x630)에 쓰는 종이 배경과 글자 그리기
import sharp from 'sharp';

export const WIDTH = 1200;
export const HEIGHT = 630;
export const COLORS = { ink: '#17212b', ink2: '#4b5966', paper: '#ffffff', desk: '#eef1f4', line: '#d3dae1', mark: '#ffe34d', red: '#c92f21', pen: '#1f4fd8' };

const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

/** 한글은 글자마다 줄이 바뀔 수 있어, 띄어쓰기에서만 바뀌도록 글자 사이를 붙여 둡니다 */
const keepWords = (text: string) => text.split(' ').map((w) => [...w].join('\u2060')).join(' ');

/** 윈도에서는 맑은 고딕, GitHub Actions(우분투)에서는 나눔고딕을 씁니다 */
const FONTS = 'Malgun Gothic,NanumGothic,Noto Sans CJK KR,';

export async function textPng(text: string, size: number, color: string, width: number, bold = false) {
  const { data, info } = await sharp({
    text: { text: `<span foreground="${color}">${esc(keepWords(text))}</span>`, font: `${FONTS} ${bold ? 'Bold ' : ''}${size}`, width, rgba: true, dpi: 72, spacing: Math.round(size * 0.18), wrap: 'word' },
  })
    .png()
    .toBuffer({ resolveWithObject: true });
  return { data, width: info.width, height: info.height };
}

/** 책상 위 종이 한 장. markFrom 을 주면 그 높이에 형광펜 줄을 긋습니다 */
export function shareSvg({ markFrom = 0, markWidth = 0, markHeight = 42 } = {}) {
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${WIDTH}" height="${HEIGHT}">
  <rect width="${WIDTH}" height="${HEIGHT}" fill="${COLORS.paper}"/>
  <rect width="${WIDTH}" height="14" fill="${COLORS.ink}"/>
  <rect x="90" y="68" width="48" height="48" rx="6" fill="${COLORS.mark}"/>
  <path d="M100.5 92.8l9.3 9.4L128.2 81.5" fill="none" stroke="${COLORS.ink}" stroke-width="6.3" stroke-linecap="square"/>
  <rect x="90" y="548" width="1020" height="2" fill="${COLORS.line}"/>
  ${markFrom ? `<rect x="84" y="${markFrom}" width="${markWidth}" height="${markHeight}" fill="${COLORS.mark}"/>` : ''}
</svg>`;
}
