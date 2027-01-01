const icons = {
  studio: 'M3 21l2-6L17 3a2.8 2.8 0 014 4L9 19z M14 6l4 4M5 15l4 4M13 21h8',
  lab: 'M9 3h6m-5 0v7L4 19q-1 2 2 2h12q3 0 2-2l-6-9V3M7 14h10',
  templates: 'M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h7v7h-7z',
  library: 'M3 4v16M8 4v16M13 4v16m3-15 5 14',
  help: 'M22 12a10 10 0 11-20 0 10 10 0 0120 0M9 9a3 3 0 116 0c0 2-3 2-3 4m0 3v.2',
  save: 'M5 3h12l4 4v12q0 2-2 2H5q-2 0-2-2V5q0-2 2-2M7 21v-8h10v8M8 3v5h7V3',
  download: 'M12 3v12m-5-5 5 5 5-5M3 15v4a2 2 0 002 2h14a2 2 0 002-2v-4',
  upload: 'M12 16V3m-5 5 5-5 5 5M3 15v4a2 2 0 002 2h14a2 2 0 002-2v-4',
  down: 'm6 9 6 6 6-6',
  right: 'm9 6 6 6-6 6',
  up: 'm6 15 6-6 6 6',
  folder: 'M3 6q0-2 2-2h5l2 3h7q2 0 2 2v9q0 2-2 2H5q-2 0-2-2ZM3 10h18',
  undo: 'm8 5-5 5 5 5M3 10h10q7 0 7 7v1',
  redo: 'm16 5 5 5-5 5m5-5H11q-7 0-7 7v1',
  cursor: 'm4 3 16 9-8 1-4 8z',
  hand: 'M8 12V5a1.6 1.6 0 013.2 0v6m0-6V3a1.6 1.6 0 013.2 0v8m0-6a1.6 1.6 0 013.2 0v7m0-4a1.6 1.6 0 013.2 0v6a8 8 0 01-14 5l-4-7a1.8 1.8 0 013-2L8 13',
  brush: 'M10 14c-4-2-6 0-6 3q0 2-2 3 10 2 9-5zm-1-1L18 3q4-3 3 2l-10 10',
  eraser: 'M8 21l-5-5q-1-1 0-2L14 3q1-1 2 0l5 5q1 1 0 2L10 21H8zm0-12 8 7m-6 5h11',
  fill: 'm4 3 8 8M8 5l2-2 9 9-9 9-9-9 7-7M2 12h16m3 3q-4 5 0 5 4 0 0-5',
  dropper: 'M14 6l3-3q4-2 4 3l-3 4m-6-6 8 8M14 6 4 16l-1 5 5-1L18 10',
  line: 'M5 19 19 5M6 19a1 1 0 11-2 0 1 1 0 012 0M20 5a1 1 0 11-2 0 1 1 0 012 0',
  rect: 'M5 4h14q2 0 2 2v12q0 2-2 2H5q-2 0-2-2V6q0-2 2-2Z',
  circle: 'M21 12a9 9 0 11-18 0 9 9 0 0118 0',
  sticker: 'M4 6q0-3 3-3h7m7 8v2q0 2-2 4l-2 2q-2 2-4 2H7q-3 0-3-3V6m9 15v-5q0-3 3-3h5M16 5h6m-3-3v6',
  layers: 'm12 3 10 5-10 5L2 8zM2 12l10 5 10-5M2 16l10 5 10-5',
  map: 'm3 6 6-3 6 3 6-3v15l-6 3-6-3-6 3zM9 3v15m6-12v15',
  globe: 'M22 12a10 10 0 11-20 0 10 10 0 0120 0M2 12h20M12 2c-6 5-6 15 0 20 6-5 6-15 0-20Z',
  grid: 'M3 3h18v18H3zM9 3v18M15 3v18M3 9h18M3 15h18',
  expand: 'M4 9V4h5m6 0h5v5M4 15v5h5m6 0h5v-5',
  shrink: 'M9 4v5H4m16 0h-5V4M9 20v-5H4m16 0h-5v5',
  minus: 'M5 12h14',
  plus: 'M5 12h14M12 5v14',
  close: 'm6 6 12 12M18 6 6 18',
  fit: 'M3 7V3h4M3 17v4h4M17 3h4v4m0 10v4h-4M7 8h10v8H7z',
  reset: 'M3 11a9 9 0 119 10q-5 0-7-4M3 4v7h7',
  play: 'M6 4v16l14-8z',
  pause: 'M7 5v14M17 5v14',
  orbit: 'M18 12a6 6 0 11-12 0 6 6 0 0112 0M5 10C-7 23 29 8 19 8',
  settings:
    'M3 6h5m4 0h9M3 12h11m4 0h3M3 18h4m4 0h10M12 6a2 2 0 11-4 0 2 2 0 014 0m6 6a2 2 0 11-4 0 2 2 0 014 0m-7 6a2 2 0 11-4 0 2 2 0 014 0',
  camera: 'M3 7h4l2-3h6l2 3h4v13H3zM16 13a4 4 0 11-8 0 4 4 0 018 0',
  image:
    'M4 3h16q1 0 1 1v16q0 1-1 1H4q-1 0-1-1V4q0-1 1-1M3 17l5-5 3 3 5-6 5 6M10 8a1.5 1.5 0 11-3 0 1.5 1.5 0 013 0',
  sun: 'M17 12a5 5 0 11-10 0 5 5 0 0110 0M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.5 1.5m11 11L19 19M5 19l1.5-1.5m11-11L19 5',
  sunset: 'M3 18h18M6 21h12M12 5V2M5 7l2 2m10 0 2-2M2 14h2m16 0h2M7 15a5 5 0 0110 0',
  moon: 'M21 14A9 9 0 1110 3a8 8 0 0011 11',
  ruler: 'M2 15 15 2l7 7L9 22ZM6 11l3 3m0-6 2 2m1-5 3 3',
  dot: 'M4 5h.5m7 0h.5m7 0h.5M4 12h.5m7 0h.5m7 0h.5M4 19h.5m7 0h.5m7 0h.5',
  check: 'm4 12 5 5L20 6',
  trash: 'M3 6h18M9 6V3h6v3m4 0-1 15H6L5 6m5 4v7m4-7v7',
  key: 'M2 5h20v14H2zM5 9h.3m3 0h.3m3 0h.3m3 0h.3m3 0h.3M5 12h.3m3 0h.3m3 0h.3m3 0h.3m3 0h.3M8 15h8',
  mouse: 'M5 10a7 7 0 0114 0v4a7 7 0 01-14 0zM12 6v4',
  swap: 'M4 8h15l-4-4M20 16H5l4 4',
  copy: 'M8 8h13v13H8zM3 15V3h12',
  eye: 'M2 12Q12-4 22 12 12 28 2 12ZM15 12a3 3 0 11-6 0 3 3 0 016 0',
  eyeoff: 'M3 3l18 18M6 7l-4 5q7 10 15 5M11 5q5-1 11 7l-2 3',
  info: 'M22 12a10 10 0 11-20 0 10 10 0 0120 0M12 16v-5m0-4v.1',
  cube: 'M12 2l9 5v10l-9 5-9-5V7zM3 7l9 5 9-5m-9 5v10',
  new: 'M5 3h10l4 4v14H5zM12 9v8m-4-4h8',
}
function icon(name, size = 18) {
  return (
    '<svg width="' +
    size +
    '" height="' +
    size +
    '" viewBox="0 0 24 24" fill="' +
    (name === 'play' ? 'currentColor' : 'none') +
    '" stroke="currentColor" stroke-width="' +
    (name === 'dot' || name === 'pause' ? 3 : 1.7) +
    '" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="' +
    icons[name] +
    '"/></svg>'
  )
}
