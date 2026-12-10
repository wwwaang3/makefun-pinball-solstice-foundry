// Keyboard, canvas pointer, and HUD button input handler for 3D pinball.

export function createInput(canvas, callbacks) {
  const keys = new Set();
  const activePointers = new Map();
  let pendingNudge = 0;
  let lastNudgeDir = 1;

  const btnStart = document.getElementById('btn-start');
  const btnResume = document.getElementById('btn-resume');
  const btnRestart = document.getElementById('btn-restart');
  const btnLeftFlip = document.getElementById('btn-left-flip');
  const btnRightFlip = document.getElementById('btn-right-flip');
  const btnLaunch = document.getElementById('btn-launch');
  const btnNudge = document.getElementById('btn-nudge');
  const btnMute = document.getElementById('btn-mute');
  const btnPause = document.getElementById('btn-pause');
  const btnReset = document.getElementById('btn-reset');

  function bindHoldButton(el, role) {
    if (!el) return;
    el.addEventListener('pointerdown', (e) => {
      e.stopPropagation();
      if (callbacks.unlockAudio) callbacks.unlockAudio();
      activePointers.set(`btn-${role}-${e.pointerId}`, role);
    });
    const release = (e) => {
      activePointers.delete(`btn-${role}-${e.pointerId}`);
    };
    el.addEventListener('pointerup', release);
    el.addEventListener('pointercancel', release);
    el.addEventListener('pointerleave', release);
  }

  if (btnStart) btnStart.addEventListener('click', () => { if (callbacks.unlockAudio) callbacks.unlockAudio(); callbacks.onConfirm?.(); });
  if (btnResume) btnResume.addEventListener('click', () => { if (callbacks.unlockAudio) callbacks.unlockAudio(); callbacks.onConfirm?.(); });
  if (btnRestart) btnRestart.addEventListener('click', () => { if (callbacks.unlockAudio) callbacks.unlockAudio(); callbacks.onConfirm?.(); });
  if (btnMute) btnMute.addEventListener('click', () => { if (callbacks.unlockAudio) callbacks.unlockAudio(); callbacks.onMute?.(); });
  if (btnPause) btnPause.addEventListener('click', () => { if (callbacks.unlockAudio) callbacks.unlockAudio(); callbacks.onPause?.(); });
  if (btnReset) btnReset.addEventListener('click', () => { if (callbacks.unlockAudio) callbacks.unlockAudio(); callbacks.onRestart?.(); });
  if (btnNudge) {
    btnNudge.addEventListener('click', () => {
      if (callbacks.unlockAudio) callbacks.unlockAudio();
      lastNudgeDir = -lastNudgeDir;
      pendingNudge = lastNudgeDir;
    });
  }

  bindHoldButton(btnLeftFlip, 'left');
  bindHoldButton(btnRightFlip, 'right');
  bindHoldButton(btnLaunch, 'plunger');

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

    if ((e.code === 'Enter' || e.code === 'Space') && callbacks.onConfirm && callbacks.onConfirm()) {
      return;
    }

    if (e.code === 'Space') {
      lastNudgeDir =
        keys.has('ArrowLeft') || keys.has('KeyZ')
          ? -1
          : keys.has('ArrowRight') || keys.has('Slash')
            ? 1
            : -lastNudgeDir;
      pendingNudge = lastNudgeDir;
    } else if (e.code === 'KeyP') {
      callbacks.onPause?.();
    } else if (e.code === 'KeyR') {
      callbacks.onRestart?.();
    } else if (e.code === 'KeyM') {
      callbacks.onMute?.();
    }
  }

  function onKeyUp(e) {
    keys.delete(e.code);
  }

  function onCanvasPointerDown(e) {
    if (callbacks.unlockAudio) callbacks.unlockAudio();
    if (callbacks.isTitleOrOver && callbacks.isTitleOrOver()) {
      callbacks.onConfirm?.();
      return;
    }
    const rect = canvas.getBoundingClientRect();
    const relX = (e.clientX - rect.left) / Math.max(1, rect.width);
    const relY = (e.clientY - rect.top) / Math.max(1, rect.height);
    let role = relX < 0.5 ? 'left' : 'right';
    if (relX > 0.72 && relY > 0.55) {
      role = 'plunger';
    }
    activePointers.set(e.pointerId, role);
    if (canvas.setPointerCapture) {
      try {
        canvas.setPointerCapture(e.pointerId);
      } catch {
        // Ignore synthetic event environments
      }
    }
  }

  function onPointerUp(e) {
    activePointers.delete(e.pointerId);
  }

  window.addEventListener('keydown', onKeyDown);
  window.addEventListener('keyup', onKeyUp);
  canvas.addEventListener('pointerdown', onCanvasPointerDown);
  window.addEventListener('pointerup', onPointerUp);
  window.addEventListener('pointercancel', onPointerUp);

  return {
    sample() {
      let leftFlipper = keys.has('ArrowLeft') || keys.has('KeyZ') || keys.has('KeyA') || keys.has('ShiftLeft');
      let rightFlipper = keys.has('ArrowRight') || keys.has('Slash') || keys.has('KeyD') || keys.has('ShiftRight');
      let plungerHold = keys.has('ArrowDown') || keys.has('Enter') || keys.has('KeyS');

      for (const role of activePointers.values()) {
        if (role === 'left') leftFlipper = true;
        else if (role === 'right') rightFlipper = true;
        else if (role === 'plunger') plungerHold = true;
      }

      const nudgeDir = pendingNudge;
      pendingNudge = 0;
      return { leftFlipper, rightFlipper, plungerHold, nudgeDir };
    },
    destroy() {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      canvas.removeEventListener('pointerdown', onCanvasPointerDown);
      window.removeEventListener('pointerup', onPointerUp);
      window.removeEventListener('pointercancel', onPointerUp);
    },
  };
}
