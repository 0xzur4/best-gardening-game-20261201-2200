// Sunnybrook Garden — boot: canvas, fixed-step loop, ?shot= staging for screenshots.
import { STEP, VIEW_H, VIEW_W } from './config.js';
import { createInput } from './input.js';
import { createAudio } from './audio.js';
import { createWorld, stepWorld } from './world.js';
import { drawWorld, setStatus } from './render.js';
import { runShot } from './shots.js';

const canvas = document.getElementById('game');
canvas.width = VIEW_W;
canvas.height = VIEW_H;
const ctx = canvas.getContext('2d');

const params = new URLSearchParams(window.location.search);
const seed = Number(params.get('seed') ?? 1) || 1;
const shot = params.get('shot');
const world = createWorld(seed);
const input = createInput(canvas);
const audio = createAudio();
const state = world.state;

if (shot) {
  runShot(world, shot);
  window.__shotReady = true;
}
// Exposed for playtesting probes (live-play + shot-state checks).
window.__garden = world;

function statusText() {
  if (state.phase === 'title') return 'Sunnybrook Garden: press Space to start gardening.';
  if (state.phase === 'over') {
    return state.won
      ? `Season over: a bountiful harvest! Score ${state.score}, ${state.earned} coins earned.`
      : `Season over: ${state.earned} coins earned, score ${state.score}. Press R to play again.`;
  }
  if (state.phase === 'pause') return 'Paused.';
  return `Day ${state.day}: ${state.stats.harvested} harvested, ${state.coins} coins, score ${state.score}.`;
}

let last = performance.now();
let acc = 0;
let lastStatus = '';
function frame(now) {
  const dt = Math.min(0.1, (now - last) / 1000);
  last = now;
  acc += dt;
  while (acc >= STEP) {
    stepWorld(world, STEP, input, audio);
    acc -= STEP;
  }
  input.clear();
  drawWorld(ctx, state, now / 1000);
  const text = statusText();
  if (text !== lastStatus) {
    setStatus(text);
    lastStatus = text;
  }
  requestAnimationFrame(frame);
}

canvas.addEventListener('click', () => audio.unlock());
requestAnimationFrame(frame);
