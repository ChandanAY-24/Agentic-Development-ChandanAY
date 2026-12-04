export interface ModelPricingRule {
  model: string;
  tier: 'lean' | 'standard' | 'full';
  inputPer1M: number;
  outputPer1M: number;
  cachedPer1M: number;
}

export function calculateTokenCostUsd(
  inputTokens: number,
  outputTokens: number,
  cachedTokens: number,
  pricing?: ModelPricingRule
): number {
  if (!pricing) {
    return Number((((inputTokens + outputTokens) / 1_000_000) * 1.5).toFixed(4));
  }
  const cost =
    (inputTokens / 1_000_000) * pricing.inputPer1M +
    (outputTokens / 1_000_000) * pricing.outputPer1M +
    (cachedTokens / 1_000_000) * pricing.cachedPer1M;
  return Number(cost.toFixed(4));
}
