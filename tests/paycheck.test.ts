import { describe, expect, it } from 'vitest';
import table from './fixtures/withholding-table-2026.json';
import { insurancePremiums, takeHome, withholdingTax } from '../src/lib/money/paycheck.mjs';

describe('근로소득 간이세액표', () => {
  it('공식 표의 모든 구간과 10원 안에서 일치한다', () => {
    let cells = 0;
    const off: string[] = [];
    for (const row of table.rows) {
      for (let family = 1; family <= 11; family++) {
        const mine = withholdingTax(row[0] * 1000, family);
        const official = row[1 + family];
        cells++;
        if (mine !== official) off.push(`${row[0]}/${family}: ${mine} vs ${official}`);
        expect(Math.abs(mine - official), `${row[0]}천원 ${family}명`).toBeLessThanOrEqual(10);
      }
    }
    expect(cells).toBe(6765);
    // 공식 표의 반올림 방식 때문에 10원이 다른 칸은 네 곳뿐입니다.
    expect(off.length).toBeLessThanOrEqual(4);
  });

  it('월 1,000만 원 구간과 그 위 구간식을 따른다', () => {
    expect([1, 2, 3, 11].map((n) => withholdingTax(10_000_000, n))).toEqual([1_507_400, 1_431_570, 1_200_840, 960_840]);
    // 1,507,400 + 1,000,000 × 98% × 35% + 25,000
    expect(withholdingTax(11_000_000, 1)).toBe(1_875_400);
  });

  it('8~20세 자녀 세액을 빼고 0원 아래로 내려가지 않는다', () => {
    expect(withholdingTax(3_500_000, 4, 0)).toBe(49_340);
    expect(withholdingTax(3_500_000, 4, 2)).toBe(49_340 - 45_830);
    expect(withholdingTax(2_000_000, 3, 1)).toBe(0);
  });
});

describe('4대보험과 실수령액', () => {
  it('월 300만 원의 근로자 부담을 해마다 다르게 계산한다', () => {
    expect(insurancePremiums(3_000_000, 2026)).toMatchObject({ pension: 142_500, health: 107_850, care: 14_170, employment: 27_000, total: 291_520 });
    expect(insurancePremiums(3_000_000, 2027).total).toBe(299_840);
  });
  it('국민연금은 기준소득월액 상한에서 멈춘다', () => {
    expect(insurancePremiums(9_000_000, 2026).pension).toBe(insurancePremiums(6_590_000, 2026).pension);
  });
  it('받는 돈과 빠지는 돈을 더하면 세전 월급이다', () => {
    const r = takeHome({ monthly: 3_200_000, nonTaxable: 200_000, family: 1 })!;
    expect(r.taxable).toBe(3_000_000);
    expect(r.incomeTax).toBe(74_350);
    expect(r.localTax).toBe(7_430);
    expect(r.net + r.deductions).toBe(3_200_000);
    expect(r.net).toBe(2_826_700);
  });
  it('말이 안 되는 입력은 계산하지 않는다', () => {
    expect(takeHome({ monthly: NaN })).toBeNull();
    expect(takeHome({ monthly: 3_000_000, family: 1, children: 1 })).toBeNull();
  });
});
