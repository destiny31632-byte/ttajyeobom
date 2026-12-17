import { readAdConfig } from '../lib/ads-markup.mjs';
import { CATEGORIES } from './taxonomy';

// import.meta.env 는 Astro 빌드에서만 존재합니다 (Node 스크립트에서 import 하지 마세요 → taxonomy.ts 사용)
const env = (import.meta as any).env ?? {};

/** 문의 이메일: 운영자가 공개해도 되는 주소를 확인한 뒤 여기에 적거나 PUBLIC_CONTACT_EMAIL 로 설정 */
const CONTACT_EMAIL_DEFAULT = 'destiny31632@gmail.com';

export const SITE = {
  name: '따져봄',
  alternateName: 'Ttajyeobom',
  tagline: '월급, 세금, 공과금을 계산해 드려요',
  description: '월급에서 빠지는 돈, 연말정산 환급금, 전기·가스요금을 바로 계산하고 왜 그 금액이 나오는지 쉽게 설명합니다.',
  lang: 'ko',
  locale: 'ko_KR',
  contactEmail: String(env.PUBLIC_CONTACT_EMAIL || CONTACT_EMAIL_DEFAULT).trim(),
  contactUrl: 'https://github.com/destiny31632-byte/ttajyeobom/issues',
  launchDate: '2026-10-01',
  postsPerPage: 20,
  themeColor: '#ffffff',
};

export const ADS = readAdConfig({
  ...env,
  PUBLIC_ADSENSE_CLIENT: env.PUBLIC_ADSENSE_CLIENT || 'ca-pub-1810786965128102',
});

export const VERIFICATION = {
  google: String(env.PUBLIC_GSC_VERIFICATION ?? '6YuJFkTiqo58BJP6RYMaOZ9GUY-Y1W9aJ4cXoSlMc2Y').trim(),
  googleWorkersDev: String(env.PUBLIC_GSC_WORKERS_VERIFICATION ?? 'gV9jiQ73CLhEJGGz5WZqiADL5Wi7HwIFGi0_H_-ctvc').trim(),
  naver: String(env.PUBLIC_NAVER_VERIFICATION ?? 'ba06fa40f0f9ea4eff1ee26361a34ebeb6b4d3c5').trim(),
  bing: String(env.PUBLIC_BING_VERIFICATION ?? '').trim(),
};

export const ANALYTICS = {
  ga4: /^G-[A-Z0-9]{4,}$/.test(String(env.PUBLIC_GA4_ID ?? '')) ? String(env.PUBLIC_GA4_ID) : '',
  cfBeacon: /^[a-f0-9]{32}$/.test(String(env.PUBLIC_CF_BEACON_TOKEN ?? '')) ? String(env.PUBLIC_CF_BEACON_TOKEN) : '',
};

export const NAV = [{ href: '/calc/', label: '계산기' }, ...CATEGORIES.map((c) => ({ href: `/category/${c.slug}/`, label: c.shortName }))];

export const FOOTER_LINKS = [
  { href: '/about/', label: '따져봄 소개' },
  { href: '/author/editor/', label: '운영자' },
  { href: '/editorial-policy/', label: '글을 만드는 방법' },
  { href: '/contact/', label: '문의' },
  { href: '/privacy/', label: '개인정보처리방침' },
  { href: '/terms/', label: '이용약관' },
  { href: '/disclaimer/', label: '면책조항' },
];
