// Driftward Cartographer — tuning, palette and names. One job: constants.

export const VIEW_W = 1280;
export const VIEW_H = 720;
export const WORLD_W = 2600;
export const WORLD_H = 1900;

export const START_FUEL = 100;
export const THRUST_ACCEL = 150;      // world units / s^2
export const THRUST_FUEL_RATE = 3.6;  // fuel per second while thrusting
export const MAX_SPEED = 240;
export const SCAN_RANGE = 300;
export const SCAN_TIME = 1.4;         // seconds of holding scan
export const DOCK_RANGE = 78;
export const CHART_QUOTA = 8;
export const SITE_COUNT = 15;

export const COLORS = {
  space: '#050a18',
  spaceDeep: '#03060f',
  star: '#cfe6ff',
  brass: '#d9a441',
  brassDim: '#8a6a2a',
  teal: '#3fd9c0',
  tealDim: '#1d7a6b',
  ink: '#eaf3ff',
  muted: '#8fa8c8',
  panel: 'rgba(8, 18, 38, 0.88)',
  panelEdge: '#2b4a73',
  danger: '#ff6b5e',
  good: '#7fe08a',
  fuel: '#ffb84d',
  cargo: '#c792ff',
};

export const SITE_KINDS = [
  { kind: 'gas-giant', label: 'Gas giant', body: '#d98a4b', band: '#f2c188', r: 44 },
  { kind: 'crater-moon', label: 'Crater moon', body: '#aebfd6', band: '#7d90ad', r: 28 },
  { kind: 'ringed', label: 'Ringed world', body: '#6fb7d9', band: '#bfe9ff', r: 34 },
  { kind: 'ice-vent', label: 'Ice vent', body: '#bfefff', band: '#ffffff', r: 24 },
  { kind: 'derelict', label: 'Derelict hulk', body: '#9a8f7a', band: '#6e6450', r: 26 },
  { kind: 'crystal', label: 'Crystal field', body: '#c792ff', band: '#eedcff', r: 24 },
  { kind: 'relay', label: 'Old relay', body: '#7fe0c3', band: '#d2fff2', r: 22 },
  { kind: 'comet', label: 'Comet', body: '#dff6ff', band: '#9fd8ff', r: 20 },
];

export const SITE_NAMES = [
  'Velka', 'Ondine', 'Tarsus', 'Mirelle', 'Kobalt', 'Serein', 'Alder',
  'Vesper', 'Ostro', 'Lumen', 'Brine', 'Halcyon', 'Tern', 'Marisol',
  'Cinder', 'Paloma', 'Rook', 'Sable', 'Ines', 'Quill',
];

export const FINDS = [
  { id: 'ice', label: 'rich ice', cargo: 18, fuel: 10, note: 'water ice for the tanks' },
  { id: 'salvage', label: 'salvage cache', cargo: 24, fuel: 0, note: 'good metal, still warm' },
  { id: 'crystals', label: 'crystal bloom', cargo: 30, fuel: 0, note: 'sings when tapped' },
  { id: 'fuel', label: 'fuel bladder', cargo: 4, fuel: 22, note: 'someone left this for the next ship' },
  { id: 'chart', label: 'old chart fragment', cargo: 12, fuel: 6, note: 'a hand-drawn route, mostly right' },
  { id: 'empty', label: 'bare rock', cargo: 2, fuel: 0, note: 'nothing but a good view' },
  { id: 'hazard', label: 'charged dust', cargo: 0, fuel: -8, note: 'static took a bite of the tanks' },
];
