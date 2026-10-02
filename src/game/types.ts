// Plain data shapes that live in the save file. No logic here, so any module can import them.
export interface Stats {
  harvests: Record<string, number>; // per crop id
  harvestsFlower: number;
  harvestsFruit: number;
  tapHarvests: number;
  planted: number;
  creaturesBought: number;
  plotsBought: number;
  nightsSeen: number;
  sleepSeconds: number; // seconds spent watching creatures sleep at night (the sleep goal counts this)
  nightDay: string; // date of the last night counted
  rainSeen: number;
  rainbowSeen: number;
  tapCreatures: number;
  goalsClaimed: number;
}

/** A cosy to-do. `base` is the stat value when it appeared (for "do N more" goals). */
export interface Goal {
  tpl: string;
  target: number;
  base: number;
  coins: number;
  rep: number;
  xp: number;
  done: boolean;
}

export interface Egg { a: string; b: string; child: string; readyAt: number }

export interface Progress {
  xp: number;
  rep: number;
  stats: Stats;
  goals: Goal[];
  goalSeq: number;
  achieved: Record<string, number>;
  discovered: Record<string, number>;
  daily: { last: string; streak: number };
  skills: Record<string, number>;
  retired: number;
  legacy: number;
  villages: string[];
  tutorial: { step: number; done: boolean; goalsOpened: boolean; seen: boolean };
  eggs: Egg[];
}

export const freshProgress = (): Progress => ({
  xp: 0, rep: 0,
  stats: { harvests: {}, harvestsFlower: 0, harvestsFruit: 0, tapHarvests: 0, planted: 0, creaturesBought: 0, plotsBought: 0, nightsSeen: 0, sleepSeconds: 0, nightDay: '', rainSeen: 0, rainbowSeen: 0, tapCreatures: 0, goalsClaimed: 0 },
  goals: [], goalSeq: 0, achieved: {}, discovered: {}, daily: { last: '', streak: 0 }, skills: {}, retired: 0, legacy: 0, villages: [], tutorial: { step: 0, done: false, goalsOpened: false, seen: false }, eggs: [],
});
