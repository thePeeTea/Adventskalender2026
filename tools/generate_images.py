#!/usr/bin/env python3
"""Erzeugt die Türchen-Bilder über die OpenAI-API und speichert sie als WebP.

Aufruf (aus dem Projektordner):
    python3 tools/generate_images.py 1            # nur Tag 1
    python3 tools/generate_images.py 2 3 4        # mehrere Tage
    python3 tools/generate_images.py all          # alle fehlenden
    python3 tools/generate_images.py 5 --force    # Tag 5 neu erzeugen
    python3 tools/generate_images.py convert      # nur raw/*.png → images/*.webp

Der API-Schlüssel steht in .env (OPENAI_API_KEY=...), die Original-PNGs landen in raw/ (nicht im Repo).
"""
import argparse
import base64
import json
import subprocess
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


def generate(entry, key, model, quality):
    body = json.dumps({
        "model": model,
        "prompt": build_prompt(entry),
        "size": "1536x1024",
        "quality": quality,
        "n": 1,
    }).encode()
    req = urllib.request.Request(
        "https://api.openai.com/v1/images/generations",
        data=body,
        headers={"Authorization": f"Bearer {key}", "Content-Type": "application/json"},
    )
    try:
        with urllib.request.urlopen(req, timeout=300) as res:
            data = json.load(res)
    except urllib.error.HTTPError as err:
        detail = err.read().decode(errors="replace")
        sys.exit(f"API-Fehler {err.code} bei Tag {entry['day']}: {detail}")
    return base64.b64decode(data["data"][0]["b64_json"])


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
