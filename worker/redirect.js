// workers.dev 주소로 들어온 요청을 대표 도메인으로 모읍니다.
// 같은 사이트가 두 주소에서 열리면 검색엔진과 광고 심사에서 중복 사이트로 보일 수 있습니다.
const CANONICAL_HOST = 'ttajyeobom.com';

/** @param {string} requestUrl @returns {string | null} 이동할 주소. 이동이 필요 없으면 null */
export function canonicalRedirect(requestUrl) {
  const url = new URL(requestUrl);
  if (!url.hostname.endsWith('.workers.dev')) return null;
  return `https://${CANONICAL_HOST}${url.pathname}${url.search}`;
}
