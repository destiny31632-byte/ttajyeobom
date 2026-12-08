import { expect, test } from 'vitest';
import { estimateElectricity } from '../src/lib/electricity-estimate.mjs';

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
