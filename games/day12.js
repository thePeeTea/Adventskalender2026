// Mini-Spiel Tag 12 (Halbzeit): Weihnachts-Memory mit 12 Paaren.
// Wenige Züge sind besser, deshalb gilt für die Bestleistung: kleiner ist besser.
export const lowerIsBetter = true;

const TEXT = {
    de: {
        intro: 'Finde alle 12 Paare mit möglichst wenigen Zügen.',
        moves: 'Züge',
        card: 'Karte',
        done: 'Alle Paare gefunden!',
        result: (m, s) => `${m} Züge in ${s} Sekunden`,
        best: n => `Deine Bestleistung: ${n} Züge`,
        newBest: 'Neue Bestleistung!',
        again: 'Nochmal spielen',
        names: ['Tannenbaum', 'Stern', 'Schneemann', 'Geschenk', 'Kerze', 'Handschuh', 'Lebkuchenherz', 'Zuckerstange', 'Christbaumkugel', 'Schneeflocke', 'Kakaotasse', 'Häuschen'],
    },
    en: {
        intro: 'Find all 12 pairs in as few moves as possible.',
        moves: 'Moves',
        card: 'Card',
        done: 'All pairs found!',
        result: (m, s) => `${m} moves in ${s} seconds`,
        best: n => `Your best: ${n} moves`,
        newBest: 'New personal best!',
        again: 'Play again',
        names: ['Christmas tree', 'Star', 'Snowman', 'Present', 'Candle', 'Mitten', 'Gingerbread heart', 'Candy cane', 'Bauble', 'Snowflake', 'Cocoa mug', 'Little house'],
    },
};

// Gemalte Motive in images/memory/<id>.webp; die gezeichneten SVGs bleiben als Ersatz, falls ein Bild fehlt.
const IDS = ['tree', 'star', 'snowman', 'gift', 'candle', 'mitten', 'heart', 'candycane', 'bauble', 'snowflake', 'cocoa', 'house'];

const LINE = 'stroke="#3a2a2a" stroke-width="2" stroke-linejoin="round" stroke-linecap="round"';

// 12 Motive, je viewBox 0 0 64 64
const SYMBOLS = [
    `<g ${LINE}><path d="M32 8L15 34h8L11 50h42L41 34h8Z" fill="#2f6b4f"/><rect x="28" y="50" width="8" height="8" fill="#6b4430"/></g>
     <circle cx="25" cy="40" r="2.6" fill="#d8453a"/><circle cx="38" cy="30" r="2.6" fill="#e3b04b"/><circle cx="37" cy="45" r="2.6" fill="#d8453a"/><circle cx="29" cy="26" r="2.2" fill="#fff6dc"/>`,
    `<g ${LINE}><path d="M32 6l7.6 16.2 17.7 2.2-13 12.2 3.4 17.6L32 45.5l-15.7 8.7 3.4-17.6-13-12.2 17.7-2.2Z" fill="#f2c14e"/></g><path d="M27 22l5-9 3 7" fill="none" stroke="#fff6c8" stroke-width="2.4" stroke-linecap="round"/>`,
    `<g ${LINE}><circle cx="32" cy="44" r="14" fill="#fbfdff"/><circle cx="32" cy="23" r="10" fill="#fbfdff"/><path d="M22 14h20l-3-9H25Z" fill="#2b2d3a"/><path d="M19 14h26" /></g>
     <path d="M23 31h18v4H23z" fill="#d8453a"/><circle cx="28.5" cy="21" r="1.6" fill="#2b2b2b"/><circle cx="35.5" cy="21" r="1.6" fill="#2b2b2b"/><path d="M32 24l8 2-8 1.5Z" fill="#ef8a2e"/><circle cx="32" cy="42" r="1.6" fill="#2b2b2b"/><circle cx="32" cy="49" r="1.6" fill="#2b2b2b"/>`,
    `<g ${LINE}><rect x="12" y="28" width="40" height="28" rx="2" fill="#d8453a"/><rect x="9" y="20" width="46" height="10" rx="2" fill="#e65a4c"/><path d="M28 20h8v36h-8Z" fill="#f2c14e"/><path d="M32 20c-6-10-16-7-10 0ZM32 20c6-10 16-7 10 0Z" fill="#f2c14e"/></g>`,
    `<g ${LINE}><rect x="24" y="22" width="16" height="32" rx="2" fill="#d8453a"/><path d="M32 22v-5"/><path d="M32 6c5 6 5 10 0 12-5-2-5-6 0-12Z" fill="#ffc14d"/><path d="M14 56c6-6 30-6 36 0Z" fill="#2f6b4f"/></g>
     <circle cx="27" cy="54" r="2.6" fill="#d8453a"/><circle cx="33" cy="55" r="2.6" fill="#d8453a"/><rect x="27" y="26" width="3" height="20" rx="1.5" fill="rgba(255,255,255,0.3)"/>`,
    `<g ${LINE}><path d="M20 38V20a11 11 0 0 1 22 0v8l6-5a5 5 0 0 1 6 8l-12 12v3H20Z" fill="#3f6fb0"/><rect x="18" y="44" width="26" height="12" rx="3" fill="#fbfdff"/></g>
     <path d="M25 22l4 4 4-4 4 4M25 31l4 4 4-4 4 4" fill="none" stroke="#fbfdff" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>`,
    `<g ${LINE}><path d="M32 54C8 38 12 12 32 22 52 12 56 38 32 54Z" fill="#b0692f"/></g>
     <path d="M32 47C15 35 18 18 32 27 46 18 49 35 32 47Z" fill="none" stroke="#fffaf0" stroke-width="2.2" stroke-dasharray="3 3"/><circle cx="32" cy="35" r="3.2" fill="#d8453a"/>`,
    `<path d="M24 58V20a8 8 0 0 1 16 0v4" fill="none" stroke="#3a2a2a" stroke-width="12" stroke-linecap="round"/>
     <path d="M24 58V20a8 8 0 0 1 16 0v4" fill="none" stroke="#fbfdff" stroke-width="8" stroke-linecap="round"/>
     <path d="M24 58V20a8 8 0 0 1 16 0v4" fill="none" stroke="#d8453a" stroke-width="8" stroke-dasharray="5 5"/>`,
    `<g ${LINE}><rect x="27" y="8" width="10" height="8" rx="1.5" fill="#e3b04b"/><circle cx="32" cy="36" r="20" fill="#d8453a"/></g>
     <path d="M14 34c10 6 26 6 36 0" fill="none" stroke="#f2c14e" stroke-width="3"/><circle cx="25" cy="28" r="4.5" fill="rgba(255,255,255,0.45)"/>`,
    `<g fill="none" stroke="#3f8fd0" stroke-width="3.4" stroke-linecap="round"><path d="M32 6v52M9.5 19l45 26M9.5 45l45-26"/>
     <path d="M26 10l6 6 6-6M26 54l6-6 6 6M10 27l8-2-2-8M54 37l-8 2 2 8M10 37l8 2-2 8M54 27l-8-2 2-8"/></g>`,
    `<g ${LINE}><path d="M14 26h30v22a8 8 0 0 1-8 8H22a8 8 0 0 1-8-8Z" fill="#c8453a"/><path d="M44 30h4a7 7 0 0 1 0 14h-4" fill="none"/><ellipse cx="29" cy="26" rx="15" ry="3.5" fill="#7a4524"/></g>
     <circle cx="24" cy="25" r="3" fill="#fffaf0"/><circle cx="31" cy="24" r="3" fill="#fffaf0"/><path d="M22 18c-3-4 3-6 0-10M32 18c-3-4 3-6 0-10" fill="none" stroke="#9aa6bd" stroke-width="2" stroke-linecap="round"/>`,
    `<g ${LINE}><rect x="14" y="30" width="36" height="26" fill="#e9c98f"/><path d="M8 32L32 10l24 22Z" fill="#8e3b34"/><rect x="27" y="40" width="10" height="16" fill="#6b4430"/></g>
     <rect x="18" y="36" width="7" height="7" fill="#ffcf6b" stroke="#3a2a2a" stroke-width="1.6"/><rect x="40" y="36" width="7" height="7" fill="#ffcf6b" stroke="#3a2a2a" stroke-width="1.6"/>
     <path d="M10 31L32 11l22 20" fill="none" stroke="#fbfdff" stroke-width="4.5" stroke-linecap="round" stroke-linejoin="round"/>`,
];

function shuffled() {
    const deck = [...SYMBOLS.keys(), ...SYMBOLS.keys()];
    for (let i = deck.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [deck[i], deck[j]] = [deck[j], deck[i]];
    }
    return deck;
}

export function start(container, { lang, best = 0, onEnd }) {
    const t = TEXT[lang] || TEXT.de;
    let deck;
    let open = [];
    let found = 0;
    let moves = 0;
    let seconds = 0;
    let timer = 0;
    let flipBack = 0;

    container.innerHTML = `
        <div class="memory">
            <p class="mem-intro">${t.intro}</p>
            <div class="mem-hud"><span class="mem-moves"></span><span class="mem-time"></span></div>
            <div class="mem-board"><div class="mem-grid"></div></div>
            <div class="game-overlay" hidden></div>
        </div>`;
    const grid = container.querySelector('.mem-grid');
    const overlay = container.querySelector('.game-overlay');
    const movesEl = container.querySelector('.mem-moves');
    const timeEl = container.querySelector('.mem-time');

    function hud() {
        movesEl.textContent = `${t.moves}: ${moves}`;
        timeEl.textContent = `⏱ ${seconds}`;
    }

    function deal() {
        clearInterval(timer);
        clearTimeout(flipBack);
        deck = shuffled();
        open = [];
        found = 0;
        moves = 0;
        seconds = 0;
        timer = 0;
        hud();
        overlay.hidden = true;
        grid.innerHTML = deck.map((sym, i) => `
            <button type="button" class="mem-card" data-i="${i}" aria-label="${t.card} ${i + 1}">
                <span class="mem-inner">
                    <span class="mem-back"></span>
                    <span class="mem-front"><svg viewBox="0 0 64 64" aria-hidden="true">${SYMBOLS[sym]}</svg><img src="images/memory/${IDS[sym]}.webp" alt=""></span>
                </span>
            </button>`).join('');
        grid.querySelectorAll('img').forEach(img => img.addEventListener('error', () => img.remove(), { once: true }));
    }

    function flip(btn) {
        const i = Number(btn.dataset.i);
        if (open.length === 2 || btn.classList.contains('flipped') || btn.classList.contains('matched')) return;
        if (!timer) timer = setInterval(() => { seconds++; hud(); }, 1000);

        btn.classList.add('flipped');
        btn.setAttribute('aria-label', t.names[deck[i]]);
        open.push(btn);
        if (open.length < 2) return;

        moves++;
        hud();
        const [a, b] = open;
        if (deck[a.dataset.i] === deck[b.dataset.i]) {
            a.classList.add('matched');
            b.classList.add('matched');
            open = [];
            found++;
            if (found === SYMBOLS.length) finish();
        } else {
            flipBack = setTimeout(() => {
                [a, b].forEach(card => {
                    card.classList.remove('flipped');
                    card.setAttribute('aria-label', `${t.card} ${Number(card.dataset.i) + 1}`);
                });
                open = [];
            }, 850);
        }
    }

    function finish() {
        clearInterval(timer);
        const isBest = !best || moves < best;
        best = isBest ? moves : best;
        onEnd?.(moves);
        overlay.innerHTML = `
            <h3>${t.done}</h3>
            <p>${t.result(moves, seconds)}</p>
            <p>${isBest ? t.newBest : t.best(best)}</p>
            <button type="button" class="game-btn">${t.again}</button>`;
        setTimeout(() => {
            overlay.hidden = false;
            overlay.querySelector('button').addEventListener('click', deal);
            overlay.querySelector('button').focus();
        }, 600);
    }

    grid.addEventListener('click', e => {
        const btn = e.target.closest('.mem-card');
        if (btn) flip(btn);
    });

    deal();
    grid.querySelector('.mem-card').focus();

    return {
        stop() {
            clearInterval(timer);
            clearTimeout(flipBack);
        },
    };
}
