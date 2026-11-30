(() => {
    const YEAR = 2026;
    const DAY_MS = 864e5;
    const KEY_OPENED = 'advent2026_opened';
    const KEY_LANG = 'advent2026_lang';

    const UI = {
        de: {
            title: 'Adventskalender',
            subtitle: 'Das Winterdorf leuchtet auf',
            day: 'Tag',
            door: 'Türchen',
            locked: 'noch verschlossen',
            close: 'Schließen',
            gameSoon: 'Spiel kommt bald',
            imageSoon: 'Bild folgt',
            test: 'Testmodus',
            allOpen: 'alle offen',
            countdown: n => n > 1 ? `Noch ${n} Tage bis Heiligabend`
                : n === 1 ? 'Morgen ist Heiligabend'
                : n === 0 ? 'Heute ist Heiligabend' : 'Frohe Weihnachten!',
        },
        en: {
            title: 'Advent Calendar',
            subtitle: 'The winter village lights up',
            day: 'Day',
            door: 'Door',
            locked: 'still locked',
            close: 'Close',
            gameSoon: 'Game coming soon',
            imageSoon: 'Picture coming soon',
            test: 'Test mode',
            allOpen: 'all unlocked',
            countdown: n => n > 1 ? `${n} days until Christmas Eve`
                : n === 1 ? 'Christmas Eve is tomorrow'
                : n === 0 ? "It's Christmas Eve" : 'Merry Christmas!',
        },
    };

    // Himmel je Tag: dazwischen wird interpoliert.
    const SKY_STOPS = [
        { day: 1, top: '#9cc7e8', bottom: '#fbe7d3', hillFar: '#c9d9ea', hillNear: '#e8f0f8', sun: '#fff3cf', sunX: 18, sunY: 42, dark: 0 },
        { day: 8, top: '#5ea6de', bottom: '#d9edfb', hillFar: '#b8cde3', hillNear: '#e4eef8', sun: '#fffbea', sunX: 50, sunY: 14, dark: 0.05 },
        { day: 15, top: '#6d82c2', bottom: '#ffc07a', hillFar: '#a5a6c6', hillNear: '#e9d9d6', sun: '#ffb25e', sunX: 78, sunY: 40, dark: 0.28 },
        { day: 19, top: '#1e2f5e', bottom: '#5f6fa6', hillFar: '#3c4a78', hillNear: '#7d88b0', sun: '#ff8f5a', sunX: 88, sunY: 70, dark: 0.65 },
        { day: 21, top: '#0b1430', bottom: '#243565', hillFar: '#1d2a50', hillNear: '#4a5684', sun: '#ff8f5a', sunX: 90, sunY: 115, dark: 0.9 },
        { day: 24, top: '#050b20', bottom: '#1b2a55', hillFar: '#16213f', hillNear: '#3e4a76', sun: '#ff8f5a', sunX: 90, sunY: 115, dark: 1 },
    ];

    const $ = sel => document.querySelector(sel);
    const village = $('#village');
    const modal = $('#modal');
    const modalTitle = $('#modal-title');
    const modalFigure = $('#modal-figure');
    const modalText = $('#modal-text');
    const gameBtn = $('#game-btn');
    const langBtn = $('#lang-toggle');
    const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;

    // localStorage kann im SharePoint-iFrame (Drittanbieter-Kontext) gesperrt sein.
    const store = (() => {
        const mem = {};
        return {
            get(key) {
                try { return localStorage.getItem(key) ?? mem[key] ?? null; } catch { return mem[key] ?? null; }
            },
            set(key, value) {
                mem[key] = value;
                try { localStorage.setItem(key, value); } catch { /* nur im Speicher */ }
            },
            clear(prefix) {
                Object.keys(mem).forEach(k => delete mem[k]);
                try {
                    Object.keys(localStorage).filter(k => k.startsWith(prefix)).forEach(k => localStorage.removeItem(k));
                } catch { /* nichts zu löschen */ }
            },
        };
    })();

    // Testmodus: ?preview=1, ?date=2026-12-05, ?reset=1
    const params = new URLSearchParams(location.search);
    if (params.has('reset')) store.clear('advent2026_');
    const preview = params.get('preview') === '1';

    function parseDate(str) {
        const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(str || '');
        return m ? new Date(+m[1], m[2] - 1, +m[3]) : null;
    }

    const simulated = parseDate(params.get('date'));
    const now = new Date();
    const today = simulated || new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const dec = day => new Date(YEAR, 11, day);
    const isUnlocked = day => preview || today >= dec(day);
    const dayOfDecember = Math.round((today - dec(1)) / DAY_MS) + 1;
    const todayDoor = dayOfDecember >= 1 && dayOfDecember <= 24 ? dayOfDecember : null;
    const skyDay = Math.min(24, Math.max(1, dayOfDecember));

    let opened = new Set();
    try {
        opened = new Set(JSON.parse(store.get(KEY_OPENED) || '[]').filter(Number.isInteger));
    } catch { /* kaputter Eintrag: neu anfangen */ }

    let lang = store.get(KEY_LANG) || ((navigator.language || '').startsWith('de') ? 'de' : 'en');
    let currentDay = null;
    let finaleShown = opened.size === 24;
    const doors = new Map();

    // --- Himmel ---------------------------------------------------------

    const hexToRgb = hex => [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16));
    const mix = (a, b, t) => `rgb(${hexToRgb(a).map((v, i) => Math.round(v + (hexToRgb(b)[i] - v) * t)).join(',')})`;
    const lerp = (a, b, t) => a + (b - a) * t;
    const clamp01 = v => Math.min(1, Math.max(0, v));

    function applySky(day) {
        const i = Math.max(0, SKY_STOPS.findIndex(s => s.day >= day) - 1);
        const a = SKY_STOPS[i];
        const b = SKY_STOPS[Math.min(i + 1, SKY_STOPS.length - 1)];
        const t = b.day === a.day ? 0 : clamp01((day - a.day) / (b.day - a.day));
        const dark = lerp(a.dark, b.dark, t);
        const vars = {
            '--sky-top': mix(a.top, b.top, t),
            '--sky-bottom': mix(a.bottom, b.bottom, t),
            '--hill-far': mix(a.hillFar, b.hillFar, t),
            '--hill-near': mix(a.hillNear, b.hillNear, t),
            '--sun-color': mix(a.sun, b.sun, t),
            '--sun-x': `${lerp(a.sunX, b.sunX, t)}%`,
            '--sun-y': `${lerp(a.sunY, b.sunY, t)}%`,
            '--sun-op': clamp01(1 - dark * 1.3).toFixed(2),
            '--stars-op': clamp01((dark - 0.45) / 0.4).toFixed(2),
            '--moon-op': clamp01((dark - 0.75) / 0.15).toFixed(2),
            '--star24-op': day >= 24 ? 1 : 0,
            '--dark': dark.toFixed(2),
        };
        Object.entries(vars).forEach(([k, v]) => document.documentElement.style.setProperty(k, v));
    }

    function createStars() {
        const box = $('.stars');
        for (let i = 0; i < 70; i++) {
            const s = document.createElement('span');
            const size = Math.random() < 0.15 ? 3 : Math.random() < 0.5 ? 2 : 1.5;
            s.style.cssText = `left:${Math.random() * 100}%;top:${Math.random() * 65}%;width:${size}px;height:${size}px;animation-delay:${(Math.random() * 4).toFixed(1)}s`;
            box.appendChild(s);
        }
    }

    // --- Schnee -------------------------------------------------------

    const snow = (() => {
        const canvas = $('.snow-canvas');
        const ctx = canvas.getContext('2d');
        let flakes = [];
        let width = 0;
        let height = 0;
        let burstUntil = 0;

        const makeFlake = (anywhere = true) => ({
            x: Math.random() * width,
            y: anywhere ? Math.random() * height : -5,
            r: Math.random() * 2.2 + 0.8,
            speed: Math.random() * 0.6 + 0.35,
            drift: Math.random() * 0.6 - 0.3,
            phase: Math.random() * Math.PI * 2,
        });

        function resize() {
            const dpr = window.devicePixelRatio || 1;
            width = window.innerWidth;
            height = window.innerHeight;
            canvas.width = width * dpr;
            canvas.height = height * dpr;
            ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
            const count = Math.min(140, Math.round((width * height) / 12000));
            flakes = Array.from({ length: count }, () => makeFlake());
            if (reduceMotion) draw();
        }

        function draw() {
            ctx.clearRect(0, 0, width, height);
            ctx.fillStyle = 'rgba(255,255,255,0.85)';
            for (const f of flakes) {
                ctx.beginPath();
                ctx.arc(f.x, f.y, f.r, 0, Math.PI * 2);
                ctx.fill();
            }
        }

        function tick(time) {
            const bursting = time < burstUntil;
            const target = Math.round(Math.min(140, (width * height) / 12000) * (bursting ? 3 : 1));
            if (flakes.length < target) flakes.push(makeFlake(false), makeFlake(false));
            for (let i = flakes.length - 1; i >= 0; i--) {
                const f = flakes[i];
                f.y += f.speed * (bursting ? 1.6 : 1);
                f.x += f.drift + Math.sin(time / 1500 + f.phase) * 0.3;
                if (f.y > height + 5) {
                    if (flakes.length > target) flakes.splice(i, 1);
                    else Object.assign(f, makeFlake(false));
                }
            }
            draw();
            requestAnimationFrame(tick);
        }

        window.addEventListener('resize', resize);
        resize();
        if (!reduceMotion) requestAnimationFrame(tick);

        return { burst: ms => { burstUntil = performance.now() + ms; } };
    })();

    // --- Dorf ---------------------------------------------------------

    function renderVillage() {
        const streets = {};
        ['back', 'front'].forEach(row => {
            streets[row] = document.createElement('div');
            streets[row].className = `street street-${row}`;
            village.appendChild(streets[row]);
        });
        HOUSES.forEach(house => {
            const el = document.createElement('div');
            el.className = `house house-${house.id}`;
            el.style.setProperty('--w', house.w);
            el.style.setProperty('--h', house.h);
            el.style.setProperty('--leaf', house.leaf);
            const { w, h } = house;
            const snowBank = `<path class="snow" d="M0 ${h - 5} Q${w * 0.25} ${h - 10} ${w * 0.5} ${h - 6} T${w} ${h - 5} V${h} H0Z"/>`;
            el.innerHTML = `<svg class="base" viewBox="0 0 ${w} ${h}" aria-hidden="true">${house.svg}${snowBank}</svg>`
                + (house.overlay ? `<svg class="overlay" viewBox="0 0 ${w} ${h}" aria-hidden="true">${house.overlay}</svg>` : '');

            house.windows.forEach(win => {
                const btn = document.createElement('button');
                btn.type = 'button';
                btn.className = 'win' + (win.door ? ' door' : '') + (win.plaque ? ' plaque' : '');
                btn.style.cssText = `left:${win.x / w * 100}%;top:${win.y / h * 100}%;width:${win.w / w * 100}%;height:${win.h / h * 100}%`;
                btn.innerHTML = `<span class="pane"></span><span class="leaf"><span class="num">${win.day}</span></span>`;
                btn.addEventListener('click', () => onDoor(btn, win.day));
                doors.set(win.day, btn);
                el.appendChild(btn);
            });
            streets[house.row].appendChild(el);
        });
    }

    function renderScenery() {
        const { width, height } = SCENERY;
        ['left', 'right'].forEach(side => {
            const { base, lights } = SCENERY.build(side);
            const box = `viewBox="0 0 ${width} ${height}" preserveAspectRatio="${side === 'left' ? 'xMaxYMax' : 'xMinYMax'} meet"`;
            $(`.edge-${side}`).innerHTML = `<svg class="base" ${box}>${base}</svg><svg class="overlay" ${box}>${lights}</svg>`;
        });
    }

    function updateDoors() {
        const t = UI[lang];
        doors.forEach((btn, day) => {
            const isOpen = opened.has(day);
            const locked = !isUnlocked(day);
            btn.classList.toggle('open', isOpen);
            btn.classList.toggle('locked', locked);
            btn.classList.toggle('today', day === todayDoor && !isOpen && !locked);
            btn.setAttribute('aria-label', `${t.door} ${day}` + (locked ? `, ${t.locked}` : ''));
        });
        village.classList.toggle('tree-lit', opened.has(24));
    }

    function onDoor(btn, day) {
        if (opened.has(day)) {
            openModal(day);
        } else if (!isUnlocked(day)) {
            btn.classList.remove('shake');
            void btn.offsetWidth;
            btn.classList.add('shake');
        } else {
            opened.add(day);
            store.set(KEY_OPENED, JSON.stringify([...opened]));
            updateDoors();
            setTimeout(() => openModal(day), reduceMotion ? 0 : 650);
        }
    }

    // --- Modal ---------------------------------------------------------

    function placeholder() {
        const ph = document.createElement('div');
        ph.className = 'img-placeholder';
        ph.textContent = UI[lang].imageSoon;
        return ph;
    }

    function fillModal() {
        const t = UI[lang];
        const item = CONTENT.find(c => c.day === currentDay);
        modalTitle.textContent = `${t.day} ${currentDay}`;
        modalText.textContent = item.text[lang];
        modalFigure.replaceChildren();
        if (item.img) {
            const img = document.createElement('img');
            img.src = item.img;
            img.alt = item.alt[lang];
            img.loading = 'lazy';
            img.addEventListener('error', () => img.replaceWith(placeholder()));
            modalFigure.appendChild(img);
        } else {
            modalFigure.appendChild(placeholder());
        }
        gameBtn.hidden = !item.game;
        gameBtn.disabled = true;
        gameBtn.textContent = t.gameSoon;
    }

    function openModal(day) {
        currentDay = day;
        fillModal();
        modal.showModal();
    }

    modal.addEventListener('click', e => { if (e.target === modal) modal.close(); });
    $('.modal-close').addEventListener('click', () => modal.close());
    modal.addEventListener('close', () => {
        doors.get(currentDay)?.focus();
        if (!finaleShown && opened.size === 24) {
            finaleShown = true;
            snow.burst(6000);
            village.classList.add('finale');
        }
        currentDay = null;
    });

    // --- Sprache & Header ------------------------------------------------

    function applyLang() {
        const t = UI[lang];
        document.documentElement.lang = lang;
        document.title = `${t.title} ${YEAR}`;
        document.querySelectorAll('[data-i18n]').forEach(el => { el.textContent = t[el.dataset.i18n]; });
        document.querySelectorAll('[data-i18n-label]').forEach(el => el.setAttribute('aria-label', t[el.dataset.i18nLabel]));
        langBtn.textContent = lang === 'de' ? 'EN' : 'DE';
        langBtn.setAttribute('aria-label', lang === 'de' ? 'Switch to English' : 'Auf Deutsch umschalten');
        $('#countdown').textContent = t.countdown(Math.round((dec(24) - today) / DAY_MS));

        const badge = $('#test-badge');
        badge.hidden = !(preview || simulated);
        badge.textContent = `${t.test}: ${today.toLocaleDateString(lang === 'de' ? 'de-DE' : 'en-GB')}${preview ? ` · ${t.allOpen}` : ''}`;

        updateDoors();
        if (currentDay) fillModal();
    }

    langBtn.addEventListener('click', () => {
        lang = lang === 'de' ? 'en' : 'de';
        store.set(KEY_LANG, lang);
        applyLang();
    });

    // --- Start ------------------------------------------------------------

    applySky(skyDay);
    createStars();
    renderVillage();
    renderScenery();
    applyLang();
    requestAnimationFrame(() => requestAnimationFrame(() => document.body.classList.remove('no-anim')));
})();
