// Sunnybrook Garden — canvas drawing: the garden, the gardener with her
// watering can, and the HUD (seed pouch, harvest inventory, season calendar).
import {
  CROPS, CROP_ORDER, DAY_LENGTH, GOAL_EARNED, GROW_MOISTURE, GRID_COLS, GRID_ROWS,
  PLOT_H, PLOT_W, TOTAL_DAYS, VIEW_H, VIEW_W, seasonOf,
} from './config.js';
import { dayProgress, plotCenter, HUD } from './world.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_PAUSE = 'pause';
export const SCREEN_OVER = 'over';

function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function drawCrop(ctx, plot, t) {
  const crop = plot.crop;
  const c = plotCenter(plot);
  if (!crop) return;
  const def = CROPS[crop.type];
  if (crop.withered) {
    ctx.strokeStyle = '#7a6a4f';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(c.x, c.y + 16);
    ctx.lineTo(c.x - 4, c.y - 6);
    ctx.moveTo(c.x, c.y + 16);
    ctx.lineTo(c.x + 5, c.y - 2);
    ctx.stroke();
    ctx.fillStyle = '#8a7a55';
    ctx.font = 'bold 11px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('withered', c.x, c.y + 30);
    return;
  }
  const stage = crop.stage;
  const maxStage = def.stages - 1;
  const sway = Math.sin(t * 1.5 + c.x) * 2;
  // Stem grows taller with each stage.
  const h = 10 + (stage / maxStage) * 26;
  ctx.strokeStyle = def.leaf;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(c.x, c.y + 18);
  ctx.quadraticCurveTo(c.x + sway, c.y + 18 - h / 2, c.x + sway, c.y + 18 - h);
  ctx.stroke();
  // Leaves at every stage past the seed.
  if (stage >= 1) {
    ctx.fillStyle = def.leaf;
    for (const s of [-1, 1]) {
      ctx.beginPath();
      ctx.ellipse(c.x + s * 9, c.y + 8 - stage * 4, 9, 4.5, s * 0.5, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  if (stage === 0) {
    // A fresh seedling: two tiny leaves.
    ctx.fillStyle = '#69b36a';
    ctx.beginPath();
    ctx.ellipse(c.x - 4, c.y + 12, 5, 2.5, -0.4, 0, Math.PI * 2);
    ctx.ellipse(c.x + 4, c.y + 12, 5, 2.5, 0.4, 0, Math.PI * 2);
    ctx.fill();
  }
  // Fruit / flower at the ripe stage, buds one stage earlier.
  if (stage >= maxStage - 1) {
    const n = crop.type === 'pumpkin' ? 2 : crop.type === 'sunflower' ? 1 : 4;
    ctx.fillStyle = def.color;
    for (let i = 0; i < n; i += 1) {
      const a = (i / n) * Math.PI * 2 + 0.4;
      const fx = c.x + sway + Math.cos(a) * 11;
      const fy = c.y + 18 - h + Math.sin(a) * 6;
      if (crop.type === 'sunflower') {
        ctx.fillStyle = '#f7c948';
        for (let p = 0; p < 8; p += 1) {
          const pa = (p / 8) * Math.PI * 2;
          ctx.beginPath();
          ctx.ellipse(fx + Math.cos(pa) * 9, fy + Math.sin(pa) * 9, 5, 3, pa, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.fillStyle = '#6b4a1f';
        ctx.beginPath();
        ctx.arc(fx, fy, 7, 0, Math.PI * 2);
        ctx.fill();
      } else {
        ctx.beginPath();
        ctx.arc(fx, fy, crop.type === 'pumpkin' ? 9 : 5.5, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    if (stage === maxStage) {
      // Ripe glow: a soft ring so ripe crops read at a glance.
      ctx.strokeStyle = 'rgba(255, 235, 120, 0.9)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(c.x, c.y + 4, 26 + Math.sin(t * 4) * 2, 0, Math.PI * 2);
      ctx.stroke();
    }
  }
  // Health bar while a pest feeds.
  if (crop.health < 100) {
    ctx.fillStyle = 'rgba(0,0,0,0.35)';
    ctx.fillRect(c.x - 16, c.y - 30, 32, 5);
    ctx.fillStyle = crop.health > 50 ? '#7ed957' : '#e23b2e';
    ctx.fillRect(c.x - 15, c.y - 29, 30 * (crop.health / 100), 3);
  }
}

function drawPest(ctx, pest, t) {
  const bob = Math.sin(t * 6 + pest.x) * 1.5;
  ctx.fillStyle = '#3a2b1f';
  ctx.beginPath();
  ctx.ellipse(pest.x, pest.y + bob, 7, 5, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#5a4632';
  ctx.beginPath();
  ctx.arc(pest.x + 6, pest.y + bob, 3.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#3a2b1f';
  ctx.lineWidth = 1.5;
  for (let i = -1; i <= 1; i += 1) {
    ctx.beginPath();
    ctx.moveTo(pest.x + i * 3, pest.y + bob + 2);
    ctx.lineTo(pest.x + i * 5, pest.y + bob + 8);
    ctx.stroke();
  }
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 10px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('!', pest.x, pest.y + bob - 10);
}

function drawPlayer(ctx, state, t) {
  const p = state.player;
  const bob = p.moving ? Math.abs(Math.sin(p.walk)) * 3 : Math.sin(t * 2) * 1;
  const x = p.x;
  const y = p.y - bob;
  // Shadow.
  ctx.fillStyle = 'rgba(0,0,0,0.25)';
  ctx.beginPath();
  ctx.ellipse(p.x, p.y + 14, 16, 5, 0, 0, Math.PI * 2);
  ctx.fill();
  // Body: green overalls.
  ctx.fillStyle = '#4a7c59';
  rr(ctx, x - 11, y - 6, 22, 22, 7);
  ctx.fill();
  ctx.fillStyle = '#f2c14e';
  ctx.fillRect(x - 11, y + 8, 22, 4);
  // Head + straw hat.
  ctx.fillStyle = '#f2c9a0';
  ctx.beginPath();
  ctx.arc(x, y - 14, 10, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#e8c96a';
  ctx.beginPath();
  ctx.ellipse(x, y - 20, 17, 5, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#d9b45a';
  ctx.fillRect(x - 8, y - 30, 16, 10);
  ctx.fillStyle = '#c94f43';
  ctx.fillRect(x - 8, y - 22, 16, 3);
  // Watering can in hand, tilted while watering.
  const canX = x + p.dir * 18;
  const tilt = p.watering ? -0.5 : -0.15;
  ctx.save();
  ctx.translate(canX, y + 2);
  ctx.rotate(tilt * p.dir);
  ctx.fillStyle = '#5b8dc9';
  rr(ctx, -9, -7, 18, 13, 3);
  ctx.fill();
  ctx.strokeStyle = '#3f6ea3';
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.moveTo(9 * p.dir, -4);
  ctx.lineTo(16 * p.dir, -12);
  ctx.stroke();
  ctx.fillStyle = '#7fb3e8';
  ctx.beginPath();
  ctx.arc(17 * p.dir, -13, 3, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
  // Water droplets while watering.
  if (p.watering) {
    ctx.fillStyle = 'rgba(120, 190, 255, 0.85)';
    for (let i = 0; i < 5; i += 1) {
      const dx = p.dir * (24 + ((t * 90 + i * 13) % 26));
      const dy = 8 + ((t * 120 + i * 17) % 30);
      ctx.beginPath();
      ctx.arc(x + dx, y + dy, 2.5, 0, Math.PI * 2);
      ctx.fill();
    }
  }
}

function drawHud(ctx, state) {
  // Top bar.
  ctx.fillStyle = 'rgba(30, 48, 32, 0.92)';
  ctx.fillRect(0, 0, VIEW_W, 64);
  const season = seasonOf(state.day);
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 20px sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText(`Sunnybrook Garden`, 16, 26);
  ctx.font = '15px sans-serif';
  ctx.fillStyle = '#cfe8c9';
  const weatherIcon = state.weather === 'rain' ? '☂ rain' : state.weather === 'cloudy' ? '☁ cloudy' : '☀ sunny';
  ctx.fillText(`Day ${state.day} / ${TOTAL_DAYS}  ·  ${season.name}  ·  ${weatherIcon}`, 16, 48);
  // Season calendar: 12 day boxes across the top bar.
  const calX = 430;
  for (let d = 1; d <= TOTAL_DAYS; d += 1) {
    const bx = calX + (d - 1) * 34;
    const sIdx = d <= 4 ? 0 : d <= 8 ? 1 : 2;
    ctx.fillStyle = d === state.day ? '#ffd94d' : ['#8fd0a0', '#f2b04e', '#c97e4e'][sIdx];
    rr(ctx, bx, 14, 30, 36, 5);
    ctx.fill();
    ctx.fillStyle = d === state.day ? '#3a2b1f' : '#fff';
    ctx.font = 'bold 15px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(String(d), bx + 15, 38);
  }
  ctx.fillStyle = '#cfe8c9';
  ctx.font = '11px sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('season calendar', calX, 60);
  // Coins + score + goal.
  ctx.textAlign = 'right';
  ctx.fillStyle = '#ffd94d';
  ctx.font = 'bold 22px sans-serif';
  ctx.fillText(`◉ ${state.coins} coins`, 1264, 28);
  ctx.fillStyle = '#fff';
  ctx.font = '15px sans-serif';
  ctx.fillText(`Score ${state.score}  ·  Harvest value ${state.earned}/${GOAL_EARNED}`, 1264, 50);

  // Right panel: garden journal.
  ctx.fillStyle = 'rgba(30, 48, 32, 0.88)';
  rr(ctx, 920, 84, 344, 250, 12);
  ctx.fill();
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 16px sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('Garden journal', 938, 110);
  ctx.font = '14px sans-serif';
  ctx.fillStyle = '#cfe8c9';
  ctx.fillText(`Planted: ${state.stats.planted}`, 938, 136);
  ctx.fillText(`Harvested: ${state.stats.harvested}`, 938, 158);
  ctx.fillText(`Pests shooed: ${state.stats.pestsShooed}`, 938, 180);
  ctx.fillText(`Aphids in the beds: ${state.pests.length}`, 938, 202);
  const ripe = state.plots.filter((pl) => pl.crop && !pl.crop.withered
    && pl.crop.stage >= CROPS[pl.crop.type].stages - 1).length;
  ctx.fillStyle = ripe > 0 ? '#ffd94d' : '#cfe8c9';
  ctx.fillText(ripe > 0 ? `★ ${ripe} crop${ripe > 1 ? 's' : ''} ripe — harvest now!` : 'No ripe crops yet.', 938, 224);
  ctx.fillStyle = '#cfe8c9';
  ctx.fillText(`Goal: earn ${GOAL_EARNED} coins by Day ${TOTAL_DAYS}.`, 938, 246);
  ctx.fillText(`Day progress:`, 938, 268);
  ctx.fillStyle = 'rgba(255,255,255,0.25)';
  rr(ctx, 938, 276, 308, 10, 5);
  ctx.fill();
  ctx.fillStyle = '#ffd94d';
  rr(ctx, 938, 276, 308 * dayProgress(state), 10, 5);
  ctx.fill();
  ctx.fillStyle = '#cfe8c9';
  ctx.font = '12px sans-serif';
  ctx.fillText('WASD move · E plant / water / harvest', 938, 306);
  ctx.fillText('1-4 seeds · B buy · P pause · M sound', 938, 322);

  // Bottom bar: seed pouch + harvest inventory.
  ctx.fillStyle = 'rgba(30, 48, 32, 0.92)';
  ctx.fillRect(0, 656, VIEW_W, 64);
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 14px sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('Seed pouch', 16, 682);
  ctx.font = '12px sans-serif';
  ctx.fillStyle = '#cfe8c9';
  ctx.fillText('click to pick · B buys 1', 16, 700);
  CROP_ORDER.forEach((type, i) => {
    const def = CROPS[type];
    const x = HUD.seedX[i];
    const selected = state.selected === type;
    ctx.fillStyle = selected ? '#ffd94d' : 'rgba(255,255,255,0.14)';
    rr(ctx, x, HUD.pouchY, HUD.seedW, HUD.pouchH, 8);
    ctx.fill();
    ctx.fillStyle = selected ? '#3a2b1f' : '#fff';
    ctx.font = 'bold 13px sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText(`${i + 1} ${def.name}`, x + 10, HUD.pouchY + 18);
    ctx.font = '12px sans-serif';
    ctx.fillText(`×${state.seeds[type]}  ·  ${def.seedCost}c  ·  sells ${def.sell}c`, x + 10, HUD.pouchY + 36);
  });
  // Buy button.
  ctx.fillStyle = '#7ed957';
  rr(ctx, HUD.buyX, HUD.pouchY, HUD.buyW, HUD.pouchH, 8);
  ctx.fill();
  ctx.fillStyle = '#1e3a24';
  ctx.font = 'bold 14px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('BUY (B)', HUD.buyX + HUD.buyW / 2, HUD.pouchY + 28);
  // Harvest inventory (two short lines, so nothing runs off the right edge).
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 14px sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('Harvest', 1060, 678);
  ctx.font = '13px sans-serif';
  ctx.fillStyle = '#ffd94d';
  ctx.fillText(`Tom ×${state.harvest.tomato}  ·  Car ×${state.harvest.carrot}`, 1060, 695);
  ctx.fillText(`Pum ×${state.harvest.pumpkin}  ·  Sun ×${state.harvest.sunflower}`, 1060, 711);

  // Toast message.
  if (state.messageT > 0 && state.message) {
    ctx.fillStyle = 'rgba(20, 32, 22, 0.85)';
    const w = ctx.measureText(state.message).width + 28;
    rr(ctx, (VIEW_W - w) / 2, 72, w, 30, 15);
    ctx.fill();
    ctx.fillStyle = '#fff';
    ctx.font = '14px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(state.message, VIEW_W / 2, 92);
  }
}

function drawTitle(ctx, state, t) {
  ctx.fillStyle = 'rgba(20, 40, 24, 0.55)';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  ctx.fillStyle = '#fff8e0';
  ctx.font = 'bold 64px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillText('Sunnybrook Garden', VIEW_W / 2, 220);
  ctx.font = '20px Georgia, serif';
  ctx.fillStyle = '#ffe9a8';
  ctx.fillText('Twelve days. Four seasons of sun. One little garden to feed the village.', VIEW_W / 2, 262);
  ctx.font = '17px sans-serif';
  ctx.fillStyle = '#fff';
  ctx.fillText('Plant seeds, keep the soil wet, shoo the aphids, harvest before Autumn ends.', VIEW_W / 2, 300);
  ctx.fillText(`Earn ${GOAL_EARNED} coins of harvest value to win the season.`, VIEW_W / 2, 326);
  ctx.fillStyle = '#ffd94d';
  ctx.font = 'bold 22px sans-serif';
  const blink = Math.sin(t * 3) > -0.2;
  if (blink) ctx.fillText('Press SPACE or click to start', VIEW_W / 2, 380);
  ctx.font = '15px sans-serif';
  ctx.fillStyle = '#d8ecd2';
  ctx.fillText('WASD / arrows move  ·  E plant, water, harvest  ·  1-4 pick seeds  ·  B buy seeds  ·  P pause  ·  M sound', VIEW_W / 2, 420);
}

function drawOver(ctx, state) {
  ctx.fillStyle = 'rgba(20, 40, 24, 0.72)';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  ctx.textAlign = 'center';
  ctx.fillStyle = state.won ? '#ffd94d' : '#fff';
  ctx.font = 'bold 56px Georgia, serif';
  ctx.fillText(state.won ? 'A Bountiful Harvest!' : "The Season Ends", VIEW_W / 2, 210);
  ctx.fillStyle = '#fff';
  ctx.font = '20px Georgia, serif';
  ctx.fillText(state.won
    ? `The village feasts — you earned ${state.earned} coins of harvest, past the ${GOAL_EARNED} goal.`
    : `You earned ${state.earned} coins of harvest — the ${GOAL_EARNED}-coin goal needed a little more sun.`,
  VIEW_W / 2, 258);
  ctx.font = '18px sans-serif';
  const total = CROP_ORDER.reduce((n, t) => n + state.harvest[t], 0);
  ctx.fillText(`Final score ${state.score}  ·  ${total} crops harvested  ·  ${state.stats.planted} planted  ·  ${state.stats.pestsShooed} pests shooed`, VIEW_W / 2, 300);
  ctx.fillStyle = '#ffd94d';
  ctx.font = 'bold 20px sans-serif';
  ctx.fillText('Press R to garden again', VIEW_W / 2, 350);
}

export function drawWorld(ctx, state, t) {
  const season = seasonOf(state.day);
  // Sky / grass background.
  ctx.fillStyle = season.sky;
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  ctx.fillStyle = '#7fb069';
  ctx.fillRect(0, 64, VIEW_W, VIEW_H - 64);
  // Soft grass texture: deterministic speckles.
  ctx.fillStyle = 'rgba(0,0,0,0.06)';
  for (let i = 0; i < 240; i += 1) {
    const gx = (i * 97) % VIEW_W;
    const gy = 70 + ((i * 61) % 580);
    ctx.fillRect(gx, gy, 3, 3);
  }
  // Garden path.
  ctx.fillStyle = '#d9c39a';
  ctx.fillRect(120, 560, 1040, 84);
  ctx.fillStyle = '#c9b183';
  for (let x = 140; x < 1160; x += 70) ctx.fillRect(x, 596, 34, 4);
  // Rain overlay.
  if (state.weather === 'rain') {
    ctx.strokeStyle = 'rgba(180, 210, 255, 0.55)';
    ctx.lineWidth = 1.5;
    for (let i = 0; i < 60; i += 1) {
      const rx = (i * 211 + t * 300) % VIEW_W;
      const ry = (i * 137 + t * 520) % 640 + 64;
      ctx.beginPath();
      ctx.moveTo(rx, ry);
      ctx.lineTo(rx - 6, ry + 14);
      ctx.stroke();
    }
  }
  // Beds and plots.
  for (const plot of state.plots) {
    const wet = plot.moisture > GROW_MOISTURE;
    ctx.fillStyle = wet ? '#5a3d24' : '#7a5230';
    rr(ctx, plot.x, plot.y, PLOT_W, PLOT_H, 10);
    ctx.fill();
    ctx.strokeStyle = 'rgba(0,0,0,0.25)';
    ctx.lineWidth = 2;
    ctx.stroke();
    // Moisture bar under each plot.
    ctx.fillStyle = 'rgba(0,0,0,0.3)';
    ctx.fillRect(plot.x + 8, plot.y + PLOT_H - 8, PLOT_W - 16, 4);
    ctx.fillStyle = plot.moisture > 60 ? '#4da6ff' : plot.moisture > 25 ? '#7fb3e8' : '#c98a4b';
    ctx.fillRect(plot.x + 8, plot.y + PLOT_H - 8, (PLOT_W - 16) * (plot.moisture / 100), 4);
    drawCrop(ctx, plot, t);
  }
  for (const pest of state.pests) drawPest(ctx, pest, t);
  drawPlayer(ctx, state, t);
  drawHud(ctx, state);
  if (state.phase === 'title') drawTitle(ctx, state, t);
  if (state.phase === 'pause') {
    ctx.fillStyle = 'rgba(20, 40, 24, 0.6)';
    ctx.fillRect(0, 0, VIEW_W, VIEW_H);
    ctx.fillStyle = '#fff';
    ctx.font = 'bold 44px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.fillText('Paused', VIEW_W / 2, 340);
    ctx.font = '18px sans-serif';
    ctx.fillText('P to resume · R to restart', VIEW_W / 2, 380);
  }
  if (state.phase === 'over') drawOver(ctx, state);
}

export function setStatus(text) {
  const el = document.getElementById('status');
  if (el) el.textContent = text;
}
