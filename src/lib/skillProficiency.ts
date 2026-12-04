// Legacy expertise flags are retained until a skill is edited explicitly.
export type SkillProficiency = 0 | 0.5 | 1 | 2;
export function skillProficiency(overrides: Record<string, number>, skill: string, trained: boolean, levels: readonly {class_key: string}[] = []): SkillProficiency {
  const value = overrides[`skillprof:${skill}`];
  if (value === 0 || value === 0.5 || value === 1 || value === 2) return value;
  return overrides[`expertise:${skill}`] === 1 ? 2 : trained ? 1 : levels.filter(l => l.class_key === "bard").length >= 2 ? 0.5 : 0;
}
export function skillProficiencyBonus(proficiency: number, mode: SkillProficiency): number {
  return Math.floor(proficiency * mode);
}

export function classExpertiseCount(levels: readonly {class_key: string}[]): number {
  const count = (key: string) => levels.filter(l => l.class_key === key).length;
  return 2 * (Number(count("bard") >= 2) + Number(count("bard") >= 9) + Number(count("rogue") >= 1) + Number(count("rogue") >= 6) + Number(count("ranger") >= 9));
}
export const skillAbilityLabels = ["FUE", "DEX", "CON", "INT", "SAB", "CAR"];
