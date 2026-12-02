// Sunnybrook Garden — the rules: plots, crops, water, pests, days, seasons.
// The gardener plants seeds, keeps the soil wet, shoos pests off the crops,
// harvests ripe vegetables and sells them before Autumn ends.
import {
  CROPS, CROP_ORDER, DAY_LENGTH, GOAL_EARNED, GRID_COLS, GRID_ROWS, GRID_X,
  GRID_Y, GROW_MOISTURE, INTERACT_RANGE,
  MOISTURE_DRAIN, PEST_DAMAGE, PLOT_GAP_X, PLOT_GAP_Y, PLOT_H, PLOT_W, PLAYER_SPEED, SEASONS,
  TOTAL_DAYS, WATER_RATE, seasonOf,
} from './config.js';
import { intRange, makeRng, pick, range } from './random.js';

export function plotCenter(plot) {
  return { x: plot.x + PLOT_W / 2, y: plot.y + PLOT_H / 2 };
}

export function createWorld(seed = 1) {
  const rng = makeRng(seed);
  const plots = [];
  for (let r = 0; r < GRID_ROWS; r += 1) {
    for (let c = 0; c < GRID_COLS; c += 1) {
      plots.push({
        x: GRID_X + c * (PLOT_W + PLOT_GAP_X),
        y: GRID_Y + r * (PLOT_H + PLOT_GAP_Y),
        crop: null, // { type, stage, progress, health, withered }
        moisture: 30 + rng() * 20,
      });
    }
  }
  const state = {
    phase: 'title', // title | play | pause | over
    seed,
    rng,
    time: 0,
    day: 1,
    dayTime: 0,
    weather: 'sunny', // sunny | cloudy | rain
    coins: 10,
    earned: 0,
    score: 0,
    selected: 'tomato',
    seeds: { tomato: 6, carrot: 8, pumpkin: 2, sunflower: 3 },
    harvest: { tomato: 0, carrot: 0, pumpkin: 0, sunflower: 0 },
    plots,
    pests: [],
    player: { x: 640, y: 600, dir: 1, watering: false, walk: 0, moving: false },
    pestTimer: 14,
    message: '',
    messageT: 0,
    won: false,
    stats: { planted: 0, watered: 0, harvested: 0, pestsShooed: 0, cleared: 0 },
  };
  rollWeather(state);
  return { state };
}

export function rollWeather(state) {
  const roll = state.rng();
  state.weather = roll < 0.22 ? 'rain' : roll < 0.45 ? 'cloudy' : 'sunny';
  if (state.weather === 'rain') {
    for (const plot of state.plots) plot.moisture = 100;
  }
}

export function dayProgress(state) {
  return Math.min(1, state.dayTime / DAY_LENGTH);
}

export function nearestPlot(state, x, y, maxDist = INTERACT_RANGE) {
  let best = null;
  let bestD = maxDist;
  for (const plot of state.plots) {
    const c = plotCenter(plot);
    const d = Math.hypot(c.x - x, c.y - y);
    if (d < bestD) { best = plot; bestD = d; }
  }
  return best;
}

function nearestPest(state, x, y, maxDist = 90) {
  let best = null;
  let bestD = maxDist;
  for (const pest of state.pests) {
    const d = Math.hypot(pest.x - x, pest.y - y);
    if (d < bestD) { best = pest; bestD = d; }
  }
  return best;
}

function setMessage(state, text) {
  state.message = text;
  state.messageT = 3;
}

export function plantSeed(state, plot, audio) {
  const type = state.selected;
  if (plot.crop) return false;
  if (state.seeds[type] <= 0) {
    setMessage(state, `No ${CROPS[type].name} seeds left — press B to buy more!`);
    audio.deny();
    return false;
  }
  state.seeds[type] -= 1;
  plot.crop = { type, stage: 0, progress: 0, health: 100, withered: false };
  plot.moisture = Math.max(plot.moisture, 40);
  state.stats.planted += 1;
  audio.plant();
  return true;
}

export function harvestPlot(state, plot, audio) {
  const crop = plot.crop;
  if (!crop || crop.withered) return false;
  const def = CROPS[crop.type];
  if (crop.stage < def.stages - 1) return false;
  state.harvest[crop.type] += 1;
  state.coins += def.sell;
  state.earned += def.sell;
  state.score += def.sell + 2;
  state.stats.harvested += 1;
  plot.crop = null;
  plot.moisture = Math.max(plot.moisture, 25);
  audio.harvest();
  audio.coin();
  setMessage(state, `Harvested a ${def.name}! +${def.sell} coins`);
  return true;
}

function clearWithered(state, plot, audio) {
  plot.crop = null;
  state.stats.cleared += 1;
  audio.shoo();
  setMessage(state, 'Cleared the withered plant.');
  return true;
}

function shooPest(state, pest, audio) {
  state.pests.splice(state.pests.indexOf(pest), 1);
  state.stats.pestsShooed += 1;
  state.score += 1;
  audio.shoo();
  setMessage(state, 'Shooed the aphid away!');
  return true;
}

/** One press of E (or a click) near the gardener: pest first, then harvest, clear, plant. */
export function interactPress(state, audio) {
  const p = state.player;
  const pest = nearestPest(state, p.x, p.y, 95);
  if (pest) return shooPest(state, pest, audio);
  const plot = nearestPlot(state, p.x, p.y);
  if (!plot) return false;
  if (plot.crop?.withered) return clearWithered(state, plot, audio);
  if (plot.crop && plot.crop.stage >= CROPS[plot.crop.type].stages - 1) {
    return harvestPlot(state, plot, audio);
  }
  if (!plot.crop) return plantSeed(state, plot, audio);
  return false; // growing crop: hold E to water instead
}

/** Holding E (or the mouse) near a plot waters its crop. */
export function waterHeld(state, dt, audio, tick) {
  const p = state.player;
  const plot = nearestPlot(state, p.x, p.y);
  if (!plot || !plot.crop || plot.crop.withered) return false;
  if (plot.moisture >= 100) return false;
  plot.moisture = Math.min(100, plot.moisture + WATER_RATE * dt);
  p.watering = true;
  state.stats.watered += dt;
  if (tick) audio.water();
  return true;
}

function spawnPest(state) {
  const growing = state.plots.filter((pl) => pl.crop && !pl.crop.withered);
  if (growing.length === 0) return;
  const plot = pick(state.rng, growing);
  const c = plotCenter(plot);
  state.pests.push({
    x: c.x + range(state.rng, -20, 20),
    y: c.y + range(state.rng, -14, 14),
    plot,
    vx: 0, vy: 0, wobble: state.rng() * Math.PI * 2,
  });
}

function stepCrops(state, dt) {
  const season = seasonOf(state.day);
  for (const plot of state.plots) {
    if (state.weather !== 'rain') {
      plot.moisture = Math.max(0, plot.moisture - MOISTURE_DRAIN * dt);
    }
    const crop = plot.crop;
    if (!crop || crop.withered) continue;
    const def = CROPS[crop.type];
    if (plot.moisture > GROW_MOISTURE && crop.stage < def.stages - 1) {
      crop.progress += (dt / def.stageTime) * season.growth;
      if (crop.progress >= 1) {
        crop.progress = 0;
        crop.stage += 1;
      }
    }
  }
  // Pests feed on the crop they sit on; a crop at 0 health withers.
  for (const pest of state.pests) {
    pest.wobble += dt * 3;
    pest.x += Math.sin(pest.wobble) * 6 * dt;
    pest.y += Math.cos(pest.wobble * 0.7) * 4 * dt;
    const crop = pest.plot.crop;
    if (crop && !crop.withered) {
      crop.health -= PEST_DAMAGE * dt;
      if (crop.health <= 0) {
        crop.withered = true;
        crop.health = 0;
      }
    }
  }
}

function stepDay(state, dt, audio) {
  state.dayTime += dt;
  if (state.dayTime < DAY_LENGTH) return;
  state.dayTime = 0;
  if (state.day >= TOTAL_DAYS) {
    endSeason(state, audio);
    return;
  }
  state.day += 1;
  rollWeather(state);
  audio.day();
  setMessage(state, state.weather === 'rain'
    ? `Day ${state.day} — rain! The soil is soaked.`
    : `Day ${state.day} of ${seasonOf(state.day).name} — ${state.weather}.`);
}

function endSeason(state, audio) {
  state.phase = 'over';
  state.won = state.earned >= GOAL_EARNED;
  state.score += state.won ? 50 : 0;
  if (state.won) audio.win(); else audio.lose();
}

export function startGame(world) {
  const state = world.state;
  state.phase = 'play';
  state.time = 0;
  state.day = 1;
  state.dayTime = 0;
  state.weather = 'sunny';
  state.coins = 10;
  state.earned = 0;
  state.score = 0;
  state.selected = 'tomato';
  state.seeds = { tomato: 6, carrot: 8, pumpkin: 2, sunflower: 3 };
  state.harvest = { tomato: 0, carrot: 0, pumpkin: 0, sunflower: 0 };
  state.pests = [];
  state.player = { x: 640, y: 600, dir: 1, watering: false, walk: 0, moving: false };
  state.pestTimer = 14;
  state.message = 'Plant seeds, water them, harvest before Autumn ends!';
  state.messageT = 4;
  state.won = false;
  state.stats = { planted: 0, watered: 0, harvested: 0, pestsShooed: 0, cleared: 0 };
  for (const plot of state.plots) {
    plot.crop = null;
    plot.moisture = 40;
  }
  rollWeather(state);
}

export function buySeed(state, audio) {
  const type = state.selected;
  const cost = CROPS[type].seedCost;
  if (state.coins < cost) {
    setMessage(state, `Not enough coins for ${CROPS[type].name} seeds (${cost}c).`);
    audio.deny();
    return false;
  }
  state.coins -= cost;
  state.seeds[type] += 1;
  audio.buy();
  setMessage(state, `Bought 1 ${CROPS[type].name} seed for ${cost}c.`);
  return true;
}

export function stepWorld(world, dt, input, audio) {
  const state = world.state;
  if (state.messageT > 0) state.messageT -= dt;
  if (state.phase === 'title') {
    if (input.take('start')) { startGame(world); audio.unlock(); }
    return;
  }
  if (state.phase === 'over') {
    if (input.take('restart')) startGame(world);
    return;
  }
  if (input.take('pause')) {
    state.phase = state.phase === 'pause' ? 'play' : 'pause';
    return;
  }
  if (state.phase === 'pause') {
    if (input.take('restart')) startGame(world);
    return;
  }
  if (input.take('restart')) { startGame(world); return; }
  if (input.take('mute')) audio.toggleMute();

  // Seed selection + buying.
  CROP_ORDER.forEach((type, i) => {
    if (input.take(`seed${i + 1}`)) state.selected = type;
  });
  if (input.take('buy')) buySeed(state, audio);

  // Mouse clicks: seed pouch, then plots.
  let click = input.takeClick();
  while (click) {
    if (handleHudClick(state, click, audio)) { click = input.takeClick(); continue; }
    const plot = nearestPlot(state, click.x, click.y, 120);
    if (plot) {
      const p = state.player;
      const c = plotCenter(plot);
      if (Math.hypot(c.x - p.x, c.y - p.y) <= INTERACT_RANGE + 60) {
        if (plot.crop?.withered) clearWithered(state, plot, audio);
        else if (plot.crop && plot.crop.stage >= CROPS[plot.crop.type].stages - 1) harvestPlot(state, plot, audio);
        else if (!plot.crop) plantSeed(state, plot, audio);
      } else {
        setMessage(state, 'Walk closer to that bed first!');
      }
    }
    click = input.takeClick();
  }

  // Movement.
  const mv = input.move();
  const p = state.player;
  p.moving = mv.x !== 0 || mv.y !== 0;
  if (p.moving) {
    p.x = Math.max(60, Math.min(1220, p.x + mv.x * PLAYER_SPEED * dt));
    p.y = Math.max(100, Math.min(660, p.y + mv.y * PLAYER_SPEED * dt));
    if (mv.x !== 0) p.dir = mv.x > 0 ? 1 : -1;
    p.walk += dt * 10;
  }

  // Interact: press acts, hold waters.
  p.watering = false;
  if (input.take('interact')) interactPress(state, audio);
  if (input.interactHeld()) {
    waterHeld(state, dt, audio, Math.floor(state.time * 5) !== Math.floor((state.time - dt) * 5));
  }

  state.time += dt;
  stepCrops(state, dt);
  stepDay(state, dt, audio);

  // Pests arrive through the season; summer brings them fastest.
  state.pestTimer -= dt;
  if (state.pestTimer <= 0) {
    state.pestTimer = seasonOf(state.day).pestEvery + intRange(state.rng, -3, 4);
    if (state.plots.some((pl) => pl.crop && !pl.crop.withered)) {
      spawnPest(state);
      audio.pest();
      setMessage(state, 'Aphids! Shoo them off your crops (E nearby).');
    }
  }
}

// HUD click zones live in render.js's layout; keep the numbers in one place.
export const HUD = {
  pouchY: 668, pouchH: 44,
  seedX: [330, 480, 630, 780], seedW: 132,
  buyX: 940, buyW: 90,
};

function handleHudClick(state, click, audio) {
  if (click.y < HUD.pouchY || click.y > HUD.pouchY + HUD.pouchH) return false;
  for (let i = 0; i < CROP_ORDER.length; i += 1) {
    if (click.x >= HUD.seedX[i] && click.x <= HUD.seedX[i] + HUD.seedW) {
      state.selected = CROP_ORDER[i];
      return true;
    }
  }
  if (click.x >= HUD.buyX && click.x <= HUD.buyX + HUD.buyW) {
    buySeed(state, audio);
    return true;
  }
  return false;
}
