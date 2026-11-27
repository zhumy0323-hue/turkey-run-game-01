// Boot and the one loop: input is read every frame, the world advances in fixed 1/60 s
// steps (several in a slow frame, none in a fast one), and the renderer paints what is
// there. The game moves between four screens: title, play, paused and game over — the
// over screen is either "Caught for Dinner" or "ESCAPED!" when the turkey makes 1200 m.
//
// ?seed=N fixes the course. ?shot=start|play|kitchen|end (with &seed=N) stages that scene
// instead of running the loop, paints it twice and sets window.__shotReady for a screenshot.
import { BEST_KEY, LIVES, STEP } from './config.js';
import { createRandom } from './random.js';
import { createWorld, EVENT_CORN, EVENT_ESCAPED, EVENT_FEATHER, EVENT_HIT, EVENT_OVER, EVENT_STAGE } from './world.js';
import { ACTION_CONFIRM, ACTION_JUMP, ACTION_PAUSE, ACTION_SLIDE, createInput } from './input.js';
import { createRenderer, SCREEN_OVER, SCREEN_PAUSED, SCREEN_PLAY, SCREEN_TITLE } from './render.js';
import { createAudio } from './audio.js';
import { stageShot } from './shots.js';

/** The longest frame the loop catches up on; a longer stall (a hidden tab) is dropped, not replayed. */
const MAX_FRAME = 0.25;
const BANNER_SECONDS = 2.4;
const FLASH_SECONDS = 0.5;

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : Math.floor(Math.random() * 4294967296);

const canvas = document.getElementById('game');
const status = document.getElementById('status');
const world = createWorld(createRandom(seed));
const renderer = createRenderer(canvas);
const audio = createAudio();

function readBest() {
  try {
    return Number.parseInt(window.localStorage.getItem(BEST_KEY) ?? '0', 10) || 0;
  } catch {
    return 0;
  }
}

function saveBest(value) {
  try {
    window.localStorage.setItem(BEST_KEY, String(value));
  } catch {
    // Storage can be off (private windows): the best escape then lasts this visit only.
  }
}

function runShot(name) {
  const scene = stageShot(name, world);
  let painted = 0;
  function paint() {
    renderer.draw(world.state, scene.screen, scene.best, { bannerText: '', bannerAlpha: 0, flashAlpha: 0 });
    painted += 1;
    if (painted < 2) requestAnimationFrame(paint);
    else window.__shotReady = true;
  }
  requestAnimationFrame(paint);
}

function runGame() {
  const input = createInput(canvas);
  let screen = SCREEN_TITLE;
  let best = readBest();
  let accumulator = 0;
  let last = performance.now();
  let bannerText = '';
  let bannerTime = 0;
  let flashTime = 0;

  // Screen readers (and anyone watching the page's text) hear the screen changes and each hit.
  function announce(message) {
    status.textContent = message;
  }

  function startGame() {
    world.reset();
    accumulator = 0;
    bannerText = world.state.stageName;
    bannerTime = BANNER_SECONDS;
    flashTime = 0;
    screen = SCREEN_PLAY;
    audio.unlock();
    audio.gobble();
    announce(`Running. ${LIVES} lives. Escape 1200 metres.`);
  }

  function endGame() {
    screen = SCREEN_OVER;
    const distance = Math.floor(world.state.distance);
    if (distance > best) {
      best = distance;
      saveBest(best);
    }
    if (world.state.escaped) {
      audio.fanfare();
      announce(`Escaped! Score ${world.state.score}. Best escape ${best} metres.`);
    } else {
      audio.caught();
      announce(`Caught for dinner. Score ${world.state.score}. Best escape ${best} metres.`);
    }
  }

  function handleActions(actions) {
    if (actions & ACTION_CONFIRM && (screen === SCREEN_TITLE || screen === SCREEN_OVER)) startGame();
    else if (actions & ACTION_PAUSE && screen === SCREEN_PLAY) {
      screen = SCREEN_PAUSED;
      announce('Paused.');
    } else if (actions & (ACTION_PAUSE | ACTION_CONFIRM) && screen === SCREEN_PAUSED) {
      screen = SCREEN_PLAY;
      announce('Running.');
    }
  }

  function step(actions) {
    if (screen === SCREEN_TITLE) {
      world.step(STEP, 0, false, false, true);
      return;
    }
    const events = world.step(
      STEP,
      input.direction(),
      Boolean(actions & ACTION_JUMP),
      Boolean(actions & ACTION_SLIDE),
      false,
    );
    if (events & EVENT_CORN) audio.corn();
    if (events & EVENT_FEATHER) audio.feather();
    if (events & EVENT_STAGE) {
      bannerText = world.state.stageName;
      bannerTime = BANNER_SECONDS;
      announce(`${world.state.stageName}. ${Math.floor(world.state.distance)} metres.`);
    }
    if (events & EVENT_HIT) {
      flashTime = FLASH_SECONDS;
      audio.thud();
      announce(world.state.lives === 1 ? 'Stumbled! 1 life left — the farmer is right behind you!' : `Stumbled! ${world.state.lives} lives left.`);
    }
    if (events & EVENT_OVER) endGame();
    else if (events & EVENT_ESCAPED) endGame();
  }

  function frame(now) {
    requestAnimationFrame(frame);
    const dt = Math.min((now - last) / 1000, MAX_FRAME);
    last = now;
    accumulator += dt;
    // One take of the queued presses per frame, shared by the screens and the step.
    const actions = input.takeActions();
    handleActions(actions);
    if (bannerTime > 0) bannerTime = Math.max(0, bannerTime - dt);
    if (flashTime > 0) flashTime = Math.max(0, flashTime - dt);
    if (screen === SCREEN_TITLE || screen === SCREEN_PLAY) {
      // The frame's presses belong to the first sub-step only, never to every catch-up step.
      let firstStep = true;
      while (accumulator >= STEP && (screen === SCREEN_TITLE || screen === SCREEN_PLAY)) {
        step(firstStep ? actions : 0);
        firstStep = false;
        accumulator -= STEP;
      }
    } else {
      accumulator = 0;
    }
    renderer.draw(world.state, screen, best, {
      bannerText,
      bannerAlpha: bannerTime > 0 ? Math.min(1, bannerTime / 0.6) : 0,
      flashAlpha: flashTime > 0 ? flashTime / FLASH_SECONDS : 0,
    });
  }

  // Leaving the tab pauses a running game rather than letting the farmer catch the turkey unseen.
  document.addEventListener('visibilitychange', () => {
    if (document.hidden && screen === SCREEN_PLAY) {
      screen = SCREEN_PAUSED;
      announce('Paused.');
    }
  });

  announce('Gobble and Go. Press Space or click to run from the farmer.');
  requestAnimationFrame(frame);
}

if (shot) runShot(shot);
else runGame();
