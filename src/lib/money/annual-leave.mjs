/** 미사용 연차수당 = 월 통상임금 ÷ 월 소정근로시간 × 하루 근로시간 × 남은 일수 (시급은 원 미만 반올림) */
export function annualLeavePay(monthlyWage, days, hoursPerDay = 8, monthlyHours = 209) {
  const ok = [monthlyWage, days, hoursPerDay, monthlyHours].every(Number.isFinite);
  if (!ok || monthlyWage <= 0 || monthlyWage > 1e8 || days < 0 || days > 60 || hoursPerDay <= 0 || hoursPerDay > 8 || monthlyHours <= 0) return null;
  const hourly = Math.round(monthlyWage / monthlyHours);
  const daily = Math.round(hourly * hoursPerDay);
  return { hourly, daily, total: Math.round(daily * days) };
}
