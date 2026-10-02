// Guided first minutes: five gentle prompts, each shown until the player does the thing. Never blocks anything.
import type { State } from './economy.ts';
import { statValue } from './goals.ts';

export interface Step { id: string; text: string; done: (s: State) => boolean }

export const STEPS: Step[] = [
  { id: 'plot', text: 'Tap the dashed + square on the grass to buy your first plot.', done: (s) => s.plots.length >= 1 },
  { id: 'plant', text: 'Tap your new plot and plant a Daisy.', done: (s) => s.stats.planted >= 1 },
  { id: 'harvest', text: 'When a gold star appears over the plot, tap the plot to harvest.', done: (s) => statValue(s, 'harvestsTotal') >= 1 },
  { id: 'creature', text: 'Open the Shop and welcome a new creature.', done: (s) => s.stats.creaturesBought >= 1 },
  { id: 'goals', text: 'Tap Goals to see what to do next. Have fun!', done: (s) => s.tutorial.goalsOpened },
];

/** Index of the first step not yet done, or STEPS.length when finished. */
export function currentStep(s: State): number {
  for (let i = 0; i < STEPS.length; i++) if (!STEPS[i].done(s)) return i;
  return STEPS.length;
}

/** A save that already has progress does not need the tutorial. */
export const alreadyPlaying = (s: State) => s.plots.length > 0 || s.lifetime > 0 || s.stats.planted > 0;
