#!/usr/bin/env python3
"""AFTERFRAME public episode sync. Standard library only; no YouTube API key."""
import argparse, json, re, subprocess, sys
from datetime import datetime, timezone
from pathlib import Path
from urllib.request import Request, urlopen
from xml.etree import ElementTree as ET
from zoneinfo import ZoneInfo

CHANNELS = {
    "UCp9SRmq23bqHQpwaKdtgkMQ": {"popularity-game", "eighteenth-record", "apartment-407"},
    "UC3LThNyYPAsKn5j0kjTifHw": {"gilded-lies"},
}
NS = {"a": "http://www.w3.org/2005/Atom", "yt": "http://www.youtube.com/xml/schemas/2015", "media": "http://search.yahoo.com/mrss/"}
VIDEO_ID = re.compile(r"^[A-Za-z0-9_-]{11}$")
MARKER = re.compile(r"^\s*AFTERFRAME_EPISODE\s*:\s*([a-z0-9-]+)\s*/\s*([1-9]\d{0,2})\s*$", re.I | re.M)
ETZ = ZoneInfo("America/Toronto")
MAX_BYTES = 2_000_000
MAX_EPISODES = 1500

def catalogue(path):
    # Evaluate only our own checked-out project catalogue in an isolated VM.
    code = "const fs=require('fs'),vm=require('vm');const c={window:{}};vm.runInNewContext(fs.readFileSync(process.argv[1],'utf8'),c,{timeout:1000});console.log(JSON.stringify(c.window.AFTERFRAME));"
    return json.loads(subprocess.check_output(["node", "-e", code, str(path)], text=True, timeout=10))

def date(d):
    return datetime.fromisoformat(d.replace("Z", "+00:00"))

def text(node, tag):
    return (node.findtext(tag, default="", namespaces=NS) or "").strip()

def parse_feed(xml, channel):
    root = ET.fromstring(xml)
    if root.tag != "{%s}feed" % NS["a"]:
        raise ValueError("Expected a YouTube Atom feed")
    feed_channel = text(root, "yt:channelId")
    if feed_channel and feed_channel != channel:
        raise ValueError("Channel ID does not match the requested channel")
    for entry in root.findall("a:entry", NS):
        if text(entry, "yt:channelId") != channel:
            continue
        description = text(entry, "media:group/media:description")
        matches = list(MARKER.finditer(description))
        if len(matches) != 1:
            # Both unmarked uploads and ambiguous markers stay out of the app.
            continue
        slug, num = matches[0].group(1).lower(), int(matches[0].group(2))
        if slug not in CHANNELS[channel]:
            continue
        vid, title, published = text(entry, "yt:videoId"), text(entry, "a:title"), text(entry, "a:published")
        if not VIDEO_ID.fullmatch(vid) or not title or not published:
            continue
        try:
            dt = date(published)
            if dt.tzinfo is None:
                continue
        except ValueError:
            continue
        yield dict(seriesId=slug, number=num, youtubeId=vid, title=title[:220],
                   publishedAt=dt.astimezone(timezone.utc).isoformat().replace("+00:00", "Z"))

def fetch_feed(channel):
    request = Request("https://www.youtube.com/xml/feeds/videos.xml?channel_id=" + channel,
                      headers={"User-Agent": "AFTERFRAME public episode feed/1.0", "Accept": "application/atom+xml, application/xml, text/xml"})
    with urlopen(request, timeout=20) as response:
        raw = response.read(MAX_BYTES + 1)
    if len(raw) > MAX_BYTES:
        raise ValueError("Feed is too large")
    return raw

def merge(config, previous, new, now):
    """Keep manual entries authoritative, never reassign an episode or reuse an ID."""
    series = {s["id"]: s for s in config["series"]}
    excluded = set(config.get("syncExcludedVideoIds", []))
    existing = set()
    occupied = set()
    for slug, s in series.items():
        for kind in ("episodes", "extras", "trailers"):
            for e in s.get(kind, []):
                if VIDEO_ID.fullmatch(str(e.get("youtubeId", ""))):
                    existing.add(e["youtubeId"])
                if kind == "episodes":
                    occupied.add((slug, str(e.get("number"))))
    trailer = config.get("appTrailer") or {}
    if trailer.get("youtubeId"):
        existing.add(trailer["youtubeId"])
    scheduled = {(e["seriesId"], str(e["number"])): e.get("date") for e in config.get("upcoming", [])
                 if e.get("number") is not None and e.get("date")}
    accepted, candidates = [], {}
    # Preserve previously confirmed public entries even when they age out of the recent feed.
    for e in previous:
        slug, num, vid = e.get("seriesId"), e.get("number"), e.get("youtubeId")
        key = (slug, str(num))
        if slug not in series or not isinstance(num, int) or not 1 <= num <= 999 or not isinstance(vid, str) or not VIDEO_ID.fullmatch(vid):
            continue
        if vid in excluded or vid in existing or key in occupied:
            continue
        try:
            dt = date(e["publishedAt"])
            if dt.tzinfo is None or dt > now or not isinstance(e.get("title"), str) or not e["title"]:
                continue
        except (KeyError, TypeError, ValueError):
            continue
        accepted.append(dict(seriesId=slug, number=num, youtubeId=vid, title=e["title"][:220], publishedAt=e["publishedAt"]))
        existing.add(vid); occupied.add(key)
    today = now.astimezone(ETZ).date().isoformat()
    not_before = config.get("syncNotBefore", "2026-12-27")
    for e in new:
        key = (e["seriesId"], str(e["number"]))
        vid = e["youtubeId"]
        dt = date(e["publishedAt"])
        if e["seriesId"] not in series or vid in existing or vid in excluded or key in occupied:
            continue
        if dt > now or dt.astimezone(ETZ).date().isoformat() < not_before:
            continue
        if scheduled.get(key, "0000-00-00") > today:
            continue
        candidates.setdefault(key, {})[vid] = e
    # When two uploads are marked with the same series/episode, skip both rather than guessing.
    reverse = {}
    for key, options in candidates.items():
        for vid in options: reverse.setdefault(vid, set()).add(key)
    for key, options in sorted(candidates.items()):
        if len(options) != 1:
            print(f"Warning: multiple public uploads marked {key[0]}/{key[1]}; skipped.", file=sys.stderr)
            continue
        e = next(iter(options.values()))
        vid=e["youtubeId"]
        if len(reverse[vid]) != 1 or vid in existing:
            continue
        accepted.append(e)
        print(f"Added {key[0]}/{key[1]}: {e['title']}")
        existing.add(vid); occupied.add(key)
    accepted.sort(key=lambda e: (e["seriesId"], e["number"], e["youtubeId"]))
    if len(accepted) > MAX_EPISODES:
        raise ValueError("Snapshot limit reached; review catalogue")
    return {"schemaVersion": 1, "episodes": accepted}

def run(args):
    config = catalogue(args.catalogue)
    before = json.loads(Path(args.previous).read_text(encoding="utf8"))
    if before.get("schemaVersion") != 1 or not isinstance(before.get("episodes"), list):
        raise ValueError("Previous snapshot has an unsupported format; refusing to overwrite.")
    entries, ok = [], 0
    for channel in CHANNELS:
        try:
            # Fixture mode is for local tests, not configured in the GitHub workflow.
            xml = Path(args.fixture_dir, channel + ".xml").read_bytes() if args.fixture_dir else fetch_feed(channel)
            parsed = list(parse_feed(xml, channel))
            entries.extend(parsed); ok += 1
            print(f"Checked {channel}: {len(parsed)} marked upload(s)")
        except Exception as ex:
            print(f"Warning: feed unavailable for {channel}: {ex}", file=sys.stderr)
    if not ok:
        raise RuntimeError("Both channel feeds failed. Keeping the last successful snapshot.")
    now = date(args.now) if args.now else datetime.now(timezone.utc)
    result = merge(config, before["episodes"], entries, now)
    Path(args.output).write_text(json.dumps(result, ensure_ascii=False, indent=2) + "\n", encoding="utf8")
    print(f"Snapshot contains {len(result['episodes'])} synced public episode(s).")

if __name__ == "__main__":
    p = argparse.ArgumentParser()
    p.add_argument("--catalogue", default="afterframe/catalogue.js")
    p.add_argument("--previous", required=True)
    p.add_argument("--output", required=True)
    p.add_argument("--fixture-dir")
    p.add_argument("--now")
    run(p.parse_args())
