// 2026년 귀속 연말정산 추정. 세액공제·소득공제 규칙은 각 글의 출처(소득세법·조세특례제한법)를 따릅니다.
import { INSURANCE, earnedIncomeDeduction, insurancePremiums, progressiveTax, withholdingTax } from './paycheck.mjs';

const won = (x) => Math.max(0, Math.floor(Number.isFinite(x) ? x : 0));

/** 근로소득세액공제 (소득세법 제59조) */
export function earnedIncomeCredit(tax, gross) {
  const credit = tax <= 1.3e6 ? tax * 0.55 : 715000 + (tax - 1.3e6) * 0.3;
  let limit = 740000;
  if (gross > 120e6) limit = Math.max(200000, 500000 - (gross - 120e6) * 0.5);
  else if (gross > 70e6) limit = Math.max(500000, 660000 - (gross - 70e6) * 0.5);
  else if (gross > 33e6) limit = Math.max(660000, 740000 - (gross - 33e6) * 0.008);
  return Math.min(credit, limit);
}

/**
 * 신용카드 등 소득공제 (조세특례제한법 제126조의2). 총급여 25%까지는 공제율이 낮은 결제부터 채웁니다.
 * 기본 한도를 넘긴 금액은 전통시장·대중교통 사용액의 40%와 추가 한도 안에서 더 인정합니다.
 * @param {{credit?: number, debit?: number, market?: number}} use 신용카드 / 체크카드·현금영수증 / 전통시장·대중교통
 * @param {number} kids 기본공제를 받는 20세 이하 자녀 수 (한도를 올리는 기준)
 */
export function cardDeduction(gross, use, kids = 0) {
  const credit = won(use.credit);
  const debit = won(use.debit);
  const market = won(use.market);
  let threshold = gross * 0.25;
  const take = (amount) => {
    const used = Math.min(amount, threshold);
    threshold -= used;
    return amount - used;
  };
  const fromCredit = take(credit) * 0.15;
  const fromDebit = take(debit) * 0.3;
  const fromMarket = take(market) * 0.4;
  const sum = fromCredit + fromDebit + fromMarket;
  const counted = Math.min(2, Math.max(0, kids));
  const basic = gross <= 70e6 ? 3e6 + counted * 5e5 : 2.5e6 + counted * 2.5e5;
  const extra = gross <= 70e6 ? 3e6 : 2e6;
  const total = Math.min(sum, basic) + Math.min(Math.max(0, sum - basic), market * 0.4, extra);
  return { total, threshold: gross * 0.25, used: credit + debit + market, shortfall: threshold, basicLimit: basic };
}

function annualInsurance(gross) {
  const p = insurancePremiums(gross / 12, 2026);
  return { pension: p.pension * 12, health: (p.health + p.care) * 12, employment: p.employment * 12 };
}

const FIELDS = ['credit', 'debit', 'market', 'rent', 'pension', 'irp', 'medicalOwn', 'medicalFamily', 'education', 'insurance', 'donation', 'housingSavings', 'jeonse'];

function solve(input, omit = '') {
  const v = Object.fromEntries(FIELDS.map((f) => [f, won(input[f])]));
  if (omit === 'card') v.credit = v.debit = v.market = 0;
  if (omit === 'rent') v.rent = 0;
  if (omit === 'pension') v.pension = v.irp = 0;
  if (omit === 'medical') v.medicalOwn = v.medicalFamily = 0;
  if (omit === 'education') v.education = 0;
  if (omit === 'insurance') v.insurance = 0;
  if (omit === 'donation') v.donation = 0;
  if (omit === 'housing') v.housingSavings = v.jeonse = 0;
  const { gross } = input;
  const family = omit === 'family' ? 1 : input.family;
  const children = omit === 'family' || omit === 'children' ? 0 : input.children;

  const income = gross - earnedIncomeDeduction(gross);
  const ins = annualInsurance(gross);
  const card = cardDeduction(gross, v, omit === 'family' ? 0 : input.kids);

  // 전세대출 원리금 40% + 청약저축 40%(연 300만 원까지, 총급여 7천만 원 이하), 합쳐서 400만 원
  const jeonse = Math.min(4e6, v.jeonse * 0.4);
  const savings = gross <= 70e6 ? Math.min(4e6 - jeonse, Math.min(3e6, v.housingSavings) * 0.4) : 0;

  const low = gross <= 55e6;
  const pensionPaid = Math.min(9e6, Math.min(6e6, v.pension) + v.irp);
  const floor = gross * 0.03;
  const familyMedical = Math.min(7e6, Math.max(0, v.medicalFamily - floor));
  const ownMedical = Math.max(0, v.medicalOwn - Math.max(0, floor - v.medicalFamily));

  // 일반기부금은 근로소득금액의 30%까지 (종교단체에만 냈다면 10%까지라 화면에서 따로 안내)
  const donation = Math.min(v.donation, income * 0.3);

  const credits = {
    children: children === 0 ? 0 : children === 1 ? 250000 : 550000 + (children - 2) * 400000,
    pension: pensionPaid * (low ? 0.15 : 0.12),
    insurance: Math.min(1e6, v.insurance) * 0.12,
    medical: (familyMedical + ownMedical) * 0.15,
    education: v.education * 0.15,
    donation: Math.min(donation, 1e7) * 0.15 + Math.max(0, donation - 1e7) * 0.3,
    rent: gross <= 80e6 ? Math.min(1e7, v.rent) * (low ? 0.17 : 0.15) : 0,
  };

  const finish = (special) => {
    const base = Math.max(0, income - 1.5e6 * family - ins.pension - (special ? ins.health + ins.employment + jeonse : 0) - card.total - savings);
    const tax = Math.floor(progressiveTax(base));
    const work = earnedIncomeCredit(tax, gross);
    const itemised = special ? credits.insurance + credits.medical + credits.education + credits.donation + credits.rent : 130000;
    const other = credits.children + credits.pension + itemised;
    const raw = progressiveTax(base);
    // exact: 원 미만을 버리기 전 값. 항목별로 줄어든 세금을 비교할 때만 씁니다.
    const exact = Math.max(0, raw - earnedIncomeCredit(raw, gross) - other);
    return { base, tax, work, exact, final: Math.max(0, Math.floor(tax - work - other)), standard: !special };
  };
  const itemised = finish(true);
  const standard = finish(false);
  const best = standard.final < itemised.final ? standard : itemised;
  return { ...best, income, card, credits };
}

/**
 * 연말정산 추정
 * @param {Record<string, number>} input gross(총급여), family(본인 포함 기본공제 인원), kids(기본공제를 받는 20세 이하 자녀), children(그중 자녀세액공제 대상인 2006~2016년생), prepaid(이미 낸 소득세, 없으면 간이세액표로 추정) 외 공제 항목의 연간 금액
 */
export function yearEndTax(input) {
  const { gross, family = 1, children = 0, kids = children } = input;
  if (![gross, family, children, kids].every(Number.isFinite) || gross < 1e6 || gross > 1e9 || family < 1 || family > 15 || children < 0 || children > kids || kids >= family) return null;
  const full = { ...input, family, children, kids };
  const result = solve(full);
  const estimated = !(input.prepaid >= 0);
  const prepaid = estimated ? withholdingTax(gross / 12, family, children) * 12 : won(input.prepaid);
  const local = (x) => Math.floor((x * 0.1) / 10) * 10;
  const refund = prepaid - result.final + local(prepaid) - local(result.final);

  // 항목을 하나씩 빼고 다시 계산해 그 항목이 줄여 준 세금을 구합니다 (지방소득세 포함).
  const effect = (key) => Math.round((solve(full, key).exact - result.exact) * 1.1);
  const items = [
    ['family', family > 1],
    ['children', children > 0],
    ['card', result.card.used > 0],
    ['rent', won(input.rent) > 0],
    ['pension', won(input.pension) + won(input.irp) > 0],
    ['medical', won(input.medicalOwn) + won(input.medicalFamily) > 0],
    ['education', won(input.education) > 0],
    ['insurance', won(input.insurance) > 0],
    ['donation', won(input.donation) > 0],
    ['housing', won(input.housingSavings) + won(input.jeonse) > 0],
  ]
    .filter(([, on]) => on)
    .map(([key]) => ({ key, saved: effect(key) }));

  return {
    base: result.base,
    tax: result.tax,
    final: result.final,
    finalWithLocal: result.final + local(result.final),
    prepaid,
    prepaidWithLocal: prepaid + local(prepaid),
    estimated,
    standard: result.standard,
    card: result.card,
    refund,
    items,
  };
}

export const RULE_YEAR = 2026;
export { INSURANCE };
