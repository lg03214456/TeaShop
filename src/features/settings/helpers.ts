import type { SystemOption, SystemOptionGroup } from "@/features/settings/types";

export function optionLabels(options: SystemOption[], group: SystemOptionGroup, fallback: string[] = []) {
  const labels = options.filter((option) => option.optionGroup === group && option.isActive).map((option) => option.label);
  return labels.length ? labels : fallback;
}
