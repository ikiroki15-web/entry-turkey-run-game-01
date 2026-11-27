// The screenshot scenes behind ?shot=start|play|kitchen|end, and the autopilot
// that also drives the ?autoplay play-test. Each scene plays the real rules
// forward from a fresh world for a fixed number of steps, steered by the
// autopilot, so the frame is what a real game looks like and the same seed
// always gives the same frame.
import { FIELD, STEP, TURKEY } from './config.js';
import {
  EVENT_OVER,
  KIND_KNIFE_FALL,
  KIND_KNIFE_FLY,
  KIND_OVEN,
} from './world.js';
import { SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE } from './render.js';

const START_SECONDS = 5;
const PLAY_SECONDS = 16;
const KITCHEN_LIMIT_SECONDS = 260;
const END_LIMIT_SECONDS = 120;

/** The nearest hazard ahead of the turkey, or null when the road is clear. A
 * hazard whose back edge is already past the turkey's nose is done with. */
function nearestHazard(state) {
  let best = null;
  for (const obstacle of state.obstacles) {
    if (obstacle.x + obstacle.width <= TURKEY.x + 10) continue;
    if (best === null || obstacle.x < best.x) best = obstacle;
  }
  return best;
}

/**
 * Decide one step's controls. skill 1 plays well: it jumps in time, ducks
 * under flying knives and sprints when the farmer closes in. skill 0.3 plays
 * like a hurried player: it jumps late, never ducks and never sprints.
 */
export function autopilotControls(state, skill = 1) {
  const controls = { jump: false, duck: false, sprint: false, slow: false };
  const turkey = state.turkey;
  const hazard = nearestHazard(state);
  // Jump so the turkey is high while the hazard passes underneath: with an
  // ~0.85 s jump, starting when the hazard is about 0.3 s of running away
  // leaves it under the turkey through the whole pass. A low skill starts
  // the jump too early and lands on the hazard.
  const jumpDistance = state.speed * (0.3 + 0.35 * (1 - skill));
  const ovenDistance = state.speed * (0.24 + 0.3 * (1 - skill));
  if (hazard) {
    const gap = hazard.x - (TURKEY.x + TURKEY.width);
    const heightAboveGround = FIELD.groundY - turkey.y - TURKEY.height;
    // Airborne with one flap left, coming down toward a hazard that will
    // still be under the turkey when it lands: flap again to stay up over
    // it. Only from low down — flapping from high up just stretches the
    // flight and lands the turkey on the hazard's far side.
    if (
      skill > 0.6 &&
      !turkey.onGround &&
      turkey.jumpsUsed === 1 &&
      turkey.vy > 0 &&
      heightAboveGround < 180 &&
      gap < 160 &&
      gap > -30
    ) {
      controls.jump = true;
    } else if (hazard.kind === KIND_KNIFE_FLY) {
      // Stay ducked until the knife has fully passed the turkey's nose: it
      // clears at gap -118 (its back edge past the turkey's hitbox), so
      // releasing the duck at -100 stands the turkey up into the blade.
      if (skill > 0.6 && gap < 320 && gap > -130 && turkey.onGround) controls.duck = true;
      // Airborne when the knife comes in: flap over it instead of landing on it.
      else if (skill > 0.6 && !turkey.onGround && turkey.jumpsUsed === 1 && gap < 220 && gap > -40) {
        controls.jump = true;
      } else if (gap < 60 && gap > -40 && turkey.onGround) controls.jump = true;
    } else if (hazard.kind === KIND_KNIFE_FALL) {
      if (hazard.stuck > 0 && gap < jumpDistance && turkey.onGround) controls.jump = true;
      if (hazard.stuck <= 0 && gap < 120 && gap > 0 && turkey.onGround) controls.jump = true;
    } else if (hazard.kind === KIND_OVEN) {
      if (gap < ovenDistance && turkey.onGround) controls.jump = true;
      // A tall oven sometimes needs the second flap — but only when the
      // turkey is low and coming down onto it; flapping early just stretches
      // the flight and lands the turkey on the oven's far side.
      if (
        skill > 0.6 &&
        !turkey.onGround &&
        turkey.jumpsUsed === 1 &&
        turkey.vy > 0 &&
        turkey.y > 460 &&
        gap < 70 &&
        gap > -20
      ) {
        controls.jump = true;
      }
    } else if (gap < jumpDistance && turkey.onGround) {
      controls.jump = true;
    }
  }
  if (skill > 0.6 && state.farmerGap < 220) controls.sprint = true;
  return controls;
}

/** Step the world forward with the autopilot until `stop` says enough. */
function runForward(world, seconds, skill, stop) {
  const steps = Math.floor(seconds / STEP);
  for (let index = 0; index < steps; index += 1) {
    const controls = autopilotControls(world.state, skill);
    const events = world.step(STEP, controls);
    if (events & EVENT_OVER) return true;
    if (stop && stop(world.state)) return false;
  }
  return false;
}

/**
 * Set `world` to the named scene (start, play, kitchen or end; any other name
 * is start) and return the screen to draw over it and the best score to show.
 */
export function stageShot(name, world) {
  if (name === 'play') {
    world.reset(false);
    runForward(world, PLAY_SECONDS, 1);
    return { screen: world.state.over ? SCREEN_OVER : SCREEN_PLAY, best: world.state.score };
  }
  if (name === 'kitchen') {
    world.reset(false);
    const over = runForward(world, KITCHEN_LIMIT_SECONDS, 1, (state) => state.stageIndex >= 2 && state.distanceMetres > 1360);
    if (over || world.state.stageIndex < 2) {
      // A sloppy run never reached the kitchen: stage it in demo mode instead,
      // where hits cost nothing and the frame is still a real kitchen run.
      world.reset(true);
      runForward(world, KITCHEN_LIMIT_SECONDS, 1, (state) => state.stageIndex >= 2 && state.distanceMetres > 1360);
    }
    return { screen: SCREEN_PLAY, best: world.state.score };
  }
  if (name === 'end') {
    world.reset(false);
    const over = runForward(world, END_LIMIT_SECONDS, 0.3);
    if (!over) {
      world.state.over = true;
      world.state.reason = 'caught';
    }
    return { screen: SCREEN_OVER, best: world.state.score };
  }
  // start: the title over a live farmyard, the turkey running in demo mode.
  world.reset(true);
  runForward(world, START_SECONDS, 1);
  return { screen: SCREEN_TITLE, best: 0 };
}
