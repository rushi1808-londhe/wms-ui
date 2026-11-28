/** design.md §2: warehouse level by occupancy. Compare the unrounded value. */
export type CapacityLevel = 'normal' | 'near' | 'critical';

export const NEAR_CAPACITY_PERCENT = 75; // assumption in design.md; keep configurable here
export const CRITICAL_PERCENT = 90;

export const capacityLevel = (used: number, total: number): CapacityLevel => {
  const pct = total ? (used / total) * 100 : 0;
  return pct >= CRITICAL_PERCENT ? 'critical' : pct >= NEAR_CAPACITY_PERCENT ? 'near' : 'normal';
};

export const CAPACITY_LABEL: Record<CapacityLevel, string> = { normal: 'Normal', near: 'Near capacity', critical: 'Critical' };
