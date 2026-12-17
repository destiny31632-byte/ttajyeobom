import { describe, expect, it } from 'vitest';
import { estimateGas, gasUsageFromBill } from '../src/lib/money/gas.mjs';
import { annualLeavePay } from '../src/lib/money/annual-leave.mjs';

describe('가스요금', () => {
  it('열량 단가, 기본요금, 부가세를 차례로 더한다', () => {
    expect(estimateGas(100)).toMatchObject({ usage: 95_164, total: 106_055 });
    expect(estimateGas(0)!.total).toBe(1_375);
    expect(estimateGas(-1)).toBeNull();
  });
  it('청구액에서 사용량을 거꾸로 구한다', () => {
    for (const m3 of [30, 87, 150]) expect(gasUsageFromBill(estimateGas(m3)!.total)).toBeCloseTo(m3, 2);
  });
});

describe('연차수당', () => {
  it('최저임금 월급이면 하루치가 고시된 일급과 같다', () => {
    expect(annualLeavePay(2_156_880, 1)!.daily).toBe(82_560);
    expect(annualLeavePay(3_000_000, 5)).toEqual({ hourly: 14_354, daily: 114_832, total: 574_160 });
    expect(annualLeavePay(0, 5)).toBeNull();
  });
});
