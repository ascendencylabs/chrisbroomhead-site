#!/usr/bin/env python3
"""Scan a built site directory for private-content leaks. Code only: it reads the private content at run time.

Usage: python3 -I scripts/privacy_scan.py <dist-dir> [<site-content-dir>]
Exit 0 = clean, 1 = a leak was found, 2 = bad arguments.
"""
import hashlib
import html
import json
import re
import sys
from pathlib import Path

FORBIDDEN = re.compile(
    r"jail|prison|custody|police|arrest|diagnos|retatrutide|tirzepatide|semaglutide|dose|steroid|"
    r"girlfriend|ex-partner|based in|lives in|living in|founder|owner|\bCEO\b|champion|British title|"
    r"\bIFBB\b|free (call|consultation)",
    re.I,
)
# Wording the public site already uses in its own medical disclaimers. Removed before the word scan so that
# only unexplained uses are flagged.
ALLOWED = re.compile(
    r"clinical diagnosis|"
    r"(do|does|not|no|nor|never)\s+(not\s+)?(a\s+)?diagnos(e|es|is)\b|"
    r"nothing here diagnoses|diagnoses, treats|diagnos(e|ing),? treat|diagnosis or treatment|"
    r"no doses|wanting doses|vary by dose|dose-dependent|across doses|depends on dose|"
    # Existing public page: a free downloadable document, not a call.
    r"free Consultation Bloodwork Brief|"
    # DOM property names inside the vendored animation library.
    r"owner(Document|SVGElement)",
    re.I,
)
ROUTES = ["timeline", "transformation", "stage", "training-and-travel", "professional", "research", "technology", "archive"]
TEXT_SUFFIXES = {".html", ".js", ".css", ".xml", ".txt", ".json", ".map", ".webmanifest"}
MIN_LEN = 24
SKIP_KEYS = ("file", "url", "channel", "channel_url", "id", "review_id", "finding")


def strings(obj):
    if isinstance(obj, str):
        yield obj
    elif isinstance(obj, list):
        for v in obj:
            yield from strings(v)
    elif isinstance(obj, dict):
        for k, v in obj.items():
            if k not in SKIP_KEYS:
                yield from strings(v)


def norm(text):
    text = html.unescape(re.sub(r"<[^>]+>", " ", text))
    text = text.replace("\u2018", "'").replace("\u2019", "'").replace("\u201c", '"').replace("\u201d", '"')
    return re.sub(r"\s+", " ", text)


def main():
    if len(sys.argv) < 2:
        print(__doc__)
        return 2
    dist = Path(sys.argv[1])
    content = Path(sys.argv[2]) if len(sys.argv) > 2 else None
    if not dist.is_dir():
        print(f"not a directory: {dist}")
        return 2
    hits = []

    for r in ROUTES:
        if (dist / f"{r}.html").exists() or (dist / r).exists():
            hits.append(f"private route emitted: {r}")
    if (dist / "media").exists():
        hits.append("media/ directory emitted")

    files = [p for p in dist.rglob("*") if p.is_file()]
    texts = {p: p.read_text(errors="ignore") for p in files if p.suffix in TEXT_SUFFIXES}

    for p, t in texts.items():
        rel = p.relative_to(dist)
        if p.suffix == ".html" and ("awaiting founder approval" in t or 'class="pchip' in t):
            hits.append(f"preview chip in {rel}")
        if re.search(r"\b[0-9A-F]{8}_(19|20)\d\d\.jpg", t):
            hits.append(f"private photo file name in {rel}")
        cleaned = ALLOWED.sub(" ", norm(t) if p.suffix == ".html" else t)
        m = FORBIDDEN.search(cleaned)
        if m:
            ctx = cleaned[max(0, m.start() - 30) : m.end() + 30].replace("\n", " ")
            hits.append(f"forbidden word '{m.group(0)}' in {rel}: ...{ctx}...")

    if content and content.is_dir():
        digests = {hashlib.sha256(f.read_bytes()).hexdigest(): f.name for f in (content / "media").rglob("*.jpg")}
        names = set(digests.values())
        for p in files:
            if p.suffix.lower() in {".jpg", ".jpeg", ".png", ".webp", ".avif"}:
                if hashlib.sha256(p.read_bytes()).hexdigest() in digests:
                    hits.append(f"private image bytes in {p.relative_to(dist)}")
            if p.name in names:
                hits.append(f"private image name in {p.relative_to(dist)}")
        needles = set()
        for jf in content.glob("*.json"):
            if jf.name in {"review-state.json", "export-report.json", "photos.json"}:
                continue
            for s in strings(json.loads(jf.read_text())):
                n = norm(s)
                if len(n) >= MIN_LEN:
                    needles.add(n[:80])
        blob = {p: norm(t) for p, t in texts.items() if p.suffix == ".html"}
        for needle in sorted(needles):
            for p, t in blob.items():
                if needle in t:
                    hits.append(f"private text in {p.relative_to(dist)}: {needle[:40]}...")
                    break
        print(f"private strings checked: {len(needles)}; private images checked: {len(digests)}")
    else:
        print("site-content not available: text and image comparison skipped")

    print(f"files scanned: {len(files)} ({len(texts)} text)")
    if hits:
        for h in hits:
            print("LEAK:", h)
        print(f"RESULT: FAIL ({len(hits)} hits)")
        return 1
    print("RESULT: PASS (0 hits)")
    return 0


if __name__ == "__main__":
    sys.exit(main())
