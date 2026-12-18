// Legacy expertise flags are retained until a skill is edited explicitly.
export type SkillProficiency = 0 | 0.5 | 1 | 2;
export function skillProficiency(overrides: Record<string, number>, skill: string, trained: boolean, levels: readonly ExpertiseLevel[] = []): SkillProficiency {
  const value = overrides[`skillprof:${skill}`];
  if (value === 0 || value === 0.5 || value === 1 || value === 2) return value;
  return overrides[`expertise:${skill}`] === 1 || (trained && levels.some(l => Array.isArray(l.expertise) && l.expertise.includes(skill))) ? 2 : trained ? 1 : levels.filter(l => l.class_key === "bard").length >= 2 ? 0.5 : 0;
}
export function skillProficiencyBonus(proficiency: number, mode: SkillProficiency): number {
  return Math.floor(proficiency * mode);
}

export type ExpertiseLevel = {class_key: string; expertise?: string[]};
export function expertiseGrant(key: string, level: number): number {
  if (key === 'wizard' && level === 2) return 1;
  if (key === 'ranger' && level === 2) return 1;
  if ((key === 'bard' && [2,9].includes(level)) || (key === 'rogue' && [1,6].includes(level)) || (key === 'ranger' && level === 9)) return 2;
  return 0;
}
export const scholarSkills = ['Arcanos','Historia','Investigación','Medicina','Naturaleza','Religión'];
export function classExpertiseCount(levels: readonly ExpertiseLevel[]): number {
  const counts: Record<string,number> = {};
  return levels.reduce((sum,l)=>sum+expertiseGrant(l.class_key, counts[l.class_key]=(counts[l.class_key]??0)+1),0);
}
export const skillAbilityLabels = ["FUE", "DEX", "CON", "INT", "SAB", "CAR"];
