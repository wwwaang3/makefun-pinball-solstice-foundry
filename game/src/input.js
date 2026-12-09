// Keyboard and pointer input controller for Solstice Foundry Pinball.

import { TABLE } from './config.js';

function pointInRect(pt, rect) {
  return pt.x >= rect.x && pt.x <= rect.x + rect.w && pt.y >= rect.y && pt.y <= rect.y + rect.h;
}

export function createInput(canvas, renderer, callbacks) {
  const keys = new Set();
  const activePointers = new Map();
  let pendingNudge = 0;
  let lastNudgeDir = 1;

  function updateFlippersAndPlunger() {
    let left =
      keys.has('ArrowLeft') ||
      keys.has('KeyZ') ||
      keys.has('KeyA') ||
      keys.has('ShiftLeft');
    let right =
      keys.has('ArrowRight') ||
      keys.has('Slash') ||
      keys.has('KeyD') ||
      keys.has('ShiftRight');
    let plunger =
      keys.has('ArrowDown') ||
      keys.has('Enter') ||
      keys.has('KeyS');

    for (const role of activePointers.values()) {
      if (role === 'left') left = true;
      else if (role === 'right') right = true;
      else if (role === 'plunger') plunger = true;
    }

    return { leftFlipper: left, rightFlipper: right, plungerHold: plunger };
  }

  function onKeyDown(e) {
    if (callbacks.unlockAudio) callbacks.unlockAudio();

    if (
      e.code === 'Space' ||
      e.code === 'ArrowLeft' ||
      e.code === 'ArrowRight' ||
      e.code === 'ArrowDown' ||
      e.code === 'ArrowUp'
    ) {
      e.preventDefault();
    }

    if (e.repeat) return;
    keys.add(e.code);

    if (e.code === 'Enter' || e.code === 'Space') {
      if (callbacks.onConfirm && callbacks.onConfirm()) return;
    }

    if (e.code === 'Space') {
      lastNudgeDir = keys.has('ArrowLeft') || keys.has('KeyZ') ? -1 : keys.has('ArrowRight') || keys.has('Slash') ? 1 : -lastNudgeDir;
      pendingNudge = lastNudgeDir;
    } else if (e.code === 'KeyP') {
      if (callbacks.onPause) callbacks.onPause();
    } else if (e.code === 'KeyR') {
      if (callbacks.onRestart) callbacks.onRestart();
    } else if (e.code === 'KeyM') {
      if (callbacks.onMute) callbacks.onMute();
    }
  }

  function onKeyUp(e) {
    keys.delete(e.code);
  }

  function onPointerDown(e) {
    if (callbacks.unlockAudio) callbacks.unlockAudio();
    const stagePt = renderer.screenToStage(e.clientX, e.clientY);
    const buttons = renderer.getButtons();

    if (callbacks.isTitleOrOver && callbacks.isTitleOrOver()) {
      if (pointInRect(stagePt, buttons.start) || stagePt.x < 946) {
        if (callbacks.onConfirm) callbacks.onConfirm();
        return;
      }
    }

    if (pointInRect(stagePt, buttons.sound)) {
      if (callbacks.onMute) callbacks.onMute();
      return;
    }
    if (pointInRect(stagePt, buttons.pause)) {
      if (callbacks.onPause) callbacks.onPause();
      return;
    }
    if (pointInRect(stagePt, buttons.restart)) {
      if (callbacks.onRestart) callbacks.onRestart();
      return;
    }
    if (pointInRect(stagePt, buttons.nudgeBtn)) {
      lastNudgeDir = -lastNudgeDir;
      pendingNudge = lastNudgeDir;
      return;
    }

    let role = null;
    if (pointInRect(stagePt, buttons.leftFlipperBtn)) {
      role = 'left';
    } else if (pointInRect(stagePt, buttons.rightFlipperBtn)) {
      role = 'right';
    } else if (pointInRect(stagePt, buttons.plungerBtn)) {
      role = 'plunger';
    } else if (
      stagePt.x >= TABLE.offsetX + TABLE.shooterDividerX &&
      stagePt.x <= TABLE.offsetX + TABLE.width &&
      stagePt.y >= TABLE.offsetY
    ) {
      role = 'plunger';
    } else if (stagePt.x >= TABLE.offsetX && stagePt.x < TABLE.offsetX + TABLE.shooterDividerX) {
      role = stagePt.x < TABLE.offsetX + TABLE.playWidth * 0.5 ? 'left' : 'right';
    }

    if (role) {
      activePointers.set(e.pointerId, role);
      if (canvas.setPointerCapture) {
        try {
          canvas.setPointerCapture(e.pointerId);
        } catch {
          // Ignore synthetic pointer events without active capture
        }
      }
    }
  }

  function onPointerUp(e) {
    activePointers.delete(e.pointerId);
  }

  window.addEventListener('keydown', onKeyDown);
  window.addEventListener('keyup', onKeyUp);
  canvas.addEventListener('pointerdown', onPointerDown);
  window.addEventListener('pointerup', onPointerUp);
  window.addEventListener('pointercancel', onPointerUp);

  return {
    sample() {
      const state = updateFlippersAndPlunger();
      const nudgeDir = pendingNudge;
      pendingNudge = 0;
      return {
        leftFlipper: state.leftFlipper,
        rightFlipper: state.rightFlipper,
        plungerHold: state.plungerHold,
        nudgeDir,
      };
    },
    destroy() {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      canvas.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('pointerup', onPointerUp);
      window.removeEventListener('pointercancel', onPointerUp);
    },
  };
}
