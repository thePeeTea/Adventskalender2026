// Mini-Spiel Tag 6 (Nikolaus): Stiefel füllen. Leckereien fangen, der Kohle ausweichen.
const TEXT = {
    de: {
        title: 'Stiefel füllen',
        how: 'Fang die Leckereien mit dem Stiefel, aber weich der Kohle aus!',
        control: 'Steuern mit Maus, Finger oder Pfeiltasten.',
        legend: 'Orange, Nuss, Bonbon und Taler +1 · Lebkuchen +2 · Stern +3 · Kohle −3',
        start: "Los geht's",
        again: 'Nochmal spielen',
        score: 'Punkte',
        result: n => `${n} Punkte im Stiefel!`,
        best: n => `Deine Bestleistung: ${n}`,
        newBest: 'Neue Bestleistung!',
    },
    en: {
        title: 'Fill the boot',
        how: 'Catch the treats with the boot, but dodge the coal!',
        control: 'Use your mouse, finger or arrow keys.',
        legend: 'Orange, nut, candy and coin +1 · Gingerbread +2 · Star +3 · Coal −3',
        start: "Let's go",
        again: 'Play again',
        score: 'Points',
        result: n => `${n} points in the boot!`,
        best: n => `Your best: ${n}`,
        newBest: 'New personal best!',
    },
};

const W = 600;
const H = 400;
const DURATION = 45;
const GROUND = H - 22;
const BOOT_TOP = GROUND - 112;
const CATCH = 40;
const EDGE = 48;
const TAU = Math.PI * 2;
const TREATS = [
    { kind: 'orange', points: 1 }, { kind: 'nut', points: 1 }, { kind: 'candy', points: 1 },
    { kind: 'coin', points: 1 }, { kind: 'gingerbread', points: 2 }, { kind: 'star', points: 3 },
];

export function start(container, { lang, best = 0, onEnd }) {
    const t = TEXT[lang] || TEXT.de;
    const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;

    container.innerHTML = `
        <div class="game">
            <canvas class="game-canvas" tabindex="0" aria-label="${t.title}"></canvas>
            <div class="game-overlay">
                <h3>${t.title}</h3>
                <p>${t.how}<br>${t.control}</p>
                <p class="game-legend">${t.legend}</p>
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

    const backdrop = paintBackdrop(dpr);
    const flakes = Array.from({ length: 50 }, () => ({ x: Math.random() * W, y: Math.random() * H, r: Math.random() * 1.8 + 0.6, v: Math.random() * 20 + 15 }));
    let state = null;
    let frame = 0;
    let last = 0;
    let clock = 0;
    const keys = { left: false, right: false };

    function reset() {
        state = { boot: W / 2, target: W / 2, items: [], pops: [], sparks: [], caught: [], score: 0, time: DURATION, spawn: 0.4, shake: 0, running: true };
    }

    function spawn(progress) {
        const coal = Math.random() < 0.22 + 0.15 * progress;
        const treat = TREATS[Math.random() < 0.08 ? 5 : Math.random() < 0.2 ? 4 : Math.floor(Math.random() * 4)];
        state.items.push({
            x: EDGE + Math.random() * (W - 2 * EDGE),
            y: -24,
            speed: 130 + 170 * progress + Math.random() * 60,
            spin: (Math.random() - 0.5) * 2,
            rot: Math.random() * TAU,
            ...(coal ? { kind: 'coal', points: -3 } : treat),
        });
    }

    function burst(x, y, bad) {
        for (let i = 0; i < (bad ? 10 : 12); i++) {
            const a = Math.random() * TAU;
            const v = 40 + Math.random() * 90;
            state.sparks.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 60, life: 0.6 + Math.random() * 0.3, bad });
        }
    }

    function update(dt) {
        const s = state;
        s.time -= dt;
        if (s.time <= 0) return finish();
        const progress = 1 - s.time / DURATION;

        s.spawn -= dt;
        if (s.spawn <= 0) {
            spawn(progress);
            s.spawn = 0.75 - 0.4 * progress;
        }

        if (keys.left || keys.right) s.target += (keys.right - keys.left) * 440 * dt;
        s.target = Math.min(W - EDGE + 10, Math.max(EDGE - 10, s.target));
        s.boot += (s.target - s.boot) * Math.min(1, dt * 14);
        s.shake = Math.max(0, s.shake - dt);

        for (let i = s.items.length - 1; i >= 0; i--) {
            const it = s.items[i];
            it.y += it.speed * dt;
            it.rot += it.spin * dt;
            const caught = it.y >= BOOT_TOP - 4 && it.y <= BOOT_TOP + 26 && Math.abs(it.x - s.boot) < CATCH;
            if (caught) {
                s.score = Math.max(0, s.score + it.points);
                if (it.kind === 'coal') s.shake = 0.35;
                else s.caught.push(it.kind);
                burst(it.x, BOOT_TOP, it.kind === 'coal');
                s.pops.push({ x: it.x, y: BOOT_TOP - 16, text: it.points > 0 ? `+${it.points}` : `${it.points}`, bad: it.kind === 'coal', life: 0.9 });
                s.items.splice(i, 1);
            } else if (it.y > H + 30) {
                s.items.splice(i, 1);
            }
        }
        s.pops.forEach(p => { p.y -= 45 * dt; p.life -= dt; });
        s.pops = s.pops.filter(p => p.life > 0);
        s.sparks.forEach(p => { p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 220 * dt; p.life -= dt; });
        s.sparks = s.sparks.filter(p => p.life > 0);
    }

    // --- Zeichnen ---------------------------------------------------------

    function paintBackdrop(scale) {
        const bg = document.createElement('canvas');
        bg.width = W * scale;
        bg.height = H * scale;
        const g = bg.getContext('2d');
        g.scale(scale, scale);

        const sky = g.createLinearGradient(0, 0, 0, H);
        sky.addColorStop(0, '#0e1736');
        sky.addColorStop(0.6, '#2c3d72');
        sky.addColorStop(1, '#5a6aa3');
        g.fillStyle = sky;
        g.fillRect(0, 0, W, H);

        for (let i = 0; i < 70; i++) {
            g.fillStyle = `rgba(255,255,255,${0.3 + Math.random() * 0.6})`;
            g.beginPath();
            g.arc(Math.random() * W, Math.random() * 220, Math.random() * 1.2 + 0.3, 0, TAU);
            g.fill();
        }

        const moon = g.createRadialGradient(96, 72, 0, 96, 72, 70);
        moon.addColorStop(0, 'rgba(255,248,220,0.5)');
        moon.addColorStop(1, 'rgba(255,248,220,0)');
        g.fillStyle = moon;
        g.fillRect(20, 0, 160, 150);
        g.fillStyle = '#f6f1dc';
        g.beginPath();
        g.arc(96, 72, 22, 0, TAU);
        g.fill();
        g.fillStyle = '#dcd5b8';
        g.beginPath();
        g.arc(88, 66, 4, 0, TAU);
        g.arc(104, 80, 3, 0, TAU);
        g.fill();

        g.fillStyle = '#3c4d82';
        g.beginPath();
        g.moveTo(0, 300);
        g.quadraticCurveTo(140, 240, 300, 285);
        g.quadraticCurveTo(450, 250, 600, 280);
        g.lineTo(600, H);
        g.lineTo(0, H);
        g.fill();

        // Häuserreihe in der Ferne mit leuchtenden Fenstern
        const houses = [[20, 56, 54], [86, 44, 70], [140, 62, 48], [214, 50, 62], [276, 70, 52], [356, 48, 66], [416, 58, 50], [486, 46, 72], [540, 60, 56]];
        houses.forEach(([x, w, h], i) => {
            const top = 330 - h;
            g.fillStyle = i % 2 ? '#26325d' : '#2d3a68';
            g.fillRect(x, top, w, h);
            g.fillStyle = '#1d2649';
            g.beginPath();
            g.moveTo(x - 5, top + 2);
            g.lineTo(x + w / 2, top - w * 0.42);
            g.lineTo(x + w + 5, top + 2);
            g.fill();
            g.strokeStyle = '#e8eef8';
            g.lineWidth = 4;
            g.lineCap = 'round';
            g.beginPath();
            g.moveTo(x - 3, top);
            g.lineTo(x + w / 2, top - w * 0.42 + 2);
            g.lineTo(x + w + 3, top);
            g.stroke();
            [[0.22, 0.3], [0.6, 0.3], [0.22, 0.62], [0.6, 0.62]].forEach(([fx, fy], j) => {
                if ((i + j) % 3 === 0) return;
                const wx = x + w * fx;
                const wy = top + h * fy;
                const glow = g.createRadialGradient(wx + 5, wy + 5, 0, wx + 5, wy + 5, 16);
                glow.addColorStop(0, 'rgba(255,200,110,0.45)');
                glow.addColorStop(1, 'rgba(255,200,110,0)');
                g.fillStyle = glow;
                g.fillRect(wx - 12, wy - 12, 34, 34);
                g.fillStyle = '#ffd37a';
                g.fillRect(wx, wy, 10, 10);
            });
        });

        [[70, 50], [250, 44], [470, 52], [585, 40]].forEach(([x, h]) => {
            g.fillStyle = '#1f3d3a';
            g.beginPath();
            g.moveTo(x, 336 - h);
            g.lineTo(x - h * 0.32, 336);
            g.lineTo(x + h * 0.32, 336);
            g.fill();
        });

        const snow = g.createLinearGradient(0, 322, 0, H);
        snow.addColorStop(0, '#eef3fb');
        snow.addColorStop(1, '#c9d5ea');
        g.fillStyle = snow;
        g.beginPath();
        g.moveTo(0, 334);
        g.quadraticCurveTo(150, 322, 300, 332);
        g.quadraticCurveTo(460, 342, 600, 328);
        g.lineTo(600, H);
        g.lineTo(0, H);
        g.fill();
        return bg;
    }

    function halo(x, y, r, color) {
        const g = ctx.createRadialGradient(x, y, 0, x, y, r);
        g.addColorStop(0, color);
        g.addColorStop(1, 'rgba(255,255,255,0)');
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(x, y, r, 0, TAU);
        ctx.fill();
    }

    function outline(width = 1.6) {
        ctx.lineWidth = width;
        ctx.strokeStyle = 'rgba(40,22,18,0.75)';
        ctx.stroke();
    }

    function starPath(r, inner) {
        ctx.beginPath();
        for (let i = 0; i < 10; i++) {
            const a = -Math.PI / 2 + (i * Math.PI) / 5;
            const rr = i % 2 ? inner : r;
            ctx.lineTo(Math.cos(a) * rr, Math.sin(a) * rr);
        }
        ctx.closePath();
    }

    const DRAW = {
        orange() {
            const g = ctx.createRadialGradient(-5, -5, 2, 0, 0, 16);
            g.addColorStop(0, '#ffd08a');
            g.addColorStop(0.5, '#f5912a');
            g.addColorStop(1, '#c95f12');
            ctx.fillStyle = g;
            ctx.beginPath();
            ctx.arc(0, 2, 15, 0, TAU);
            ctx.fill();
            outline();
            ctx.fillStyle = '#3f8a4a';
            ctx.beginPath();
            ctx.ellipse(6, -13, 7, 3.5, -0.5, 0, TAU);
            ctx.fill();
            outline(1.2);
        },
        nut() {
            const g = ctx.createRadialGradient(-4, -5, 1, 0, 0, 15);
            g.addColorStop(0, '#e2b987');
            g.addColorStop(1, '#94612f');
            ctx.fillStyle = g;
            ctx.beginPath();
            ctx.ellipse(0, 0, 13, 15, 0, 0, TAU);
            ctx.fill();
            outline();
            ctx.strokeStyle = 'rgba(70,40,15,0.6)';
            ctx.lineWidth = 1.4;
            ctx.beginPath();
            ctx.moveTo(0, -15);
            ctx.bezierCurveTo(4, -5, -4, 5, 0, 15);
            ctx.moveTo(-8, -6);
            ctx.quadraticCurveTo(-4, -2, -8, 3);
            ctx.moveTo(8, -3);
            ctx.quadraticCurveTo(4, 2, 8, 7);
            ctx.stroke();
        },
        candy() {
            ctx.fillStyle = '#d8453a';
            [-1, 1].forEach(side => {
                ctx.beginPath();
                ctx.moveTo(side * 10, 0);
                ctx.lineTo(side * 21, -9);
                ctx.lineTo(side * 19, 0);
                ctx.lineTo(side * 21, 9);
                ctx.closePath();
                ctx.fill();
                outline(1.2);
            });
            ctx.save();
            ctx.beginPath();
            ctx.ellipse(0, 0, 12, 10, 0, 0, TAU);
            ctx.fillStyle = '#fff6ee';
            ctx.fill();
            ctx.clip();
            ctx.strokeStyle = '#d8453a';
            ctx.lineWidth = 4;
            for (let x = -24; x < 24; x += 9) {
                ctx.beginPath();
                ctx.moveTo(x, -12);
                ctx.lineTo(x + 12, 12);
                ctx.stroke();
            }
            ctx.restore();
            ctx.beginPath();
            ctx.ellipse(0, 0, 12, 10, 0, 0, TAU);
            outline();
        },
        coin() {
            const g = ctx.createRadialGradient(-5, -5, 1, 0, 0, 15);
            g.addColorStop(0, '#fff1b0');
            g.addColorStop(0.55, '#e8b43c');
            g.addColorStop(1, '#a8741c');
            ctx.fillStyle = g;
            ctx.beginPath();
            ctx.arc(0, 0, 14, 0, TAU);
            ctx.fill();
            outline();
            ctx.strokeStyle = 'rgba(150,100,20,0.8)';
            ctx.lineWidth = 1.2;
            ctx.beginPath();
            ctx.arc(0, 0, 10.5, 0, TAU);
            ctx.stroke();
            ctx.fillStyle = 'rgba(150,100,20,0.7)';
            starPath(6, 2.6);
            ctx.fill();
        },
        gingerbread() {
            ctx.beginPath();
            ctx.moveTo(0, 15);
            ctx.bezierCurveTo(-22, 0, -16, -18, 0, -8);
            ctx.bezierCurveTo(16, -18, 22, 0, 0, 15);
            const g = ctx.createLinearGradient(0, -16, 0, 16);
            g.addColorStop(0, '#c07a3c');
            g.addColorStop(1, '#8a4f22');
            ctx.fillStyle = g;
            ctx.fill();
            outline();
            ctx.setLineDash([2.5, 2.5]);
            ctx.strokeStyle = '#fffaf0';
            ctx.lineWidth = 1.8;
            ctx.beginPath();
            ctx.moveTo(0, 10);
            ctx.bezierCurveTo(-16, -1, -11, -13, 0, -4);
            ctx.bezierCurveTo(11, -13, 16, -1, 0, 10);
            ctx.stroke();
            ctx.setLineDash([]);
            ctx.fillStyle = '#d8453a';
            ctx.beginPath();
            ctx.arc(0, 1, 2.6, 0, TAU);
            ctx.fill();
        },
        star() {
            halo(0, 0, 30, 'rgba(255,230,140,0.55)');
            const g = ctx.createRadialGradient(-3, -4, 1, 0, 0, 18);
            g.addColorStop(0, '#fff7c2');
            g.addColorStop(1, '#e6a92b');
            ctx.fillStyle = g;
            starPath(18, 8);
            ctx.fill();
            outline(1.4);
        },
        coal() {
            ctx.fillStyle = '#2a2a31';
            ctx.beginPath();
            ctx.moveTo(-16, 4);
            ctx.lineTo(-9, -12);
            ctx.lineTo(7, -15);
            ctx.lineTo(17, -2);
            ctx.lineTo(10, 13);
            ctx.lineTo(-8, 14);
            ctx.closePath();
            ctx.fill();
            ctx.lineWidth = 2;
            ctx.strokeStyle = '#8a90a6';
            ctx.stroke();
            ctx.fillStyle = 'rgba(255,255,255,0.22)';
            ctx.beginPath();
            ctx.moveTo(-7, -9);
            ctx.lineTo(6, -11);
            ctx.lineTo(1, -3);
            ctx.closePath();
            ctx.fill();
        },
    };

    function drawItem(kind, x, y, rot, scale = 1.25) {
        ctx.save();
        ctx.translate(x, y);
        if (kind !== 'coal' && scale > 1) halo(0, 0, 30, 'rgba(255,244,214,0.35)');
        ctx.rotate(rot);
        ctx.scale(scale, scale);
        DRAW[kind]();
        ctx.restore();
    }

    function drawBoot(cx) {
        const top = BOOT_TOP;
        ctx.save();
        if (state.shake > 0) ctx.translate(Math.sin(state.shake * 60) * 4, 0);

        ctx.fillStyle = 'rgba(20,30,60,0.25)';
        ctx.beginPath();
        ctx.ellipse(cx + 20, GROUND + 2, 64, 7, 0, 0, TAU);
        ctx.fill();

        // gesammelte Leckereien schauen oben heraus
        state.caught.slice(-5).forEach((kind, i) => drawItem(kind, cx - 22 + i * 11, top + 2 - (i % 2) * 5, (i - 2) * 0.3, 0.75));

        const leather = ctx.createLinearGradient(cx - 34, 0, cx + 78, 0);
        leather.addColorStop(0, '#e0544a');
        leather.addColorStop(0.45, '#bf3a31');
        leather.addColorStop(1, '#8e231d');
        ctx.fillStyle = leather;
        ctx.beginPath();
        ctx.moveTo(cx - 32, top + 14);
        ctx.lineTo(cx + 32, top + 14);
        ctx.lineTo(cx + 32, top + 70);
        ctx.quadraticCurveTo(cx + 76, top + 68, cx + 80, top + 96);
        ctx.lineTo(cx + 80, top + 104);
        ctx.lineTo(cx - 32, top + 104);
        ctx.closePath();
        ctx.fill();
        outline(2.2);

        ctx.fillStyle = 'rgba(255,255,255,0.18)';
        ctx.fillRect(cx - 26, top + 20, 7, 70);

        ctx.fillStyle = '#3b2418';
        ctx.fillRect(cx - 32, top + 44, 64, 10);
        ctx.strokeStyle = '#e3b04b';
        ctx.lineWidth = 2.4;
        ctx.strokeRect(cx + 8, top + 42, 13, 14);

        ctx.fillStyle = '#3a2418';
        ctx.beginPath();
        ctx.roundRect(cx - 35, top + 101, 118, 10, 4);
        ctx.fill();

        // flauschiger Fellrand
        ctx.fillStyle = '#c9d4e6';
        ctx.beginPath();
        ctx.roundRect(cx - 40, top + 4, 80, 18, 9);
        ctx.fill();
        ctx.fillStyle = '#fdfbf6';
        for (let i = 0; i < 7; i++) {
            ctx.beginPath();
            ctx.arc(cx - 34 + i * 11.3, top + 8 + (i % 2) * 2, 8, 0, TAU);
            ctx.fill();
        }
        ctx.restore();
    }

    function pill(text, x, align) {
        ctx.font = '700 18px Nunito, sans-serif';
        const w = ctx.measureText(text).width + 24;
        const left = align === 'right' ? x - w : x;
        ctx.fillStyle = 'rgba(10,16,35,0.55)';
        ctx.beginPath();
        ctx.roundRect(left, 10, w, 30, 15);
        ctx.fill();
        ctx.fillStyle = '#fff';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(text, left + w / 2, 26);
    }

    function draw(dt) {
        clock += dt;
        ctx.drawImage(backdrop, 0, 0, W, H);

        ctx.fillStyle = 'rgba(255,255,255,0.8)';
        flakes.forEach(f => {
            if (!reduceMotion) {
                f.y += f.v * dt;
                f.x += Math.sin(clock + f.v) * 0.2;
                if (f.y > H) { f.y = -4; f.x = Math.random() * W; }
            }
            ctx.beginPath();
            ctx.arc(f.x, f.y, f.r, 0, TAU);
            ctx.fill();
        });

        state.items.forEach(it => drawItem(it.kind, it.x, it.y, it.kind === 'coal' ? it.rot : Math.sin(it.rot) * 0.5));
        drawBoot(state.boot);

        state.sparks.forEach(p => {
            ctx.globalAlpha = Math.min(1, p.life * 2);
            ctx.fillStyle = p.bad ? '#6d7280' : '#ffe08a';
            ctx.beginPath();
            ctx.arc(p.x, p.y, p.bad ? 3.5 : 2.2, 0, TAU);
            ctx.fill();
        });
        ctx.font = '700 24px Fraunces, Georgia, serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        state.pops.forEach(p => {
            ctx.globalAlpha = Math.max(0, p.life / 0.9);
            ctx.lineWidth = 4;
            ctx.strokeStyle = 'rgba(10,16,35,0.6)';
            ctx.strokeText(p.text, p.x, p.y);
            ctx.fillStyle = p.bad ? '#ff9a8a' : '#ffe08a';
            ctx.fillText(p.text, p.x, p.y);
        });
        ctx.globalAlpha = 1;

        pill(`${t.score}: ${state.score}`, 12, 'left');
        pill(`⏱ ${Math.ceil(Math.max(0, state.time))}`, W - 12, 'right');
    }

    function loop() {
        const now = performance.now();
        const dt = Math.max(0, Math.min(0.05, (now - last) / 1000));
        last = now;
        if (state.running) update(dt);
        draw(dt);
        if (state.running) frame = requestAnimationFrame(loop);
    }

    function finish() {
        state.running = false;
        const isBest = state.score > best;
        best = Math.max(best, state.score);
        onEnd?.(state.score);
        overlay.innerHTML = `
            <h3>${t.result(state.score)}</h3>
            <p>${isBest && state.score > 0 ? t.newBest : t.best(best)}</p>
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

    const toX = e => (e.offsetX / canvas.clientWidth) * W;
    const onPointer = e => { if (state?.running) state.target = toX(e); };
    const onKey = down => e => {
        if (!state?.running) return;
        if (e.key === 'ArrowLeft') keys.left = down;
        else if (e.key === 'ArrowRight') keys.right = down;
        else return;
        e.preventDefault();
    };
    const onKeyDown = onKey(true);
    const onKeyUp = onKey(false);

    canvas.addEventListener('pointermove', onPointer);
    canvas.addEventListener('pointerdown', onPointer);
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    overlay.querySelector('button').addEventListener('click', play);

    reset();
    state.running = false;
    draw(0);
    overlay.querySelector('button').focus();

    return {
        stop() {
            cancelAnimationFrame(frame);
            window.removeEventListener('keydown', onKeyDown);
            window.removeEventListener('keyup', onKeyUp);
        },
    };
}
