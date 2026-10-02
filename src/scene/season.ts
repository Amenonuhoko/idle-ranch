// The season, by the real calendar (northern half of the world), or ?season=spring|summer|autumn|winter to preview one.
// It only changes how the world looks: tree crowns, grass, hills, ground, how many wildflowers, what drifts on the wind, snow for rain.
export type Season = 'spring' | 'summer' | 'autumn' | 'winter';
const ALL: Season[] = ['spring', 'summer', 'autumn', 'winter'];
const asked = new URLSearchParams(location.search).get('season') as Season | null;
export const SEASON: Season = asked && ALL.includes(asked) ? asked
  : (['winter', 'winter', 'spring', 'spring', 'spring', 'summer', 'summer', 'summer', 'autumn', 'autumn', 'autumn', 'winter'] as Season[])[new Date().getMonth()];

export const LOOK = {
  spring: { crown: ['#a3d391', '#8bc283'], blossom: '#f7bfd8', grass: ['#a9c98a', '#9bbf7c', '#b5d296'], ground: ['#c9dbae', '#c3d6a8', '#cfe0b4'], hillTint: '#d6ecb4', hillMix: 0.25, flowers: 80, drift: ['#f7bfd8', '#ffffff', '#fbd3e3'] },
  summer: { crown: ['#8db58a', '#76a07a'], blossom: '', grass: ['#a9c98a', '#9bbf7c', '#b5d296'], ground: ['#c9dbae', '#c3d6a8', '#cfe0b4'], hillTint: '#ffffff', hillMix: 0, flowers: 60, drift: ['#a9c98a', '#b5d296', '#8db58a'] },
  autumn: { crown: ['#ecab52', '#dd8443'], blossom: '', grass: ['#c5c680', '#b6b96f', '#d0d28d'], ground: ['#d6d6a4', '#cfcf9c', '#dddcae'], hillTint: '#e2c476', hillMix: 0.45, flowers: 22, drift: ['#ecab52', '#dd8443', '#f3cf6b'] },
  winter: { crown: ['#eef4f6', '#d9e6ec'], blossom: '', grass: ['#d7e2d4', '#c9d8cb', '#e2ebdf'], ground: ['#eef3f4', '#e6edf0', '#f6f9fa'], hillTint: '#f4f8fa', hillMix: 0.85, flowers: 0, drift: ['#ffffff', '#f2f7fa', '#ffffff'] },
}[SEASON];
/** In winter the rain falls as snow. */
export const SNOW = SEASON === 'winter';
