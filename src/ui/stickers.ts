// Little die-cut stickers for achievements: a coloured disc with a white border and a simple drawn symbol. Pure strings, no assets.
const COLORS = ['#f4b6d2', '#ffd166', '#8fcf9a', '#9fc4f0', '#c7b5ee', '#f6a56b', '#8fd3e8', '#e8a0a0'];

const ICONS: Record<string, string> = {
  house: '<path d="M5 12 12 5l7 7v7H5z"/><path d="M10 19v-5h4v5"/>',
  flower: '<circle cx="12" cy="12" r="2.2"/><circle cx="12" cy="6.5" r="2.4"/><circle cx="12" cy="17.5" r="2.4"/><circle cx="6.5" cy="12" r="2.4"/><circle cx="17.5" cy="12" r="2.4"/>',
  moon: '<path d="M16 5a8 8 0 1 0 3 12 7 7 0 0 1-3-12z"/>',
  berry: '<circle cx="9" cy="14" r="3.5"/><circle cx="15" cy="14" r="3.5"/><circle cx="12" cy="9" r="3.5"/>',
  sprout: '<path d="M12 20v-9"/><path d="M12 11c0-4 3-6 7-6 0 4-3 6-7 6z"/><path d="M12 14c0-3-2-5-6-5 0 3 2 5 6 5z"/>',
  hand: '<path d="M8 12V6a1.5 1.5 0 0 1 3 0v5m0-2V5a1.5 1.5 0 0 1 3 0v6m0-3a1.5 1.5 0 0 1 3 0v6c0 3-2 5-5 5s-5-2-6-4l-2-4a1.5 1.5 0 0 1 3-1l1 2"/>',
  heart: '<path d="M12 19s-7-4.5-7-9.5A3.8 3.8 0 0 1 12 7a3.8 3.8 0 0 1 7 2.500C19 14.500 12 19 12 19z"/>',
  crown: '<path d="M5 17 4 8l5 4 3-6 3 6 5-4-1 9z"/><path d="M5 20h14"/>',
  book: '<path d="M5 5h6a2 2 0 0 1 2 2v12a2 2 0 0 0-2-2H5z"/><path d="M19 5h-6"/><path d="M19 5v12h-6"/>',
  star: '<path d="M12 4.500 14.300 9.500 19.500 10 15.700 13.600 16.700 18.800 12 16.200 7.300 18.800 8.300 13.600 4.500 10 9.700 9.500z"/>',
  drop: '<path d="M12 4s6 6 6 10a6 6 0 0 1-12 0c0-4 6-10 6-10z"/>',
  rainbow: '<path d="M4 18a8 8 0 0 1 16 0"/><path d="M7.500 18a4.500 4.500 0 0 1 9 0"/>',
  coin: '<circle cx="12" cy="12" r="7"/><circle cx="12" cy="12" r="3.500"/>',
  sun: '<circle cx="12" cy="12" r="3.500"/><path d="M12 4v2M12 18v2M4 12h2M18 12h2M6.300 6.300l1.400 1.400M16.300 16.300l1.400 1.400M17.700 6.300l-1.400 1.400M7.700 16.300l-1.400 1.400"/>',
};

const hash = (s: string) => { let h = 0; for (const c of s) h = (h * 31 + c.charCodeAt(0)) >>> 0; return h; };

/** An earned sticker; `earned` false draws the grey outline version. */
export function stickerSvg(icon: string, id: string, earned: boolean, size = 64): string {
  const color = earned ? COLORS[hash(id) % COLORS.length] : '#d9d2cf';
  const art = ICONS[icon] ?? ICONS.star;
  return '<svg viewBox="0 0 64 64" width="' + size + '" height="' + size + '" aria-hidden="true">' +
    '<circle cx="32" cy="34" r="27" fill="#2c1f3a" opacity=".12"/>' +
    '<circle cx="32" cy="32" r="28" fill="#fff"/><circle cx="32" cy="32" r="24" fill="' + color + '"/>' +
    (earned ? '<g transform="translate(14 14) scale(1.5)" fill="#fff" stroke="#5b4636" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round">' + art + '</g>'
      : '<g transform="translate(14 14) scale(1.5)" fill="none" stroke="#fff" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" opacity=".8">' + art + '</g>') +
    '</svg>';
}
