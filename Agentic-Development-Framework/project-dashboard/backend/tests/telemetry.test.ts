import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { calculateTokenCostUsd } from '../src/services/telemetryService.js';

describe('calculateTokenCostUsd', () => {
  it('computes exact USD cost using model pricing rule', () => {
    const cost = calculateTokenCostUsd(100_000, 20_000, 50_000, {
      model: 'gemini-3.1-pro',
      tier: 'full',
      inputPer1M: 2.5,
      outputPer1M: 10.0,
      cachedPer1M: 0.625,
    });
    // (0.1 * 2.5) + (0.02 * 10) + (0.05 * 0.625) = 0.25 + 0.20 + 0.03125 = 0.4813
    assert.equal(cost, 0.4813);
  });

  it('uses fallback rate when pricing rule is missing', () => {
    const cost = calculateTokenCostUsd(500_000, 500_000, 0);
    assert.equal(cost, 1.5);
  });
});
