import type { PaymentMethod, RewardItem, StoreSettings } from './types';

export interface PointsCalculation {
  basePoints: number;
  bonusPoints: number;
  totalPoints: number;
  qualifiesForQrisBonus: boolean;
}

export function calculateEarnedPoints(
  amountIdr: number,
  paymentMethod: PaymentMethod,
  settings: Pick<
    StoreSettings,
    'pointUnitIdr' | 'qrisBonusEnabled' | 'qrisBonusPoints' | 'qrisBonusMinIdr'
  >
): PointsCalculation {
  const safeAmount = Math.max(0, Math.floor(amountIdr));
  const unit = Math.max(1000, Math.floor(settings.pointUnitIdr));
  const basePoints = Math.floor(safeAmount / unit);
  const qualifiesForQrisBonus =
    paymentMethod === 'qris' &&
    settings.qrisBonusEnabled &&
    safeAmount >= settings.qrisBonusMinIdr;
  const bonusPoints = qualifiesForQrisBonus ? Math.max(0, settings.qrisBonusPoints) : 0;

  return {
    basePoints,
    bonusPoints,
    totalPoints: basePoints + bonusPoints,
    qualifiesForQrisBonus,
  };
}

export interface RewardProgress {
  targetReward: RewardItem | null;
  redeemableCount: number;
  pointsNeeded: number;
  progressPercent: number;
}

export function getNextRewardProgress(balance: number, rewards: RewardItem[]): RewardProgress {
  const active = [...rewards]
    .filter((r) => r.isActive)
    .sort((a, b) => a.pointsCost - b.pointsCost);

  if (active.length === 0) {
    return { targetReward: null, redeemableCount: 0, pointsNeeded: 0, progressPercent: 0 };
  }

  const redeemableCount = active.filter((r) => balance >= r.pointsCost).length;
  const nextLocked = active.find((r) => balance < r.pointsCost) ?? active[active.length - 1];
  const pointsNeeded = Math.max(0, nextLocked.pointsCost - balance);
  const progressPercent = Math.min(100, Math.round((balance / nextLocked.pointsCost) * 100));

  return {
    targetReward: nextLocked,
    redeemableCount,
    pointsNeeded,
    progressPercent,
  };
}
