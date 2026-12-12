/* Shared Choreographed Motion & SVG Physics Library (window.M) */
const M = (() => {
  const NS = 'http://www.w3.org/2000/svg';
  const ease = u => (u < 0.5 ? 4 * u * u * u : 1 - Math.pow(-2 * u + 2, 3) / 2);

  /* Spawn a fading SVG sparkle dot inside a layer */
  function spark(layer, x, y, { r = 4.5, color = '#60a5fa', dur = 560 } = {}) {
    if (!layer) return;
    const c = document.createElementNS(NS, 'circle');
    c.setAttribute('cx', x);
    c.setAttribute('cy', y);
    c.setAttribute('r', r);
    c.setAttribute('fill', color);
    c.setAttribute('opacity', '0.88');
    c.style.transition = `opacity ${dur}ms ease-out, r ${dur}ms ease-out`;
    layer.appendChild(c);
    requestAnimationFrame(() => {
      c.setAttribute('opacity', '0');
      c.setAttribute('r', '1');
    });
    setTimeout(() => c.remove(), dur + 40);
  }

  /* Radial celebratory sparkle burst at (x, y) in SVG coordinates */
  function burst(layer, x, y, { count = 10, dist = 28, colors = ['#f59e0b', '#38bdf8', '#ec4899', '#22c55e'] } = {}) {
    if (!layer) return;
    for (let i = 0; i < count; i++) {
      const a = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.35;
      const d = dist * (0.65 + Math.random() * 0.55);
      const c = document.createElementNS(NS, 'circle');
      c.setAttribute('cx', x);
      c.setAttribute('cy', y);
      c.setAttribute('r', 3 + Math.random() * 2.5);
      c.setAttribute('fill', colors[i % colors.length]);
      c.style.transition = 'transform .55s cubic-bezier(.22,1,.36,1), opacity .55s ease-out';
      layer.appendChild(c);
      requestAnimationFrame(() => {
        c.style.transform = `translate(${Math.cos(a) * d}px, ${Math.sin(a) * d}px) scale(0.2)`;
        c.style.opacity = '0';
      });
      setTimeout(() => c.remove(), 620);
    }
  }

  /* Rising bubble / gas wisp / flame ember particle */
  function rise(layer, x, y, { dy = -55, dx = 0, r = 5, color = '#93c5fd', dur = 950, stroke = '#fff8' } = {}) {
    if (!layer) return;
    const c = document.createElementNS(NS, 'circle');
    c.setAttribute('cx', x);
    c.setAttribute('cy', y);
    c.setAttribute('r', r);
    c.setAttribute('fill', color);
    if (stroke) { c.setAttribute('stroke', stroke); c.setAttribute('stroke-width', '1.2'); }
    c.style.transition = `transform ${dur}ms ease-out, opacity ${dur}ms ease-out`;
    layer.appendChild(c);
    requestAnimationFrame(() => {
      c.style.transform = `translate(${dx}px, ${dy}px) scale(0.75)`;
      c.style.opacity = '0';
    });
    setTimeout(() => c.remove(), dur + 50);
  }

  /* Smooth parabolic quadratic Bezier flight with optional sparkle trail */
  function flyArc(node, from, to, {
    duration = 720,
    arc = 58,
    trail = null,
    color = '#38bdf8',
    endColor = '#f59e0b',
    slow = false,
    onStep = null,
    onDone = null
  } = {}) {
    const dur = duration * (slow ? 1.85 : 1);
    const ctrlX = (from.x + to.x) / 2;
    const ctrlY = Math.min(from.y, to.y) - arc;
    const t0 = performance.now();
    let lastSpark = 0, raf = 0, stopped = false;

    function frame(now) {
      if (stopped) return;
      const u = Math.min(1, (now - t0) / dur);
      const t = ease(u);
      const x = (1 - t) * (1 - t) * from.x + 2 * (1 - t) * t * ctrlX + t * t * to.x;
      const y = (1 - t) * (1 - t) * from.y + 2 * (1 - t) * t * ctrlY + t * t * to.y;
      if (node) node.style.transform = `translate(${x}px,${y}px)`;
      if (onStep) onStep(x, y, u);
      if (trail && now - lastSpark > 42) {
        spark(trail, x, y, { color: u > 0.65 ? endColor : color });
        lastSpark = now;
      }
      if (u < 1) {
        raf = requestAnimationFrame(frame);
      } else {
        onDone && onDone();
      }
    }
    raf = requestAnimationFrame(frame);
    return () => { stopped = true; cancelAnimationFrame(raf); };
  }

  /* Elastic pop-scale pulse on an SVG or DOM element */
  function pulse(el, scale = 1.2, ms = 320) {
    if (!el) return;
    const prev = el.style.transition;
    el.style.transition = `transform ${Math.round(ms * 0.55)}ms cubic-bezier(.34,1.56,.64,1)`;
    el.style.transform = `scale(${scale})`;
    setTimeout(() => {
      el.style.transform = 'scale(1)';
      setTimeout(() => { el.style.transition = prev; }, ms);
    }, Math.round(ms * 0.55));
  }

  /* Cancellable multi-beat choreography scheduler (with optional slow-mo getter) */
  function choreo(isSlow = () => false) {
    let timers = [], cancels = [];
    return {
      at(ms, fn) {
        const mult = typeof isSlow === 'function' ? (isSlow() ? 1.85 : 1) : (isSlow ? 1.85 : 1);
        timers.push(setTimeout(fn, ms * mult));
      },
      track(cancelFn) { if (typeof cancelFn === 'function') cancels.push(cancelFn); },
      clear() {
        timers.forEach(clearTimeout); timers = [];
        cancels.forEach(fn => fn()); cancels = [];
      }
    };
  }

  return { spark, burst, rise, flyArc, pulse, choreo, ease };
})();
