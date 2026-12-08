import { expect, test } from 'vitest';
import { estimateElectricity, estimateHeaterCost } from '../src/lib/electricity-estimate.mjs';

test.each([[200,31220],[300,57760],[400,83530],[500,126160]])(
  'matches the published Q4 low-voltage table at %i kWh',
  (kwh, won) => expect(estimateElectricity(kwh)?.total).toBe(won),
);
test.each([0,-1,1001,351.5,NaN])('rejects unsupported usage %s', (kwh) => {
  expect(estimateElectricity(kwh)).toBeNull();
});
test('uses each tier only for its share and moves the base charge at the boundary', () => {
  expect(estimateElectricity(300)).toMatchObject({
    basic: 1600, energy: 45460, climate: 2700, fuel: 1500, vat: 5126, fund: 1380, total: 57760,
  });
  expect(estimateElectricity(201)?.basic).toBe(1600);
  expect(estimateElectricity(401)?.basic).toBe(7300);
});

test('heater calculator charges the extra use across a tier boundary', () => {
  expect(estimateHeaterCost(400,1000,3,30,100)?.extraWon).toBe(
    estimateElectricity(490)!.total - estimateElectricity(400)!.total,
  );
  expect(estimateHeaterCost(300,1000,3,30,50)?.additionalKwh).toBe(45);
  expect(estimateHeaterCost(300,1000,3,30,0)?.extraWon).toBe(0);
  expect(estimateHeaterCost(999,1000,3,30,100)).toBeNull();
});
