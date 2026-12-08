// 2026 Q4, residential low-voltage, non-summer. See the site's electricity bill guide.
export function estimateElectricity(kwh) {
  if (!Number.isInteger(kwh) || kwh < 1 || kwh > 1000) return null;
  const basic = kwh <= 200 ? 910 : kwh <= 400 ? 1600 : 7300;
  // Calculate in tenths of a won; avoid binary floating-point truncation.
  const energy = Math.floor((Math.min(kwh, 200) * 1200 +
    Math.max(0, Math.min(kwh - 200, 200)) * 2146 +
    Math.max(0, kwh - 400) * 3073) / 10);
  const climate = 9 * kwh;
  const fuel = 5 * kwh;
  const subtotal = basic + energy + climate + fuel;
  const vat = Math.floor((subtotal + 5) / 10);
  const fund = Math.floor(subtotal * 27 / 10000) * 10;
  return { basic, energy, climate, fuel, vat, fund, total: Math.floor((subtotal + vat + fund) / 10) * 10 };
}

// Additional kWh given explicit effective duty; billed kWh rounded to nearest integer.
export function estimateHeaterCost(baseKwh, watts, hoursPerDay, days, dutyPercent) {
  const base = estimateElectricity(baseKwh);
  const vals = [watts, hoursPerDay, days, dutyPercent];
  if (!base || !vals.every(Number.isFinite) || !Number.isInteger(days) || watts <= 0 || watts > 3000 ||
      hoursPerDay <= 0 || hoursPerDay > 24 || days <= 0 || days > 31 || dutyPercent < 0 || dutyPercent > 100) return null;
  const additionalKwh = watts * hoursPerDay * days * dutyPercent / 100000;
  const total = estimateElectricity(Math.round(baseKwh + additionalKwh));
  if (!total) return null;
  return { additionalKwh, before: base.total, after: total.total, extraWon: total.total - base.total };
}
