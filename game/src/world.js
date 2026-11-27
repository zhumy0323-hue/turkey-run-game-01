// The game's rules and state, with no drawing and no browser in it: the turkey's run,
// the farmer closing in behind, the obstacles and corn scrolling past, the stages from
// farmyard to kitchen, and the escape at 1200 metres. step() advances one fixed step
// and returns what happened as bit flags, so the caller can react (and play sounds)
// without the world knowing about screens. Nothing here allocates after createWorld returns.

import {
  ESCAPE_DISTANCE,
  FARMER,
  FIELD,
  KIND_CORN,
  KIND_FEATHER,
  KIND_FENCE,
  KIND_HAY,
  KIND_OVEN,
  KIND_PUMPKIN,
  KIND_RACK,
  LIVES,
  OBSTACLES,
  POOL_SIZE,
  PX_PER_METRE,
  RUN,
  SPAWN,
  STAGES,
  TURKEY,
  TURKEY_X,
} from './config.js';

export const EVENT_CORN = 1;
export const EVENT_FEATHER = 2;
export const EVENT_HIT = 4;
export const EVENT_DODGE = 8;
export const EVENT_OVER = 16;
export const EVENT_ESCAPED = 32;
export const EVENT_STAGE = 64;

function overlaps(a, b) {
  return a.x < b.x + b.width && a.x + a.width > b.x && a.y < b.y + b.height && a.y + a.height > b.y;
}

export function stageFor(distance) {
  let stage = STAGES[0];
  for (const candidate of STAGES) if (distance >= candidate.from) stage = candidate;
  return stage;
}

export function createWorld(random) {
  const turkey = {
    x: TURKEY_X,
    y: FIELD.groundY - TURKEY.standHeight,
    width: TURKEY.width,
    height: TURKEY.standHeight,
    vy: 0,
    grounded: true,
    sliding: 0,
    stumble: 0,
    invulnerable: 0,
    runPhase: 0,
  };
  const farmer = { gap: FARMER.startGap, runPhase: 0, grabbing: 0 };
  const items = [];
  for (let index = 0; index < POOL_SIZE; index += 1) {
    items.push({ active: false, kind: KIND_HAY, x: 0, y: 0, width: 0, height: 0, passed: false, wobble: 0 });
  }
  const state = {
    turkey,
    farmer,
    items,
    score: 0,
    distance: 0,
    lives: LIVES,
    elapsed: 0,
    speed: RUN.baseSpeed,
    stageIndex: 0,
    stageName: STAGES[0].name,
    over: false,
    escaped: false,
    scroll: 0,
    nextSpawnAt: SPAWN.firstGapMetres,
    gobbleTimer: 2.5,
  };

  function reset() {
    turkey.y = FIELD.groundY - TURKEY.standHeight;
    turkey.height = TURKEY.standHeight;
    turkey.vy = 0;
    turkey.grounded = true;
    turkey.sliding = 0;
    turkey.stumble = 0;
    turkey.invulnerable = 0;
    turkey.runPhase = 0;
    farmer.gap = FARMER.startGap;
    farmer.runPhase = 0;
    farmer.grabbing = 0;
    for (const item of items) item.active = false;
    state.score = 0;
    state.distance = 0;
    state.lives = LIVES;
    state.elapsed = 0;
    state.speed = RUN.baseSpeed;
    state.stageIndex = 0;
    state.stageName = STAGES[0].name;
    state.over = false;
    state.escaped = false;
    state.scroll = 0;
    state.nextSpawnAt = SPAWN.firstGapMetres;
    state.gobbleTimer = 2.5;
  }

  function freeItem() {
    for (let index = 0; index < items.length; index += 1) if (!items[index].active) return items[index];
    return null;
  }

  function spawnObstacle(kind, x) {
    const def = OBSTACLES[kind];
    const item = freeItem();
    if (item === null) return;
    item.active = true;
    item.kind = kind;
    item.width = def.width;
    item.height = def.height;
    item.x = x;
    item.y = FIELD.groundY - def.height;
    item.passed = false;
    item.wobble = random() * Math.PI * 2;
  }

  function spawnPickup(kind, x, y) {
    const item = freeItem();
    if (item === null) return;
    item.active = true;
    item.kind = kind;
    item.width = kind === KIND_FEATHER ? 34 : 30;
    item.height = kind === KIND_FEATHER ? 30 : 34;
    item.x = x;
    item.y = y;
    item.passed = false;
    item.wobble = random() * Math.PI * 2;
  }

  /** Pick the next thing in the turkey's way. The kitchen adds ovens; racks appear later. */
  function pickObstacle() {
    const roll = random();
    const inKitchen = state.distance >= STAGES[2].from;
    if (inKitchen && roll < 0.24) return KIND_OVEN;
    if (roll < 0.42) return KIND_HAY;
    if (roll < 0.62) return KIND_FENCE;
    if (roll < 0.76) return KIND_PUMPKIN;
    if (state.distance > 200 && roll < 0.9) return KIND_RACK;
    return KIND_HAY;
  }

  function spawnAhead() {
    const x = FIELD.width + 60;
    spawnObstacle(pickObstacle(), x);
    if (random() < SPAWN.cornChance) {
      const high = random() < 0.5;
      spawnPickup(KIND_CORN, x + 90 + random() * 160, high ? FIELD.groundY - 190 : FIELD.groundY - 44);
    }
    if (random() < SPAWN.featherChance) {
      spawnPickup(KIND_FEATHER, x + 200 + random() * 120, FIELD.groundY - 210);
    }
    state.nextSpawnAt = state.distance + SPAWN.minGapMetres + random() * (SPAWN.maxGapMetres - SPAWN.minGapMetres);
  }

  function hitTurkey(events) {
    state.lives -= 1;
    turkey.invulnerable = TURKEY.invulnerable;
    turkey.stumble = TURKEY.stumbleTime;
    farmer.gap = Math.max(FARMER.catchGap + 4, farmer.gap - 40);
    farmer.grabbing = 0.5;
    events |= EVENT_HIT;
    if (state.lives === 0 || farmer.gap <= FARMER.catchGap) {
      state.over = true;
      events |= EVENT_OVER;
    }
    return events;
  }

  /**
   * One fixed step. `move` is -1 (slow down), 0 or 1 (speed up); `jump` and `slide`
   * are one-shot presses. With `attract` set (the title screen's backdrop) the turkey
   * runs, the farmer trails far behind and nothing can hurt it.
   */
  function step(dt, move, jump, slide, attract) {
    let events = 0;
    state.elapsed += dt;

    // The run gets faster with distance, and the player can lean on the pace a little.
    let speed = Math.min(RUN.maxSpeed, RUN.baseSpeed + state.distance * RUN.speedPerMetre);
    if (move < 0) speed *= RUN.slowFactor;
    else if (move > 0) speed *= RUN.fastFactor;
    if (turkey.stumble > 0) speed *= 0.55;
    state.speed = speed;

    const dx = speed * dt;
    state.distance += dx / PX_PER_METRE;
    state.scroll += dx;
    turkey.runPhase += dt * (speed / 34);
    farmer.runPhase += dt * (speed / 30);

    // Stage changes are announced once, as the scenery changes under the turkey.
    const stage = stageFor(state.distance);
    const stageIndex = STAGES.indexOf(stage);
    if (stageIndex !== state.stageIndex) {
      state.stageIndex = stageIndex;
      state.stageName = stage.name;
      events |= EVENT_STAGE;
    }

    if (state.distance >= ESCAPE_DISTANCE && !state.over) {
      state.escaped = true;
      state.over = true;
      state.score += 200;
      return events | EVENT_ESCAPED | EVENT_OVER;
    }

    // The farmer gains on every stumble and slowly falls back on a clean run.
    if (turkey.stumble > 0) farmer.gap = Math.max(FARMER.catchGap, farmer.gap - FARMER.stumbleGain * dt * 0.9);
    else farmer.gap = Math.min(FARMER.maxGap, farmer.gap + FARMER.recoverPerSecond * dt);
    if (farmer.grabbing > 0) farmer.grabbing = Math.max(0, farmer.grabbing - dt);
    if (farmer.gap <= FARMER.catchGap && !state.over) {
      state.over = true;
      return events | EVENT_OVER;
    }

    if (turkey.invulnerable > 0) turkey.invulnerable = Math.max(0, turkey.invulnerable - dt);
    if (turkey.stumble > 0) turkey.stumble = Math.max(0, turkey.stumble - dt);

    // Jump and slide, each only from the ground.
    if (jump && turkey.grounded && turkey.sliding === 0) {
      turkey.vy = -TURKEY.jumpVelocity;
      turkey.grounded = false;
    }
    if (slide && turkey.grounded && turkey.sliding === 0) {
      turkey.sliding = TURKEY.slideTime;
      turkey.height = TURKEY.slideHeight;
      turkey.y = FIELD.groundY - TURKEY.slideHeight;
    }
    if (turkey.sliding > 0) {
      turkey.sliding = Math.max(0, turkey.sliding - dt);
      if (turkey.sliding === 0) {
        turkey.height = TURKEY.standHeight;
        turkey.y = FIELD.groundY - TURKEY.standHeight;
      }
    }

    // Vertical motion.
    if (!turkey.grounded) {
      turkey.vy += TURKEY.gravity * dt;
      turkey.y += turkey.vy * dt;
      if (turkey.y >= FIELD.groundY - turkey.height) {
        turkey.y = FIELD.groundY - turkey.height;
        turkey.vy = 0;
        turkey.grounded = true;
      }
    }

    // Spawning follows distance, so the same seed always builds the same course.
    if (!attract && state.distance >= state.nextSpawnAt) spawnAhead();

    // Everything scrolls left at the run speed; pumpkins roll a little faster.
    for (let index = 0; index < items.length; index += 1) {
      const item = items[index];
      if (!item.active) continue;
      item.x -= dx * (item.kind === KIND_PUMPKIN ? 1.2 : 1);
      item.wobble += dt * 3;
      if (item.x + item.width < -80) {
        if (!item.passed && (item.kind === KIND_HAY || item.kind === KIND_FENCE || item.kind === KIND_OVEN || item.kind === KIND_RACK || item.kind === KIND_PUMPKIN)) {
          state.score += RUN.dodgePoints;
          events |= EVENT_DODGE;
        }
        item.active = false;
        continue;
      }
      if (item.x + item.width < turkey.x) item.passed = true;
      if (attract) continue;
      if (!overlaps(item, turkey)) continue;
      if (item.kind === KIND_CORN) {
        item.active = false;
        state.score += RUN.cornPoints;
        events |= EVENT_CORN;
      } else if (item.kind === KIND_FEATHER) {
        item.active = false;
        state.score += RUN.featherPoints;
        events |= EVENT_FEATHER;
      } else if (turkey.invulnerable === 0) {
        // Sliding under a rack is the way past it; anything else that touches hurts.
        if (item.kind === KIND_RACK && turkey.sliding > 0) continue;
        item.active = false;
        events = hitTurkey(events);
        if (state.over) break;
      }
    }

    state.score = Math.max(state.score, Math.floor(state.distance));
    state.gobbleTimer -= dt;
    return events;
  }

  reset();
  return { state, reset, step };
}
