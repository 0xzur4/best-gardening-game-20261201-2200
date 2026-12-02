// Sunnybrook Garden — configuration: canvas, crops, seasons, tuning.
// All numbers are the game's own design; nothing here is copied from a kit.
export const VIEW_W = 1280;
export const VIEW_H = 720;
export const STEP = 1 / 60;

// One season is 12 days: Spring 1-4, Summer 5-8, Autumn 9-12.
export const DAY_LENGTH = 45; // seconds of play per day
export const TOTAL_DAYS = 12;
export const GOAL_EARNED = 150; // coins of harvest value to win the season

export const PLAYER_SPEED = 270;
export const INTERACT_RANGE = 86; // px from a plot centre to act on it
export const WATER_RATE = 55; // moisture points per second while watering
export const MOISTURE_DRAIN = 2.6; // moisture lost per second in sun
export const GROW_MOISTURE = 25; // a crop only grows above this moisture
export const PEST_EVERY = 16; // seconds between pest spawns (summer is faster)
export const PEST_DAMAGE = 9; // crop health lost per second while a pest feeds

// Garden beds: 6 columns x 4 rows of plots.
export const PLOT_W = 108;
export const PLOT_H = 78;
export const PLOT_GAP_X = 16;
export const PLOT_GAP_Y = 14;
export const GRID_X = 150;
export const GRID_Y = 116;
export const GRID_COLS = 6;
export const GRID_ROWS = 4;

export const CROPS = {
  tomato: {
    name: 'Tomato', seedCost: 2, sell: 6, stages: 4, stageTime: 6,
    color: '#e23b2e', leaf: '#3f9e4d', seedColor: '#c94f43',
    blurb: 'Reliable red fruit, loves summer sun.',
  },
  carrot: {
    name: 'Carrot', seedCost: 1, sell: 3, stages: 3, stageTime: 5,
    color: '#ef7d1a', leaf: '#4da24a', seedColor: '#e08a3c',
    blurb: 'Quick to grow, quick to sell.',
  },
  pumpkin: {
    name: 'Pumpkin', seedCost: 4, sell: 12, stages: 5, stageTime: 8,
    color: '#f28c1d', leaf: '#2f7d3a', seedColor: '#d97b2b',
    blurb: 'Slow and thirsty, but worth a fortune.',
  },
  sunflower: {
    name: 'Sunflower', seedCost: 3, sell: 8, stages: 4, stageTime: 6,
    color: '#f7c948', leaf: '#3c8f46', seedColor: '#8a6d2f',
    blurb: 'Tall and cheerful; the bees approve.',
  },
};
export const CROP_ORDER = ['tomato', 'carrot', 'pumpkin', 'sunflower'];

export const SEASONS = [
  { name: 'Spring', days: [1, 2, 3, 4], growth: 1.0, pestEvery: 20, sky: '#bfe3f0' },
  { name: 'Summer', days: [5, 6, 7, 8], growth: 1.3, pestEvery: 12, sky: '#ffe9a8' },
  { name: 'Autumn', days: [9, 10, 11, 12], growth: 0.7, pestEvery: 16, sky: '#f6cf9a' },
];

export function seasonOf(day) {
  return SEASONS.find((s) => s.days.includes(day)) ?? SEASONS[0];
}

export function seasonIndex(day) {
  return SEASONS.findIndex((s) => s.days.includes(day));
}
