/* أشكال السكاكين — مرسومة بالكامل بالكود. Knife art, drawn procedurally.
   Each knife points up, centered on (0,0), spanning y = -80 .. 80. */
(function () {
  function grad(c, x0, x1, cols) {
    const g = c.createLinearGradient(x0, 0, x1, 0);
    cols.forEach((col, i) => g.addColorStop(i / (cols.length - 1), col));
    return g;
  }
  function path(c, d, fill, stroke) {
    const p = new Path2D(d);
    c.fillStyle = fill; c.fill(p);
    c.strokeStyle = stroke || 'rgba(0,0,0,.55)'; c.lineWidth = 1.4; c.stroke(p);
    return p;
  }
  const STEEL = ['#7d8799', '#f7faff', '#b9c2d0', '#6b7486'];
  const GOLD = ['#8a5a00', '#fff1a8', '#f0b21c', '#7a4a00'];
  const WOOD = ['#3b1d0c', '#9a5a2c', '#6b3716', '#2d1508'];
  const BLACK = ['#0d0f14', '#4b515e', '#22262f', '#07080b'];

  function handle(c, cols, o = {}) {
    const w = o.w || 9;
    path(c, `M${-w} 20 L${w} 20 L${w - 1} 72 Q${w - 1} 80 0 80 Q${-w + 1} 80 ${-w + 1} 72 Z`, grad(c, -w, w, cols));
    if (o.wrap) {
      c.strokeStyle = o.wrap; c.lineWidth = 2.6;
      for (let y = 26; y < 70; y += 8) { c.beginPath(); c.moveTo(-w, y); c.lineTo(w, y + 7); c.moveTo(w, y); c.lineTo(-w, y + 7); c.stroke(); }
    }
    if (o.rivets) [32, 50, 68].forEach(y => {
      c.beginPath(); c.arc(0, y, 2.6, 0, 7); c.fillStyle = grad(c, -3, 3, o.rivets); c.fill();
    });
    if (o.gem) { c.beginPath(); c.arc(0, 73, 5, 0, 7); c.fillStyle = o.gem; c.fill(); c.stroke(); }
  }
  function guard(c, cols, w = 19) {
    path(c, `M${-w} 15 Q0 10 ${w} 15 L${w - 2} 23 Q0 19 ${-w + 2} 23 Z`, grad(c, -w, w, cols));
  }
  function blade(c, d, cols, ridge = true) {
    path(c, d, grad(c, -14, 14, cols));
    if (ridge) { c.strokeStyle = 'rgba(255,255,255,.75)'; c.lineWidth = 1.2; c.beginPath(); c.moveTo(0, -66); c.lineTo(0, 10); c.stroke(); }
  }

  const K = (id, ar, en, price, draw, boss) => ({ id, ar, en, price, draw, boss });
  window.KNIVES = [
    K('classic', 'الكلاسيكي', 'Classic', 0, c => {
      blade(c, 'M0 -80 Q13 -55 11 18 L-11 18 Q-13 -55 0 -80Z', STEEL); handle(c, WOOD, { rivets: GOLD }); guard(c, STEEL, 13);
    }),
    K('chef', 'سكين الشيف', 'Chef', 20, c => {
      blade(c, 'M-7 -80 Q18 -45 15 20 L-8 20 Z', STEEL, false); handle(c, BLACK, { rivets: STEEL });
    }),
    K('dagger', 'الخنجر', 'Dagger', 35, c => {
      blade(c, 'M0 -80 L13 -45 L7 16 L-7 16 L-13 -45Z', STEEL); handle(c, ['#3a0508', '#c22b35', '#5c0a10'], { wrap: '#f0b21c', gem: '#3ee0ff' }); guard(c, GOLD, 22);
    }),
    K('katana', 'الكاتانا', 'Katana', 50, c => {
      blade(c, 'M8 -80 Q13 -35 6 18 L-6 18 Q0 -40 8 -80Z', STEEL, false); handle(c, BLACK, { w: 7, wrap: '#e9e4d8' }); guard(c, GOLD, 12);
    }),
    K('cleaver', 'الساطور', 'Cleaver', 70, c => {
      blade(c, 'M-14 -74 Q0 -80 16 -70 L16 8 L6 20 L-14 20Z', STEEL, false);
      c.beginPath(); c.arc(7, -60, 4, 0, 7); c.fillStyle = '#30343d'; c.fill(); handle(c, WOOD, { w: 10, rivets: STEEL });
    }),
    K('kunai', 'كوناي', 'Kunai', 90, c => {
      blade(c, 'M0 -80 L17 -30 L5 2 L5 40 L-5 40 L-5 2 L-17 -30Z', BLACK); handle(c, ['#5b0000', '#ff4b3a', '#5b0000'], { w: 5, wrap: '#222' });
      c.beginPath(); c.arc(0, 72, 9, 0, 7); c.lineWidth = 4; c.strokeStyle = '#596070'; c.stroke();
    }),
    K('khopesh', 'خوبيش الفرعوني', 'Pharaoh Khopesh', 120, c => {
      blade(c, 'M-4 -80 C28 -70 30 -30 6 -14 L5 18 L-5 18 L-5 -22 C14 -36 14 -62 -4 -80Z', GOLD, false);
      handle(c, ['#06284d', '#1e78c8', '#06284d'], { wrap: '#f0b21c', gem: '#e33' }); guard(c, GOLD, 12);
    }),
    K('cutlass', 'سيف القرصان', 'Cutlass', 150, c => {
      blade(c, 'M13 -80 Q20 -30 8 18 L-8 18 Q-12 -50 13 -80Z', STEEL, false); handle(c, WOOD); guard(c, GOLD, 18);
      c.beginPath(); c.moveTo(16, 20); c.quadraticCurveTo(26, 55, 6, 76); c.lineWidth = 4; c.strokeStyle = '#f0b21c'; c.stroke();
    }),
    K('ice', 'نصل الجليد', 'Frost Blade', 200, c => {
      c.shadowColor = '#6fe8ff'; c.shadowBlur = 14;
      blade(c, 'M0 -80 L10 -55 L7 -44 L15 -28 L8 -14 L11 18 L-11 18 L-8 -10 L-15 -24 L-7 -40 L-10 -56Z', ['#3aa9d6', '#f2feff', '#8fdcf5', '#2b7fb0']);
      c.shadowBlur = 0; handle(c, ['#0b3a5c', '#3d9ecb', '#0b3a5c'], { gem: '#dff' }); guard(c, STEEL);
    }),
    K('flame', 'نصل النار', 'Flame Blade', 260, c => {
      c.shadowColor = '#ff6a00'; c.shadowBlur = 16;
      blade(c, 'M0 -80 C16 -62 2 -50 12 -36 C22 -22 2 -10 10 18 L-10 18 C-2 -8 -20 -22 -10 -38 C0 -52 -14 -62 0 -80Z', ['#c41a00', '#fff3a0', '#ff8a00', '#9c1000']);
      c.shadowBlur = 0; handle(c, BLACK, { wrap: '#ff6a00', gem: '#ffcf00' }); guard(c, ['#4a0a00', '#ff5a1f', '#4a0a00'], 21);
    }),
    /* Boss rewards (every boss in order) */
    K('royal', 'الملكي الذهبي', 'Royal Gold', 0, c => {
      blade(c, 'M0 -80 L12 -58 L11 16 L-11 16 L-12 -58Z', GOLD); handle(c, ['#2b0a4d', '#8a3ed6', '#2b0a4d'], { wrap: '#ffd447', gem: '#ff2a55' }); guard(c, GOLD, 23);
    }, 1),
    K('emerald', 'الزمردي', 'Emerald', 0, c => {
      c.shadowColor = '#2dff9c'; c.shadowBlur = 12;
      blade(c, 'M0 -80 L15 -52 L7 -20 L13 16 L-13 16 L-7 -20 L-15 -52Z', ['#03613a', '#b8ffd9', '#17c977', '#024026']);
      c.shadowBlur = 0; handle(c, BLACK, { rivets: GOLD, gem: '#2dff9c' }); guard(c, GOLD);
    }, 2),
    K('galaxy', 'المجرّة', 'Galaxy', 0, c => {
      c.shadowColor = '#b26bff'; c.shadowBlur = 16;
      blade(c, 'M0 -80 Q20 -40 9 18 L-9 18 Q-20 -40 0 -80Z', ['#14104a', '#6b3bd1', '#e06bd6', '#101a52']);
      c.shadowBlur = 0; c.fillStyle = '#fff';
      [[-4, -48], [5, -30], [-2, -10], [3, -60], [-6, 6], [6, 2]].forEach(([x, y]) => c.fillRect(x, y, 1.8, 1.8));
      handle(c, ['#0a0a2a', '#36367a', '#0a0a2a'], { gem: '#e06bd6' }); guard(c, ['#36367a', '#cfc4ff', '#36367a']);
    }, 3),
  ];

  /* Pre-render each knife to a sprite (3x for sharpness). */
  const cache = {};
  window.knifeSprite = function (i) {
    if (cache[i]) return cache[i];
    const s = 3, cv = document.createElement('canvas');
    cv.width = 70 * s; cv.height = 190 * s;
    const c = cv.getContext('2d');
    c.scale(s, s); c.translate(35, 95); c.lineJoin = 'round';
    window.KNIVES[i].draw(c);
    return (cache[i] = cv);
  };
})();
