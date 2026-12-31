import { DailyPlan, DailyPlanItem } from "@/types/environment";

function isDailyPlanItem(item: unknown): item is DailyPlanItem {
  if (typeof item !== "object" || item === null) return false;
  const candidate = item as Partial<DailyPlanItem>;
  return (
    typeof candidate.section === "string" &&
    candidate.section.length > 0 &&
    typeof candidate.activity === "string" &&
    candidate.activity.length > 0
  );
}

/** Validates untrusted JSON payloads representing a structured 3-section daily plan. */
export function isValidDailyPlan(value: unknown): value is DailyPlan {
  if (typeof value !== "object" || value === null) return false;
  const plan = value as Partial<DailyPlan>;
  return Array.isArray(plan.items) && plan.items.length > 0 && plan.items.every(isDailyPlanItem);
}
