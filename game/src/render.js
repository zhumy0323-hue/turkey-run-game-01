// Drawing only: the world's state and the current screen in, pixels out. The 1280x720
// playfield is scaled to fit the window and centred, the margin filled with the backdrop
// colour. Flat autumn shapes with a parallax farm — sky, hills, trees and barn, fence,
// dirt track — then the turkey, the farmer closing in behind it, the obstacles, and the
// HUD and panels in canvas text. Text that holds a number is rebuilt only when the
// number changes, so a frame allocates nothing.

import { ESCAPE_DISTANCE, FARMER, FIELD, FONT, KIND_CORN, KIND_FEATHER, KIND_FENCE, KIND_HAY, KIND_OVEN, KIND_PUMPKIN, KIND_RACK, LIVES, PALETTE, STAGES } from './config.js';
import { stageFor } from './world.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_PAUSED = 'paused';
export const SCREEN_OVER = 'over';

const PANEL = { width: 660, top: 150, line: 32, bottom: 72 };
const HEART = '\u2665';

function cachedLabel(prefix) {
  let value = -1;
  let text = '';
  return function label(next) {
    if (next !== value) {
      value = next;
      text = prefix + next;
    }
    return text;
  };
}

export function createRenderer(canvas) {
  const context = canvas.getContext('2d');
  const view = { scale: 1, x: 0, y: 0 };
  const scoreLabel = cachedLabel('Score ');
  const finalScoreLabel = cachedLabel('Score ');
  const finalDistanceLabel = cachedLabel('Distance ');
  const bestLabel = cachedLabel('Best escape ');

  function resize() {
    const ratio = window.devicePixelRatio || 1;
    const width = Math.round(window.innerWidth * ratio);
    const height = Math.round(window.innerHeight * ratio);
    canvas.width = width;
    canvas.height = height;
    view.scale = Math.min(width / FIELD.width, height / FIELD.height);
    view.x = (width - FIELD.width * view.scale) / 2;
    view.y = (height - FIELD.height * view.scale) / 2;
  }

  const fonts = new Map();
  function text(value, x, y, size, color, align) {
    if (!fonts.has(size)) fonts.set(size, `${size}px ${FONT}`);
    context.font = fonts.get(size);
    context.fillStyle = color;
    context.textAlign = align;
    context.fillText(value, x, y);
  }

  function circle(x, y, r) {
    context.beginPath();
    context.arc(x, y, r, 0, Math.PI * 2);
    context.fill();
  }

  function drawSky(state) {
    const stage = stageFor(state.distance);
    const gradient = context.createLinearGradient(0, 0, 0, FIELD.groundY);
    gradient.addColorStop(0, stage.sky[0]);
    gradient.addColorStop(1, stage.sky[1]);
    context.fillStyle = gradient;
    context.fillRect(0, 0, FIELD.width, FIELD.groundY);
    // Low autumn sun.
    context.fillStyle = '#fff3c4';
    circle(1080, 110, 46);
    context.fillStyle = 'rgba(255, 243, 196, 0.35)';
    circle(1080, 110, 70);
    // Drifting clouds, slow parallax.
    context.fillStyle = 'rgba(255, 248, 230, 0.85)';
    for (let i = 0; i < 4; i += 1) {
      const cx = ((i * 340 - state.scroll * 0.08) % 1500 + 1500) % 1500 - 110;
      const cy = 70 + i * 46;
      circle(cx, cy, 26);
      circle(cx + 30, cy + 6, 20);
      circle(cx + 58, cy, 24);
    }
    // Rolling hills, slower than the ground.
    context.fillStyle = stage.hill;
    const hillBase = FIELD.groundY;
    context.beginPath();
    context.moveTo(0, hillBase);
    for (let x = 0; x <= FIELD.width; x += 16) {
      const y = hillBase - 60 - 34 * Math.sin((x + state.scroll * 0.25) / 260);
      context.lineTo(x, y);
    }
    context.lineTo(FIELD.width, hillBase);
    context.closePath();
    context.fill();
  }

  function drawBackdrops(state) {
    // Barn and trees on the mid layer, fence posts on the fast layer.
    const barnX = 900 - ((state.scroll * 0.45) % 1700);
    context.fillStyle = '#8e3b22';
    context.fillRect(barnX, FIELD.groundY - 190, 220, 190);
    context.fillStyle = '#6e2c18';
    context.beginPath();
    context.moveTo(barnX - 16, FIELD.groundY - 190);
    context.lineTo(barnX + 110, FIELD.groundY - 262);
    context.lineTo(barnX + 236, FIELD.groundY - 190);
    context.closePath();
    context.fill();
    context.fillStyle = '#f3ead2';
    context.fillRect(barnX + 88, FIELD.groundY - 120, 44, 120);
    context.fillStyle = '#3a1c0e';
    context.fillRect(barnX + 30, FIELD.groundY - 160, 34, 34);
    for (let i = 0; i < 5; i += 1) {
      const tx = ((i * 300 + 180 - state.scroll * 0.45) % 1500 + 1500) % 1500 - 110;
      context.fillStyle = '#5a3a1a';
      context.fillRect(tx - 5, FIELD.groundY - 110, 10, 110);
      context.fillStyle = i % 2 ? '#c96a1e' : '#d98a2b';
      circle(tx, FIELD.groundY - 140, 44);
      circle(tx - 30, FIELD.groundY - 110, 30);
      circle(tx + 30, FIELD.groundY - 110, 30);
    }
    // Fence posts whipping past on the near layer.
    context.fillStyle = PALETTE.fence;
    for (let x = 0; x < FIELD.width + 90; x += 90) {
      const px = x - (state.scroll % 90);
      context.fillRect(px, FIELD.groundY - 52, 10, 52);
    }
    context.fillRect(0, FIELD.groundY - 46, FIELD.width, 8);
    context.fillRect(0, FIELD.groundY - 26, FIELD.width, 8);
  }

  function drawGround(state) {
    context.fillStyle = PALETTE.groundTop;
    context.fillRect(0, FIELD.groundY, FIELD.width, 14);
    context.fillStyle = PALETTE.ground;
    context.fillRect(0, FIELD.groundY + 14, FIELD.width, FIELD.height - FIELD.groundY - 14);
    // Dirt clods and fallen leaves scrolling with the ground.
    context.fillStyle = PALETTE.dirt;
    for (let x = 0; x < FIELD.width + 70; x += 70) {
      const px = x - (state.scroll % 70);
      context.beginPath();
      context.ellipse(px, FIELD.groundY + 52, 16, 6, 0, 0, Math.PI * 2);
      context.fill();
    }
    context.fillStyle = '#c96a1e';
    for (let x = 30; x < FIELD.width + 110; x += 110) {
      const px = x - (state.scroll % 110);
      context.beginPath();
      context.ellipse(px, FIELD.groundY + 92, 12, 5, 0.5, 0, Math.PI * 2);
      context.fill();
    }
  }

  /** The turkey: fanned tail, brown body, flapping wing, running legs, red wattle. */
  function drawTurkey(turkey) {
    const cx = turkey.x + turkey.width / 2;
    const base = turkey.y + turkey.height;
    const sliding = turkey.sliding > 0;
    const phase = turkey.runPhase;
    const legSwing = turkey.grounded && !sliding ? Math.sin(phase * 2) * 10 : 0;
    const flap = turkey.grounded ? Math.sin(phase * 2) * 0.25 : -0.9;

    // Tail fan, bobbing with the run.
    const bob = Math.sin(phase * 2) * 2;
    for (let index = 0; index < 4; index += 1) {
      context.fillStyle = PALETTE.tail[index];
      context.beginPath();
      context.arc(cx - 18, base - 26 + bob, 30 - index * 5, Math.PI * 0.85, Math.PI * 1.95);
      context.fill();
    }
    // Body.
    context.fillStyle = PALETTE.turkeyBody;
    context.beginPath();
    context.ellipse(cx, base - 24, 34, sliding ? 16 : 24, sliding ? 0.15 : 0, 0, Math.PI * 2);
    context.fill();
    // Wing, flapping.
    context.fillStyle = PALETTE.turkeyWing;
    context.beginPath();
    context.ellipse(cx - 6, base - 26, 20, 10, flap, 0, Math.PI * 2);
    context.fill();
    // Legs.
    context.strokeStyle = '#f2a33c';
    context.lineWidth = 5;
    context.beginPath();
    context.moveTo(cx - 8, base - 6);
    context.lineTo(cx - 8 + legSwing, base + 2);
    context.moveTo(cx + 8, base - 6);
    context.lineTo(cx + 8 - legSwing, base + 2);
    context.stroke();
    // Head, beak and wattle at the front.
    const headY = sliding ? base - 26 : base - 52;
    context.fillStyle = PALETTE.head;
    circle(cx + 26, headY, 13);
    context.fillStyle = PALETTE.beak;
    context.beginPath();
    context.moveTo(cx + 36, headY - 2);
    context.lineTo(cx + 50, headY + 3);
    context.lineTo(cx + 36, headY + 7);
    context.closePath();
    context.fill();
    context.fillStyle = PALETTE.wattle;
    context.beginPath();
    context.ellipse(cx + 30, headY + 10, 4, 7, 0, 0, Math.PI * 2);
    context.fill();
    context.fillStyle = '#241708';
    circle(cx + 30, headY - 4, 2.5);
  }

  /** The farmer: straw hat, apron, pumping arms, reaching when he gets close. */
  function drawFarmer(state) {
    const farmer = state.farmer;
    const gap = farmer.gap;
    const cx = state.turkey.x - gap + 30;
    const base = FIELD.groundY;
    const phase = farmer.runPhase;
    const legSwing = Math.sin(phase * 2) * 12;
    const reaching = gap < 130 || farmer.grabbing > 0;
    // Legs.
    context.strokeStyle = '#2e2a26';
    context.lineWidth = 7;
    context.beginPath();
    context.moveTo(cx - 6, base - 52);
    context.lineTo(cx - 6 + legSwing, base);
    context.moveTo(cx + 6, base - 52);
    context.lineTo(cx + 6 - legSwing, base);
    context.stroke();
    // Body: shirt and apron.
    context.fillStyle = PALETTE.farmerShirt;
    context.fillRect(cx - 20, base - 104, 40, 54);
    context.fillStyle = PALETTE.farmerApron;
    context.fillRect(cx - 14, base - 96, 28, 46);
    // Arms: pumping, or reaching for the turkey when close.
    context.strokeStyle = PALETTE.farmerShirt;
    context.lineWidth = 8;
    context.beginPath();
    if (reaching) {
      context.moveTo(cx + 14, base - 92);
      context.lineTo(cx + 52, base - 84);
      context.moveTo(cx - 14, base - 92);
      context.lineTo(cx + 40, base - 70);
    } else {
      context.moveTo(cx - 16, base - 92);
      context.lineTo(cx - 30, base - 66 + legSwing * 0.5);
      context.moveTo(cx + 16, base - 92);
      context.lineTo(cx + 30, base - 66 - legSwing * 0.5);
    }
    context.stroke();
    // Head and straw hat.
    context.fillStyle = PALETTE.farmerSkin;
    circle(cx, base - 118, 15);
    context.fillStyle = PALETTE.farmerHat;
    context.fillRect(cx - 24, base - 132, 48, 6);
    context.beginPath();
    context.arc(cx, base - 132, 16, Math.PI, 0);
    context.fill();
    context.fillStyle = '#241708';
    circle(cx + 6, base - 120, 2.5);
    // Angry brows and open shout.
    context.strokeStyle = '#241708';
    context.lineWidth = 2;
    context.beginPath();
    context.moveTo(cx + 1, base - 126);
    context.lineTo(cx + 11, base - 123);
    context.stroke();
    if (gap < 150) {
      context.fillStyle = PALETTE.danger;
      text('HEY! COME BACK HERE!', cx + 70, base - 150, 22, PALETTE.danger, 'left');
    }
  }

  function drawHay(item) {
    context.fillStyle = PALETTE.hay;
    context.beginPath();
    context.ellipse(item.x + item.width / 2, item.y + item.height / 2, item.width / 2, item.height / 2, 0, 0, Math.PI * 2);
    context.fill();
    context.strokeStyle = PALETTE.hayDark;
    context.lineWidth = 3;
    for (let i = -1; i <= 1; i += 1) {
      context.beginPath();
      context.ellipse(item.x + item.width / 2, item.y + item.height / 2, item.width / 2 - 8, item.height / 2 - 8 - Math.abs(i) * 6, 0, Math.PI * (0.15 + i * 0.12), Math.PI * (0.85 + i * 0.12));
      context.stroke();
    }
  }

  function drawFence(item) {
    context.fillStyle = PALETTE.fence;
    context.fillRect(item.x, item.y, 10, item.height);
    context.fillRect(item.x + item.width - 10, item.y, 10, item.height);
    context.fillRect(item.x, item.y + 14, item.width, 10);
    context.fillRect(item.x, item.y + item.height / 2, item.width, 10);
    context.fillStyle = '#e5484d';
    context.beginPath();
    context.moveTo(item.x + item.width / 2, item.y - 16);
    context.lineTo(item.x + item.width / 2 + 16, item.y - 8);
    context.lineTo(item.x + item.width / 2, item.y);
    context.closePath();
    context.fill();
  }

  function drawOven(item, elapsed) {
    const flicker = 0.7 + 0.3 * Math.sin(elapsed * 9 + item.x);
    // Heat glow spilling from the open door.
    context.fillStyle = `rgba(255, 122, 26, ${0.25 * flicker})`;
    context.beginPath();
    context.ellipse(item.x + item.width / 2, item.y + item.height, 90, 26, 0, 0, Math.PI * 2);
    context.fill();
    context.fillStyle = PALETTE.oven;
    context.fillRect(item.x, item.y, item.width, item.height);
    context.fillStyle = '#33333a';
    context.fillRect(item.x, item.y, item.width, 14);
    // Fire in the door.
    context.fillStyle = PALETTE.ovenGlow;
    context.beginPath();
    context.moveTo(item.x + 24, item.y + item.height - 8);
    context.lineTo(item.x + 44, item.y + 26 + 8 * flicker);
    context.lineTo(item.x + 64, item.y + item.height - 8);
    context.lineTo(item.x + 84, item.y + 30 + 8 * flicker);
    context.lineTo(item.x + 104, item.y + item.height - 8);
    context.closePath();
    context.fill();
    context.fillStyle = '#ffd94d';
    circle(item.x + item.width / 2, item.y + item.height - 18, 8 * flicker);
    // Chimney and knobs.
    context.fillStyle = '#33333a';
    context.fillRect(item.x + item.width - 30, item.y - 26, 18, 26);
    context.fillStyle = '#dfe5ec';
    circle(item.x + 20, item.y + 8, 4);
    circle(item.x + 40, item.y + 8, 4);
    text('HOT!', item.x + item.width / 2, item.y - 34, 20, PALETTE.ovenGlow, 'center');
  }

  function drawRack(item) {
    context.fillStyle = PALETTE.fence;
    context.fillRect(item.x, item.y, 10, item.height);
    context.fillRect(item.x + item.width - 10, item.y, 10, item.height);
    context.fillRect(item.x, item.y + 34, item.width, 10);
    // Three carving knives hanging blade-down, their tips stopping above a sliding
    // turkey's back: slide under them, or take the hit standing up.
    for (let i = 0; i < 3; i += 1) {
      const kx = item.x + 18 + i * 28;
      context.fillStyle = PALETTE.knifeHandle;
      context.fillRect(kx, item.y + 44, 10, 16);
      context.fillStyle = PALETTE.knife;
      context.beginPath();
      context.moveTo(kx - 3, item.y + 60);
      context.lineTo(kx + 13, item.y + 60);
      context.lineTo(kx + 5, item.y + 80);
      context.closePath();
      context.fill();
      context.fillStyle = '#ffffff';
      context.fillRect(kx + 1, item.y + 64, 2, 12);
    }
    text('SLIDE!', item.x + item.width / 2, item.y - 10, 18, PALETTE.text, 'center');
  }

  function drawPumpkin(item) {
    const cx = item.x + item.width / 2;
    const cy = item.y + item.height / 2;
    context.save();
    context.translate(cx, cy);
    context.rotate(item.wobble);
    context.fillStyle = PALETTE.pumpkin;
    circle(0, 0, item.width / 2);
    context.strokeStyle = '#b34a12';
    context.lineWidth = 3;
    for (let i = -1; i <= 1; i += 1) {
      context.beginPath();
      context.ellipse(i * 10, 0, 8, item.height / 2 - 4, 0, 0, Math.PI * 2);
      context.stroke();
    }
    context.fillStyle = '#5a3a1a';
    context.fillRect(-3, -item.height / 2 - 8, 6, 12);
    context.restore();
  }

  function drawPickup(item) {
    const bob = Math.sin(item.wobble) * 4;
    if (item.kind === KIND_CORN) {
      context.fillStyle = PALETTE.corn;
      context.beginPath();
      context.ellipse(item.x + item.width / 2, item.y + item.height / 2 + bob, 11, 16, 0, 0, Math.PI * 2);
      context.fill();
      context.fillStyle = '#c9931f';
      for (let r = -1; r <= 1; r += 1) {
        for (let c = -1; c <= 1; c += 1) circle(item.x + item.width / 2 + c * 5, item.y + item.height / 2 + bob + r * 8, 1.6);
      }
      context.fillStyle = '#4e7a2e';
      context.fillRect(item.x + item.width / 2 - 2, item.y + item.height + bob - 2, 4, 10);
    } else if (item.kind === KIND_FEATHER) {
      context.fillStyle = PALETTE.feather;
      context.beginPath();
      context.ellipse(item.x + item.width / 2, item.y + item.height / 2 + bob, 8, 14, 0.5, 0, Math.PI * 2);
      context.fill();
      context.strokeStyle = '#c9931f';
      context.lineWidth = 2;
      context.beginPath();
      context.moveTo(item.x + item.width / 2, item.y + item.height / 2 + bob - 12);
      context.lineTo(item.x + item.width / 2, item.y + item.height / 2 + bob + 14);
      context.stroke();
      text('+50', item.x + item.width / 2, item.y - 8 + bob, 16, PALETTE.feather, 'center');
    }
  }

  function drawItems(state) {
    for (let index = 0; index < state.items.length; index += 1) {
      const item = state.items[index];
      if (!item.active) continue;
      if (item.kind === KIND_HAY) drawHay(item);
      else if (item.kind === KIND_FENCE) drawFence(item);
      else if (item.kind === KIND_OVEN) drawOven(item, state.elapsed);
      else if (item.kind === KIND_RACK) drawRack(item);
      else if (item.kind === KIND_PUMPKIN) drawPumpkin(item);
      else drawPickup(item);
    }
  }

  function drawHud(state) {
    context.textBaseline = 'top';
    text(scoreLabel(state.score), 24, 18, 30, PALETTE.text, 'left');
    text('SCORE', 24, 52, 15, PALETTE.muted, 'left');
    const distText = `${Math.floor(state.distance)}m  /  ${ESCAPE_DISTANCE}m`;
    text(distText, FIELD.width / 2, 18, 30, PALETTE.text, 'center');
    text(state.stageName.toUpperCase(), FIELD.width / 2, 52, 15, PALETTE.accent, 'center');
    // Lives as hearts.
    for (let life = 0; life < LIVES; life += 1) {
      text(HEART, FIELD.width - 24 - life * 34, 16, 30, life < state.lives ? PALETTE.danger : 'rgba(255,246,227,0.25)', 'right');
    }
    text('LIVES', FIELD.width - 24 - LIVES * 34 - 8, 52, 15, PALETTE.muted, 'right');
    // How close the farmer is: a bar that fills as he closes in.
    const closeness = 1 - Math.min(1, Math.max(0, (state.farmer.gap - FARMER.catchGap) / (FARMER.maxGap - FARMER.catchGap)));
    const barX = 24;
    const barY = FIELD.height - 44;
    const barW = 220;
    context.fillStyle = 'rgba(0,0,0,0.45)';
    context.fillRect(barX - 6, barY - 6, barW + 12, 30);
    context.fillStyle = closeness > 0.66 ? PALETTE.danger : PALETTE.accent;
    context.fillRect(barX, barY, barW * closeness, 18);
    context.strokeStyle = PALETTE.text;
    context.lineWidth = 2;
    context.strokeRect(barX, barY, barW, 18);
    text(closeness > 0.66 ? 'FARMER RIGHT BEHIND YOU!' : 'FARMER', barX + barW + 12, barY - 2, 18, closeness > 0.66 ? PALETTE.danger : PALETTE.text, 'left');
    text('SPACE jump  ·  ↓ slide  ·  ← → pace  ·  P pause', FIELD.width - 24, barY - 2, 16, PALETTE.muted, 'right');
  }

  function drawPanel(title, lines, prompt, titleColor) {
    const height = PANEL.top + lines.length * PANEL.line + PANEL.bottom;
    const x = (FIELD.width - PANEL.width) / 2;
    const y = (FIELD.height - height) / 2;
    context.fillStyle = PALETTE.panel;
    context.fillRect(x, y, PANEL.width, height);
    context.strokeStyle = PALETTE.panelEdge;
    context.lineWidth = 3;
    context.strokeRect(x, y, PANEL.width, height);
    context.textBaseline = 'alphabetic';
    text(title, FIELD.width / 2, y + 76, 46, titleColor || PALETTE.text, 'center');
    for (let index = 0; index < lines.length; index += 1) {
      text(lines[index], FIELD.width / 2, y + PANEL.top + index * PANEL.line, 21, PALETTE.muted, 'center');
    }
    text(prompt, FIELD.width / 2, y + height - 38, 23, PALETTE.accent, 'center');
  }

  const TITLE_LINES = [
    'Thanksgiving is tomorrow and the farmer has the oven on.',
    'Run 1200 metres: farmyard, barnyard, then the kitchen.',
    'Jump hay, fences, pumpkins and the oven.',
    'Slide under the knife racks. Corn +10, feathers +50.',
    'Three stumbles and the farmer grabs you.',
    '',
  ];
  const PAUSED_LINES = ['The farmer waits. The oven stays hot.'];
  const OVER_LINES = ['', '', ''];
  const ESCAPED_LINES = ['', '', ''];

  /** Paint one frame: the farm, then the HUD or a panel for the screen the game is on. */
  function draw(state, screen, best, fx) {
    context.setTransform(1, 0, 0, 1, 0, 0);
    context.fillStyle = PALETTE.backdrop;
    context.fillRect(0, 0, canvas.width, canvas.height);
    context.setTransform(view.scale, 0, 0, view.scale, view.x, view.y);
    drawSky(state);
    drawBackdrops(state);
    drawGround(state);
    drawItems(state);
    // The farmer trails the turkey; blink the turkey while invulnerable after a hit.
    drawFarmer(state);
    const turkey = state.turkey;
    if (turkey.invulnerable === 0 || Math.floor(turkey.invulnerable * 10) % 2 === 1) drawTurkey(turkey);

    if (fx && fx.flashAlpha > 0) {
      context.fillStyle = `rgba(229, 72, 77, ${fx.flashAlpha})`;
      context.fillRect(0, 0, FIELD.width, FIELD.height);
      context.textBaseline = 'top';
      text('SPOTTED!', FIELD.width / 2, 110, 54, '#ffffff', 'center');
    }
    if (fx && fx.bannerAlpha > 0 && fx.bannerText) {
      context.globalAlpha = fx.bannerAlpha;
      context.textBaseline = 'top';
      text(fx.bannerText, FIELD.width / 2, 150, 52, PALETTE.accent, 'center');
      context.globalAlpha = 1;
    }

    if (screen === SCREEN_TITLE) {
      TITLE_LINES[5] = best > 0 ? bestLabel(best) : 'No escape yet — the oven is waiting.';
      drawPanel('GOBBLE & GO', TITLE_LINES, 'Press Space or click to run', PALETTE.accent);
      return;
    }
    drawHud(state);
    if (screen === SCREEN_PAUSED) {
      drawPanel('Paused', PAUSED_LINES, 'Press P to keep running');
    } else if (screen === SCREEN_OVER) {
      if (state.escaped) {
        ESCAPED_LINES[0] = finalScoreLabel(state.score);
        ESCAPED_LINES[1] = `${finalDistanceLabel(Math.floor(state.distance))}m — all 1200m!`;
        ESCAPED_LINES[2] = bestLabel(best);
        drawPanel('ESCAPED!', ESCAPED_LINES, 'Press Space or click to run again', PALETTE.accent);
      } else {
        OVER_LINES[0] = finalScoreLabel(state.score);
        OVER_LINES[1] = `${finalDistanceLabel(Math.floor(state.distance))}m of 1200m`;
        OVER_LINES[2] = bestLabel(best);
        drawPanel('CAUGHT FOR DINNER', OVER_LINES, 'Press Space or click to run again', PALETTE.danger);
      }
    }
  }

  resize();
  window.addEventListener('resize', resize);
  return { draw };
}
