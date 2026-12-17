// 정적 페이지 목록 (sitemap, 페이지 하단의 고친 날, readiness 검사가 함께 참고)
export const STATIC_PAGES = [
  { href: '/about/', title: '따져봄 소개', updated: '2026-12-18' },
  { href: '/author/editor/', title: '운영자 소개', updated: '2026-12-18' },
  { href: '/editorial-policy/', title: '글을 만드는 방법', updated: '2026-12-18' },
  { href: '/contact/', title: '문의', updated: '2026-12-18' },
  { href: '/privacy/', title: '개인정보처리방침', updated: '2026-12-18' },
  { href: '/terms/', title: '이용약관', updated: '2026-12-18' },
  { href: '/disclaimer/', title: '면책조항', updated: '2026-12-18' },
];

export function getStaticPage(pathname: string) {
  const page = STATIC_PAGES.find((p) => p.href === pathname);
  if (!page) throw new Error(`static-pages.ts 에 없는 페이지: ${pathname}`);
  return page;
}

/** 현재 사이트를 서비스하는 호스팅 사업자 (빌드 환경으로 자동 판별) */
export function hostingProvider() {
  const env = typeof process !== 'undefined' ? process.env : {};
  if (env.CF_PAGES || env.WORKERS_CI || env.HOSTING_PROVIDER === 'cloudflare') {
    return {
      name: 'Cloudflare, Inc.',
      country: '미국',
      privacyUrl: 'https://www.cloudflare.com/privacypolicy/',
    };
  }
  return {
    name: 'Vercel Inc.',
    country: '미국',
    privacyUrl: 'https://vercel.com/legal/privacy-policy',
  };
}
