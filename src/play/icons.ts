const paths = {
  myopia: '<circle cx="10" cy="10" r="7"/><path d="m15 15 6 6M7 10h6"/>',
  hyperopia: '<circle cx="10" cy="10" r="7"/><path d="m15 15 6 6M7 10h6m-3-3v6"/>',
  astigmatism: '<path d="M12 2v20M2 12h20M5 5l14 14M5 19 19 5M8 3l8 18M3 16l18-8"/>',
  tunnel: '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="4"/>',
  cataract: '<circle cx="12" cy="12" r="9"/><path d="M9 4v16m3-17v18m3-17v16m3-14v12"/>',
  color: '<circle cx="12" cy="8" r="5.6"/><circle cx="7.5" cy="15.5" r="5.6"/><circle cx="16.5" cy="15.5" r="5.6"/>',
  arrow: '<path d="M3 12h17m-7-7 7 7-7 7"/>',
  back: '<path d="M21 12H4m7-7-7 7 7 7"/>',
  walk: '<circle cx="14" cy="4" r="2"/><path d="m5 13 2-4 5-2 4 5 4 1m-8-6-2 8-5 6m5-7 5 2 2 6"/>',
  pause: '<path d="M8 5v14m8-14v14" stroke-width="4"/>',
  mouse: '<rect x="5" y="2" width="14" height="20" rx="7"/><path d="M12 6v4"/>',
  eye: '<path d="M1 12Q12 -4 23 12 12 28 1 12Z"/><circle cx="12" cy="12" r="4" fill="currentColor" stroke="none"/>',
};
export function symbol(name: keyof typeof paths) {
  return `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${paths[name]}</svg>`;
}
