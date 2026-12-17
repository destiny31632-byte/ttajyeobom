import { setTimeout as sleep } from 'node:timers/promises';

export async function waitForBuild<T extends { buildId: string }>(
  read: () => Promise<T>, expectedId: string | undefined, wait: boolean,
  delay: () => Promise<unknown> = () => sleep(6000),
): Promise<T> {
  // Cloudflare가 새 배포를 모든 곳에 퍼뜨리는 데 15초가 넘게 걸린 적이 있어 2분까지 기다립니다.
  const attempts = wait && expectedId ? 20 : 1;
  for (let attempt = 0; attempt < attempts; attempt++) {
    const actual = await read();
    if (!expectedId || actual.buildId === expectedId) return actual;
    if (attempt + 1 < attempts) {
      console.log(`배포 반영 대기: ${attempt + 1}/${attempts}`);
      await delay();
    }
  }
  throw new Error('라이브 사이트의 빌드가 로컬 검증 빌드와 다릅니다.');
}
