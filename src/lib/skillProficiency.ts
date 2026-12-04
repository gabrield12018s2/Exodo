// Legacy expertise flags are retained until a skill is edited explicitly.
export type SkillProficiency = 0 | 0.5 | 1 | 2;
export function skillProficiency(overrides: Record<string, number>, skill: string, trained: boolean): SkillProficiency {
  const value = overrides[`skillprof:${skill}`];
  if (value === 0 || value === 0.5 || value === 1 || value === 2) return value;
  return overrides[`expertise:${skill}`] === 1 ? 2 : trained ? 1 : 0;
}
export function skillProficiencyBonus(proficiency: number, mode: SkillProficiency): number {
  return Math.floor(proficiency * mode);
}
