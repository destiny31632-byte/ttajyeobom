// 이 파일에는 default 외의 export를 두지 마세요. Workers가 값 export를 거부해 사이트 전체가 멈춥니다.
import { canonicalRedirect } from './redirect.js';

export default {
  async fetch(request, env) {
    const target = canonicalRedirect(request.url);
    if (target) return Response.redirect(target, 301);
    return env.ASSETS.fetch(request);
  },
};
