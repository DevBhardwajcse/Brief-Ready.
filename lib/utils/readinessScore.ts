import {
  KICKOFF_PILLARS,
  PILLAR_LABELS,
  type MissingDecision,
  type PillarStatus,
  type ReadinessResult,
  type RiskBand,
  type VerifiedAmbiguity,
  type VerifiedRequirement,
} from '../types/brief';

export function computeReadinessScore(input: {
  confirmedRequirements: VerifiedRequirement[];
  unclearWording: VerifiedAmbiguity[];
  missingDecisions: MissingDecision[];
}): ReadinessResult {
  const pillars: PillarStatus[] = KICKOFF_PILLARS.map((pillar) => {
    const verifiedCount = input.confirmedRequirements.filter(
      (req) => req.pillar === pillar && (req.verified || req.manuallyAdded)
    ).length;

    const blockingMissingCount = input.missingDecisions.filter(
      (gap) => gap.pillar === pillar && gap.severity === 'blocking'
    ).length;

    const importantMissingCount = input.missingDecisions.filter(
      (gap) => gap.pillar === pillar && gap.severity === 'important'
    ).length;

    let state: PillarStatus['state'] = 'missing';
    let points = 0;

    if (verifiedCount >= 1 && blockingMissingCount === 0) {
      state = 'confirmed';
      points = 15;
    } else if (verifiedCount >= 1 && blockingMissingCount >= 1) {
      state = 'partial';
      points = 6;
    }

    return {
      pillar,
      label: PILLAR_LABELS[pillar],
      state,
      points,
      verifiedCount,
      blockingMissingCount,
      importantMissingCount,
    };
  });

  const pillarPoints = pillars.reduce((sum, p) => sum + p.points, 0);
  const clarityBonus = Math.max(0, 10 - input.unclearWording.length * 3);
  const score = Math.min(100, Math.max(0, pillarPoints + clarityBonus));

  let band: RiskBand = 'high';
  let label = 'DO NOT CODE YET · HIGH REWORK RISK';
  if (score >= 75) {
    band = 'ready';
    label = 'BUILD-READY BRIEF';
  } else if (score >= 40) {
    band = 'partial';
    label = 'PARTIAL SCOPE · CLARIFY BEFORE BUILD';
  }

  const confirmedPillarsCount = pillars.filter((p) => p.state === 'confirmed').length;

  const nonManualRequirements = input.confirmedRequirements.filter((r) => !r.manuallyAdded);
  const totalQuotesCount = nonManualRequirements.length + input.unclearWording.length;
  const verifiedQuotesCount =
    nonManualRequirements.filter((r) => r.verified).length +
    input.unclearWording.filter((u) => u.verified).length;

  const integrityPercent =
    totalQuotesCount === 0
      ? 100
      : Math.round((verifiedQuotesCount / totalQuotesCount) * 100);

  return {
    score,
    pillarPoints,
    clarityBonus,
    band,
    label,
    pillars,
    confirmedPillarsCount,
    verifiedQuotesCount,
    totalQuotesCount,
    integrityPercent,
  };
}
