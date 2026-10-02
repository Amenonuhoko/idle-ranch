// Daily gift: a small present for opening the ranch on a new day. The streak softens: a missed day costs one step, never everything.
import type { State } from './economy.ts';

/** Local calendar day as "YYYY-M-D". */
export const dayKey = (d: Date) => d.getFullYear() + '-' + (d.getMonth() + 1) + '-' + d.getDate();
export const dayBefore = (key: string) => {
  const [y, m, d] = key.split('-').map(Number);
  return dayKey(new Date(y, m - 1, d - 1));
};

export const STREAK_CAP = 7;
export const GIFT_SECONDS = 300; // a day-1 gift is about five minutes of income

export function isDue(s: State, today: string) { return s.daily.last !== today; }

/** The streak the player would have if they claimed today. */
export function nextStreak(s: State, today: string): number {
  if (s.daily.last === '') return 1;
  if (s.daily.last === dayBefore(today)) return s.daily.streak + 1;
  return Math.max(1, s.daily.streak - 1); // missed a day or more: step back one, never to zero
}

export const giftCoins = (income: number, streak: number, mult = 1) => Math.max(50, Math.round(income * GIFT_SECONDS * (1 + 0.25 * (Math.min(streak, STREAK_CAP) - 1)) * mult));

/** Pays today's gift. Returns what was paid, or null if it was already claimed today. */
export function claimDaily(s: State, income: number, today: string, mult = 1): { coins: number; streak: number } | null {
  if (!isDue(s, today)) return null;
  const streak = nextStreak(s, today);
  const coins = giftCoins(income, streak, mult);
  s.daily = { last: today, streak };
  s.coins += coins; s.lifetime += coins;
  return { coins, streak };
}
