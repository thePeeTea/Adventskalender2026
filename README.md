# Adventskalender 2026: Das Winterdorf leuchtet auf

Ein verschneites Dorf als Adventskalender: Die 24 Türchen sind Fenster und Türen der Häuser. Geöffnete Fenster leuchten, und mit jedem Dezembertag wird es draußen später, vom Wintermorgen bis zur Weihnachtsnacht. Reines HTML/CSS/JS ohne Build-Schritt, gehostet über GitHub Pages.

## Inhalte pflegen
- **Sprüche, Bilder, Alt-Texte:** `content.js`. Fehlt ein Bild, zeigt das Türchen „Bild folgt“.
- **Bilder:** `images/dayXX.webp` (1200 px breit, 3:2). Neue Bilder erzeugen: `python3 tools/generate_images.py 5` (braucht `OPENAI_API_KEY` in `.env`, die nie ins Repo kommt), Szenen stehen in `tools/image_prompts.json`.
- **Häuser und Fenster:** `houses.js`, Dorfrand-Kulisse: `scenery.js`.

## Testmodus
- `?date=2026-12-05`: simuliert ein Datum (Himmel und freigeschaltete Türchen)
- `?preview=1`: alle Türchen offen
- `?reset=1`: gespeicherten Fortschritt löschen

## In SharePoint einbinden
1. Einmalig: In den *Websiteeinstellungen → HTML-Feldsicherheit* die Domain `thepeetea.github.io` erlauben.
2. Auf der Seite das Webpart **Einbetten** hinzufügen und einfügen:
   `<iframe src="https://thepeetea.github.io/Adventskalender2026/" width="100%" height="750" style="border:0"></iframe>`
3. Höhe mindestens ca. 700 px, damit das Dorf groß genug dargestellt wird.

Der Fortschritt wird nur im Browser gespeichert (`localStorage`); ist das im iFrame blockiert, funktioniert der Kalender trotzdem, merkt sich geöffnete Türchen aber nicht.

## Updates veröffentlichen
Bei jeder Änderung die Version erhöhen: `VERSION` in `app.js` und alle `?v=` in `index.html` auf denselben neuen Wert setzen. Sonst sehen Browser bis zu 10 Minuten lang alte Dateien.
