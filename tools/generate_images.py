#!/usr/bin/env python3
"""Erzeugt die Türchen-Bilder über die OpenAI-API und speichert sie als WebP.

Aufruf (aus dem Projektordner):
    python3 tools/generate_images.py 1            # nur Tag 1
    python3 tools/generate_images.py 2 3 4        # mehrere Tage
    python3 tools/generate_images.py all          # alle fehlenden
    python3 tools/generate_images.py 5 --force    # Tag 5 neu erzeugen
    python3 tools/generate_images.py convert      # nur raw/*.png → images/*.webp
    python3 tools/generate_images.py memory       # Memory-Karten (Tag 12) und Rückseite
    python3 tools/generate_images.py assets       # Spiel-Hintergründe (images/games/)

Der API-Schlüssel steht in .env (OPENAI_API_KEY=...), die Original-PNGs landen in raw/ (nicht im Repo).
"""
import argparse
import base64
import json
import subprocess
import time
import sys
import urllib.error
import urllib.request
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
RAW = ROOT / "raw"
IMAGES = ROOT / "images"
PROMPTS = json.loads((ROOT / "tools" / "image_prompts.json").read_text(encoding="utf-8"))


def api_key():
    for line in (ROOT / ".env").read_text().splitlines():
        if line.startswith("OPENAI_API_KEY="):
            return line.split("=", 1)[1].strip()
    sys.exit("Kein OPENAI_API_KEY in .env gefunden.")


def build_prompt(entry):
    return f"{PROMPTS['style']} {PROMPTS['light'][entry['light']]} Scene: {entry['scene']}"


def generate(entry, key, model, quality, prompt=None, size="1536x1024", transparent=False):
    payload = {
        "model": model,
        "prompt": prompt or build_prompt(entry),
        "size": size,
        "quality": quality,
        "n": 1,
    }
    if transparent:
        payload.update(background="transparent", output_format="png")
    body = json.dumps(payload).encode()
    req = urllib.request.Request(
        "https://api.openai.com/v1/images/generations",
        data=body,
        headers={"Authorization": f"Bearer {key}", "Content-Type": "application/json"},
    )
    for attempt in range(3):
        try:
            with urllib.request.urlopen(req, timeout=300) as res:
                data = json.load(res)
            return base64.b64decode(data["data"][0]["b64_json"])
        except urllib.error.HTTPError as err:
            if err.code < 500 or attempt == 2:
                detail = err.read().decode(errors="replace")
                sys.exit(f"API-Fehler {err.code} bei {entry['day']}: {detail}")
        except (urllib.error.URLError, ConnectionError, TimeoutError) as err:
            if attempt == 2:
                sys.exit(f"Netzwerkfehler bei {entry['day']}: {err}")
        print(f"  Versuch {attempt + 1} fehlgeschlagen, neuer Versuch …", flush=True)
        time.sleep(5)


def to_webp(day):
    src = RAW / f"day{day:02d}.png"
    dst = IMAGES / f"day{day:02d}.webp"
    subprocess.run(["cwebp", "-quiet", "-q", "78", "-resize", "1200", "0", str(src), "-o", str(dst)], check=True)
    return dst


def main():
    parser = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    parser.add_argument("days", nargs="+", help="Tage (1 bis 24), 'all' oder 'convert'")
    parser.add_argument("--force", action="store_true", help="vorhandene Bilder überschreiben")
    parser.add_argument("--model", default="gpt-image-2")
    parser.add_argument("--quality", default="medium", choices=["low", "medium", "high"])
    args = parser.parse_args()

    RAW.mkdir(exist_ok=True)
    IMAGES.mkdir(exist_ok=True)
    entries = {e["day"]: e for e in PROMPTS["days"]}

    if args.days == ["assets"]:
        out = IMAGES / "games"
        out.mkdir(exist_ok=True)
        key = api_key()
        for asset in PROMPTS["assets"]:
            raw = RAW / f"{asset['id']}.png"
            if raw.exists() and not args.force:
                print(f"{asset['id']}: schon vorhanden")
                continue
            print(f"{asset['id']}: erzeuge …", flush=True)
            raw.write_bytes(generate({"day": asset["id"]}, key, asset.get("model", args.model), args.quality, asset["prompt"], asset["size"], asset.get("transparent", False)))
            dst = out / f"{asset['id']}.webp"
            subprocess.run(["cwebp", "-quiet", "-q", "82", "-alpha_q", "90", "-resize", str(asset["width"]), "0", str(raw), "-o", str(dst)], check=True)
            print(f"{asset['id']}: fertig, {dst.stat().st_size // 1024} KB", flush=True)
        return

    if args.days == ["memory"]:
        mem = PROMPTS["memory"]
        out = IMAGES / "memory"
        out.mkdir(exist_ok=True)
        key = api_key()
        jobs = [("back", mem["back"])] + [(c["id"], f"{mem['style']} Object: {c['object']}") for c in mem["cards"]]
        for name, prompt in jobs:
            raw = RAW / f"memory-{name}.png"
            if raw.exists() and not args.force:
                print(f"{name}: schon vorhanden")
                continue
            print(f"{name}: erzeuge …", flush=True)
            raw.write_bytes(generate({"day": name}, key, args.model, args.quality, prompt, "1024x1024"))
            dst = out / f"{name}.webp"
            subprocess.run(["cwebp", "-quiet", "-q", "80", "-resize", "320", "0", str(raw), "-o", str(dst)], check=True)
            print(f"{name}: fertig, {dst.stat().st_size // 1024} KB", flush=True)
        return

    if args.days == ["convert"]:
        for png in sorted(RAW.glob("day*.png")):
            day = int(png.stem[3:])
            print(f"Tag {day}: {to_webp(day).stat().st_size // 1024} KB")
        return

    days = sorted(entries) if args.days == ["all"] else [int(d) for d in args.days]
    key = api_key()
    for day in days:
        raw = RAW / f"day{day:02d}.png"
        if raw.exists() and not args.force:
            print(f"Tag {day}: schon vorhanden (mit --force neu erzeugen)")
            continue
        print(f"Tag {day}: erzeuge …", flush=True)
        raw.write_bytes(generate(entries[day], key, args.model, args.quality))
        print(f"Tag {day}: fertig, {to_webp(day).stat().st_size // 1024} KB")


if __name__ == "__main__":
    main()
