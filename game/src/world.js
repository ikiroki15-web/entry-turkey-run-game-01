// The escape itself: the turkey's physics, the farmer chasing behind, the
// obstacles and pickups ahead, the three stages, and the score. Pure logic —
// no drawing, no sound — stepped in fixed 1/60 s slices.

import {
  ESCAPE_METRES,
  FARMER,
  FIELD,
  LIVES,
  POINTS,
  PX_PER_METRE,
  SHIELD_SECONDS,
  SPAWN,
  SPEED,
  STAGES,
  STEP,
  TURKEY,
} from './config.js';

export const EVENT_NONE = 0;
export const EVENT_HIT = 1;
export const EVENT_OVER = 2;
export const EVENT_ESCAPED = 4;
export const EVENT_PICKUP = 8;
export const EVENT_STAGE = 16;
export const EVENT_DODGE = 32;
export const EVENT_SHIELD = 64;
export const EVENT_POWER = 128;

export const KIND_FENCE = 'fence';
export const KIND_HAY = 'hay';
export const KIND_PUMPKIN = 'pumpkin';
export const KIND_OVEN = 'oven';
export const KIND_KNIFE_FLY = 'knifeFly';
export const KIND_KNIFE_FALL = 'knifeFall';

const OBSTACLE_SIZE = {
  [KIND_FENCE]: { width: 44, height: 68 },
  [KIND_HAY]: { width: 74, height: 60 },
  [KIND_PUMPKIN]: { width: 56, height: 52 },
  [KIND_OVEN]: { width: 96, height: 110 },
  [KIND_KNIFE_FLY]: { width: 66, height: 16 },
  [KIND_KNIFE_FALL]: { width: 30, height: 70 },
};

/** Which hazards each stage may throw at the turkey. */
const STAGE_HAZARDS = [
  [KIND_FENCE, KIND_HAY, KIND_PUMPKIN],
  [KIND_FENCE, KIND_HAY, KIND_PUMPKIN, KIND_KNIFE_FLY],
  [KIND_FENCE, KIND_HAY, KIND_PUMPKIN, KIND_KNIFE_FLY, KIND_OVEN, KIND_KNIFE_FALL],
];

function makeTurkey() {
  return {
    y: FIELD.groundY - TURKEY.height,
    vy: 0,
    jumpsUsed: 0,
    onGround: true,
    ducking: false,
    invulnerable: 0,
    shield: 0,
    dash: 0,
    stumble: 0,
    runPhase: 0,
    flapPhase: 0,
  };
}

export function createWorld(random) {
  const state = {
    time: 0,
    distancePx: 0,
    distanceMetres: 0,
    score: 0,
    bonus: 0,
    lives: LIVES,
    stageIndex: 0,
    banner: 0,
    farmerGap: FARMER.startGap,
    speed: SPEED.base,
    turkey: makeTurkey(),
    obstacles: [],
    pickups: [],
    particles: [],
    spawnTimer: 1.2,
    cornTimer: 2.5,
    jumpBuffer: 0,
    over: false,
    escaped: false,
    reason: '',
    dodged: 0,
    cornEaten: 0,
    demo: false,
  };

  function reset(demo = false) {
    state.time = 0;
    state.distancePx = 0;
    state.distanceMetres = 0;
    state.score = 0;
    state.bonus = 0;
    state.lives = LIVES;
    state.stageIndex = 0;
    state.banner = 0;
    state.farmerGap = FARMER.startGap;
    state.speed = SPEED.base;
    state.turkey = makeTurkey();
    state.obstacles = [];
    state.pickups = [];
    state.particles = [];
    state.spawnTimer = 1.2;
    state.cornTimer = 2.5;
    state.jumpBuffer = 0;
    state.over = false;
    state.escaped = false;
    state.reason = '';
    state.dodged = 0;
    state.cornEaten = 0;
    state.demo = demo;
  }

  function stageSpeed() {
    return SPEED.base + SPEED.perStage * state.stageIndex;
  }

  function currentSpeed(controls) {
    let speed = stageSpeed();
    if (controls.sprint) speed *= SPEED.sprint;
    if (controls.slow) speed *= SPEED.slow;
    if (state.turkey.dash > 0) speed *= SPEED.dash;
    if (state.turkey.stumble > 0) speed *= SPEED.stumble;
    return speed;
  }

  function burst(x, y, colours, count, power) {
    for (let i = 0; i < count; i += 1) {
      state.particles.push({
        x,
        y,
        vx: random.range(-power, power),
        vy: random.range(-power, 0),
        life: random.range(0.3, 0.7),
        maxLife: 0.7,
        size: random.range(2, 5),
        colour: random.pick(colours),
      });
    }
  }

  function spawnObstacle(kind, x) {
    const size = OBSTACLE_SIZE[kind];
    const obstacle = {
      kind,
      x,
      width: size.width,
      height: size.height,
      passed: false,
      spin: 0,
      fallSpeed: 0,
      stuck: 0,
    };
    if (kind === KIND_KNIFE_FLY) {
      obstacle.y = FIELD.groundY - 60;
      obstacle.speed = 110;
    } else if (kind === KIND_KNIFE_FALL) {
      obstacle.y = -90;
      obstacle.fallSpeed = 760;
      obstacle.speed = 0;
    } else {
      obstacle.y = FIELD.groundY - size.height;
      obstacle.speed = 0;
    }
    if (kind === KIND_PUMPKIN) obstacle.speed = 46;
    state.obstacles.push(obstacle);
  }

  function spawnCornArc(x, high) {
    const y = high ? FIELD.groundY - 170 : FIELD.groundY - 44;
    for (let i = 0; i < 3; i += 1) {
      state.pickups.push({ kind: 'corn', x: x + i * 52, y: high ? y + Math.abs(i - 1) * -34 : y, taken: false });
    }
  }

  function spawnPickup(kind, x) {
    const y = kind === 'feather' ? FIELD.groundY - 110 : FIELD.groundY - 44;
    state.pickups.push({ kind, x, y, taken: false });
  }

  function spawnPattern() {
    const hazards = STAGE_HAZARDS[state.stageIndex];
    const roll = random.next();
    const farX = FIELD.width + 60;
    if (roll < 0.16) {
      spawnCornArc(farX, random.chance(0.4));
      return;
    }
    if (roll < 0.19 && state.stageIndex >= 1) {
      spawnPickup('feather', farX);
      return;
    }
    if (roll < 0.22 && state.stageIndex >= 1) {
      spawnPickup('pie', farX);
      return;
    }
    if (roll < 0.26 && state.stageIndex >= 1) {
      spawnPickup('cranberry', farX);
      return;
    }
    const kind = random.pick(hazards);
    spawnObstacle(kind, farX);
    if (random.chance(SPAWN.doubleChance) && kind !== KIND_KNIFE_FALL) {
      // The second hazard lands far enough behind the first that a turkey
      // jumping the first has room to land before it arrives.
      spawnObstacle(random.pick(hazards), farX + random.range(300, 400));
    } else if (random.chance(0.35)) {
      spawnCornArc(farX + 170, false);
    }
  }

  function overlaps(a, b) {
    return a.x < b.x + b.width && a.x + a.width > b.x && a.y < b.y + b.height && a.y + a.height > b.y;
  }

  function turkeyBox() {
    const turkey = state.turkey;
    const height = turkey.ducking && turkey.onGround ? TURKEY.duckHeight : TURKEY.height;
    // Forgiving hitbox: the feathers and beak do not count.
    return {
      x: TURKEY.x + 10,
      y: turkey.y + (TURKEY.height - height) + 4,
      width: TURKEY.width - 20,
      height: height - 8,
    };
  }

  /** An obstacle's hitbox, shrunk a little so grazes do not count as hits. */
  function obstacleBox(obstacle) {
    return {
      x: obstacle.x + 4,
      y: obstacle.y + 6,
      width: obstacle.width - 8,
      height: obstacle.height - 6,
    };
  }

  function takeHit(obstacle) {
    const turkey = state.turkey;
    if (state.demo) {
      burst(TURKEY.x + 30, turkey.y + 30, ['#e8a33c', '#a0522d', '#fff7e8'], 10, 220);
      return EVENT_HIT;
    }
    if (turkey.shield > 0) {
      turkey.shield = 0;
      burst(obstacle.x + obstacle.width / 2, obstacle.y + obstacle.height / 2, ['#ffd166', '#fff7e8'], 14, 300);
      return EVENT_SHIELD;
    }
    if (turkey.invulnerable > 0) return EVENT_NONE;
    state.lives -= 1;
    turkey.invulnerable = TURKEY.invulnerableSeconds;
    turkey.stumble = SPEED.stumbleSeconds;
    turkey.dash = 0;
    state.farmerGap = Math.max(40, state.farmerGap - FARMER.hitPenalty);
    burst(TURKEY.x + 30, turkey.y + 30, ['#e8a33c', '#a0522d', '#e5534b'], 16, 320);
    if (state.lives <= 0) {
      state.over = true;
      state.reason = 'caught';
      return EVENT_HIT | EVENT_OVER;
    }
    return EVENT_HIT;
  }

  function step(dt, controls) {
    if (state.over || state.escaped) return EVENT_NONE;
    let events = EVENT_NONE;
    const turkey = state.turkey;
    state.time += dt;

    // --- jumping. A press is buffered for a moment, so one made just before
    // landing fires on the landing step instead of being lost. ---
    if (controls.jump) state.jumpBuffer = 0.12;
    state.jumpBuffer -= dt;
    function tryJump() {
      if (state.jumpBuffer <= 0) return false;
      if (turkey.onGround) {
        turkey.vy = TURKEY.jumpVelocity;
        turkey.jumpsUsed = 1;
        turkey.onGround = false;
        turkey.flapPhase = 0;
        state.jumpBuffer = 0;
        return true;
      }
      if (turkey.jumpsUsed < 2) {
        turkey.vy = TURKEY.doubleJumpVelocity;
        turkey.jumpsUsed = 2;
        turkey.flapPhase = 0;
        burst(TURKEY.x + 10, turkey.y + TURKEY.height, ['#fff7e8', '#e8a33c'], 6, 140);
        state.jumpBuffer = 0;
        return true;
      }
      return false;
    }
    tryJump();
    turkey.ducking = controls.duck && turkey.onGround;

    // --- vertical physics ---
    turkey.vy += TURKEY.gravity * dt;
    turkey.y += turkey.vy * dt;
    if (turkey.y + TURKEY.height >= FIELD.groundY) {
      turkey.y = FIELD.groundY - TURKEY.height;
      turkey.vy = 0;
      turkey.onGround = true;
      turkey.jumpsUsed = 0;
      // A buffered press fires at once, rising in this same step, so a hazard
      // arriving on the landing step is jumped over, not landed on.
      if (tryJump()) turkey.y += turkey.vy * dt;
    }
    if (turkey.onGround) turkey.runPhase += dt * (state.speed / 34);
    else turkey.flapPhase += dt * 14;

    // --- timers ---
    if (turkey.invulnerable > 0) turkey.invulnerable -= dt;
    if (turkey.shield > 0) turkey.shield -= dt;
    if (turkey.dash > 0) turkey.dash -= dt;
    if (turkey.stumble > 0) turkey.stumble -= dt;
    if (state.banner > 0) state.banner -= dt;

    // --- forward motion and the farmer ---
    state.speed = currentSpeed(controls);
    state.distancePx += state.speed * dt;
    state.distanceMetres = state.distancePx / PX_PER_METRE;
    const farmerPace = FARMER.pace + FARMER.pacePerStage * state.stageIndex;
    // The gap grows when the turkey outruns the farmer and shrinks when it
    // does not: the farmer's pace is just above the turkey's base speed, so
    // a steady runner is slowly caught and only sprinting, corn and pie
    // open the distance again.
    state.farmerGap += (state.speed - farmerPace) * dt;
    if (state.farmerGap > 560) state.farmerGap = 560;
    if (state.farmerGap <= 0 && !state.demo) {
      state.over = true;
      state.reason = 'caught';
      return EVENT_OVER;
    }
    if (state.demo && state.farmerGap < 130) state.farmerGap = 130;

    // --- stage changes ---
    if (state.stageIndex < STAGES.length - 1 && state.distanceMetres >= STAGES[state.stageIndex + 1].fromMetres) {
      state.stageIndex += 1;
      state.banner = 2.6;
      events |= EVENT_STAGE;
    }

    // --- spawning ---
    state.spawnTimer -= dt;
    if (state.spawnTimer <= 0) {
      spawnPattern();
      const interval = Math.max(
        SPAWN.minInterval,
        SPAWN.interval + SPAWN.intervalPerStage * state.stageIndex,
      );
      state.spawnTimer = interval * random.range(0.85, 1.25);
    }

    // --- obstacles move, fall, and collide ---
    const box = turkeyBox();
    for (let i = state.obstacles.length - 1; i >= 0; i -= 1) {
      const obstacle = state.obstacles[i];
      obstacle.x -= (state.speed + obstacle.speed) * dt;
      if (obstacle.kind === KIND_PUMPKIN) obstacle.spin += dt * 6;
      if (obstacle.kind === KIND_KNIFE_FALL && obstacle.stuck <= 0) {
        obstacle.y += obstacle.fallSpeed * dt;
        if (obstacle.y + obstacle.height >= FIELD.groundY) {
          obstacle.y = FIELD.groundY - obstacle.height;
          obstacle.stuck = 1.4;
        }
      } else if (obstacle.stuck > 0) {
        obstacle.stuck -= dt;
      }
      if (obstacle.x + obstacle.width < -90 || (obstacle.stuck < 0 && obstacle.kind === KIND_KNIFE_FALL)) {
        state.obstacles.splice(i, 1);
        continue;
      }
      if (!obstacle.passed && obstacle.x + obstacle.width < TURKEY.x) {
        obstacle.passed = true;
        state.bonus += POINTS.dodge;
        state.dodged += 1;
        events |= EVENT_DODGE;
      }
      if (turkey.invulnerable <= 0 && overlaps(box, obstacleBox(obstacle))) {
        const hit = takeHit(obstacle);
        events |= hit;
        if (hit & EVENT_SHIELD) {
          state.obstacles.splice(i, 1);
          state.bonus += POINTS.dodge;
        } else if (hit & EVENT_HIT && state.demo) {
          state.obstacles.splice(i, 1);
        }
        if (state.over) return events;
      }
    }

    // --- pickups ---
    for (let i = state.pickups.length - 1; i >= 0; i -= 1) {
      const pickup = state.pickups[i];
      pickup.x -= state.speed * dt;
      if (pickup.x < -60) {
        state.pickups.splice(i, 1);
        continue;
      }
      const pickupBox = { x: pickup.x - 18, y: pickup.y - 18, width: 36, height: 36 };
      if (overlaps(box, pickupBox)) {
        state.pickups.splice(i, 1);
        if (pickup.kind === 'corn') {
          state.bonus += POINTS.corn;
          state.cornEaten += 1;
          state.farmerGap = Math.min(560, state.farmerGap + FARMER.cornBonus);
          events |= EVENT_PICKUP;
        } else if (pickup.kind === 'feather') {
          turkey.shield = SHIELD_SECONDS;
          state.bonus += POINTS.feather;
          events |= EVENT_POWER;
        } else if (pickup.kind === 'pie') {
          turkey.dash = SPEED.dashSeconds;
          state.farmerGap = Math.min(560, state.farmerGap + FARMER.pieBonus);
          state.bonus += POINTS.pie;
          events |= EVENT_POWER;
        } else if (pickup.kind === 'cranberry') {
          // A lucky cranberry: a lost life back, or points when already whole.
          if (state.lives < LIVES) {
            state.lives += 1;
            events |= EVENT_POWER;
          } else {
            state.bonus += POINTS.cranberry;
            events |= EVENT_PICKUP;
          }
        }
        burst(pickup.x, pickup.y, ['#ffd166', '#f2c94c', '#fff7e8'], 8, 160);
      }
    }

    // --- running dust ---
    if (turkey.onGround && random.chance(dt * 6)) {
      state.particles.push({
        x: TURKEY.x + 8,
        y: FIELD.groundY - 4,
        vx: random.range(-70, -20),
        vy: random.range(-40, -5),
        life: 0.4,
        maxLife: 0.4,
        size: random.range(2, 4),
        colour: '#d9c39a',
      });
    }

    // --- particles ---
    for (let i = state.particles.length - 1; i >= 0; i -= 1) {
      const particle = state.particles[i];
      particle.x += particle.vx * dt;
      particle.y += particle.vy * dt;
      particle.vy += 500 * dt;
      particle.life -= dt;
      if (particle.life <= 0) state.particles.splice(i, 1);
    }

    // --- score and the win ---
    state.score = Math.floor(state.distanceMetres) * POINTS.metre + state.bonus;
    if (state.distanceMetres >= ESCAPE_METRES) {
      state.escaped = true;
      state.reason = 'escaped';
      return events | EVENT_ESCAPED;
    }
    return events;
  }

  return { state, reset, step, turkeyBox };
}

// Re-export STEP so callers import the world and its step size together.
export { STEP };
