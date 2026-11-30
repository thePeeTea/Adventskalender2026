// Dorfrand-Kulisse links und rechts vom Dorf (nur Deko, keine Türchen).
// viewBox 700 × 377 (= Höhe des Dorfs): vordere Straße steht bei y = 377, hintere bei y = 197.
// Abstand d wird von der Dorfseite nach außen gemessen; je breiter der Bildschirm, desto mehr ist sichtbar.
const SCENERY = (() => {
    const W = 700;
    const FRONT = 377;
    const BACK = 197;

    function pine(x, g, h) {
        const w = h * 0.55;
        let out = `<rect class="trunk" x="${x - 3}" y="${g - h * 0.14}" width="6" height="${h * 0.14}"/>`;
        [0, 1, 2].forEach(i => {
            const top = g - h + i * h * 0.27;
            const bottom = top + h * 0.42;
            const half = w * (0.3 + 0.17 * i);
            out += `<polygon class="tree" points="${x},${top} ${x - half},${bottom} ${x + half},${bottom}"/>`
                + `<path class="snow-cap thin" d="M${x - half + 2} ${bottom - 1} Q${x} ${bottom - 7} ${x + half - 2} ${bottom - 1}"/>`;
        });
        return out + `<polygon class="snow" points="${x},${g - h} ${x - w * 0.1},${g - h + h * 0.1} ${x + w * 0.1},${g - h + h * 0.1}"/>`;
    }

    function miniHouse(x, g, w, h, wall, roof) {
        const wallTop = g - h * 0.6;
        const win = w * 0.2;
        const winY = g - h * 0.42;
        const wins = [x + w * 0.2, x + w * 0.6].map(wx => `x="${wx}" y="${winY}" width="${win}" height="${win}"`);
        return {
            base: `<rect class="wall ${wall}" x="${x}" y="${wallTop}" width="${w}" height="${h * 0.6}"/>`
                + `<polygon class="roof ${roof}" points="${x - 4},${wallTop + 2} ${x + w / 2},${g - h} ${x + w + 4},${wallTop + 2}"/>`
                + `<path class="snow-cap" d="M${x - 2} ${wallTop} L${x + w / 2} ${g - h + 2} L${x + w + 2} ${wallTop}"/>`
                + wins.map(a => `<rect class="mini-win" ${a}/>`).join(''),
            lights: wins.map(a => `<rect class="mini-light" ${a}/>`).join(''),
        };
    }

    const snowman = (x, g) => `
        <circle class="snow" cx="${x}" cy="${g - 13}" r="13"/>
        <circle class="snow" cx="${x}" cy="${g - 33}" r="9.5"/>
        <circle class="snow" cx="${x}" cy="${g - 48}" r="7"/>
        <path class="scarf" d="M${x - 7} ${g - 42}h14v4h-14zM${x + 3} ${g - 40}h4v9h-4z"/>
        <circle class="coal" cx="${x - 2.5}" cy="${g - 50}" r="1.2"/><circle class="coal" cx="${x + 2.5}" cy="${g - 50}" r="1.2"/>
        <polygon class="carrot" points="${x},${g - 48} ${x + 9},${g - 46.5} ${x},${g - 45.5}"/>`;

    function fence(x1, x2, g) {
        let out = `<path class="fence" d="M${x1} ${g - 14}H${x2}M${x1} ${g - 7}H${x2}"/>`;
        for (let x = x1; x <= x2; x += 14) out += `<rect class="fence-post" x="${x - 2}" y="${g - 20}" width="4" height="20" rx="1"/>`;
        return out;
    }

    const lantern = (x, g, side) => ({
        base: `<rect class="lamp-pole" x="${x - 1.5}" y="${g - 50}" width="3" height="50"/><rect class="lamp-pole" x="${x - 5}" y="${g - 60}" width="10" height="11" rx="2"/>`,
        lights: `<circle cx="${x}" cy="${g - 55}" r="22" fill="url(#lamp-${side})" class="lamp-glow"/><rect class="mini-light" x="${x - 3}" y="${g - 58}" width="6" height="6"/>`,
    });

    const mound = (x, g, w) => `<ellipse class="snow" cx="${x}" cy="${g}" rx="${w / 2}" ry="7"/>`;

    // Deterministischer Zufall, damit beide Seiten verschieden, aber stabil aussehen.
    function random(seed) {
        return () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    }

    function build(side) {
        const rnd = random(side === 'left' ? 11 : 29);
        const at = d => (side === 'left' ? W - d : d);
        let base = '';
        let lights = '';
        const add = part => { base += part.base; lights += part.lights; };

        // hintere Ebene: zwei Häuschen, dann Wald
        const backHouses = side === 'left' ? [[15, 56, 70, 'wall-cream', 'roof-red'], [125, 48, 62, 'wall-blue', 'roof-dark']]
            : [[15, 50, 66, 'wall-pink', 'roof-dark'], [120, 60, 74, 'wall-ochre', 'roof-red']];
        backHouses.forEach(([d, w, h, wall, roof]) => {
            base += mound(at(d) + (side === 'left' ? -w / 2 : w / 2), BACK, w + 30);
            add(miniHouse(side === 'left' ? at(d) - w : at(d), BACK, w, h, wall, roof));
        });
        base += mound(at(97), BACK, 40) + pine(at(97), BACK, 80);
        for (let d = 200; d < W; d += 28 + rnd() * 22) {
            base += mound(at(d), BACK, 50) + pine(at(d), BACK, 60 + rnd() * 50);
        }

        // vordere Ebene: Laterne, Schneemann oder Hütte, Zaun, Wald
        add(lantern(at(18), FRONT, side));
        if (side === 'left') {
            base += snowman(at(55), FRONT) + pine(at(100), FRONT, 150);
            base += fence(at(200), at(125), FRONT);
        } else {
            add(miniHouse(at(40), FRONT, 80, 100, 'wall-wood', 'roof-dark'));
            base += pine(at(145), FRONT, 140) + fence(at(170), at(245), FRONT);
        }
        for (let d = 260; d < W; d += 40 + rnd() * 30) {
            base += pine(at(d), FRONT, 110 + rnd() * 70);
        }
        base += `<path class="snow" d="M0 ${FRONT - 5} Q${W * 0.25} ${FRONT - 11} ${W * 0.5} ${FRONT - 6} T${W} ${FRONT - 5} V${FRONT} H0Z"/>`;

        const defs = `<defs><radialGradient id="lamp-${side}"><stop offset="0" stop-color="#ffd27a" stop-opacity="0.9"/><stop offset="1" stop-color="#ffd27a" stop-opacity="0"/></radialGradient></defs>`;
        return { base, lights: defs + lights };
    }

    return { width: W, height: FRONT, build };
})();
