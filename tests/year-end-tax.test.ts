import { describe, expect, it } from 'vitest';
import { cardDeduction, earnedIncomeCredit, yearEndTax } from '../src/lib/money/year-end-tax.mjs';
import { earnedIncomeDeduction, progressiveTax } from '../src/lib/money/paycheck.mjs';

describe('연말정산 계산', () => {
  it('공제가 없는 총급여 4,000만 원을 손으로 계산한 값과 맞춘다', () => {
    // 월 3,333,333원: 국민연금 158,310 · 건강 119,830 · 장기요양 15,740 · 고용 30,000
    const income = 40_000_000 - 11_250_000;
    const special = income - 1_500_000 - 158_310 * 12 - (119_830 + 15_740 + 30_000) * 12;
    expect(special).toBe(23_363_440);
    const tax = Math.floor(special * 0.15 - 1_260_000);
    expect(tax).toBe(2_244_516);
    const credit = Math.min(715_000 + (tax - 1_300_000) * 0.3, 740_000 - 7_000_000 * 0.008);
    expect(credit).toBe(684_000);
    const r = yearEndTax({ gross: 40_000_000 })!;
    expect(r.base).toBe(23_363_440);
    expect(r.tax).toBe(2_244_516);
    expect(r.final).toBe(1_560_516);
    expect(r.standard).toBe(false);
  });

  it('카드 공제는 낮은 공제율부터 25% 문턱을 채운다', () => {
    const c = cardDeduction(50_000_000, { credit: 14_000_000, debit: 7_000_000, market: 2_000_000 });
    // (1,400만 − 1,250만) × 15% + 700만 × 30% + 200만 × 40%
    expect(c.total).toBeCloseTo(225_000 + 2_100_000 + 800_000, 5);
    expect(cardDeduction(50_000_000, { credit: 12_000_000 })).toMatchObject({ total: 0, shortfall: 500_000 });
  });

  it('카드 공제 한도는 자녀 수와 총급여로 달라지고 추가 한도는 전통시장·대중교통 몫만 인정한다', () => {
    const big = { debit: 60_000_000 };
    expect(cardDeduction(50_000_000, big, 0).total).toBe(3_000_000);
    expect(cardDeduction(50_000_000, big, 1).total).toBe(3_500_000);
    expect(cardDeduction(50_000_000, big, 3).total).toBe(4_000_000);
    expect(cardDeduction(90_000_000, big, 2).total).toBe(3_000_000);
    expect(cardDeduction(50_000_000, { ...big, market: 2_000_000 }, 0).total).toBe(3_800_000);
  });

  it('카드 한도는 20세 이하 자녀로, 자녀세액공제는 대상 자녀로 따로 센다', () => {
    const base = { gross: 50_000_000, family: 3, debit: 40_000_000 };
    const r = yearEndTax({ ...base, kids: 2, children: 1 })!;
    expect(r.card.basicLimit).toBe(4_000_000);
    expect(r.items.find((i) => i.key === 'children')!.saved).toBe(275_000);
    expect(yearEndTax({ ...base, kids: 1, children: 2 })).toBeNull();
    expect(yearEndTax({ ...base, kids: 3, children: 0 })).toBeNull();
  });

  it('월세 공제율과 한도, 총급여 제한을 지킨다', () => {
    const saved = (gross: number, rent: number) => yearEndTax({ gross, rent })!.items.find((i) => i.key === 'rent')!.saved;
    // 720만 원 × 17% × 1.1
    expect(saved(50_000_000, 7_200_000)).toBe(Math.round(1_224_000 * 1.1));
    expect(saved(60_000_000, 12_000_000)).toBe(Math.round(1_500_000 * 1.1));
    expect(saved(90_000_000, 12_000_000)).toBe(0);
  });

  it('연금저축은 600만 원, IRP를 합쳐 900만 원까지만 센다', () => {
    const saved = (p: object) => yearEndTax({ gross: 50_000_000, ...p })!.items.find((i) => i.key === 'pension')!.saved;
    expect(saved({ pension: 9_000_000 })).toBe(Math.round(900_000 * 1.1));
    expect(saved({ pension: 9_000_000, irp: 9_000_000 })).toBe(Math.round(1_350_000 * 1.1));
  });

  it('의료비는 총급여 3%를 넘는 금액부터 센다', () => {
    const saved = (p: object) => yearEndTax({ gross: 50_000_000, ...p })!.items.find((i) => i.key === 'medical')!.saved;
    expect(saved({ medicalFamily: 1_500_000 })).toBe(0);
    expect(saved({ medicalFamily: 2_500_000 })).toBe(Math.round(150_000 * 1.1));
    expect(saved({ medicalOwn: 2_000_000, medicalFamily: 500_000 })).toBe(Math.round(150_000 * 1.1));
  });

  it('기부금은 근로소득금액의 30%까지만 센다', () => {
    const saved = yearEndTax({ gross: 40_000_000, donation: 10_000_000 })!.items.find((i) => i.key === 'donation')!.saved;
    // 2,875만 × 30% = 862.5만, × 15% × 1.1
    expect(saved).toBe(1_423_125);
  });

  it('세금이 0이면 공제를 더 넣어도 줄어들 세금이 없다', () => {
    const r = yearEndTax({ gross: 14_000_000, rent: 6_000_000 })!;
    expect(r.final).toBe(0);
    expect(r.refund).toBe(r.prepaidWithLocal);
  });

  it('입력한 기납부세액을 추정값보다 먼저 쓴다', () => {
    expect(yearEndTax({ gross: 40_000_000, prepaid: 2_000_000 })!.refund).toBe(2_200_000 - (1_560_516 + 156_050));
    expect(yearEndTax({ gross: 40_000_000 })!.estimated).toBe(true);
    expect(yearEndTax({ gross: NaN })).toBeNull();
  });

  it('근로소득공제·세율·세액공제 구간이 끊기지 않는다', () => {
    for (const x of [5e6, 15e6, 45e6, 100e6]) expect(earnedIncomeDeduction(x + 1) - earnedIncomeDeduction(x)).toBeLessThan(1);
    for (const x of [14e6, 50e6, 88e6, 150e6, 300e6, 500e6, 1000e6]) expect(progressiveTax(x + 1) - progressiveTax(x)).toBeLessThan(1);
    expect(earnedIncomeCredit(5e6, 33e6)).toBe(740_000);
    expect(earnedIncomeCredit(5e6, 70e6)).toBe(660_000);
    expect(earnedIncomeCredit(5e6, 200e6)).toBe(200_000);
  });
});
