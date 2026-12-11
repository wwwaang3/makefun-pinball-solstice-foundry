// Translucent antique-brass DMD top bar, projected 3D callout pills, attract ribbon, and game-over card.

import { SCORING, toWorldX, toWorldZ } from './config.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_PAUSED = 'paused';
export const SCREEN_OVER = 'over';

export function createHud() {
  const elScore = document.getElementById('hud-score');
  const elBall = document.getElementById('hud-ball');
  const elBonus = document.getElementById('hud-bonus');
  const elCombo = document.getElementById('hud-combo');
  const elCallout = document.getElementById('hud-callout');
  const calloutLayer = document.getElementById('callout-layer');

  const lockOrbs = [
    document.getElementById('lamp-l1'),
    document.getElementById('lamp-l2'),
    document.getElementById('lamp-l3'),
  ];
  const dropPips = [
    document.getElementById('pip-s'),
    document.getElementById('pip-o'),
    document.getElementById('pip-l'),
    document.getElementById('pip-a'),
    document.getElementById('pip-r'),
  ];

  const overlayAttract = document.getElementById('overlay-attract');
  const attractMeta = document.getElementById('attract-meta');
  const overlayPause = document.getElementById('overlay-pause');
  const overlayOver = document.getElementById('overlay-gameover');
  const overScore = document.getElementById('over-score');
  const overRecord = document.getElementById('over-record');
  const overRamps = document.getElementById('over-ramps');
  const overCombo = document.getElementById('over-combo');
  const overMb = document.getElementById('over-mb');
  const overBanks = document.getElementById('over-banks');
  const overBumpers = document.getElementById('over-bumpers');

  const btnMute = document.getElementById('btn-mute');
  const btnLeftFlip = document.getElementById('btn-left-flip');
  const btnRightFlip = document.getElementById('btn-right-flip');
  const btnLaunch = document.getElementById('btn-launch');

  // Pre-allocate 4 floating 3D callout pills
  const pillPool = [];
  for (let i = 0; i < 4; i++) {
    const el = document.createElement('div');
    el.className = 'callout-pill hidden';
    if (calloutLayer) calloutLayer.appendChild(el);
    pillPool.push(el);
  }

  let prevScore = -1;
  let prevScreen = '';

  function update(state, screen, best, muted, projectToScreen = null) {
    if (state.score !== prevScore) {
      prevScore = state.score;
      elScore.textContent = state.score.toLocaleString('en-US');
    }

    elBall.textContent = `${state.ballNumber}/${SCORING.ballsPerGame}`;
    elBonus.textContent = `${state.multiplier}X`;
    elCombo.textContent = `${state.comboCount}X`;

    const headline = state.bannerTimer > 0 ? state.banner : state.lastCallout;
    elCallout.textContent = headline;

    for (let i = 0; i < lockOrbs.length; i++) {
      const orb = lockOrbs[i];
      const active = state.multiballActive || i < state.solarLocks;
      orb.classList.toggle('lit', active && !state.multiballActive);
      orb.classList.toggle('gold', active && state.multiballActive);
    }

    for (let i = 0; i < dropPips.length; i++) {
      const target = state.table.dropTargets[i];
      dropPips[i].classList.toggle('lit', target ? !target.up : false);
    }

    btnLeftFlip.classList.toggle('active', state.table.flippers[0].pressed);
    btnRightFlip.classList.toggle('active', state.table.flippers[1].pressed);
    btnLaunch.classList.toggle('active', state.plunger.pull > 0.05);
    btnMute.textContent = muted ? 'MUTED' : 'SFX ON';
    btnMute.classList.toggle('active', !muted);

    // Update projected 3D floating callout pills
    const showPills = (screen === SCREEN_PLAY || state.cameraPreset === 'actioncam') && projectToScreen;
    for (let i = 0; i < pillPool.length; i++) {
      const el = pillPool[i];
      const popup = showPills ? state.popups[state.popups.length - 1 - i] : null;
      if (!popup) {
        el.classList.add('hidden');
        continue;
      }
      const pt = projectToScreen(toWorldX(popup.x), popup.z ?? 0.45, toWorldZ(popup.y));
      if (!pt.visible || pt.y < 76 || pt.y > window.innerHeight - 58) {
        el.classList.add('hidden');
        continue;
      }
      el.classList.remove('hidden');
      el.textContent = popup.text;
      el.style.left = `${Math.round(pt.x)}px`;
      el.style.top = `${Math.round(pt.y)}px`;
      el.style.color = popup.color || '#ffe8a3';
      el.style.borderColor = popup.color || '#ffd875';
      el.style.opacity = String(Math.min(1, (popup.life / popup.maxLife) * 1.5));
    }

    if (screen !== prevScreen || screen === SCREEN_OVER) {
      prevScreen = screen;
      overlayAttract.classList.toggle('hidden', screen !== SCREEN_TITLE);
      overlayPause.classList.toggle('hidden', screen !== SCREEN_PAUSED);
      overlayOver.classList.toggle('hidden', screen !== SCREEN_OVER);

      if (screen === SCREEN_TITLE) {
        attractMeta.textContent =
          best > 0
            ? `RECORD: ${best.toLocaleString('en-US')} · 3 BALLS · ELEVATED RAMPS · ECLIPSE MULTIBALL`
            : '3 BALLS · ELEVATED RAMPS · 3 FLIPPERS · ECLIPSE MULTIBALL';
      } else if (screen === SCREEN_OVER) {
        overScore.textContent = state.score.toLocaleString('en-US');
        const isRecord = state.score >= best && state.score > 0;
        overRecord.textContent = isRecord
          ? 'NEW OBSERVATORY RECORD!'
          : `OBSERVATORY BEST: ${best.toLocaleString('en-US')}`;
        overRamps.textContent = String(state.rampShots);
        overCombo.textContent = `${state.maxCombo}X`;
        overMb.textContent = String(state.multiballsStarted);
        overBanks.textContent = String(state.solarBanksCleared);
        overBumpers.textContent = String(state.bumperHits);
      }
    }
  }

  return { update };
}
