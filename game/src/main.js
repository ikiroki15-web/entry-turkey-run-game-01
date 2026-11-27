// Boot and the one loop: input is read every frame, the world advances in
// fixed 1/60 s steps (several in a slow frame, none in a fast one), and the
// renderer paints what is there. The game moves between four screens: title,
// play, paused and game over.
//
// ?seed=N fixes the hazard pattern. ?shot=start|play|kitchen|end (with
// &seed=N) stages that scene instead of running the loop, paints it twice and
// sets window.__shotReady for a screenshot. ?autoplay=N plays itself with the
// autopilot for N seconds and reports the result, for play-testing.
import { BEST_KEY, LIVES, STEP } from './config.js';
import { createRandom } from './random.js';
import {
  EVENT_ESCAPED,
  EVENT_HIT,
  EVENT_OVER,
  EVENT_PICKUP,
  EVENT_POWER,
  EVENT_SHIELD,
  EVENT_STAGE,
  createWorld,
} from './world.js';
import { createAudio } from './audio.js';
import {
  ACTION_CONFIRM,
  ACTION_JUMP,
  ACTION_MUTE,
  ACTION_PAUSE,
  ACTION_RESTART,
  createInput,
} from './input.js';
import { createRenderer, SCREEN_OVER, SCREEN_PAUSED, SCREEN_PLAY, SCREEN_TITLE } from './render.js';
import { autopilotControls, stageShot } from './shots.js';

/** The longest frame the loop catches up on; a longer stall (a hidden tab) is dropped, not replayed. */
const MAX_FRAME = 0.25;

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const autoplaySeconds = Number.parseFloat(params.get('autoplay') ?? '');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : Math.floor(Math.random() * 4294967296);

const canvas = document.getElementById('game');
const status = document.getElementById('status');
const world = createWorld(createRandom(seed));
const renderer = createRenderer(canvas);
const audio = createAudio();

/** Surface page errors in the DOM so a headless check can see them. */
window.addEventListener('error', (event) => {
  document.documentElement.setAttribute('data-error', String(event.message || event.error || 'error'));
});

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
    // Storage can be off (private windows): the best score then lasts this visit only.
  }
}

function runShot(name) {
  const scene = stageShot(name, world);
  let painted = 0;
  function paint() {
    renderer.draw(world.state, scene.screen, scene.best);
    painted += 1;
    if (painted < 2) requestAnimationFrame(paint);
    else {
      window.__shotReady = true;
      document.documentElement.setAttribute('data-shot-ready', '1');
    }
  }
  requestAnimationFrame(paint);
}

function runGame() {
  const input = createInput(canvas);
  const autoplay = Number.isFinite(autoplaySeconds) && autoplaySeconds > 0;
  let screen = SCREEN_TITLE;
  let best = readBest();
  let accumulator = 0;
  let last = performance.now();
  let jumpQueued = false;
  let autoplayLeft = autoplaySeconds;
  let playtestReported = false;

  // Screen readers (and anyone watching the page's text) hear the screen changes and each hit.
  function announce(message) {
    status.textContent = message;
  }

  function startGame() {
    audio.unlock();
    world.reset(false);
    accumulator = 0;
    jumpQueued = false;
    screen = SCREEN_PLAY;
    audio.gobble();
    audio.startMusic();
    announce(`Playing. ${LIVES} lives. Run 2000 metres to escape.`);
  }

  function endGame() {
    screen = SCREEN_OVER;
    audio.stopMusic();
    if (world.state.reason === 'escaped') audio.escaped();
    else audio.caught();
    if (world.state.score > best) {
      best = world.state.score;
      saveBest(best);
    }
    announce(
      world.state.reason === 'escaped'
        ? `Escaped! Score ${world.state.score}. Best ${best}.`
        : `Caught. Score ${world.state.score}. Best ${best}.`,
    );
  }

  function reportPlaytest() {
    if (playtestReported) return;
    playtestReported = true;
    const summary = {
      seconds: autoplaySeconds,
      score: world.state.score,
      distanceMetres: Math.floor(world.state.distanceMetres),
      lives: world.state.lives,
      stage: world.state.stageIndex + 1,
      farmerGap: Math.round(world.state.farmerGap),
      corn: world.state.cornEaten,
      dodged: world.state.dodged,
      over: world.state.over,
      escaped: world.state.escaped,
      reason: world.state.reason,
    };
    const line = document.createElement('p');
    line.id = 'playtest';
    line.textContent = `PLAYTEST ${JSON.stringify(summary)}`;
    document.body.appendChild(line);
    document.title = `PLAYTEST score=${summary.score} dist=${summary.distanceMetres}m lives=${summary.lives}`;
    window.__playtestDone = true;
    document.documentElement.setAttribute('data-playtest-done', '1');
  }

  function handleEvents(events) {
    if (events & EVENT_HIT) {
      audio.hit();
      announce(
        world.state.lives === 1
          ? 'Hit. 1 life left — the farmer is closing in.'
          : `Hit. ${world.state.lives} lives left.`,
      );
    }
    if (events & EVENT_SHIELD) audio.shieldBreak();
    if (events & EVENT_PICKUP) audio.pickup();
    if (events & EVENT_POWER) audio.power();
    if (events & EVENT_STAGE) {
      audio.stage();
      announce(`Stage ${world.state.stageIndex + 1}.`);
    }
    if (events & EVENT_ESCAPED) endGame();
    else if (events & EVENT_OVER) endGame();
  }

  function handleActions() {
    const actions = input.takeActions();
    if (actions & ACTION_MUTE) {
      const muted = audio.toggleMute();
      announce(muted ? 'Sound off.' : 'Sound on.');
    }
    if (actions & ACTION_JUMP) {
      jumpQueued = true;
      if (screen === SCREEN_PLAY && world.state.turkey.onGround) audio.jump();
    }
    if (actions & ACTION_RESTART && screen === SCREEN_OVER) startGame();
    else if (actions & ACTION_CONFIRM && (screen === SCREEN_TITLE || screen === SCREEN_OVER)) startGame();
    else if (actions & ACTION_PAUSE && screen === SCREEN_PLAY) {
      screen = SCREEN_PAUSED;
      audio.stopMusic();
      announce('Paused.');
    } else if (actions & (ACTION_PAUSE | ACTION_CONFIRM) && screen === SCREEN_PAUSED) {
      screen = SCREEN_PLAY;
      audio.startMusic();
      announce('Playing.');
    }
  }

  function controlsForStep() {
    if (autoplay && screen === SCREEN_PLAY) {
      const pilot = autopilotControls(world.state, 1);
      return { jump: pilot.jump, duck: pilot.duck, sprint: pilot.sprint, slow: pilot.slow };
    }
    const controls = {
      jump: jumpQueued,
      duck: input.ducking(),
      sprint: input.sprinting(),
      slow: input.slowing(),
    };
    jumpQueued = false;
    return controls;
  }

  function step() {
    if (screen === SCREEN_TITLE) {
      // The farmyard runs behind the title, the turkey demo-running.
      if (world.state.over || world.state.escaped) world.reset(true);
      world.step(STEP, autopilotControls(world.state, 1));
      return;
    }
    const events = world.step(STEP, controlsForStep());
    handleEvents(events);
  }

  function frame(now) {
    requestAnimationFrame(frame);
    accumulator += Math.min((now - last) / 1000, MAX_FRAME);
    last = now;
    handleActions();
    if (autoplay && screen === SCREEN_TITLE) startGame();
    if (screen === SCREEN_TITLE || screen === SCREEN_PLAY) {
      while (accumulator >= STEP && (screen === SCREEN_TITLE || screen === SCREEN_PLAY)) {
        step();
        accumulator -= STEP;
        if (autoplay) {
          autoplayLeft -= STEP;
          if (autoplayLeft <= 0 && !playtestReported) {
            reportPlaytest();
            return;
          }
        }
      }
    } else {
      accumulator = 0;
    }
    renderer.draw(world.state, screen, best);
  }

  // Leaving the tab pauses a running game rather than letting the farmer catch the turkey unseen.
  document.addEventListener('visibilitychange', () => {
    if (document.hidden && screen === SCREEN_PLAY) {
      screen = SCREEN_PAUSED;
      audio.stopMusic();
      announce('Paused.');
    }
  });

  // The title screen's backdrop: a demo turkey already running.
  world.reset(true);
  announce('Gobble Dash. Press Space or click to run from the farmer.');
  requestAnimationFrame(frame);
}

if (shot) runShot(shot);
else runGame();
