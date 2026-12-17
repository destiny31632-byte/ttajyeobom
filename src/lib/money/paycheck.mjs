// 월급 실수령액: 4대보험 근로자 몫 + 근로소득 간이세액표 + 지방소득세
// 세액은 소득세법 시행령 별표 2(2026. 2. 27. 개정)의 계산 방식을 그대로 옮겼고,
// tests/paycheck.test.ts 에서 공식 표의 모든 구간과 대조합니다.

export const INSURANCE = {
  2026: { pension: 0.0475, health: 0.03595, careRatio: 0.1314, employment: 0.009, pensionMin: 410000, pensionMax: 6590000 },
  // 2027년: 국민연금·건강보험은 확정, 장기요양(13.90%)은 의결 뒤 공포 전, 고용보험은 현행 0.9% 기준
  2027: { pension: 0.05, health: 0.03595, careRatio: 0.139, employment: 0.009, pensionMin: 410000, pensionMax: 6590000 },
};

// 부동소수 오차로 10원이 깎이지 않도록 아주 작은 값을 더한 뒤 자릅니다.
const floor10 = (x) => Math.floor((x + 1e-6) / 10) * 10;

export function earnedIncomeDeduction(gross) {
  if (gross <= 5e6) return gross * 0.7;
  if (gross <= 15e6) return 3.5e6 + (gross - 5e6) * 0.4;
  if (gross <= 45e6) return 7.5e6 + (gross - 15e6) * 0.15;
  if (gross <= 100e6) return 12e6 + (gross - 45e6) * 0.05;
  return Math.min(20e6, 14.75e6 + (gross - 100e6) * 0.02);
}

const BRACKETS = [
  [14e6, 0.06, 0],
  [50e6, 0.15, 1.26e6],
  [88e6, 0.24, 5.76e6],
  [150e6, 0.35, 15.44e6],
  [300e6, 0.38, 19.94e6],
  [500e6, 0.4, 25.94e6],
  [1000e6, 0.42, 35.94e6],
  [Infinity, 0.45, 65.94e6],
];
export function progressiveTax(base) {
  if (base <= 0) return 0;
  const [, rate, off] = BRACKETS.find(([limit]) => base <= limit);
  return base * rate - off;
}

/** 간이세액표가 미리 반영하는 특별소득공제 등 (공제대상가족 1명 / 2명 / 3명 이상) */
function tableSpecialDeduction(gross, family) {
  const k = Math.min(family, 3) - 1;
  const base = [3.1e6, 3.6e6, 5e6][k];
  let s;
  if (gross <= 45e6) s = base + gross * [0.04, 0.04, 0.07][k] - Math.max(0, gross - 30e6) * 0.05;
  else if (gross <= 70e6) s = base + gross * [0.015, 0.02, 0.05][k];
  else s = base + gross * [0.005, 0.01, 0.03][k];
  if (k === 2 && gross > 40e6) s += (gross - 40e6) * 0.04;
  return s;
}

function tableTax(monthly, family) {
  const gross = monthly * 12;
  // 간이세액표 자체는 국민연금 4.5%, 기준소득월액 상한 449만 원으로 만들어져 있습니다.
  const pension = Math.min(4490000, Math.floor(monthly / 1000) * 1000) * 0.045 * 12;
  const base = Math.max(0, gross - earnedIncomeDeduction(gross) - 1.5e6 * family - pension - tableSpecialDeduction(gross, family));
  const tax = progressiveTax(base);
  const credit = tax <= 500000 ? tax * 0.55 : 275000 + (tax - 500000) * 0.3;
  let limit = 660000;
  if (gross > 70e6) limit = Math.max(500000, 630000 - (gross - 70e6) * 0.5);
  else if (gross > 55e6) limit = Math.max(630000, 660000 - (gross - 55e6) * 0.5);
  return floor10((tax - Math.min(credit, limit)) / 12);
}

const HIGH = [
  [14e6, 10e6, 25000, 0.98 * 0.35],
  [28e6, 14e6, 1397000, 0.98 * 0.38],
  [30e6, 28e6, 6610600, 0.98 * 0.4],
  [45e6, 30e6, 7394600, 0.4],
  [87e6, 45e6, 13394600, 0.42],
  [Infinity, 87e6, 31034600, 0.45],
];

/**
 * 근로소득 간이세액(월, 100% 기준)
 * @param {number} monthly 비과세를 뺀 월급여
 * @param {number} family 본인을 포함한 공제대상가족 수
 * @param {number} children 그중 8세 이상 20세 이하 자녀 수
 */
export function withholdingTax(monthly, family = 1, children = 0) {
  if (!(monthly >= 770000)) return 0;
  const lookup = (n) => {
    if (monthly >= 10e6) {
      const top = tableTax(10e6, n);
      if (monthly === 10e6) return top;
      const [, from, add, rate] = HIGH.find(([limit]) => monthly <= limit);
      return floor10(top + add + (monthly - from) * rate);
    }
    // 표는 구간마다 가운데 금액으로 세액을 계산합니다.
    const step = monthly < 1.5e6 ? 5000 : monthly < 3e6 ? 10000 : 20000;
    const from = Math.floor(monthly / step) * step;
    const tax = tableTax(from + step / 2, n);
    return tax < 1000 ? 0 : tax;
  };
  const n = Math.max(1, Math.floor(family));
  // 11명을 넘으면 10명 세액과 11명 세액의 차이를 넘는 사람 수만큼 뺍니다.
  let tax = n <= 11 ? lookup(n) : lookup(11) - (lookup(10) - lookup(11)) * (n - 11);
  if (children === 1) tax -= 20830;
  else if (children >= 2) tax -= 45830 + (children - 2) * 33330;
  return Math.max(0, tax);
}

export function insurancePremiums(monthly, year = 2026) {
  const r = INSURANCE[year];
  const pensionBase = Math.min(r.pensionMax, Math.max(r.pensionMin, Math.floor(monthly / 1000) * 1000));
  const pension = floor10(pensionBase * r.pension);
  const health = floor10(monthly * r.health);
  const care = floor10(health * r.careRatio);
  const employment = floor10(monthly * r.employment);
  return { pension, health, care, employment, total: pension + health + care + employment };
}

/** 세전 월급에서 실제로 받는 돈 */
export function takeHome({ monthly, nonTaxable = 0, family = 1, children = 0, year = 2026 }) {
  const valid = [monthly, nonTaxable, family, children].every(Number.isFinite);
  if (!valid || monthly < 100000 || monthly > 100e6 || nonTaxable < 0 || nonTaxable > monthly || family < 1 || family > 20 || children < 0 || children >= family || !INSURANCE[year]) return null;
  const taxable = monthly - nonTaxable;
  const insurance = insurancePremiums(taxable, year);
  const incomeTax = withholdingTax(taxable, family, children);
  const localTax = floor10(incomeTax * 0.1);
  const deductions = insurance.total + incomeTax + localTax;
  return { gross: monthly, taxable, ...insurance, insurance: insurance.total, incomeTax, localTax, deductions, net: monthly - deductions };
}
