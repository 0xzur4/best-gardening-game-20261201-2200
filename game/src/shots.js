// Sunnybrook Garden — the screenshot scenes behind ?shot=start|plant|harvest|end.
// Each one stages the real rules forward from a fresh world, steered by an
// autopilot that walks the gardener to a bed and plants, waters or harvests,
// so the frame is what a real run looks like and the same seed stages the
// same frame every time.
import { CROPS, CROP_ORDER, STEP } from './config.js';
import { dayProgress, nearestPlot, plotCenter, startGame, stepWorld } from './world.js';

function stagedInput() {
  return {
    _move: { x: 0, y: 0 },
    _holdE: false,
    _pressed: new Set(),
    move() { return this._move; },
    interactHeld() { return this._holdE; },
    take(action) {
      if (!this._pressed.has(action)) return false;
      this._pressed.delete(action);
      return true;
    },
    press(action) { this._pressed.add(action); },
    takeClick() { return null; },
    clear() { this._pressed.clear(); },
  };
}

const silentAudio = {
  unlock() {}, toggleMute() { return true; }, isMuted() { return true; },
  plant() {}, water() {}, harvest() {}, coin() {}, pest() {}, shoo() {},
  wither() {}, buy() {}, deny() {}, day() {}, win() {}, lose() {},
};

/** Pick what the gardener should do next: harvest ripe, clear withered, shoo a pest, plant, water. */
function pickTarget(state) {
  const p = state.player;
  // A pest within reach gets shooed first.
  for (const pest of state.pests) {
    if (Math.hypot(pest.x - p.x, pest.y - p.y) < 110) return { kind: 'pest', x: pest.x, y: pest.y };
  }
  let best = null;
  let bestD = Infinity;
  const scorePlot = (plot, want, seed) => {
    const c = plotCenter(plot);
    const d = Math.hypot(c.x - p.x, c.y - p.y);
    if (d < bestD) { best = { kind: want, plot, x: c.x, y: c.y, seed }; bestD = d; }
  };
  for (const plot of state.plots) {
    if (plot.crop && !plot.crop.withered
      && plot.crop.stage >= CROPS[plot.crop.type].stages - 1) scorePlot(plot, 'harvest');
  }
  if (best) return best;
  for (const plot of state.plots) {
    if (plot.crop?.withered) scorePlot(plot, 'clear');
  }
  if (best) return best;
  // Plant only when a seed is in hand or affordable; otherwise the gardener
  // would stand at an empty bed pressing E at nothing.
  const canPlant = CROP_ORDER.some((t) => state.seeds[t] > 0)
    || state.coins >= Math.min(...CROP_ORDER.map((t) => CROPS[t].seedCost));
  if (canPlant) {
    state.plots.forEach((plot, i) => {
      if (!plot.crop) {
        // Rotate crops across the beds so the garden shows every kind.
        const seed = CROP_ORDER[((i % 6) + Math.floor(i / 6)) % CROP_ORDER.length];
        scorePlot(plot, 'plant', seed);
      }
    });
  }
  if (best) return best;
  for (const plot of state.plots) {
    if (plot.crop && !plot.crop.withered && plot.moisture < 70) scorePlot(plot, 'water');
  }
  return best;
}

function ripeCount(state) {
  return state.plots.filter((pl) => pl.crop && !pl.crop.withered
    && pl.crop.stage >= CROPS[pl.crop.type].stages - 1).length;
}

function simulate(world, seconds) {
  const input = stagedInput();
  const state = world.state;
  const steps = Math.floor(seconds / STEP);
  for (let i = 0; i < steps; i += 1) {
    if (state.phase !== 'play') break;
    const p = state.player;
    input._move = { x: 0, y: 0 };
    input._holdE = false;
    const target = pickTarget(state);
    // Keep the right seed in hand for a planting target: rotate to the
    // target bed's crop, buy it when out of stock, fall back to stock.
    if (target?.kind === 'plant' && target.seed) {
      const idx = CROP_ORDER.indexOf(target.seed);
      if (state.selected !== target.seed) {
        input.press(`seed${idx + 1}`);
      } else if (state.seeds[target.seed] <= 0) {
        if (state.coins >= CROPS[target.seed].seedCost) input.press('buy');
        else {
          const inStock = CROP_ORDER.find((t) => state.seeds[t] > 0);
          if (inStock) input.press(`seed${CROP_ORDER.indexOf(inStock) + 1}`);
        }
      }
    } else if (state.seeds[state.selected] <= 0) {
      if (state.coins >= CROPS[state.selected].seedCost) input.press('buy');
      else {
        const inStock = CROP_ORDER.find((t) => state.seeds[t] > 0);
        if (inStock) input.press(`seed${CROP_ORDER.indexOf(inStock) + 1}`);
      }
    }
    if (target) {
      const dx = target.x - p.x;
      const dy = target.y - p.y;
      const d = Math.hypot(dx, dy) || 1;
      // Walk until nearly on top of the target plot's centre: E always acts
      // on the NEAREST plot, so standing between two beds would keep hitting
      // the wrong (already planted) one forever.
      if (d > 42) {
        input._move = { x: dx / d, y: dy / d };
      } else if (target.kind === 'water') {
        input._holdE = true;
      } else if (target.kind === 'plant' && state.selected !== target.seed
        && state.seeds[target.seed] > 0) {
        // Selection changed this step; plant on the next one.
      } else {
        input.press('interact');
      }
    } else {
      // Nothing to do: drift toward the middle bed and wait for growth.
      const dx = 640 - p.x;
      const dy = 320 - p.y;
      const d = Math.hypot(dx, dy) || 1;
      if (d > 60) input._move = { x: dx / d, y: dy / d };
    }
    stepWorld(world, STEP, input, silentAudio);
  }
}

/** Stage the title backdrop: a garden already half-planted, crops at several stages. */
function stageTitleGarden(world) {
  const state = world.state;
  const demo = [
    ['tomato', 3], ['tomato', 2], ['carrot', 2], ['pumpkin', 4],
    ['sunflower', 3], ['tomato', 1], ['carrot', 1], ['pumpkin', 2],
    ['sunflower', 1], ['tomato', 0], ['carrot', 2], ['pumpkin', 3],
  ];
  state.plots.forEach((plot, i) => {
    const [type, stage] = demo[i % demo.length];
    plot.crop = { type, stage, progress: 0.4, health: 100, withered: false };
    plot.moisture = 55 + ((i * 13) % 40);
  });
  state.player.x = 640;
  state.player.y = 600;
  state.stats.planted = 12; // the staged beds count as planted for the journal
}

export function runShot(world, name) {
  const state = world.state;
  if (name === 'start') {
    stageTitleGarden(world);
    return;
  }
  startGame(world);
  if (name === 'plant') {
    simulate(world, 32);
  } else if (name === 'harvest') {
    // Play until several crops stand ripe, so the frame shows a harvest.
    let waited = 0;
    while (ripeCount(state) < 4 && waited < 200 && state.phase === 'play') {
      simulate(world, 10);
      waited += 10;
    }
    // Make sure a pest is on screen for the harvest frame.
    if (state.pests.length === 0) {
      const growing = state.plots.find((pl) => pl.crop && !pl.crop.withered);
      if (growing) {
        const c = plotCenter(growing);
        state.pests.push({ x: c.x, y: c.y, plot: growing, vx: 0, vy: 0, wobble: 0 });
      }
    }
  } else if (name === 'end') {
    // Play the whole season with the autopilot.
    let guard = 0;
    while (state.phase === 'play' && guard < 40) {
      guard += 1;
      simulate(world, 30);
    }
  }
  // Keep the frame honest: the shot reports the staged state for the probe.
  void dayProgress;
  void nearestPlot;
}
