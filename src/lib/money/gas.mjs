// 도시가스(서울 주택용) 요금 계산. 2026년 11월 1일 사용분부터의 단가 기준.
export const GAS = { unit: 22.5268, base: 1250, correction: 0.994, heat: 42.5, asOf: '2026년 11월 사용분' };

/** 사용량(㎥) → 부가세 포함 청구액(원). 원 단위 반올림 */
export function estimateGas(m3) {
  if (!Number.isFinite(m3) || m3 < 0 || m3 > 1000) return null;
  const mj = m3 * GAS.correction * GAS.heat;
  const usage = Math.round(mj * GAS.unit);
  const total = Math.round((usage + GAS.base) * 1.1);
  return { m3, mj, usage, base: GAS.base, vat: total - usage - GAS.base, total };
}

/** 청구액(원) → 사용량(㎥). 고지서 금액으로 거꾸로 구할 때 */
export function gasUsageFromBill(won) {
  if (!Number.isFinite(won) || won < GAS.base * 1.1 || won > 1000000) return null;
  return (won / 1.1 - GAS.base) / (GAS.correction * GAS.heat * GAS.unit);
}
