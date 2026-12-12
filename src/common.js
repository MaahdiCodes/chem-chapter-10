/* Shared interactive engine for Chemistry Chapter 10 lessons. Inlined by build.mjs. */
const L = (() => {
  const $ = id => document.getElementById(id);
  const h = (tag, cls, html) => { const e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; };
  const shuffle = a => a.map(v => [Math.random(), v]).sort((x, y) => x[0] - y[0]).map(x => x[1]);
  const gcd = (a, b) => b ? gcd(b, a % b) : a;
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const BN = n => String(n).replace(/\d/g, d => '০১২৩৪৫৬৭৮৯'[d]);

  /* ---------- chemistry text: "Al2O3" -> Al₂O₃, "Fe^3+" -> Fe³⁺, "->" -> ⟶, "-D->" -> heat arrow ---------- */
  const SUB = '₀₁₂₃₄₅₆₇₈₉';
  const SUP = { 0: '⁰', 1: '¹', 2: '²', 3: '³', 4: '⁴', 5: '⁵', 6: '⁶', 7: '⁷', 8: '⁸', 9: '⁹', '+': '⁺', '-': '⁻' };
  function f(s) {
    return s
      .replace(/\^(\d*[+-])/g, (_, x) => [...x].map(c => SUP[c]).join(''))
      .replace(/([A-Za-z)])(\d+)/g, (_, a, d) => a + [...d].map(c => SUB[c]).join(''))
      .replace(/-D->/g, '—Δ⟶').replace(/->/g, '⟶')
      .replace(/(^|[\s\d+(])e-(?=$|[\s),.;\]])/g, '$1e⁻');
  }
  function fmtText(t) {
    const p = t.parentNode;
    if (!p || /^(SCRIPT|STYLE)$/.test(p.nodeName) || (p.closest && p.closest('.raw'))) return;
    const v = f(t.nodeValue);
    if (v !== t.nodeValue) t.nodeValue = v;
  }
  function fmtTree(n) {
    if (n.nodeType === 3) return fmtText(n);
    if (n.nodeType !== 1) return;
    const w = document.createTreeWalker(n, NodeFilter.SHOW_TEXT);
    const list = [];
    while (w.nextNode()) list.push(w.currentNode);
    list.forEach(fmtText);
  }

  /* ---------- formula parser: "Al(OH)3" -> {Al:1,O:3,H:3}; "Fe2O3·3H2O" supported ---------- */
  function group(s) {
    const st = [{}];
    let i = 0;
    const num = () => { let n = ''; while (/\d/.test(s[i] || '')) n += s[i++]; return +(n || 1); };
    while (i < s.length) {
      const ch = s[i];
      if (ch === '(') { st.push({}); i++; }
      else if (ch === ')') { i++; const m = num(), top = st.pop(); for (const k in top) st.at(-1)[k] = (st.at(-1)[k] || 0) + top[k] * m; }
      else if (/[A-Z]/.test(ch)) { let sym = ch; i++; while (/[a-z]/.test(s[i] || '')) sym += s[i++]; const m = num(); st.at(-1)[sym] = (st.at(-1)[sym] || 0) + m; }
      else i++;
    }
    return st[0];
  }
  function atoms(formula) {
    const t = {};
    formula.split(/[·.]/).forEach((part, k) => {
      let m = 1;
      const lead = part.match(/^(\d+)(.*)$/);
      if (k > 0 && lead) { m = +lead[1]; part = lead[2]; }
      const g = group(part);
      for (const e in g) t[e] = (t[e] || 0) + g[e] * m;
    });
    return t;
  }

  /* ---------- atom colours & color mixing ---------- */
  const COL = { H: '#f1f5f9', O: '#ef4444', C: '#374151', N: '#3b82f6', S: '#facc15', Al: '#94a3b8', Fe: '#b45309', Cu: '#ea580c', Zn: '#64748b', Mg: '#4ade80', Na: '#a855f7', Cl: '#a3e635', Ca: '#f472b6', Pb: '#475569', Hg: '#22d3ee', Si: '#d6a14b', K: '#8b5cf6', Ag: '#cbd5e1', Au: '#facc15', Sn: '#a8a29e', Cr: '#14b8a6', Ni: '#86efac', Mn: '#f0abfc', Ti: '#e2e8f0', I: '#7c3aed', V: '#0ea5e9' };
  const ink = s => ['H', 'S', 'Cl', 'Mg', 'Ag', 'Au', 'Ni', 'Ti', 'Mn', 'Si', 'Cu', 'Ca'].includes(s) ? '#1f2937' : '#fff';
  const col = s => COL[s] || '#a78bfa';
  const at = s => `<i class="at" style="background:${col(s)};color:${ink(s)}">${s}</i>`;
  const ball = (s, x, y, r = 16, extra = '') => `<g ${extra}><circle cx="${x}" cy="${y}" r="${r}" fill="${col(s)}" stroke="#0004" stroke-width="1.5"/><circle cx="${x - r * .35}" cy="${y - r * .35}" r="${r * .25}" fill="#fff6"/><text x="${x}" y="${y + r * .36}" text-anchor="middle" font-size="${r * (s.length > 1 ? .82 : 1)}" font-weight="700" fill="${ink(s)}">${s}</text></g>`;
  function mix(a, b, t) {
    const p = x => [1, 3, 5].map(i => parseInt(x.slice(i, i + 2), 16));
    const A = p(a), B = p(b);
    return '#' + A.map((v, i) => Math.round(v + (B[i] - v) * clamp(t, 0, 1)).toString(16).padStart(2, '0')).join('');
  }

  /* ---------- sound ---------- */
  const save = (k, v) => { try { localStorage.setItem(k, v); } catch (e) {} };
  let ac, muted = false;
  try { muted = localStorage.getItem('chem10:mute') === '1'; } catch (e) {}
  function tone(notes, type = 'sine', len = .11, vol = .11) {
    if (muted) return;
    try {
      ac = ac || new (window.AudioContext || window.webkitAudioContext)();
      if (ac.state === 'suspended') ac.resume();
      const t0 = ac.currentTime;
      notes.forEach((fr, i) => {
        const o = ac.createOscillator(), g = ac.createGain();
        o.type = type; o.frequency.value = fr;
        g.gain.setValueAtTime(vol, t0 + i * len);
        g.gain.exponentialRampToValueAtTime(.001, t0 + (i + 1) * len);
        o.connect(g).connect(ac.destination);
        o.start(t0 + i * len); o.stop(t0 + (i + 1) * len + .02);
      });
    } catch (e) {}
  }
  const good = () => tone([523, 659, 784], 'triangle', .09, .11);
  const bad = () => tone([205, 152], 'sawtooth', .1, .045);
  const pop = () => tone([780], 'triangle', .045, .08);
  const fanfare = () => tone([523, 659, 784, 1047], 'triangle', .12, .13);

  /* ---------- stars, celebration toast, confetti ---------- */
  let id, maxStars = 0, got = new Set(), seenPages = new Set(), pages = [], dotBtns = [], page = 0, toastEl;
  const count = () => [...got].filter(k => k !== 'done').length;

  function drawStars() {
    const s = $('L-stars');
    if (s) s.textContent = maxStars ? `⭐ ${BN(count())} / ${BN(maxStars)}` : `⭐ ${BN(count())}`;
  }
  function showToast(msg) {
    if (!toastEl) { toastEl = h('div', 'toast'); document.body.append(toastEl); }
    toastEl.textContent = msg;
    toastEl.classList.add('show');
    clearTimeout(toastEl._t);
    toastEl._t = setTimeout(() => toastEl.classList.remove('show'), 2200);
  }
  function star(k, label) {
    if (!k || got.has(k)) return false;
    got.add(k);
    save('chem10:' + id, JSON.stringify([...got]));
    drawStars();
    const s = $('L-stars');
    if (s) { s.classList.remove('bump'); void s.offsetWidth; s.classList.add('bump'); }
    if (k !== 'done') showToast(label ? `⭐ +১ তারা! ${label}` : '⭐ দারুণ! +১ তারা জিতেছ!');
    return true;
  }
  function confetti(n = 34) {
    const bits = ['🎉', '⭐', '✨', '🟣', '🟡', '🔵', '🟢', '🔴', '🧪'];
    for (let i = 0; i < n; i++) {
      const s = h('span', 'confetti', bits[i % bits.length]);
      s.style.left = Math.random() * 100 + 'vw';
      s.style.animationDuration = 1.15 + Math.random() * 1.3 + 's';
      s.style.animationDelay = Math.random() * .28 + 's';
      document.body.append(s);
      setTimeout(() => s.remove(), 3000);
    }
  }
  function win(k, label) { const fresh = star(k, label); fanfare(); confetti(fresh ? 38 : 18); }
  function say(el, html, kind = 'good') { el.className = 'box ' + kind; el.innerHTML = html; el.hidden = false; }
  function shake(e) { e.classList.remove('shake'); e.getBoundingClientRect(); e.classList.add('shake'); }

  /* ---------- Pocket Basics Cheat-Sheet Drawer ---------- */
  function buildDrawer() {
    const bg = h('div', 'drawer-bg', `
      <div class="drawer" role="dialog" aria-label="ভিত্তি পকেট কার্ড">
        <div class="drawer-head">
          <h2 style="margin:0;font-size:1.18rem">🧪 ভিত্তি পকেট কার্ড (যেকোনো সময় দেখো!)</h2>
          <button class="icon-btn" id="L-close-drawer" aria-label="বন্ধ করো">✕</button>
        </div>
        <div class="drawer-grid">
          <div class="mini-card">
            <h4>⚛️ পরমাণু ও আয়ন</h4>
            <b class="red">প্রোটন (p⁺)</b> = কেন্দ্রে, চার্জ +১<br>
            <b class="gray">নিউট্রন (n⁰)</b> = কেন্দ্রে, চার্জ ০<br>
            <b class="blue">ইলেকট্রন (e⁻)</b> = বাইরে ঘোরে, চার্জ −১<br>
            ইলেকট্রন হারালে <b>ক্যাটায়ন (+)</b>, পেলে <b>অ্যানায়ন (−)</b>।
          </div>
          <div class="mini-card">
            <h4>🔁 জারণ-বিজারণ (জা-হা, বি-পে)</h4>
            <b class="red">জারণ</b> = ইলেকট্রন <b>হা</b>রানো / অক্সিজেন যোগ<br>
            <b class="blue">বিজারণ</b> = ইলেকট্রন <b>পে</b>য়ে যাওয়া / অক্সিজেন সরানো<br>
            <small>ধাতু নিষ্কাশন = বিজারণ · মরিচা = জারণ</small>
          </div>
          <div class="mini-card">
            <h4>🔋 অধ্যায় ১০-এর জরুরি আয়ন</h4>
            <div>
              <span class="ion-pill p">Na⁺</span><span class="ion-pill p">K⁺</span><span class="ion-pill p">Mg²⁺</span><span class="ion-pill p">Ca²⁺</span><span class="ion-pill p">Zn²⁺</span><span class="ion-pill p">Cu²⁺</span><span class="ion-pill p">Fe²⁺</span><span class="ion-pill p">Fe³⁺</span><span class="ion-pill p">Al³⁺</span>
            </div>
            <div style="margin-top:4px">
              <span class="ion-pill n">Cl⁻</span><span class="ion-pill n">OH⁻</span><span class="ion-pill n">O²⁻</span><span class="ion-pill n">S²⁻</span><span class="ion-pill n">CO₃²⁻</span><span class="ion-pill n">SO₄²⁻</span>
            </div>
          </div>
          <div class="mini-card">
            <h4>🪜 সক্রিয়তা সিরিজ</h4>
            <b>K &gt; Na &gt; Ca &gt; Mg &gt; Al</b> (⚡ তড়িৎ বিশ্লেষণ)<br>
            <b>[ C ]</b> — কার্বন রেখা<br>
            <b>Zn &gt; Fe &gt; Pb</b> (🔥 কার্বন বিজারণ)<br>
            <b>Cu &gt; Hg &gt; Ag &gt; Au</b> (🌡️ স্ববিজারণ / মুক্ত)
          </div>
        </div>
      </div>
    `);
    bg.addEventListener('click', e => {
      if (e.target === bg || e.target.closest('#L-close-drawer')) { bg.classList.remove('open'); pop(); }
    });
    document.body.append(bg);
    return bg;
  }

  /* ---------- pages & stepper ---------- */
  function show(i) {
    page = clamp(i, 0, pages.length - 1);
    seenPages.add(page);
    pages.forEach((s, k) => s.classList.toggle('on', k === page));
    $('L-prog').style.width = ((page + 1) / pages.length * 100) + '%';
    $('L-count').textContent = `পাতা ${BN(page + 1)} / ${BN(pages.length)}`;
    $('L-prev').disabled = page === 0;
    $('L-next').disabled = page === pages.length - 1;
    dotBtns.forEach((b, k) => {
      b.classList.toggle('cur', k === page);
      b.classList.toggle('seen', k !== page && seenPages.has(k));
    });
    history.replaceState(null, '', '#' + page);
    window.scrollTo({ top: 0, behavior: 'smooth' });
    document.dispatchEvent(new CustomEvent('page', { detail: page }));
  }
  const visible = el => !!el.closest('section.on');

  function init(o) {
    id = o.id;
    maxStars = o.maxStars || 0;
    const base = o.color || '#6d28d9';
    const root = document.documentElement.style;
    root.setProperty('--c', base);
    root.setProperty('--c-dark', o.dark || mix(base, '#111827', 0.28));
    root.setProperty('--c-soft', o.soft || mix(base, '#ffffff', 0.90));
    root.setProperty('--c-ring', o.ring || mix(base, '#ffffff', 0.62));
    try { got = new Set(JSON.parse(localStorage.getItem('chem10:' + id) || '[]')); } catch (e) { got = new Set(); }

    const main = document.querySelector('main');
    pages = [...main.querySelectorAll(':scope > section')];

    const stepper = h('div', 'stepper', '<div class="bar"><i id="L-prog"></i></div><div class="dots" id="L-dots"></div>');
    const dotsWrap = stepper.querySelector('#L-dots');
    dotBtns = pages.map((sec, idx) => {
      const b = h('button', 'dot-btn', BN(idx + 1));
      b.title = sec.querySelector('h2')?.textContent || `পাতা ${BN(idx + 1)}`;
      b.onclick = () => { pop(); show(idx); };
      dotsWrap.append(b);
      return b;
    });

    main.prepend(stepper);
    main.prepend(h('header', 'top', `
      <a class="icon-btn" href="index.html" aria-label="সব পাঠ" title="সব পাঠে ফিরো">🏠</a>
      <h1><small>${o.tag || 'রসায়ন · অধ্যায় ১০'}</small>${o.title}</h1>
      <button class="cheat-pill" id="L-cheat" title="ভিত্তি পকেট কার্ড">🧪 <span>ভিত্তি কার্ড</span></button>
      <span class="stars" id="L-stars"></span>
      <button class="icon-btn" id="L-mute" aria-label="শব্দ চালু বা বন্ধ" title="শব্দ"></button>
    `));

    const drawer = buildDrawer();
    $('L-cheat').onclick = () => { pop(); drawer.classList.add('open'); };

    document.body.append(h('nav', 'nav', '<button id="L-prev">← আগে</button><span class="nav-mid" id="L-count"></span><button class="fill" id="L-next">পরে →</button>'));

    const done = h('button', 'fill done-btn', o.nextLabel || (o.next && o.next !== 'index.html' ? '🏁 পাঠ শেষ! পরের পাঠে চলো →' : '🏁 পাঠ শেষ! সব পাঠের তালিকায় ফিরো'));
    done.onclick = () => {
      star('done');
      fanfare();
      confetti(48);
      showToast('🏆 পাঠ সম্পূর্ণ! অসাধারণ করেছ!');
      setTimeout(() => { location.href = o.next || 'index.html'; }, 1350);
    };
    pages.at(-1).append(done);

    $('L-prev').onclick = () => { pop(); show(page - 1); };
    $('L-next').onclick = () => { pop(); show(page + 1); };

    document.addEventListener('keydown', e => {
      if (drawer.classList.contains('open')) { if (e.key === 'Escape') drawer.classList.remove('open'); return; }
      if (['INPUT', 'TEXTAREA'].includes(document.activeElement?.tagName)) return;
      if (e.key === 'ArrowRight' && page < pages.length - 1) { pop(); show(page + 1); }
      if (e.key === 'ArrowLeft' && page > 0) { pop(); show(page - 1); }
    });

    const drawMute = () => { $('L-mute').textContent = muted ? '🔇' : '🔊'; };
    $('L-mute').onclick = () => { muted = !muted; save('chem10:mute', muted ? '1' : '0'); drawMute(); pop(); };
    drawMute(); drawStars();

    fmtTree(main);
    new MutationObserver(ms => ms.forEach(m => {
      if (m.type === 'characterData') fmtText(m.target);
      else m.addedNodes.forEach(fmtTree);
    })).observe(main, { childList: true, subtree: true, characterData: true });

    document.addEventListener('click', e => {
      const fl = e.target.closest('.flip');
      if (fl) { fl.classList.toggle('flipped'); pop(); fl.dispatchEvent(new CustomEvent('flipped', { bubbles: true })); }
      const r = e.target.closest('[data-reveal]');
      if (r) { const t = $(r.dataset.reveal); t.hidden = !t.hidden; pop(); }
    });

    const start = parseInt(location.hash.slice(1), 10);
    show(isNaN(start) ? 0 : start);
  }

  /* ---------- drag helpers ---------- */
  function draggable(c, onDrop, onTap) {
    let sx, sy, moved = false, active = false;
    c.addEventListener('pointerdown', e => {
      if (c.classList.contains('ok')) return;
      active = true; moved = false; sx = e.clientX; sy = e.clientY;
      c.setPointerCapture(e.pointerId);
    });
    c.addEventListener('pointermove', e => {
      if (!active) return;
      const dx = e.clientX - sx, dy = e.clientY - sy;
      if (!moved && Math.hypot(dx, dy) < 8) return;
      moved = true;
      c.classList.add('dragging');
      c.style.transform = `translate(${dx}px,${dy}px) scale(1.06)`;
    });
    c.addEventListener('pointerup', e => {
      if (!active) return;
      active = false;
      c.classList.remove('dragging');
      c.style.transform = '';
      if (moved) {
        c.style.visibility = 'hidden';
        const t = document.elementFromPoint(e.clientX, e.clientY);
        c.style.visibility = '';
        onDrop(t);
      } else onTap();
    });
    c.addEventListener('pointercancel', () => { active = false; c.classList.remove('dragging'); c.style.transform = ''; });
  }
  const svgPt = (svg, e) => new DOMPoint(e.clientX, e.clientY).matrixTransform(svg.getScreenCTM().inverse());
  function drag(node, svg, cb) {
    let st = null;
    node.style.touchAction = 'none';
    node.style.cursor = 'grab';
    node.addEventListener('pointerdown', e => { st = svgPt(svg, e); node.setPointerCapture(e.pointerId); cb.start && cb.start(st); e.preventDefault(); });
    node.addEventListener('pointermove', e => { if (st) cb.move && cb.move(svgPt(svg, e), st); });
    node.addEventListener('pointerup', e => {
      if (!st) return;
      const p = svgPt(svg, e), tap = Math.hypot(p.x - st.x, p.y - st.y) < 6;
      st = null;
      cb.end && cb.end(p, tap);
    });
    node.addEventListener('pointercancel', () => { st = null; cb.cancel && cb.cancel(); });
  }

  /* ---------- upgraded Smart Quiz (hints, streak flames, missed retry) ---------- */
  function quiz(box, items, key, starLabel) {
    const tags = ['ক', 'খ', 'গ', 'ঘ'];
    function renderQuiz(subset, isRetry = false) {
      box.innerHTML = '';
      let solved = 0, first = 0, streak = 0;
      const missed = [];
      const head = h('div', 'quiz-head', `<span style="font-weight:700;color:var(--muted)">সমাধান: ${BN(0)} / ${BN(subset.length)}</span><span class="streak"></span>`);
      const bar = h('div', 'meter', '<i style="width:0%"></i>');
      const list = h('div');
      const footer = h('div', 'box');
      footer.hidden = true;
      box.append(head, bar, list, footer);

      const statEl = head.firstElementChild;
      const streakEl = head.lastElementChild;
      const barFill = bar.querySelector('i');

      subset.forEach((item, i) => {
        const [q, opts, why, hint] = item;
        const d = h('div', 'q', `<p style="margin:0 0 8px"><span class="q-num">${BN(i + 1)}</span><b>${q}</b></p>`);
        const info = h('div', 'box'); info.hidden = true;
        let tries = 0, done = false;
        shuffle(opts.map((t, j) => [t, j])).forEach(([t, j], oi) => {
          const b = h('button', 'opt', `<span class="opt-tag">${tags[oi] || BN(oi + 1)}</span><span>${t}</span>`);
          b.onclick = () => {
            if (done) return;
            tries++;
            if (j === 0) {
              done = true; solved++;
              if (tries === 1) { first++; streak++; } else { streak = 0; }
              b.classList.add('right'); good();
              say(info, '✅ ' + why, 'good');
              statEl.textContent = `সমাধান: ${BN(solved)} / ${BN(subset.length)} · প্রথম চেষ্টায়: ${BN(first)}`;
              barFill.style.width = (solved / subset.length * 100) + '%';
              if (streak >= 2) { streakEl.textContent = `🔥 টানা ${BN(streak)}টি ঠিক!`; streakEl.classList.add('on'); }
              else streakEl.classList.remove('on');
              if (solved === subset.length) {
                if (!isRetry) win(key, starLabel || 'কুইজ জয়!');
                else { fanfare(); confetti(22); }
                say(footer, first === subset.length
                  ? `🏆 অসাধারণ! সবগুলো (${BN(subset.length)}/${BN(subset.length)}) প্রথম চেষ্টাতেই ঠিক হয়েছে!`
                  : `🎉 দারুণ চেষ্টা! প্রথম চেষ্টায় ঠিক হয়েছে ${BN(first)} / ${BN(subset.length)}টি।`, 'good');
                if (missed.length > 0) {
                  const row = h('div', 'row');
                  const retryBtn = h('button', 'fill', `🔁 যে ${BN(missed.length)}টিতে ভুল হয়েছিল, আবার ঝালাই করো`);
                  retryBtn.onclick = () => { pop(); renderQuiz([...missed], true); };
                  row.append(retryBtn);
                  footer.append(row);
                }
              }
            } else {
              streak = 0; streakEl.classList.remove('on');
              if (tries === 1) missed.push(item);
              b.classList.add('wrong'); b.disabled = true; bad(); shake(b);
              say(info, '❌ এটা নয়, আরেকবার ভাবো!' + (hint ? `<br>💡 <b>ইঙ্গিত:</b> ${hint}` : ''), 'bad');
            }
          };
          d.append(b);
        });
        d.append(info);
        list.append(d);
      });
    }
    renderQuiz(items);
  }

  /* ---------- drag / tap sorter with streaks ---------- */
  function sort(box, { buckets, items, key, starLabel, done }) {
    const pool = h('div', 'pool'), wrap = h('div', 'buckets'), fb = h('div', 'box');
    fb.hidden = true;
    let sel = null, left = items.length, miss = 0, streak = 0;
    const select = c => { pool.querySelectorAll('.chip').forEach(x => x.classList.toggle('sel', x === c)); sel = c; };
    function place(c, b) {
      select(null);
      if (!b) return;
      if (c.dataset.b === b.dataset.b) {
        b.querySelector('.bin').append(c);
        c.classList.add('ok'); streak++; good();
        const bonus = streak >= 3 ? ` &nbsp;🔥 টানা ${BN(streak)}টি!` : '';
        say(fb, '✅ ' + (c.dataset.why || 'ঠিক!') + bonus, 'good');
        if (--left === 0) {
          win(key, starLabel || 'সাজানো সম্পন্ন!');
          say(fb, miss ? `🎉 সব শেষ! ভুল হয়েছিল ${BN(miss)}টি। আরেকবার খেললে আরও পাকা হবে।` : '🏆 একটাও ভুল নেই! দারুণ!', 'good');
          done && done(miss);
        }
      } else {
        miss++; streak = 0; bad(); shake(c);
        say(fb, '❌ এই ঘরে নয়। আবার ভাবো।' + (c.dataset.hint ? ' 💡 ' + c.dataset.hint : ''), 'bad');
      }
    }
    buckets.forEach(([bid, label, color]) => {
      const b = h('div', 'bucket', `<div class="bl">${label}</div><div class="bin"></div>`);
      b.style.setProperty('--bc', color || 'var(--c)');
      b.dataset.b = bid;
      b.onclick = e => { if (sel && !e.target.closest('.ok')) place(sel, b); };
      wrap.append(b);
    });
    shuffle(items).forEach(([t, bid, why, hint]) => {
      const c = h('div', 'chip', t);
      c.dataset.b = bid;
      if (why) c.dataset.why = why;
      if (hint) c.dataset.hint = hint;
      pool.append(c);
      draggable(c, t2 => place(c, t2 && t2.closest('.bucket')), () => { pop(); select(sel === c ? null : c); });
    });
    box.append(h('p', 'tip', '👆 টেনে সঠিক ঘরে ফেলো (অথবা আগে চিপে, তারপর ঘরে চাপ দাও)'), pool, wrap, fb);
  }

  function order(box, { items, key, done }) {
    const seq = h('div', 'seq'), pool = h('div', 'pool'), fb = h('div', 'box');
    fb.hidden = true;
    let next = 0;
    shuffle(items.map((t, i) => [t, i])).forEach(([t, i]) => {
      const c = h('button', 'chip', t);
      c.onclick = () => {
        if (c.classList.contains('ok')) return;
        if (i === next) {
          next++;
          c.classList.add('ok');
          c.innerHTML = `<b class="num">${BN(next)}</b> ${t}`;
          seq.append(c); pop();
          if (next === items.length) { win(key, 'সঠিক ক্রম!'); say(fb, '🎉 একদম ঠিক ক্রমে সাজিয়েছ!', 'good'); done && done(); }
          else fb.hidden = true;
        } else { bad(); shake(c); say(fb, `❌ এটা ${BN(next + 1)} নম্বর নয়। আবার ভাবো।`, 'bad'); }
      };
      pool.append(c);
    });
    box.append(h('p', 'tip', '👆 প্রথমটা থেকে শুরু করে ক্রমানুসারে চাপ দাও'), seq, pool, fb);
  }

  function match(box, { pairs, key, done }) {
    const colors = ['#fde68a', '#bbf7d0', '#bfdbfe', '#fbcfe8', '#ddd6fe', '#fed7aa', '#a5f3fc', '#fecaca', '#d9f99d', '#e9d5ff'];
    const c1 = h('div', 'col'), c2 = h('div', 'col'), fb = h('div', 'box');
    fb.hidden = true;
    let selL = null, n = 0;
    const lefts = pairs.map(([a], i) => {
      const b = h('button', 'chip', a);
      b.dataset.i = i;
      b.onclick = () => { if (b.classList.contains('ok')) return; selL = b; lefts.forEach(x => x.classList.toggle('sel', x === b)); pop(); };
      return b;
    });
    const rights = pairs.map(([, r], i) => {
      const b = h('button', 'chip', r);
      b.dataset.i = i;
      b.onclick = () => {
        if (b.classList.contains('ok')) return;
        if (!selL) { say(fb, '👈 আগে বাম পাশ থেকে একটি বেছে নাও', 'warn'); return; }
        if (selL.dataset.i === b.dataset.i) {
          const cc = colors[n % colors.length];
          [selL, b].forEach(x => { x.classList.add('ok'); x.classList.remove('sel'); x.style.background = cc; });
          n++; good(); selL = null; fb.hidden = true;
          if (n === pairs.length) { win(key, 'সব জোড়া মিলেছে!'); say(fb, '🎉 সব জোড়া মিলে গেছে!', 'good'); done && done(); }
        } else { bad(); shake(b); say(fb, '❌ এই জোড়া মেলে না। আবার চেষ্টা করো।', 'bad'); }
      };
      return b;
    });
    shuffle(lefts).forEach(x => c1.append(x));
    shuffle(rights).forEach(x => c2.append(x));
    const g = h('div', 'match');
    g.append(c1, c2);
    box.append(h('p', 'tip', '👆 বাম পাশে একটিতে, তারপর ডান পাশে তার জোড়ায় চাপ দাও'), g, fb);
  }

  function steps(box, list, key, reset) {
    let i = 0;
    const btn = h('button', 'fill'), again = h('button', null, '↺ আবার দেখো'), out = h('div');
    again.hidden = true;
    const set = () => { btn.innerHTML = list[i].label; btn.hidden = false; };
    btn.onclick = () => {
      const s = list[i];
      s.run && s.run();
      if (s.text) out.append(h('div', 'box info pop-in', s.text));
      i++; pop();
      if (i < list.length) set(); else { btn.hidden = true; again.hidden = false; win(key); }
    };
    again.onclick = () => { i = 0; out.innerHTML = ''; again.hidden = true; reset && reset(); set(); };
    const row = h('div', 'row');
    row.append(btn, again);
    box.append(row, out);
    set();
  }

  function bars(box, data, { unit = '%', detail = {} } = {}) {
    const max = Math.max(...data.map(d => d[1]));
    const wrap = h('div', 'bars'), fb = h('div', 'box');
    fb.hidden = true;
    const rows = [...data].sort((a, b) => b[1] - a[1]).map(([lab, v]) => {
      const r = h('button', 'barrow', `<span>${lab}</span><span class="track"><i></i></span><b>${BN(v)}${unit}</b>`);
      r.dataset.w = v / max * 100;
      r.onclick = () => { rows.forEach(x => x.classList.toggle('sel', x === r)); say(fb, `<b>${lab}: ${BN(v)}${unit}</b>` + (detail[lab] ? '<br>' + detail[lab] : ''), 'info'); pop(); };
      wrap.append(r);
      return r;
    });
    const grow = () => {
      if (!visible(box)) return;
      rows.forEach(r => { r.querySelector('i').style.width = '0'; });
      requestAnimationFrame(() => requestAnimationFrame(() => rows.forEach(r => { r.querySelector('i').style.width = r.dataset.w + '%'; })));
    };
    document.addEventListener('page', grow);
    box.append(h('p', 'tip', '👆 যেকোনো দাগে চাপ দিলে বিস্তারিত দেখাবে'), wrap, fb);
    grow();
  }

  /* ---------- equation balancer ---------- */
  function balancer(box, puzzles, kp = 'bal') {
    let pi = 0, co = [];
    const solved = new Set();
    const head = h('p', 'big'), eq = h('div', 'eqb'), tally = h('div', 'tally'), fb = h('div', 'box'), ctl = h('div', 'row');
    const see = h('div', 'lab-stage', `<svg viewBox="0 0 340 106" aria-label="দাঁড়িপাল্লা"><polygon points="170,62 154,96 186,96" fill="#a78bfa"/><g class="beam" style="transform-origin:170px 60px;transition:transform .55s cubic-bezier(.34,1.4,.64,1)"><rect x="52" y="56" width="236" height="8" rx="4" fill="#7c3aed"/><path d="M52 60 l-30 26 h60 z" fill="#fbcfe8"/><path d="M288 60 l-30 26 h60 z" fill="#bfdbfe"/><text class="tl" x="52" y="82" text-anchor="middle" font-size="13" font-weight="700" fill="#831843"></text><text class="tr" x="288" y="82" text-anchor="middle" font-size="13" font-weight="700" fill="#1e3a8a"></text></g><text x="170" y="22" text-anchor="middle" font-size="13" font-weight="700" fill="#475569" class="st"></text></svg>`);
    const hint = h('button', null, '💡 ইঙ্গিত'), reset = h('button', null, '↺ শুরু'), prev = h('button', null, '← আগেরটা'), next = h('button', 'fill', 'পরেরটা →');
    ctl.append(prev, hint, reset, next);
    box.append(head, see, eq, h('p', 'tip', '▲▼ চেপে সামনের বড় সংখ্যা বদলাও। নিচে দুই পাশের পরমাণু গোনা আছে।'), tally, fb, ctl);
    const side = (list, off) => {
      const t = {};
      list.forEach((s, j) => { const a = atoms(s); for (const k in a) t[k] = (t[k] || 0) + a[k] * co[off + j]; });
      return t;
    };
    const balls = (e, n) => at(e).repeat(Math.min(n, 18)) + (n > 18 ? '…' : '');
    function load(i) {
      pi = (i + puzzles.length) % puzzles.length;
      const p = puzzles[pi];
      co = p.start ? [...p.start] : [...p.L, ...p.R].map(() => 1);
      fb.hidden = true; fb.dataset.auto = '';
      if (p.intro) say(fb, p.intro, 'info');
      draw();
    }
    function draw() {
      const p = puzzles[pi], nL = p.L.length;
      head.textContent = `সমীকরণ ${BN(pi + 1)} / ${BN(puzzles.length)}` + (p.title ? ' · ' + p.title : '');
      eq.innerHTML = '';
      [...p.L, ...p.R].forEach((s, j) => {
        if (j === nL) eq.append(h('span', null, p.arrow || '->'));
        else if (j > 0) eq.append(h('span', null, '+'));
        const sp = h('span', 'sp'), up = h('button', null, '▲'), dn = h('button', null, '▼');
        up.setAttribute('aria-label', 'বাড়াও'); dn.setAttribute('aria-label', 'কমাও');
        up.onclick = () => { if (co[j] < 12) { co[j]++; pop(); draw(); } };
        dn.onclick = () => { if (co[j] > 1) { co[j]--; pop(); draw(); } };
        sp.append(up, h('b', 'co' + (co[j] === 1 ? ' one' : ''), co[j]), dn);
        const t = h('span', 'term');
        t.append(sp, h('span', 'fm', s));
        eq.append(t);
      });
      const l = side(p.L, 0), r = side(p.R, nL);
      const els = [...new Set([...Object.keys(l), ...Object.keys(r)])];
      tally.innerHTML = '';
      let ok = true, nl = 0, nr = 0;
      els.forEach(e => {
        const a = l[e] || 0, b = r[e] || 0;
        nl += a; nr += b;
        if (a !== b) ok = false;
        tally.append(h('b', null, e), h('div', 'side', balls(e, a) + ` <small>${BN(a)}</small>`), h('span', 'mark', a === b ? '✅' : '❌'), h('div', 'side r', balls(e, b) + ` <small>${BN(b)}</small>`));
      });
      const svg = see.querySelector('svg');
      svg.querySelector('.beam').style.transform = `rotate(${ok ? 0 : clamp((nr - nl) * 4, -14, 14) || (nl === nr ? 4 : 0)}deg)`;
      svg.querySelector('.tl').textContent = `বামে ${BN(nl)}`;
      svg.querySelector('.tr').textContent = `ডানে ${BN(nr)}`;
      svg.querySelector('.st').textContent = ok ? '⚖️ সমান! পরমাণু হারায়নি, নতুনও আসেনি ✨' : 'মোট পরমাণু (প্রতিটি মৌল আলাদা করে মিলতে হবে)';
      const g = co.reduce(gcd);
      if (ok && g > 1) { say(fb, `প্রায় হয়েছে! দুই পাশ মিলেছে, কিন্তু সব সংখ্যাকে ${BN(g)} দিয়ে ভাগ করা যায়। সবচেয়ে ছোট সংখ্যাগুলো দিয়ে লেখো।`, 'warn'); fb.dataset.auto = '1'; }
      else if (ok) {
        if (!solved.has(pi)) { solved.add(pi); win(kp + pi, 'সমীকরণ সমতা!'); }
        say(fb, '🎉 মিলে গেছে! ' + (p.done || ''), 'good'); fb.dataset.auto = '1';
        head.textContent += ' ✅';
      } else if (fb.dataset.auto === '1') { fb.hidden = true; fb.dataset.auto = ''; }
    }
    hint.onclick = () => { say(fb, '💡 ' + puzzles[pi].hint, 'warn'); fb.dataset.auto = ''; pop(); };
    reset.onclick = () => { pop(); load(pi); };
    prev.onclick = () => { pop(); load(pi - 1); };
    next.onclick = () => { pop(); load(pi + 1); };
    load(0);
    return { load };
  }

  /* ---------- electrolysis / plating cell (with glowing ion motion & coating) ---------- */
  function cell(box, cfg) {
    const svgNS = 'http://www.w3.org/2000/svg';
    const stage = h('div', 'lab-stage');
    const svg = document.createElementNS(svgNS, 'svg');
    svg.setAttribute('viewBox', '0 0 360 304');
    stage.append(svg);
    const fb = h('div', 'box'), row = h('div', 'row');
    fb.hidden = true;
    const run = h('button', 'fill', '⚡ বিদ্যুৎ চালু করো'), again = h('button', null, '↺ আবার');
    row.append(run, again);
    box.append(h('p', 'tip', '👆 প্রতিটি দণ্ডে চাপ দিয়ে ঠিক করো কোনটা ব্যাটারির + আর কোনটা − প্রান্তে যাবে'), stage, row, fb);
    const X = { A: 105, B: 255 };
    let pol, coat, diss, ions, mud, sparks, t, running, last;
    function reset() { pol = { A: null, B: null }; coat = { A: 0, B: 0 }; diss = { A: 0, B: 0 }; ions = []; mud = []; sparks = []; t = 0; running = false; fb.hidden = true; run.disabled = false; draw(); }
    function electrode(k) {
      const e = cfg[k], x = X[k], other = k === 'A' ? 'B' : 'A';
      const w = e.w * (1 - .6 * diss[k]) + coat[k] * 8;
      const fill = mix(e.color, cfg[other].metal || cfg[other].color, coat[k] * .9);
      const label = pol[k] ? (pol[k] === '+' ? '➕ অ্যানোড' : '➖ ক্যাথোড') : '❓ কোন প্রান্তে?';
      let shape;
      if (e.key) shape = `<circle cx="${x}" cy="96" r="${16 + coat[k] * 3}" fill="none" stroke="${fill}" stroke-width="${9 * (1 - .6 * diss[k]) + coat[k] * 3}"/><rect x="${x - w / 2}" y="110" width="${w}" height="130" rx="3" fill="${fill}"/><rect x="${x + w / 2 - 2}" y="200" width="${14 * (1 - .6 * diss[k]) + coat[k] * 3}" height="10" fill="${fill}"/><rect x="${x + w / 2 - 2}" y="220" width="${10 * (1 - .6 * diss[k]) + coat[k] * 3}" height="10" fill="${fill}"/>`;
      else shape = `<rect x="${x - w / 2}" y="70" width="${w}" height="180" rx="4" fill="${fill}" stroke="#0003"/>` + (e.dirty ? [0, 1, 2, 3, 4, 5].map(i => `<circle cx="${x - w / 2 + 4 + (i % 2) * (w - 8)}" cy="${140 + i * 18}" r="${3 * (1 - diss[k])}" fill="#1f2937"/>`).join('') : '');
      return `<g class="tap" data-e="${k}">${shape}<rect x="${x - 60}" y="252" width="120" height="46" fill="transparent"/><text x="${x}" y="269" text-anchor="middle" font-size="13" font-weight="700" fill="#1e293b">${e.name}</text><text x="${x}" y="290" text-anchor="middle" font-size="13" font-weight="700" fill="${pol[k] ? (pol[k] === '+' ? '#dc2626' : '#1d4ed8') : '#d97706'}">${label}</text></g>`;
    }
    function draw() {
      let s = `<rect x="148" y="8" width="64" height="28" rx="6" fill="#fbbf24" stroke="#92400e" stroke-width="1.8"/><text x="163" y="28" font-size="18" font-weight="800" fill="#dc2626">+</text><text x="191" y="28" font-size="18" font-weight="800" fill="#1e293b">−</text>`;
      ['A', 'B'].forEach(k => {
        if (!pol[k]) return;
        const tx = pol[k] === '+' ? 160 : 200;
        const wireCls = running ? 'stroke-dasharray="6 4" class="flow-dash"' : '';
        s += `<polyline points="${X[k]},${cfg[k].key ? 80 : 70} ${X[k]},45 ${tx},45 ${tx},36" fill="none" stroke="${pol[k] === '+' ? '#dc2626' : '#1e293b'}" stroke-width="3" ${wireCls}/>`;
      });
      s += `<rect x="40" y="120" width="280" height="128" rx="8" fill="${cfg.sol}" opacity=".55"/><path d="M38 100 V250 H322 V100" fill="none" stroke="#64748b" stroke-width="3"/><text x="180" y="241" text-anchor="middle" font-size="12" font-weight="600" fill="#1e3a8a">${cfg.solName}</text>`;
      s += electrode('A') + electrode('B');
      mud.forEach(m => { s += `<circle cx="${m.x}" cy="${m.y}" r="3" fill="#1f2937"/>`; });
      ions.forEach(i => { s += `<g><circle cx="${i.x}" cy="${i.y}" r="12" fill="${i.c}" opacity=".22"/><circle cx="${i.x}" cy="${i.y}" r="9.5" fill="${i.c}" stroke="#fff" stroke-width="1.5"/><text x="${i.x}" y="${i.y + 3.5}" text-anchor="middle" font-size="7.5" font-weight="700" fill="#fff">${i.l}</text></g>`; });
      sparks.forEach(p => { s += `<circle cx="${p.x}" cy="${p.y}" r="${p.r}" fill="#fde047" opacity="${p.a}"/>`; });
      svg.innerHTML = s;
      fmtTree(svg);
    }
    svg.addEventListener('click', e => {
      const g = e.target.closest('[data-e]');
      if (!g || running || t > 0) return;
      const k = g.dataset.e, o = k === 'A' ? 'B' : 'A';
      pol[k] = pol[k] === '+' ? '-' : '+';
      pol[o] = pol[k] === '+' ? '-' : '+';
      pop(); draw();
    });
    function frame(now) {
      if (!running) return;
      const dt = Math.min(50, now - (last || now)); last = now;
      t += dt / 6800;
      const an = pol.A === '+' ? 'A' : 'B', ca = an === 'A' ? 'B' : 'A';
      diss[an] = Math.min(1, t);
      if (Math.random() < .14) ions.push({ x: X[an] + (ca === 'B' ? 12 : -12), y: 138 + Math.random() * 90, vy: (Math.random() - .5) * .02, c: cfg[an].ionColor || '#2563eb', l: cfg[an].ion });
      if (cfg[an].dirty && Math.random() < .06) mud.push({ x: X[an] - 12 + Math.random() * 24, y: 244 - Math.random() * 4 });
      ions.forEach(i => { i.x += (X[ca] - i.x > 0 ? 1 : -1) * dt * .095; i.y += Math.sin(now / 260 + i.x * .05) * .25; });
      ions = ions.filter(i => {
        if (Math.abs(i.x - X[ca]) < cfg[ca].w / 2 + 8) {
          coat[ca] = Math.min(1, coat[ca] + .018);
          sparks.push({ x: i.x, y: i.y, r: 4, a: .9 });
          return false;
        }
        return true;
      });
      sparks.forEach(p => { p.r += dt * .01; p.a -= dt * .0025; });
      sparks = sparks.filter(p => p.a > 0);
      draw();
      if (t >= 1) {
        running = false; ions = []; sparks = []; draw();
        const ok = pol.A === cfg.want;
        if (ok) { win(cfg.key, 'তড়িৎ বিশ্লেষণ সফল!'); say(fb, cfg.ok, 'good'); } else { bad(); say(fb, cfg.wrong, 'bad'); }
        return;
      }
      requestAnimationFrame(frame);
    }
    run.onclick = () => {
      if (!pol.A) { bad(); say(fb, '⚠️ আগে দুটো দণ্ডকে ব্যাটারির সাথে লাগাও (দণ্ডে চাপ দাও)।', 'warn'); return; }
      if (running || t > 0) return;
      running = true; last = 0; run.disabled = true; fb.hidden = true; pop();
      requestAnimationFrame(frame);
    };
    again.onclick = () => { pop(); reset(); };
    reset();
  }

  return { init, show, f, fmtTree, BN, atoms, at, ball, col, mix, tone, good, bad, pop, fanfare, confetti, win, star, showToast, say, shake, shuffle, clamp, visible, draggable, drag, svgPt, quiz, sort, order, match, steps, bars, balancer, cell, $, h, M: typeof M !== 'undefined' ? M : null };
})();
