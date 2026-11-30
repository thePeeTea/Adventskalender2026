// Mini-Spiel Tag 6 (Nikolaus): Stiefel füllen. Leckereien fangen, der Kohle ausweichen.
const TEXT = {
    de: {
        title: 'Stiefel füllen',
        how: 'Fang die Leckereien mit dem Stiefel – aber weich der Kohle aus!',
        control: 'Steuern mit Maus, Finger oder Pfeiltasten.',
        start: "Los geht's",
        again: 'Nochmal spielen',
        score: 'Punkte',
        result: n => `${n} Punkte im Stiefel!`,
        best: n => `Deine Bestleistung: ${n}`,
        newBest: 'Neue Bestleistung!',
    },
    en: {
        title: 'Fill the boot',
        how: 'Catch the treats with the boot – but dodge the coal!',
        control: 'Use your mouse, finger or arrow keys.',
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
const BOOT_TOP = H - 125;
const TREATS = [
    { emoji: '🍊', points: 1 }, { emoji: '🍫', points: 1 }, { emoji: '🍬', points: 1 },
    { emoji: '🥜', points: 1 }, { emoji: '🍪', points: 2 }, { emoji: '⭐', points: 3 },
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

    const flakes = Array.from({ length: 40 }, () => ({ x: Math.random() * W, y: Math.random() * H, r: Math.random() * 1.8 + 0.6, v: Math.random() * 20 + 15 }));
    let state = null;
    let frame = 0;
    let last = 0;
    const keys = { left: false, right: false };

    function reset() {
        state = { boot: W / 2 - 20, target: W / 2 - 20, items: [], pops: [], score: 0, time: DURATION, spawn: 0.4, shake: 0, running: true };
    }

    function spawn(progress) {
        const coal = Math.random() < 0.22 + 0.15 * progress;
        const treat = TREATS[Math.random() < 0.08 ? 5 : Math.random() < 0.2 ? 4 : Math.floor(Math.random() * 4)];
        state.items.push({
            x: 30 + Math.random() * (W - 60),
            y: -20,
            speed: 140 + 170 * progress + Math.random() * 60,
            coal,
            ...(coal ? {} : treat),
        });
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

        if (keys.left || keys.right) s.target += (keys.right - keys.left) * 420 * dt;
        s.target = Math.min(W - 80, Math.max(40, s.target));
        s.boot += (s.target - s.boot) * Math.min(1, dt * 14);
        s.shake = Math.max(0, s.shake - dt);

        for (let i = s.items.length - 1; i >= 0; i--) {
            const it = s.items[i];
            it.y += it.speed * dt;
            const caught = it.y >= BOOT_TOP && it.y <= BOOT_TOP + 24 && Math.abs(it.x - s.boot) < 42;
            if (caught) {
                const delta = it.coal ? -3 : it.points;
                s.score = Math.max(0, s.score + delta);
                if (it.coal) s.shake = 0.35;
                s.pops.push({ x: it.x, y: BOOT_TOP - 10, text: delta > 0 ? `+${delta}` : `${delta}`, bad: it.coal, life: 0.8 });
                s.items.splice(i, 1);
            } else if (it.y > H + 30) {
                s.items.splice(i, 1);
            }
        }
        s.pops.forEach(p => { p.y -= 40 * dt; p.life -= dt; });
        s.pops = s.pops.filter(p => p.life > 0);
    }

    function drawCoal(x, y) {
        ctx.fillStyle = '#2b2b30';
        ctx.beginPath();
        ctx.moveTo(x - 14, y + 4);
        ctx.lineTo(x - 8, y - 11);
        ctx.lineTo(x + 7, y - 13);
        ctx.lineTo(x + 15, y - 1);
        ctx.lineTo(x + 9, y + 12);
        ctx.lineTo(x - 7, y + 12);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = 'rgba(255,255,255,0.18)';
        ctx.beginPath();
        ctx.moveTo(x - 6, y - 8);
        ctx.lineTo(x + 5, y - 10);
        ctx.lineTo(x + 1, y - 3);
        ctx.closePath();
        ctx.fill();
    }

    function drawBoot(cx) {
        const top = BOOT_TOP;
        ctx.save();
        if (state.shake > 0) ctx.translate(Math.sin(state.shake * 60) * 4, 0);
        ctx.fillStyle = '#b5302a';
        ctx.strokeStyle = '#5e1712';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(cx - 32, top + 12);
        ctx.lineTo(cx + 32, top + 12);
        ctx.lineTo(cx + 32, top + 72);
        ctx.quadraticCurveTo(cx + 74, top + 72, cx + 76, top + 98);
        ctx.lineTo(cx + 76, top + 106);
        ctx.lineTo(cx - 32, top + 106);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = '#3a2418';
        ctx.fillRect(cx - 34, top + 104, 112, 9);
        ctx.fillStyle = '#fdfaf3';
        ctx.beginPath();
        ctx.roundRect(cx - 40, top, 80, 22, 11);
        ctx.fill();
        ctx.fillStyle = '#e3b04b';
        ctx.beginPath();
        ctx.arc(cx + 20, top + 60, 5, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
    }

    function draw(dt) {
        const sky = ctx.createLinearGradient(0, 0, 0, H);
        sky.addColorStop(0, '#16224a');
        sky.addColorStop(1, '#3d4f86');
        ctx.fillStyle = sky;
        ctx.fillRect(0, 0, W, H);

        ctx.fillStyle = 'rgba(255,255,255,0.75)';
        flakes.forEach(f => {
            if (!reduceMotion) {
                f.y += f.v * dt;
                if (f.y > H) { f.y = -4; f.x = Math.random() * W; }
            }
            ctx.beginPath();
            ctx.arc(f.x, f.y, f.r, 0, Math.PI * 2);
            ctx.fill();
        });

        ctx.fillStyle = '#e8eef7';
        ctx.fillRect(0, H - 14, W, 14);

        ctx.font = '34px "Apple Color Emoji", "Segoe UI Emoji", "Noto Color Emoji", sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        state.items.forEach(it => (it.coal ? drawCoal(it.x, it.y) : ctx.fillText(it.emoji, it.x, it.y)));

        drawBoot(state.boot);

        ctx.font = 'bold 22px Nunito, sans-serif';
        state.pops.forEach(p => {
            ctx.globalAlpha = Math.max(0, p.life / 0.8);
            ctx.fillStyle = p.bad ? '#ff8a7a' : '#ffe08a';
            ctx.fillText(p.text, p.x, p.y);
        });
        ctx.globalAlpha = 1;

        ctx.font = 'bold 20px Nunito, sans-serif';
        ctx.fillStyle = '#fff';
        ctx.textAlign = 'left';
        ctx.fillText(`${t.score}: ${state.score}`, 16, 24);
        ctx.textAlign = 'right';
        ctx.fillText(`⏱ ${Math.ceil(Math.max(0, state.time))}`, W - 16, 24);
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

    const toX = e => (e.offsetX / canvas.clientWidth) * W - 20;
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
