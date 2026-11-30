// Mini-Spiel Tag 24 (Heiligabend): 3×3-Schiebepuzzle aus dem Bild des Tages, ohne Zeitdruck.
// Ist es gelöst, erscheint die Weihnachtsbotschaft. Wenige Züge sind besser.
export const lowerIsBetter = true;

const TEXT = {
    de: {
        intro: 'Schieb die Teile zurück an ihren Platz. Ganz ohne Zeitdruck.',
        moves: 'Züge',
        peek: 'Vorschau',
        shuffle: 'Neu mischen',
        tile: n => `Teil ${n}`,
        title: 'Frohe Weihnachten!',
        message: 'Danke für das schöne Jahr miteinander. Genieß die Feiertage mit den Menschen, die dir wichtig sind, und komm gut ins neue Jahr!',
        result: n => `Gelöst in ${n} Zügen`,
        best: n => `Deine Bestleistung: ${n} Züge`,
        newBest: 'Neue Bestleistung!',
    },
    en: {
        intro: 'Slide the pieces back into place. No rush at all.',
        moves: 'Moves',
        peek: 'Preview',
        shuffle: 'Shuffle',
        tile: n => `Piece ${n}`,
        title: 'Merry Christmas!',
        message: 'Thank you for a wonderful year together. Enjoy the holidays with the people who matter most to you, and have a great start to the new year!',
        result: n => `Solved in ${n} moves`,
        best: n => `Your best: ${n} moves`,
        newBest: 'New personal best!',
    },
};

const SIZE = 3;
const CELLS = SIZE * SIZE;
const EMPTY = CELLS - 1;
const IMAGE = 'images/day24.webp';

const neighbours = cell => {
    const r = Math.floor(cell / SIZE);
    const c = cell % SIZE;
    return [[r - 1, c], [r + 1, c], [r, c - 1], [r, c + 1]]
        .filter(([y, x]) => y >= 0 && y < SIZE && x >= 0 && x < SIZE)
        .map(([y, x]) => y * SIZE + x);
};

export function start(container, { lang, best = 0, onEnd }) {
    const t = TEXT[lang] || TEXT.de;
    // pos[tile] = Zelle, in der das Teil gerade liegt; Teil EMPTY ist die Lücke
    let pos;
    let moves = 0;
    let solved = false;
    let finishTimer = 0;

    container.innerHTML = `
        <div class="puzzle">
            <p class="mem-intro">${t.intro}</p>
            <div class="puzzle-hud">
                <span class="puzzle-moves"></span>
                <span class="puzzle-tools">
                    <button type="button" class="puzzle-tool puzzle-peek">${t.peek}</button>
                    <button type="button" class="puzzle-tool puzzle-shuffle">${t.shuffle}</button>
                </span>
            </div>
            <div class="puzzle-frame">
                <div class="puzzle-board">
                    <div class="puzzle-preview"></div>
                    <div class="puzzle-sparks" aria-hidden="true"></div>
                </div>
            </div>
            <div class="puzzle-message" hidden></div>
        </div>`;
    const root = container.querySelector('.puzzle');
    const board = root.querySelector('.puzzle-board');
    const preview = root.querySelector('.puzzle-preview');
    const movesEl = root.querySelector('.puzzle-moves');
    const message = root.querySelector('.puzzle-message');
    const peekBtn = root.querySelector('.puzzle-peek');
    preview.style.backgroundImage = `url(${IMAGE})`;

    const tiles = Array.from({ length: CELLS }, (_, i) => {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'puzzle-tile' + (i === EMPTY ? ' puzzle-last' : '');
        btn.setAttribute('aria-label', t.tile(i + 1));
        const face = document.createElement('span');
        face.className = 'puzzle-face';
        face.style.backgroundImage = `url(${IMAGE})`;
        face.style.backgroundPosition = `${(i % SIZE) * 50}% ${Math.floor(i / SIZE) * 50}%`;
        btn.appendChild(face);
        btn.addEventListener('click', () => move(i));
        board.insertBefore(btn, preview);
        return btn;
    });

    function render() {
        tiles.forEach((tile, i) => {
            const cell = pos[i];
            tile.style.transform = `translate(${(cell % SIZE) * 100}%, ${Math.floor(cell / SIZE) * 100}%)`;
            tile.disabled = solved || i === EMPTY || !neighbours(pos[EMPTY]).includes(cell);
        });
        movesEl.textContent = `${t.moves}: ${moves}`;
    }

    function shuffle() {
        clearTimeout(finishTimer);
        pos = [...Array(CELLS).keys()];
        let prev = -1;
        // vom gelösten Zustand aus zufällig ziehen: so bleibt das Puzzle immer lösbar
        for (let n = 0; n < 90 || pos.every((p, i) => p === i); n++) {
            const options = neighbours(pos[EMPTY]).filter(c => c !== prev);
            const cell = options[Math.floor(Math.random() * options.length)];
            const tile = pos.indexOf(cell);
            prev = pos[EMPTY];
            [pos[tile], pos[EMPTY]] = [pos[EMPTY], cell];
        }
        moves = 0;
        solved = false;
        root.classList.remove('solved');
        message.hidden = true;
        render();
    }

    function move(tile) {
        if (solved || tile === EMPTY || !neighbours(pos[EMPTY]).includes(pos[tile])) return;
        [pos[tile], pos[EMPTY]] = [pos[EMPTY], pos[tile]];
        moves++;
        render();
        if (pos.every((p, i) => p === i)) finish();
    }

    function finish() {
        solved = true;
        render();
        const isBest = !best || moves < best;
        best = isBest ? moves : best;
        onEnd?.(moves);

        const sparks = root.querySelector('.puzzle-sparks');
        sparks.replaceChildren(...Array.from({ length: 28 }, (_, i) => {
            const s = document.createElement('span');
            s.style.left = `${5 + Math.random() * 90}%`;
            s.style.top = `${30 + Math.random() * 65}%`;
            s.style.animationDelay = `${(i % 14) * 0.12}s`;
            return s;
        }));
        root.classList.add('solved');

        finishTimer = setTimeout(() => {
            message.innerHTML = `
                <h3>${t.title}</h3>
                <p>${t.message}</p>
                <p class="puzzle-result">${t.result(moves)} · ${isBest ? t.newBest : t.best(best)}</p>`;
            message.hidden = false;
            message.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
        }, 900);
    }

    // Pfeiltasten schieben das passende Teil in die Lücke
    const onKey = e => {
        const dir = { ArrowUp: SIZE, ArrowDown: -SIZE, ArrowLeft: 1, ArrowRight: -1 }[e.key];
        if (dir === undefined || solved) return;
        const from = pos[EMPTY] + dir;
        const sameRow = Math.abs(dir) === SIZE || Math.floor(from / SIZE) === Math.floor(pos[EMPTY] / SIZE);
        if (from < 0 || from >= CELLS || !sameRow) return;
        e.preventDefault();
        move(pos.indexOf(from));
    };
    window.addEventListener('keydown', onKey);

    const peek = on => root.classList.toggle('peeking', on);
    peekBtn.addEventListener('pointerdown', () => peek(true));
    ['pointerup', 'pointerleave', 'pointercancel'].forEach(ev => peekBtn.addEventListener(ev, () => peek(false)));
    peekBtn.addEventListener('keydown', e => { if (e.key === ' ' || e.key === 'Enter') peek(true); });
    peekBtn.addEventListener('keyup', () => peek(false));
    root.querySelector('.puzzle-shuffle').addEventListener('click', shuffle);

    shuffle();
    tiles.find(tile => !tile.disabled)?.focus();

    return {
        stop() {
            clearTimeout(finishTimer);
            window.removeEventListener('keydown', onKey);
        },
    };
}
