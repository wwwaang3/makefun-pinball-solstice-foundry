// Main application bootstrap: Three.js 3D WebGL scene, 480Hz pinball rules loop, DMD HUD, and ?shot= staging.

import { PHYSICS, STORAGE_KEY } from './config.js';
import { createAudio } from './audio.js';
import { createHud, SCREEN_OVER, SCREEN_PAUSED, SCREEN_PLAY, SCREEN_TITLE } from './hud.js';
import { createInput } from './input.js';
import { createRandom } from './random.js';
import { createWorld } from './rules.js';
import { createScene3D } from './scene3d.js';
import { stageShot } from './shots.js';

const params = new URLSearchParams(window.location.search);
const shotName = params.get('shot');
const parsedSeed = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(parsedSeed) ? parsedSeed : 42;

const canvas = document.getElementById('pinball-canvas');
const statusLive = document.getElementById('status-live');
const audio = createAudio();
const world = createWorld(createRandom(seed), shotName ? null : audio);
const scene3d = createScene3D(canvas, world.state.table);
const hud = createHud();

function readBest() {
  try {
    return Number.parseInt(window.localStorage.getItem(STORAGE_KEY) ?? '0', 10) || 0;
  } catch {
    return 0;
  }
}

function saveBest(score) {
  try {
    window.localStorage.setItem(STORAGE_KEY, String(score));
  } catch {
    // Ignore restricted localStorage access
  }
}

function announce(msg) {
  if (statusLive) statusLive.textContent = msg;
}

if (shotName) {
  const staged = stageShot(shotName, world);
  let frames = 0;
  function paintShot() {
    scene3d.render(world.state);
    hud.update(world.state, staged.screen, staged.best, false, scene3d.projectToScreen);
    frames += 1;
    if (frames < 3) {
      requestAnimationFrame(paintShot);
    } else {
      window.__shotReady = true;
    }
  }
  requestAnimationFrame(paintShot);
} else {
  let screen = SCREEN_TITLE;
  let best = readBest();
  let accumulator = 0;
  let lastTime = performance.now();

  function startNewGame() {
    world.reset();
    accumulator = 0;
    screen = SCREEN_PLAY;
    announce('Solstice Foundry started. Hold and release Enter or Down Arrow to launch.');
  }

  document.addEventListener('visibilitychange', () => {
    if (document.hidden && screen === SCREEN_PLAY) {
      screen = SCREEN_PAUSED;
      announce('Game paused.');
    }
  });

  function frame(now) {
    requestAnimationFrame(frame);
    const elapsedSec = Math.max(0, Math.min(0.15, (now - lastTime) / 1000));
    lastTime = now;

    if (screen === SCREEN_TITLE) {
      world.state.elapsed += elapsedSec;
    } else if (screen === SCREEN_PLAY) {
      const controls = input.sample();
      accumulator += elapsedSec;
      while (accumulator >= PHYSICS.step && !world.state.gameOver) {
        world.step(PHYSICS.step, controls);
        accumulator -= PHYSICS.step;
      }
      if (world.state.gameOver) {
        screen = SCREEN_OVER;
        if (world.state.score > best) {
          best = world.state.score;
          saveBest(best);
        }
        announce(`Game over. Final score ${world.state.score.toLocaleString('en-US')}.`);
      }
    } else {
      accumulator = 0;
    }

    scene3d.render(world.state);
    hud.update(world.state, screen, best, audio.isMuted(), scene3d.projectToScreen);
  }

  // Bind input reference for live gameplay sampling
  const input = createInput(canvas, {
    unlockAudio: () => audio.unlock(),
    isTitleOrOver: () => screen === SCREEN_TITLE || screen === SCREEN_OVER,
    onConfirm: () => {
      if (screen === SCREEN_TITLE || screen === SCREEN_OVER) {
        startNewGame();
        return true;
      }
      if (screen === SCREEN_PAUSED) {
        screen = SCREEN_PLAY;
        announce('Game resumed.');
        return true;
      }
      return false;
    },
    onPause: () => {
      if (screen === SCREEN_PLAY) {
        screen = SCREEN_PAUSED;
        announce('Game paused.');
      } else if (screen === SCREEN_PAUSED) {
        screen = SCREEN_PLAY;
        announce('Game resumed.');
      }
    },
    onRestart: () => startNewGame(),
    onMute: () => {
      const muted = audio.toggleMute();
      announce(muted ? 'Audio muted.' : 'Audio unmuted.');
    },
  });

  announce('Solstice Foundry 3D Pinball ready. Press Enter or click to play.');
  requestAnimationFrame(frame);
}
