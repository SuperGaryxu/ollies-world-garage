(function (global) {
  'use strict';

  const CarAtlas = (global.CarAtlas = global.CarAtlas || {});

  function prefersReducedMotion() {
    return (
      typeof global.matchMedia === 'function' &&
      global.matchMedia('(prefers-reduced-motion: reduce)').matches
    );
  }

  /**
   * Apple-style momentum projection:
   * (v / 1000) * decelerationRate / (1 - decelerationRate)
   */
  function project(initialVelocity, decelerationRate) {
    const d = decelerationRate == null ? 0.998 : decelerationRate;
    return ((initialVelocity / 1000) * d) / (1 - d);
  }

  /**
   * Progressive boundary resistance (rubber-banding).
   */
  function rubberband(overshoot, dimension, constant) {
    const c = constant == null ? 0.55 : constant;
    const dim = Math.max(1, dimension || 300);
    return (overshoot * dim * c) / (dim + c * Math.abs(overshoot));
  }

  /**
   * Interruptible rAF spring parameterized by Apple's (damping, response).
   * Preserves live position and velocity on every re-target.
   */
  function createSpring(options) {
    const opts = options || {};
    let damping = opts.damping == null ? 1.0 : opts.damping;
    let response = opts.response == null ? 0.36 : opts.response;
    let value = opts.value == null ? 0 : opts.value;
    let target = value;
    let velocity = 0;
    let rafId = null;
    let lastTime = 0;
    const onUpdate = opts.onUpdate || function () {};
    let onComplete = opts.onComplete || null;

    function stop() {
      if (rafId !== null) {
        global.cancelAnimationFrame(rafId);
        rafId = null;
      }
      lastTime = 0;
    }

    function step(now) {
      if (!lastTime) lastTime = now;
      const dt = Math.min(0.032, Math.max(0.001, (now - lastTime) / 1000));
      lastTime = now;

      const omega = (2 * Math.PI) / Math.max(0.05, response);
      const stiffness = omega * omega;
      const dampCoeff = 2 * damping * omega;

      // Sub-step integration for numerical stability even with snappy springs
      const subSteps = 2;
      const subDt = dt / subSteps;
      for (let i = 0; i < subSteps; i++) {
        const displacement = value - target;
        const accel = -stiffness * displacement - dampCoeff * velocity;
        velocity += accel * subDt;
        value += velocity * subDt;
      }

      onUpdate(value);

      if (Math.abs(value - target) < 0.002 && Math.abs(velocity) < 0.02) {
        value = target;
        velocity = 0;
        onUpdate(value);
        stop();
        if (onComplete) {
          const cb = onComplete;
          onComplete = null;
          cb();
        }
        return;
      }

      rafId = global.requestAnimationFrame(step);
    }

    function animateTo(nextTarget, config) {
      const cfg = config || {};
      if (cfg.damping != null) damping = cfg.damping;
      if (cfg.response != null) response = cfg.response;
      if (cfg.velocity != null) velocity = cfg.velocity;
      onComplete = cfg.onComplete || null;
      target = nextTarget;

      if (prefersReducedMotion()) {
        stop();
        value = target;
        velocity = 0;
        onUpdate(value);
        if (onComplete) {
          const cb = onComplete;
          onComplete = null;
          cb();
        }
        return;
      }

      if (rafId === null) {
        lastTime = 0;
        rafId = global.requestAnimationFrame(step);
      }
    }

    function setImmediate(val) {
      stop();
      value = val;
      target = val;
      velocity = 0;
      onUpdate(value);
    }

    return {
      animateTo: animateTo,
      setImmediate: setImmediate,
      stop: stop,
      getValue: function () {
        return value;
      },
      getVelocity: function () {
        return velocity;
      }
    };
  }

  /**
   * 1:1 Pointer-Events sheet drag-to-dismiss with grab-offset, rubber-band resistance,
   * velocity history, momentum projection, and interruptible spring handoff.
   */
  function attachDismissDrag(sheetEl, handleEl, callbacks) {
    const cb = callbacks || {};
    const onDismiss = cb.onDismiss || function () {};
    const onProgress = cb.onProgress || function () {};

    let activePointerId = null;
    let startY = 0;
    let startOffset = 0;
    let currentY = 0;
    let history = [];
    let isDragging = false;
    let movedPastHysteresis = false;

    const spring = createSpring({
      damping: 1.0,
      response: 0.34,
      value: 0,
      onUpdate: function (y) {
        currentY = y;
        sheetEl.style.transform = `translate3d(0, ${y.toFixed(2)}px, 0)`;
        const height = sheetEl.offsetHeight || 600;
        const progress = Math.max(0, Math.min(1, 1 - y / height));
        onProgress(progress);
      }
    });

    function recordPoint(y, t) {
      history.push({ y: y, t: t });
      const cutoff = t - 80;
      while (history.length > 2 && history[0].t < cutoff) {
        history.shift();
      }
    }

    function computeVelocity() {
      if (history.length < 2) return 0;
      const first = history[0];
      const last = history[history.length - 1];
      const dt = (last.t - first.t) / 1000;
      if (dt <= 0.002) return 0;
      return (last.y - first.y) / dt;
    }

    function onPointerDown(e) {
      if (e.button !== 0 && e.pointerType === 'mouse') return;
      if (e.target.closest('button, a, input, select, textarea, [data-no-drag]')) {
        return;
      }
      activePointerId = e.pointerId;
      isDragging = true;
      movedPastHysteresis = false;
      spring.stop();
      startY = e.clientY;
      startOffset = currentY;
      history = [{ y: currentY, t: performance.now() }];
      try {
        handleEl.setPointerCapture(e.pointerId);
      } catch (_) {}
    }

    function onPointerMove(e) {
      if (!isDragging || e.pointerId !== activePointerId) return;
      const delta = e.clientY - startY;
      if (!movedPastHysteresis && Math.abs(delta) < 6) return;
      movedPastHysteresis = true;

      let nextY = startOffset + delta;
      if (nextY < 0) {
        nextY = -rubberband(-nextY, 220, 0.45);
      }
      currentY = nextY;
      spring.setImmediate(nextY);
      recordPoint(nextY, performance.now());
    }

    function finishDrag(e) {
      if (!isDragging || e.pointerId !== activePointerId) return;
      isDragging = false;
      try {
        handleEl.releasePointerCapture(e.pointerId);
      } catch (_) {}
      activePointerId = null;

      if (!movedPastHysteresis) return;

      const v = computeVelocity();
      const height = sheetEl.offsetHeight || 520;
      const projected = currentY + project(v, 0.996);

      if (projected > height * 0.28 || (v > 650 && currentY > 24)) {
        onDismiss(v);
      } else {
        spring.animateTo(0, {
          damping: Math.abs(v) > 300 ? 0.85 : 1.0,
          response: 0.34,
          velocity: v
        });
      }
    }

    handleEl.addEventListener('pointerdown', onPointerDown);
    handleEl.addEventListener('pointermove', onPointerMove);
    handleEl.addEventListener('pointerup', finishDrag);
    handleEl.addEventListener('pointercancel', finishDrag);

    return {
      spring: spring,
      reset: function () {
        spring.setImmediate(0);
      }
    };
  }

  CarAtlas.Spring = {
    prefersReducedMotion: prefersReducedMotion,
    project: project,
    rubberband: rubberband,
    createSpring: createSpring,
    attachDismissDrag: attachDismissDrag
  };
})(window);
