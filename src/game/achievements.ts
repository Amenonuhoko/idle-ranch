// Achievements and stickers: milestone badges earned quietly. Pure logic, data in src/content/achievements.json.
import type { State } from './economy.ts';
import { statValue } from './goals.ts';
import levels from '../content/levels.json' with { type: 'json' };

export interface Achievement { id: string; name: string; desc: string; stat: string; atLeast: number; icon: string }
export const XP_PER_STICKER = levels.xp.sticker;

/** Value of a stat for achievements: the goal stats plus a few that only make sense here. */
export function achievementStat(s: State, stat: string, speciesTotal: number): number {
  switch (stat) {
    case 'lifetime': return s.lifetime;
    case 'cropKinds': return Object.values(s.stats.harvests).filter((n) => n > 0).length;
    case 'discoveredAll': return speciesTotal > 0 && Object.keys(s.discovered).length >= speciesTotal ? 1 : 0;
    case 'streak': return s.daily.streak;
    default: return statValue(s, stat);
  }
}

/** Awards every achievement whose target is now met. Returns the ones newly earned (the caller pays XP and shows a toast). */
export function checkAchievements(s: State, defs: Achievement[], speciesTotal: number, now: number): Achievement[] {
  const earned: Achievement[] = [];
  for (const a of defs) {
    if (a.id in s.achieved) continue;
    if (achievementStat(s, a.stat, speciesTotal) >= a.atLeast) { s.achieved[a.id] = now; earned.push(a); }
  }
  return earned;
}
