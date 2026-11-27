// The screenshot scenes behind ?shot=start|play|kitchen|end. Each one plays the real
// rules forward from a fresh world for a fixed stretch, steered by a simple autopilot
// (jump the thing in the way, slide under the knife racks, hop for high corn), so the
// frame is what a real run looks like and the same seed always gives the same frame.
// The end scene's pilot reacts late on purpose, so it stumbles three times and the
// farmer catches it — as a hurried player is caught.
import { FIELD, KIND_CORN, KIND_FEATHER, KIND_OVEN, KIND_PUMPKIN, KIND_RACK, STEP } from './config.js';
import { EVENT_OVER } from './world.js';
import { SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE } from './render.js';

const START_SECONDS = 6;
const PLAY_SECONDS = 22;
const KITCHEN_METRES = 800;
const END_LIMIT_SECONDS = 600;

/** How far ahead, in pixels, the pilot starts its jump or slide. The jump carries the
 * turkey about 315 px at full speed and keeps it above the tallest fence for about
 * 250 px of that, so it takes off roughly 110 px out: early enough to be high over the
 * obstacle, late enough not to land on it. */
const JUMP_RANGE = 110;
const PUMPKIN_RANGE = 180;
const SLIDE_RANGE = 140;
const LATE_RANGE = 10;

/** The nearest threat ahead of the turkey, or null when the track is clear. Pickups are
 * never threats: an earlier version let a corn cob hide the fence behind it. */
function nextThreat(state) {
  const front = state.turkey.x + state.turkey.width;
  let nearest = null;
  for (let index = 0; index < state.items.length; index += 1) {
    const item = state.items[index];
    if (!item.active) continue;
    if (item.kind === KIND_CORN || item.kind === KIND_FEATHER) continue;
    if (item.x + item.width < front) continue;
    if (nearest === null || item.x < nearest.x) nearest = item;
  }
  return nearest;
}

/** The nearest high corn ahead, worth a hop when nothing threatens. */
function nextHighCorn(state) {
  const front = state.turkey.x + state.turkey.width;
  let nearest = null;
  for (let index = 0; index < state.items.length; index += 1) {
    const item = state.items[index];
    if (!item.active || item.kind !== KIND_CORN) continue;
    if (item.y >= FIELD.groundY - 120) continue;
    if (item.x + item.width < front) continue;
    if (nearest === null || item.x < nearest.x) nearest = item;
  }
  return nearest;
}

/**
 * One pilot decision: returns { jump, slide }. A good pilot jumps early and slides
 * under racks; a late pilot only flinches when the obstacle is on top of it.
 */
function autopilot(state, late) {
  const turkey = state.turkey;
  if (!turkey.grounded) return { jump: false, slide: false };
  const threat = nextThreat(state);
  // Pumpkins roll toward the turkey, so they need an earlier jump than still obstacles.
  const range = late ? LATE_RANGE : (threat !== null && threat.kind === KIND_PUMPKIN ? PUMPKIN_RANGE : JUMP_RANGE);
  if (threat !== null) {
    const gap = threat.x - (turkey.x + turkey.width);
    if (threat.kind === KIND_RACK) {
      if (!late && gap < SLIDE_RANGE && gap > -20) return { jump: false, slide: true };
      return { jump: false, slide: false };
    }
    if (gap < range && gap > -20) return { jump: true, slide: false };
    return { jump: false, slide: false };
  }
  // No threat: hop for a high corn, but never while sliding.
  if (!late && turkey.sliding === 0) {
    const corn = nextHighCorn(state);
    if (corn !== null) {
      const gap = corn.x - (turkey.x + turkey.width);
      if (gap < JUMP_RANGE && gap > -20) return { jump: true, slide: false };
    }
  }
  return { jump: false, slide: false };
}

function runFor(world, seconds, late) {
  const steps = Math.floor(seconds / STEP);
  for (let index = 0; index < steps; index += 1) {
    const decision = autopilot(world.state, late);
    if (world.step(STEP, 0, decision.jump, decision.slide, false) & EVENT_OVER) break;
  }
}

/**
 * Set `world` to the named scene (start, play, kitchen or end; any other name is start)
 * and return the screen to draw over it and the best score to show.
 */
export function stageShot(name, world) {
  world.reset();
  if (name === 'play') {
    runFor(world, PLAY_SECONDS, false);
    return { screen: SCREEN_PLAY, best: world.state.score };
  }
  if (name === 'kitchen') {
    // Run until the turkey is well into the kitchen and a glowing oven is on screen,
    // then freeze the frame there — the oven is the kitchen's signature hazard.
    const limit = Math.floor(240 / STEP);
    for (let index = 0; index < limit; index += 1) {
      const decision = autopilot(world.state, false);
      if (world.step(STEP, 0, decision.jump, decision.slide, false) & EVENT_OVER) break;
      if (world.state.distance < KITCHEN_METRES) continue;
      let ovenOnScreen = false;
      for (const item of world.state.items) {
        // Well inside the frame, not a sliver at the edge: the oven should read at a glance.
        if (item.active && item.kind === KIND_OVEN && item.x > 480 && item.x < 900) ovenOnScreen = true;
      }
      if (ovenOnScreen) break;
    }
    return { screen: SCREEN_PLAY, best: world.state.score };
  }
  if (name === 'end') {
    runFor(world, END_LIMIT_SECONDS, true);
    return { screen: world.state.over ? SCREEN_OVER : SCREEN_PLAY, best: world.state.score };
  }
  // Title: the attract run, turkey sprinting with the farmer far behind.
  for (let index = 0; index < START_SECONDS / STEP; index += 1) {
    world.step(STEP, 0, false, false, true);
  }
  return { screen: SCREEN_TITLE, best: 0 };
}
