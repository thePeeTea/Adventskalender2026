// Mini-Spiel Tag 18: Plätzchen ausstechen. Im richtigen Moment tippen, damit die Form auf der Markierung landet.
const TEXT = {
    de: {
        title: 'Plätzchen ausstechen',
        how: 'Tippe im richtigen Moment, damit die Ausstechform genau auf der Markierung landet.',
        control: 'Klicken, Tippen oder Leertaste. 5 Runden, jede etwas schneller.',
        start: "Los geht's",
        again: 'Nochmal backen',
        round: (r, n) => `Runde ${r}/${n}`,
        score: 'Punkte',
        ratings: ['Perfekt!', 'Super!', 'Gut!', 'Knapp!', 'Daneben!'],
        result: n => `${n} von 500 Punkten`,
        best: n => `Deine Bestleistung: ${n}`,
        newBest: 'Neue Bestleistung!',
    },
    en: {
        title: 'Cookie cutting',
        how: 'Tap at the right moment so the cookie cutter lands right on the mark.',
        control: 'Click, tap or press space. 5 rounds, each a little faster.',
        start: "Let's bake",
        again: 'Bake again',
        round: (r, n) => `Round ${r}/${n}`,
        score: 'Points',
        ratings: ['Perfect!', 'Great!', 'Good!', 'Close!', 'Missed!'],
        result: n => `${n} of 500 points`,
        best: n => `Your best: ${n}`,
        newBest: 'New personal best!',
    },
};

const W = 600;
const H = 400;
const ROUNDS = 5;
const SPEEDS = [210, 270, 330, 400, 470];
const SHAPES = ['star', 'heart', 'tree', 'moon', 'snowman'];
const TAU = Math.PI * 2;
const LANE_Y = 168;
// feste Plätze im Teig, damit sich die ausgestochenen Löcher nicht überlappen
const SLOTS = [120, 210, 300, 390, 480];
const TRAY_Y = 318;

// Umrisse der Formen, zentriert um 0,0 (ca. 90 px groß)
function shapePath(ctx, kind, s = 1) {
    ctx.beginPath();
    if (kind === 'star') {
        for (let i = 0; i < 10; i++) {
            const a = -Math.PI / 2 + (i * Math.PI) / 5;
            const r = (i % 2 ? 20 : 46) * s;
            ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r);
        }
    } else if (kind === 'heart') {
        ctx.moveTo(0, 38 * s);
        ctx.bezierCurveTo(-56 * s, 2 * s, -36 * s, -46 * s, 0, -20 * s);
        ctx.bezierCurveTo(36 * s, -46 * s, 56 * s, 2 * s, 0, 38 * s);
    } else if (kind === 'tree') {
        [[0, -46], [-20, -18], [-11, -18], [-30, 8], [-19, 8], [-40, 34], [-7, 34], [-7, 46], [7, 46], [7, 34], [40, 34], [19, 8], [30, 8], [11, -18], [20, -18]]
            .forEach(([x, y]) => ctx.lineTo(x * s, y * s));
    } else if (kind === 'moon') {
        ctx.arc(0, 0, 42 * s, 0.35 * Math.PI, 1.65 * Math.PI);
        ctx.arc(16 * s, -6 * s, 34 * s, 1.52 * Math.PI, 0.5 * Math.PI, true);
    } else {
        const rad = d => (d * Math.PI) / 180;
        ctx.arc(0, 14 * s, 30 * s, rad(-61.05), rad(241.05));
        ctx.arc(0, -26 * s, 20 * s, rad(136.56), rad(403.44));
    }
    ctx.closePath();
}

export function start(container, { lang, best = 0, onEnd }) {
    const t = TEXT[lang] || TEXT.de;
    const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;

    container.innerHTML = `
        <div class="game">
            <canvas class="game-canvas" tabindex="0" aria-label="${t.title}"></canvas>
            <div class="game-overlay">
                <h3>${t.title}</h3>
                <p>${t.how}<br>${t.control}</p>
                <p class="game-legend">${t.ratings[0]} 100 · ${t.ratings[1]} 75+ · ${t.ratings[2]} 50+</p>
                <button type="button" class="game-btn">${t.start}</button>
            </div>
        </div>`;
    const canvas = container.querySelector('canvas');
    const overlay = container.querySelector('.game-overlay');
    const ctx = canvas.getContext('2d');
    const dpr = window.devicePixelRatio || 1;
    canvas.width = W * dpr;
    canvas.height = H * dpr;
    ctx.scale(dpr, dpr);

    const cookieImages = Object.fromEntries(SHAPES.map(kind => {
        const img = new Image();
        img.src = `images/games/cookie-${kind}.webp`;
        return [kind, img];
    }));
    const bg = new Image();
    bg.src = 'images/games/day18-bg.webp';
    bg.addEventListener('load', () => { if (!state.running) draw(0); });

    let state;
    let frame = 0;
    let last = 0;

    function reset() {
        const slots = [...SLOTS].sort(() => Math.random() - 0.5);
        state = { running: true, round: 0, total: 0, holes: [], tray: [], slots, phase: 'moving', timer: 0, x: 90, dir: 1, target: 0, cookie: null, pop: null };
        nextRound();
    }

    function nextRound() {
        const s = state;
        s.phase = 'moving';
        s.timer = 0;
        s.target = s.slots[s.round] + (Math.random() - 0.5) * 10;
        s.x = Math.random() < 0.5 ? 80 : 520;
        s.dir = s.x < 300 ? 1 : -1;
        s.cookie = null;
    }

    function cut() {
        const s = state;
        if (!s.running || s.phase !== 'moving') return;
        const dx = Math.abs(s.x - s.target);
        const points = dx < 4 ? 100 : Math.max(0, Math.round(100 - dx * 2.4));
        const rating = dx < 4 ? 0 : points >= 75 ? 1 : points >= 50 ? 2 : points > 0 ? 3 : 4;
        s.total += points;
        s.phase = 'pressing';
        s.timer = 0;
        s.cookie = { x: s.x, kind: SHAPES[s.round], points, rating, bake: 0, broken: points === 0 };
        s.pop = { text: t.ratings[rating], sub: `+${points}`, life: 1.3, good: rating < 3 };
    }

    function update(dt) {
        const s = state;
        s.timer += dt;
        if (s.pop) s.pop.life -= dt;
        if (s.phase === 'moving') {
            s.x += s.dir * SPEEDS[s.round] * dt;
            if (s.x > 520) { s.x = 520; s.dir = -1; }
            if (s.x < 80) { s.x = 80; s.dir = 1; }
        } else if (s.phase === 'pressing' && s.timer > 0.28) {
            if (!s.cookie.broken) s.holes.push({ x: s.cookie.x, kind: s.cookie.kind });
            s.phase = 'baking';
            s.timer = 0;
        } else if (s.phase === 'baking') {
            s.cookie.bake = Math.min(1, s.timer / 0.6);
            if (s.timer > 1.15) {
                s.tray.push(s.cookie);
                s.round++;
                if (s.round >= ROUNDS) return finish();
                nextRound();
            }
        }
    }

    // --- Zeichnen ---------------------------------------------------------

    function drawBackground() {
        if (bg.complete && bg.naturalWidth) {
            ctx.drawImage(bg, 0, 0, W, H);
        } else {
            const g = ctx.createLinearGradient(0, 0, 0, H);
            g.addColorStop(0, '#9a6a45');
            g.addColorStop(1, '#7a5034');
            ctx.fillStyle = g;
            ctx.fillRect(0, 0, W, H);
            ctx.fillStyle = '#f0d39c';
            ctx.beginPath();
            ctx.roundRect(40, 40, W - 80, H - 80, 40);
            ctx.fill();
        }
    }

    function drawHole(h) {
        ctx.save();
        ctx.translate(h.x, LANE_Y);
        shapePath(ctx, h.kind);
        ctx.fillStyle = '#8b5a38';
        ctx.fill();
        ctx.clip();
        ctx.lineWidth = 10;
        ctx.strokeStyle = 'rgba(40,20,8,0.45)';
        ctx.translate(3, 4);
        shapePath(ctx, h.kind);
        ctx.stroke();
        ctx.restore();
        ctx.save();
        ctx.translate(h.x, LANE_Y);
        shapePath(ctx, h.kind);
        ctx.lineWidth = 2;
        ctx.strokeStyle = 'rgba(255,240,210,0.7)';
        ctx.stroke();
        ctx.restore();
    }

    function drawTarget(x) {
        ctx.save();
        ctx.translate(x, LANE_Y);
        shapePath(ctx, SHAPES[state.round]);
        ctx.fillStyle = 'rgba(255,255,255,0.18)';
        ctx.fill();
        ctx.setLineDash([6, 5]);
        ctx.lineWidth = 3;
        ctx.strokeStyle = 'rgba(255,255,255,0.95)';
        ctx.shadowColor = 'rgba(255,255,255,0.8)';
        ctx.shadowBlur = 8;
        ctx.stroke();
        ctx.restore();
    }

    function drawCutter(x, press) {
        const kind = SHAPES[state.round];
        const lift = 1 - press;
        ctx.save();
        ctx.translate(x + 6 * lift, LANE_Y + 9 * lift);
        shapePath(ctx, kind);
        ctx.lineWidth = 10;
        ctx.strokeStyle = `rgba(40,25,15,${0.15 + 0.15 * lift})`;
        ctx.stroke();
        ctx.restore();

        ctx.save();
        ctx.translate(x, LANE_Y - 4 * lift);
        ctx.scale(1 - 0.05 * press, 1 - 0.05 * press);
        shapePath(ctx, kind);
        ctx.lineWidth = 10;
        ctx.strokeStyle = '#4a4e5a';
        ctx.lineJoin = 'round';
        ctx.stroke();
        const metal = ctx.createLinearGradient(-46, -46, 46, 46);
        metal.addColorStop(0, '#ffffff');
        metal.addColorStop(0.35, '#c9ced8');
        metal.addColorStop(0.6, '#f4f6fa');
        metal.addColorStop(1, '#9aa0ad');
        ctx.lineWidth = 6.5;
        ctx.strokeStyle = metal;
        ctx.stroke();
        ctx.restore();
    }

    function drawCookie(c, x, y, scale) {
        const img = cookieImages[c.kind];
        const painted = img.complete && img.naturalWidth > 0;
        ctx.save();
        ctx.translate(x, y);
        ctx.scale(scale, scale);

        // roher Teig, der beim Backen ins gemalte Plätzchen übergeht
        if (!painted || c.bake < 1) {
            const bake = painted ? 0 : c.bake;
            const mix = [240, 214, 160].map((v, i) => Math.round(v + ([205, 130, 62][i] - v) * bake));
            ctx.globalAlpha = painted ? 1 - c.bake : 1;
            ctx.shadowColor = 'rgba(40,20,5,0.35)';
            ctx.shadowBlur = 8;
            ctx.shadowOffsetY = 3;
            shapePath(ctx, c.kind);
            const g = ctx.createRadialGradient(-10, -12, 4, 0, 0, 52);
            g.addColorStop(0, `rgb(${mix.map(v => Math.min(255, v + 30)).join(',')})`);
            g.addColorStop(1, `rgb(${mix.join(',')})`);
            ctx.fillStyle = g;
            ctx.fill();
            ctx.shadowColor = 'transparent';
            ctx.lineWidth = 2.5;
            ctx.strokeStyle = `rgba(110,60,25,${0.3 + 0.5 * bake})`;
            ctx.stroke();
        }
        if (painted && c.bake > 0) {
            ctx.globalAlpha = c.bake;
            ctx.shadowColor = 'rgba(40,20,5,0.4)';
            ctx.shadowBlur = 10;
            ctx.shadowOffsetY = 4;
            ctx.drawImage(img, -57, -57, 114, 114);
            ctx.shadowColor = 'transparent';
        }
        ctx.globalAlpha = 1;

        if (c.broken && c.bake >= 1) {
            ctx.lineCap = 'round';
            ctx.lineJoin = 'round';
            ctx.lineWidth = 5;
            ctx.strokeStyle = 'rgba(70,35,12,0.9)';
            ctx.beginPath();
            ctx.moveTo(-34, -20);
            ctx.lineTo(-9, -4);
            ctx.lineTo(-15, 9);
            ctx.lineTo(9, 15);
            ctx.lineTo(34, 32);
            ctx.stroke();
            ctx.fillStyle = '#c98a4a';
            [[38, 36], [-40, -24], [30, 42]].forEach(([cx, cy]) => {
                ctx.beginPath();
                ctx.arc(cx, cy, 3.5, 0, TAU);
                ctx.fill();
            });
        } else if (!painted && c.bake >= 1) {
            ctx.setLineDash([3, 4]);
            ctx.lineWidth = 3;
            ctx.strokeStyle = '#fffaf0';
            shapePath(ctx, c.kind, 0.74);
            ctx.stroke();
            ctx.setLineDash([]);
        }
        ctx.restore();
    }

    function drawTray() {
        const w = ROUNDS * 70 + 20;
        const left = (W - w) / 2;
        ctx.save();
        ctx.shadowColor = 'rgba(0,0,0,0.35)';
        ctx.shadowBlur = 10;
        ctx.fillStyle = '#3c3f48';
        ctx.beginPath();
        ctx.roundRect(left, TRAY_Y, w, 72, 10);
        ctx.fill();
        ctx.restore();
        ctx.fillStyle = '#f3ead6';
        ctx.beginPath();
        ctx.roundRect(left + 6, TRAY_Y + 6, w - 12, 60, 6);
        ctx.fill();
        for (let i = 0; i < ROUNDS; i++) {
            const cx = left + 45 + i * 70;
            const c = state.tray[i];
            if (c) {
                drawCookie(c, cx, TRAY_Y + 29, 0.5);
                ctx.font = '700 12px Nunito, sans-serif';
                ctx.textAlign = 'center';
                ctx.fillStyle = '#6a4a2a';
                ctx.fillText(c.points, cx, TRAY_Y + 60);
            } else {
                ctx.fillStyle = 'rgba(120,100,70,0.15)';
                ctx.beginPath();
                ctx.arc(cx, TRAY_Y + 32, 18, 0, TAU);
                ctx.fill();
            }
        }
    }

    function pill(text, x, align) {
        ctx.font = '700 18px Nunito, sans-serif';
        const w = ctx.measureText(text).width + 24;
        const left = align === 'right' ? x - w : x;
        ctx.fillStyle = 'rgba(30,20,12,0.6)';
        ctx.beginPath();
        ctx.roundRect(left, 10, w, 30, 15);
        ctx.fill();
        ctx.fillStyle = '#fff';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(text, left + w / 2, 26);
    }

    function draw() {
        const s = state;
        drawBackground();
        s.holes.forEach(drawHole);

        if (s.phase === 'moving' || s.phase === 'pressing') {
            drawTarget(s.target);
            const press = s.phase === 'pressing' ? Math.min(1, s.timer / 0.14) : 0;
            drawCutter(s.x, press);
        } else if (s.phase === 'baking' && s.cookie) {
            const k = reduceMotion ? 1 : Math.min(1, s.timer / 0.5);
            const lift = Math.sin(k * Math.PI) * 14;
            drawCookie(s.cookie, s.cookie.x, LANE_Y - lift, 1 + 0.08 * Math.sin(k * Math.PI));
        }

        drawTray();

        if (s.pop && s.pop.life > 0) {
            const a = Math.min(1, s.pop.life * 2);
            const y = LANE_Y - 78 - (1.3 - s.pop.life) * 12;
            ctx.globalAlpha = a;
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            ctx.font = '700 30px Fraunces, Georgia, serif';
            ctx.lineWidth = 5;
            ctx.strokeStyle = 'rgba(40,20,10,0.7)';
            ctx.strokeText(s.pop.text, W / 2, y);
            ctx.fillStyle = s.pop.good ? '#ffe08a' : '#ffb3a7';
            ctx.fillText(s.pop.text, W / 2, y);
            ctx.font = '700 20px Nunito, sans-serif';
            ctx.strokeText(s.pop.sub, W / 2, y + 30);
            ctx.fillStyle = '#fff';
            ctx.fillText(s.pop.sub, W / 2, y + 30);
            ctx.globalAlpha = 1;
        }

        pill(t.round(Math.min(s.round + 1, ROUNDS), ROUNDS), 12, 'left');
        pill(`${t.score}: ${s.total}`, W - 12, 'right');
    }

    function loop() {
        const now = performance.now();
        const dt = Math.max(0, Math.min(0.05, (now - last) / 1000));
        last = now;
        if (state.running) update(dt);
        draw();
        if (state.running) frame = requestAnimationFrame(loop);
    }

    function finish() {
        state.running = false;
        const isBest = state.total > best;
        best = Math.max(best, state.total);
        onEnd?.(state.total);
        draw();
        overlay.innerHTML = `
            <h3>${t.result(state.total)}</h3>
            <p>${isBest && state.total > 0 ? t.newBest : t.best(best)}</p>
            <button type="button" class="game-btn">${t.again}</button>`;
        overlay.hidden = false;
        overlay.querySelector('button').addEventListener('click', play);
        overlay.querySelector('button').focus();
    }

    function play() {
        overlay.hidden = true;
        reset();
        last = performance.now();
        cancelAnimationFrame(frame);
        frame = requestAnimationFrame(loop);
        canvas.focus();
    }

    const onKey = e => {
        if (!state?.running || (e.key !== ' ' && e.key !== 'Enter')) return;
        e.preventDefault();
        cut();
    };
    canvas.addEventListener('pointerdown', e => { e.preventDefault(); cut(); });
    window.addEventListener('keydown', onKey);
    overlay.querySelector('button').addEventListener('click', play);

    reset();
    state.running = false;
    draw();
    overlay.querySelector('button').focus();

    return {
        stop() {
            cancelAnimationFrame(frame);
            window.removeEventListener('keydown', onKey);
        },
    };
}
