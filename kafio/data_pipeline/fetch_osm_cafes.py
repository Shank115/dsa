"""
Fetch all cafe-like places in Bangalore from OpenStreetMap (Overpass API).

Output (in data_pipeline/output/):
  - osm_cafes_raw.json   : raw Overpass response
  - osm_cafes.csv        : cleaned, de-duplicated list
  - summary printed to console

Data © OpenStreetMap contributors, licensed under ODbL.
Usage:  python fetch_osm_cafes.py
"""

import csv
import json
import math
import re
import sys
import time
from collections import Counter
from pathlib import Path

import requests

OVERPASS_URLS = [
    "https://overpass-api.de/api/interpreter",
    "https://overpass.kumi.systems/api/interpreter",
]

# Bengaluru Urban district boundary (admin_level 5 in OSM) – falls back to bbox.
# bbox: south, west, north, east (covers greater Bangalore incl. Whitefield, Electronic City, Yelahanka)
BBOX = (12.80, 77.40, 13.15, 77.80)

TAG_FILTERS = [
    '["amenity"="cafe"]',
    '["amenity"="internet_cafe"]',  # gaming / cyber cafes
    '["shop"="coffee"]',
    '["shop"="tea"]',
    '["cuisine"~"coffee_shop|coffee|tea"]',
    '["leisure"="amusement_arcade"]',  # gaming lounges
]

OUT_DIR = Path(__file__).parent / "output"


def build_query() -> str:
    s, w, n, e = BBOX
    parts = []
    for f in TAG_FILTERS:
        for kind in ("node", "way", "relation"):
            parts.append(f"  {kind}{f}({s},{w},{n},{e});")
    return "[out:json][timeout:180];\n(\n" + "\n".join(parts) + "\n);\nout center tags;"


def fetch(query: str) -> dict:
    headers = {"User-Agent": "cafe-discovery-prototype/0.1"}
    last_err = None
    for url in OVERPASS_URLS:
        for attempt in range(3):
            try:
                print(f"Querying {url} (attempt {attempt + 1})...")
                r = requests.post(url, data={"data": query}, headers=headers, timeout=240)
                if r.status_code == 200:
                    return r.json()
                last_err = f"HTTP {r.status_code}: {r.text[:200]}"
                print("  ", last_err)
            except requests.RequestException as ex:
                last_err = str(ex)
                print("  ", last_err)
            time.sleep(5 * (attempt + 1))
    sys.exit(f"All Overpass servers failed. Last error: {last_err}")


CHAINS = ("starbucks", "third wave", "blue tokai", "cafe coffee day", "ccd", "costa coffee", "chaayos",
          "tim hortons", "barista", "subko", "araku", "dyu art cafe", "chai point", "matteo", "corridor seven",
          "keventers", "theobroma", "tea villa", "chai kings", "chaipatty", "café coffee day")


def has(pattern: str, text: str) -> bool:
    """Whole-word / phrase match (avoids 'lan' in 'Milan', 'art cafe' in 'Smart Cafe')."""
    return re.search(r"\b(" + pattern + r")\b", text) is not None


def guess_categories(tags: dict) -> list[str]:
    cats = set()
    name = (tags.get("name") or "").lower().replace("\ufffd", "e").replace("é", "e")
    amenity, shop, leisure = tags.get("amenity"), tags.get("shop"), tags.get("leisure")
    cuisine = (tags.get("cuisine") or "").lower()
    brand = (tags.get("brand") or "").lower()

    if leisure == "amusement_arcade" or shop == "video_games" or has(r"gaming|gamers?|game ?zone|esports?|playstation|ps5|lan gaming", name):
        cats.add("gaming")
    elif amenity == "internet_cafe":
        # Most OSM internet_cafes in Bangalore are xerox / browsing centres, not gaming cafes (D12).
        cats.add("cyber_cafe")
    if (has(r"board ?games?|boardgames?|dice|meeple|board", name)) and not has(r"coffee board|board layout|board office", name):
        cats.add("board_game")
    if has(r"cat cafe|pets?|paws|dogs?|pup|puppy|cats|kitty", name):
        cats.add("pet")
    if has(r"books?|bookstore|library|reading room", name):
        cats.add("book")
    if has(r"pottery|art cafe|arts cafe|art studio|paint|painting|ceramics?|clay", name):
        cats.add("art")
    if has(r"cowork|co-work|coworking|co-working|work cafe", name):
        cats.add("work")
    if shop == "tea" or "tea" in cuisine or has(r"chai|chaayos|tea|tisane|teahouse", name):
        cats.add("tea_cafe")
    if has(r"bakery|bakes?|bakehouse|patisserie|desserts?", name):
        cats.add("bakery_cafe")
    if brand or any(c in name for c in CHAINS) or name.startswith("coffee day"):
        cats.add("chain")
    # Every cafe without a special experience is a classic cafe ("coffee_shop" key, shown as "Classic cafe")
    if cats <= {"chain", "tea_cafe", "bakery_cafe"} and (amenity == "cafe" or shop == "coffee" or "chain" in cats or not cats):
        cats.add("coffee_shop")
    return sorted(cats)


def haversine_m(a, b) -> float:
    lat1, lon1, lat2, lon2 = map(math.radians, (a[0], a[1], b[0], b[1]))
    d = math.sin((lat2 - lat1) / 2) ** 2 + math.cos(lat1) * math.cos(lat2) * math.sin((lon2 - lon1) / 2) ** 2
    return 6371000 * 2 * math.asin(math.sqrt(d))


def clean(raw: dict) -> list[dict]:
    rows, seen_ids = [], set()
    for el in raw.get("elements", []):
        key = (el["type"], el["id"])
        if key in seen_ids:
            continue
        seen_ids.add(key)
        tags = el.get("tags", {})
        lat = el.get("lat") or el.get("center", {}).get("lat")
        lon = el.get("lon") or el.get("center", {}).get("lon")
        if lat is None or lon is None:
            continue
        addr = ", ".join(
            v for v in (tags.get("addr:housenumber"), tags.get("addr:street"),
                        tags.get("addr:suburb") or tags.get("addr:neighbourhood"),
                        tags.get("addr:postcode")) if v
        )
        rows.append({
            "osm_id": f"{el['type']}/{el['id']}",
            "name": tags.get("name", "").strip(),
            "lat": round(lat, 7),
            "lon": round(lon, 7),
            "categories": ";".join(guess_categories(tags)),
            "osm_amenity": tags.get("amenity") or tags.get("shop") or tags.get("leisure") or "",
            "brand": tags.get("brand", ""),
            "cuisine": tags.get("cuisine", ""),
            "address": addr,
            "area": tags.get("addr:suburb") or tags.get("addr:neighbourhood") or "",
            "opening_hours": tags.get("opening_hours", ""),
            "phone": tags.get("phone") or tags.get("contact:phone") or "",
            "website": tags.get("website") or tags.get("contact:website") or "",
            "instagram": tags.get("contact:instagram", ""),
            "wifi": tags.get("internet_access", ""),
            "outdoor_seating": tags.get("outdoor_seating", ""),
            "wheelchair": tags.get("wheelchair", ""),
            "diet_vegetarian": tags.get("diet:vegetarian", ""),
        })

    # De-duplicate: same (case-insensitive) name within 50 m
    rows.sort(key=lambda r: (r["name"].lower(), r["lat"]))
    deduped = []
    for r in rows:
        dup = next((d for d in deduped[-20:] if r["name"] and d["name"].lower() == r["name"].lower()
                    and haversine_m((d["lat"], d["lon"]), (r["lat"], r["lon"])) < 50), None)
        if not dup:
            deduped.append(r)
    return deduped


def main():
    OUT_DIR.mkdir(exist_ok=True)
    raw = fetch(build_query())
    (OUT_DIR / "osm_cafes_raw.json").write_text(json.dumps(raw, ensure_ascii=False), encoding="utf-8")

    rows = clean(raw)
    with open(OUT_DIR / "osm_cafes.csv", "w", newline="", encoding="utf-8") as f:
        w = csv.DictWriter(f, fieldnames=list(rows[0].keys()))
        w.writeheader()
        w.writerows(rows)

    cat_count = Counter(c for r in rows for c in r["categories"].split(";"))
    def pct(field):
        return f"{100 * sum(1 for r in rows if r[field]) / len(rows):.0f}%"

    print("\n=== SUMMARY ===")
    print(f"Raw elements:        {len(raw.get('elements', []))}")
    print(f"Cafes after cleanup: {len(rows)}")
    print(f"Without a name:      {sum(1 for r in rows if not r['name'])}")
    print("Categories (auto-guessed):")
    for c, n in cat_count.most_common():
        print(f"  {c:<14} {n}")
    print("Field coverage:")
    for fld in ("address", "area", "opening_hours", "phone", "website", "wifi", "brand"):
        print(f"  {fld:<14} {pct(fld)}")
    print(f"\nSaved: {OUT_DIR / 'osm_cafes.csv'}")


if __name__ == "__main__":
    main()
