// Die Häuser des Winterdorfs, von links nach rechts.
// row: hintere oder vordere Straße (am Desktop); am Handy fließen beide nacheinander.
// Koordinaten im viewBox (0 0 w h); Fenster werden daraus in Prozent umgerechnet.
// svg: wird nachts abgedunkelt. overlay: bleibt hell (Lichter).
// Texturen, Schneetropfen, Eiszapfen, Rauch und Lichterketten (lights: true) ergänzt app.js automatisch.
const HOUSES = [
    {
        id: 'hut', row: 'front', w: 100, h: 120, lights: true, leaf: '#2f5d50',
        svg: `
            <rect class="wall wall-wood" x="8" y="60" width="84" height="60"/>
            <path class="beam" d="M8 82H92M8 104H92"/>
            <rect class="chimney" x="68" y="26" width="11" height="26"/>
            <rect class="snow" x="66" y="23" width="15" height="5" rx="2.5"/>
            <polygon class="roof roof-dark" points="0,64 50,18 100,64"/>
            <path class="snow-cap" d="M3 62 L50 20 L97 62"/>`,
        windows: [
            { day: 7, x: 16, y: 74, w: 30, h: 30 },
            { day: 15, x: 54, y: 74, w: 30, h: 30 },
        ],
    },
    {
        id: 'bakery', row: 'front', w: 130, h: 160, lights: true, leaf: '#7a3b2e',
        svg: `
            <rect class="wall wall-cream" x="6" y="62" width="118" height="98"/>
            <rect class="chimney" x="92" y="26" width="12" height="30"/>
            <rect class="snow" x="90" y="23" width="16" height="5" rx="2.5"/>
            <polygon class="roof roof-red" points="0,66 65,18 130,66"/>
            <path class="snow-cap" d="M3 64 L65 20 L127 64"/>
            <rect class="awning" x="10" y="104" width="54" height="7" rx="2"/>
            <path class="iron" d="M124 84H108V90"/>
            <circle class="sign" cx="108" cy="94" r="6"/>`,
        windows: [
            { day: 2, x: 50, y: 74, w: 30, h: 28 },
            { day: 18, x: 14, y: 113, w: 46, h: 34 },
            { day: 11, x: 82, y: 104, w: 30, h: 56, door: true },
        ],
    },
    {
        id: 'shop', row: 'back', w: 110, h: 140, leaf: '#8a5a2b',
        svg: `
            <rect class="wall wall-blue" x="6" y="44" width="98" height="96"/>
            <rect class="roof roof-dark" x="0" y="32" width="110" height="14" rx="2"/>
            <rect class="snow" x="0" y="27" width="110" height="7" rx="3.5"/>
            <rect class="sign" x="20" y="54" width="70" height="14" rx="3"/>
            <rect class="awning" x="8" y="76" width="54" height="7" rx="2"/>`,
        windows: [
            { day: 6, x: 12, y: 86, w: 46, h: 34 },
            { day: 22, x: 70, y: 80, w: 28, h: 60, door: true },
        ],
    },
    {
        id: 'timber', row: 'back', w: 130, h: 200, lights: true, leaf: '#3c5a7a',
        svg: `
            <rect class="chimney" x="26" y="30" width="12" height="30"/>
            <rect class="snow" x="24" y="27" width="16" height="5" rx="2.5"/>
            <rect class="wall wall-white" x="8" y="70" width="114" height="130"/>
            <path class="beam" d="M8 72H122M8 134H122M10 70V200M120 70V200M65 70V200"/>
            <polygon class="roof roof-dark" points="0,74 65,8 130,74"/>
            <path class="snow-cap" d="M3 72 L65 10 L127 72"/>`,
        windows: [
            { day: 9, x: 20, y: 86, w: 32, h: 32 },
            { day: 4, x: 78, y: 86, w: 32, h: 32 },
            { day: 20, x: 20, y: 148, w: 32, h: 32 },
            { day: 13, x: 78, y: 148, w: 32, h: 32 },
        ],
    },
    {
        id: 'tree', row: 'front', w: 140, h: 230, leaf: '#b8862f',
        svg: `
            <rect class="trunk" x="63" y="182" width="14" height="24"/>
            <path class="tree" d="M70 84L12 184Q27 172 41 184Q56 172 70 184Q84 172 99 184Q113 172 128 184Z"/>
            <path class="tree-shade" d="M70 84L128 184Q113 172 99 184Q84 172 70 184Z"/>
            <path class="tree" d="M70 46L28 124Q42 114 56 124Q70 114 84 124Q98 114 112 124Z"/>
            <path class="tree-shade" d="M70 46L112 124Q98 114 84 124Q70 114 70 124Z"/>
            <path class="tree" d="M70 18L40 78Q55 70 70 78Q85 70 100 78Z"/>
            <path class="tree-shade" d="M70 18L100 78Q85 70 70 78Z"/>
            <path class="snow" d="M30 182q6-5 11 0q-5 3-11 0ZM86 182q7-5 13 0q-6 3-13 0ZM44 122q5-4 10 0q-5 3-10 0ZM96 122q5-4 11 0q-5 3-11 0ZM52 76q5-4 9 0q-4 3-9 0Z"/>
            <path class="garland" d="M50 62Q70 72 90 58M36 104Q70 120 104 100M24 150Q70 172 116 146"/>
            <circle class="bauble red" cx="56" cy="69" r="3.6"/><circle class="bauble gold" cx="84" cy="64" r="3.2"/>
            <circle class="bauble gold" cx="46" cy="114" r="3.4"/><circle class="bauble red" cx="92" cy="110" r="3.6"/>
            <circle class="bauble red" cx="38" cy="170" r="3.8"/><circle class="bauble gold" cx="64" cy="164" r="3.4"/>
            <circle class="bauble red" cx="104" cy="168" r="3.6"/><circle class="bauble gold" cx="82" cy="140" r="3.2"/>`,
        overlay: `
            <g class="night-star"><circle cx="70" cy="-108" r="9"/><path d="M70 -132V-84M46 -108H94M57 -121L83 -95M83 -121L57 -95"/></g>
            <g class="tree-lights">
                <circle cx="62" cy="68" r="3.2"/><circle cx="80" cy="80" r="3.2"/><circle cx="52" cy="108" r="3.2"/>
                <circle cx="76" cy="104" r="3.2"/><circle cx="96" cy="124" r="3.2"/><circle cx="40" cy="128" r="3.2"/>
                <circle cx="66" cy="140" r="3.2"/><circle cx="30" cy="172" r="3.2"/><circle cx="56" cy="160" r="3.2"/>
                <circle cx="88" cy="164" r="3.2"/><circle cx="110" cy="178" r="3.2"/><circle cx="70" cy="120" r="3.2"/>
                <circle cx="46" cy="182" r="3.2"/><circle cx="92" cy="146" r="3.2"/>
            </g>
            <polygon class="tree-star" points="70,6 74,16 85,16 76,22 79,33 70,26 61,33 64,22 55,16 66,16"/>`,
        windows: [
            { day: 24, x: 50, y: 192, w: 40, h: 32, plaque: true },
        ],
    },
    {
        id: 'townhall', row: 'back', w: 160, h: 240, lights: true, leaf: '#5a3d6b',
        svg: `
            <rect class="wall wall-ochre" x="6" y="104" width="148" height="136"/>
            <polygon class="roof roof-red" points="0,108 80,76 160,108"/>
            <path class="snow-cap" d="M3 106 L80 78 L157 106"/>
            <rect class="wall wall-ochre-dark" x="58" y="30" width="44" height="90"/>
            <polygon class="roof roof-red" points="52,34 80,0 108,34"/>
            <path class="snow-cap" d="M55 32 L80 3 L105 32"/>
            <circle class="clock" cx="80" cy="60" r="13"/>
            <path class="clock-hands" d="M80 60V50M80 60L87 64"/>`,
        windows: [
            { day: 1, x: 18, y: 122, w: 30, h: 30 },
            { day: 16, x: 112, y: 122, w: 30, h: 30 },
            { day: 12, x: 18, y: 184, w: 30, h: 30 },
            { day: 21, x: 112, y: 184, w: 30, h: 30 },
            { day: 19, x: 62, y: 176, w: 36, h: 64, door: true },
        ],
    },
    {
        id: 'workshop', row: 'front', w: 130, h: 130, leaf: '#3d5c3a',
        svg: `
            <rect class="chimney" x="22" y="26" width="12" height="28"/>
            <rect class="snow" x="20" y="23" width="16" height="5" rx="2.5"/>
            <rect class="wall wall-red" x="6" y="54" width="118" height="76"/>
            <polygon class="roof roof-dark" points="0,58 65,22 130,58"/>
            <path class="snow-cap" d="M3 56 L65 24 L127 56"/>`,
        windows: [
            { day: 17, x: 16, y: 72, w: 32, h: 28 },
            { day: 5, x: 66, y: 76, w: 48, h: 54, door: true },
        ],
    },
    {
        id: 'townhouse', row: 'back', w: 90, h: 220, leaf: '#7b4a3a',
        svg: `
            <rect class="wall wall-green" x="8" y="52" width="74" height="168"/>
            <path class="beam light" d="M8 104H82M8 152H82"/>
            <polygon class="roof roof-dark" points="2,56 45,6 88,56"/>
            <path class="snow-cap" d="M5 54 L45 9 L85 54"/>`,
        windows: [
            { day: 23, x: 30, y: 64, w: 30, h: 30 },
            { day: 10, x: 30, y: 112, w: 30, h: 30 },
            { day: 3, x: 30, y: 162, w: 30, h: 58, door: true },
        ],
    },
    {
        id: 'cottage', row: 'front', w: 110, h: 130, lights: true, leaf: '#2e4f6e',
        svg: `
            <rect class="chimney" x="74" y="28" width="11" height="26"/>
            <rect class="snow" x="72" y="25" width="15" height="5" rx="2.5"/>
            <rect class="wall wall-pink" x="8" y="60" width="94" height="70"/>
            <polygon class="roof roof-red" points="0,63 55,22 110,63"/>
            <path class="snow-cap" d="M3 61 L55 24 L107 61"/>`,
        windows: [
            { day: 14, x: 18, y: 76, w: 30, h: 30 },
            { day: 8, x: 62, y: 76, w: 30, h: 30 },
        ],
    },
];
