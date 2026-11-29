"""
Build the cafe data file bundled into the Kafio app.

Input : output/osm_cafes.csv   (from fetch_osm_cafes.py)
Fetch : OSM locality points (suburb / neighbourhood / quarter) in Bangalore -> output/osm_localities.json (cached)
Output: ../app/src/data/cafes.json

- Assigns each cafe an `area` = nearest OSM locality point within 3 km (if OSM addr:suburb is missing)
- Drops unnamed places and `cyber_cafe`-only entries (D12: xerox/browsing centres, hidden by default)

Data © OpenStreetMap contributors, ODbL.
Usage: python build_app_data.py [--refresh-localities]
"""

import csv
import json
import math
import re
import sys
from collections import Counter
from difflib import SequenceMatcher
from pathlib import Path

import requests

from fetch_osm_cafes import guess_categories
from overture import PARQUET, fix_text, load_candidates, norm_name

HERE = Path(__file__).parent
OUT_DIR = HERE / "output"
LOCALITIES = OUT_DIR / "osm_localities.json"
OVERRIDES = HERE / "category_overrides.csv"  # hand-verified categories; always win
LOCATIONS = HERE / "location_overrides.csv"  # hand-verified exact pins
MERGES = HERE / "merge_cafes.csv"  # hand-verified duplicates the automatic rules miss
MANUAL = HERE / "manual_cafes.csv"  # hand-added cafes missing from OSM + Overture
CLOSED = HERE / "closed_cafes.csv"  # hand-verified permanently closed places; removed from the app
DETAILS = HERE / "cafe_details.csv"  # hand-verified extra details (price…) from visits / owners
APP_DATA = HERE.parent / "app" / "src" / "data" / "cafes.json"
BBOX = (12.80, 77.40, 13.15, 77.80)
MAX_AREA_KM = 3.0


def haversine_km(lat1, lon1, lat2, lon2):
    lat1, lon1, lat2, lon2 = map(math.radians, (lat1, lon1, lat2, lon2))
    d = math.sin((lat2 - lat1) / 2) ** 2 + math.cos(lat1) * math.cos(lat2) * math.sin((lon2 - lon1) / 2) ** 2
    return 6371 * 2 * math.asin(math.sqrt(d))


def fetch_localities():
    s, w, n, e = BBOX
    q = f"""[out:json][timeout:120];
(
  node["place"~"suburb|neighbourhood|quarter"]["name"]({s},{w},{n},{e});
);
out body;"""
    for url in ("https://overpass-api.de/api/interpreter", "https://overpass.kumi.systems/api/interpreter"):
        for _ in range(3):
            try:
                r = requests.post(url, data={"data": q}, headers={"User-Agent": "cafe-discovery-prototype/0.1"}, timeout=180)
                if r.status_code == 200:
                    els = r.json()["elements"]
                    locs = [{"name": el["tags"].get("name:en") or el["tags"]["name"], "place": el["tags"]["place"],
                             "lat": el["lat"], "lon": el["lon"]} for el in els]
                    LOCALITIES.write_text(json.dumps(locs, ensure_ascii=False, indent=1), encoding="utf-8")
                    return locs
                print("HTTP", r.status_code, "- retrying")
            except requests.RequestException as ex:
                print(ex, "- retrying")
    sys.exit("Could not fetch localities from Overpass.")


def assign_area(lat, lon, locs, weight):
    best = min(locs, key=lambda l: haversine_km(lat, lon, l["lat"], l["lon"]) + weight.get(l["place"], 0.5))
    return best["name"] if haversine_km(lat, lon, best["lat"], best["lon"]) <= MAX_AREA_KM else ""


# OSM names some localities just "Sector 7" / "5th Phase" — meaningless on their own.
GENERIC_AREA = re.compile(r"(?i)^((sector|block|stage|phase)\s*\w+|\d+(st|nd|rd|th)\s+(sector|block|stage|phase))$")
# Known parents checked first (name, max km from its OSM point); then nearest suburb
AREA_PARENTS = [("HSR Layout", 2.5), ("Yelahanka New Town", 3.0), ("Yelahanka", 3.5)]


def qualify_area(cafe, locs):
    """'Sector 7' → 'HSR Layout Sector 7' using the nearest known parent / suburb."""
    area = cafe["area"]
    if not GENERIC_AREA.match(area):
        return area
    dist = lambda l: haversine_km(cafe["lat"], cafe["lon"], l["lat"], l["lon"])
    for name, max_km in AREA_PARENTS:
        loc = next((l for l in locs if l["name"] == name), None)
        if loc and dist(loc) <= max_km:
            return f"{name} {area}"
    sub = min((l for l in locs if l["place"] == "suburb"), key=dist, default=None)
    return f"{sub['name']} {area}" if sub and dist(sub) <= MAX_AREA_KM else area


def same_place(a_name, a_lat, a_lon, b_name, b_lat, b_lon, chain=False) -> bool:
    d = haversine_km(a_lat, a_lon, b_lat, b_lon) * 1000
    na, nb = norm_name(a_name), norm_name(b_name)
    contains = len(na) >= 4 and len(nb) >= 4 and (na in nb or nb in na)
    # chains have real branches close together → stricter distance
    if na == nb or contains:
        return d <= (150 if chain else 400)
    return d <= 120 and SequenceMatcher(None, na, nb).ratio() >= 0.8


class Grid:
    """Tiny spatial index (~440 m cells) for de-duplication."""

    def __init__(self):
        self.cells = {}

    def key(self, lat, lon):
        return (int(lat / 0.004), int(lon / 0.004))

    def add(self, item):
        self.cells.setdefault(self.key(item["lat"], item["lon"]), []).append(item)

    def near(self, lat, lon):
        ky, kx = self.key(lat, lon)
        for dy in (-1, 0, 1):
            for dx in (-1, 0, 1):
                yield from self.cells.get((ky + dy, kx + dx), [])


def name_rules(name, cats):
    """Extra name rules applied to every source."""
    words = re.findall(r"[a-z0-9]+", name.lower())
    if ("board" in words or any(w.startswith("boardgame") for w in words)) and "board_game" not in cats             and not re.search(r"coffee board|board layout", name.lower()):
        cats = ["board_game"] + cats
    return cats


FIELDS = ("address", "hours", "phone", "website", "instagram", "brand")
SRC_RANK = {"manual": 4, "osm+overture": 3, "osm": 2, "overture": 1}


def richness(c):
    return (SRC_RANK.get(c["src"], 0), sum(1 for f in FIELDS if c[f]))


def dedupe(cafes):
    """Merge records that are the same cafe: identical normalised name within 100 m,
    or one name containing the other (≥5 letters) within 30 m. Keeps the richer record, fills gaps."""
    grid = Grid()
    for c in cafes:
        grid.add(c)
    gone = set()
    merged = 0
    for c in sorted(cafes, key=richness, reverse=True):
        if c["id"] in gone:
            continue
        nc = norm_name(c["name"])
        for o in list(grid.near(c["lat"], c["lon"])):
            if o is c or o["id"] in gone:
                continue
            no = norm_name(o["name"])
            d = haversine_km(c["lat"], c["lon"], o["lat"], o["lon"]) * 1000
            same = (nc and nc == no and d <= 100) or (
                len(nc) >= 5 and len(no) >= 5 and (nc in no or no in nc) and d <= 30)
            if not same:
                continue
            for f in FIELDS:
                if not c[f] and o[f]:
                    c[f] = o[f]
            for cat in o["categories"]:
                if cat not in c["categories"]:
                    c["categories"].append(cat)
            gone.add(o["id"])
            merged += 1
    # same name + same *specific* address = same cafe even if the pins are far apart
    # (Overture often has one place several times with scattered pins). Vague addresses such as
    # "Outer Ring Road" are skipped: chains genuinely have several outlets on one road.
    by_addr = {}
    for c in sorted((c for c in cafes if c["id"] not in gone), key=richness, reverse=True):
        a = re.sub(r"[^a-z0-9]", "", c["address"].lower())[:40]
        has_num = bool(re.search(r"\d", a))
        specific = (len(a) >= 18 and has_num) or len(a) >= 30
        # non-chains: shorter addresses still count when the pins are close (≤ 1.5 km)
        looser = "chain" not in c["categories"] and ((len(a) >= 12 and has_num) or len(a) >= 20)
        if not (specific or looser):
            continue
        max_km = 10 if specific else 1.5
        key = (norm_name(c["name"]), a)
        keep = by_addr.get(key)
        if keep is None:
            by_addr[key] = c
            continue
        if haversine_km(c["lat"], c["lon"], keep["lat"], keep["lon"]) > max_km:
            continue
        for f in FIELDS:
            if not keep[f] and c[f]:
                keep[f] = c[f]
        for cat in c["categories"]:
            if cat not in keep["categories"]:
                keep["categories"].append(cat)
        gone.add(c["id"])
        merged += 1
    return [c for c in cafes if c["id"] not in gone], merged


# Central Bangalore's high streets aren't localities in OSM — use the cafe's own address there.
CBD = (12.9740, 77.6070)
STREETS = [
    (r"\b(m\.?\s?g\.?\s?road|mahatma gandhi r(oa)?d)\b", "MG Road"),
    (r"\bbrigade r(oa)?d\b", "Brigade Road"),
    (r"\bchurch st(reet)?\b", "Church Street"),
    (r"\bresidency r(oa)?d\b", "Residency Road"),
    (r"\bst\.?\s?marks? r(oa)?d\b", "St. Marks Road"),
    (r"\blavelle r(oa)?d\b", "Lavelle Road"),
    (r"\bcommercial st(reet)?\b", "Commercial Street"),
    (r"\bcunningham r(oa)?d\b", "Cunningham Road"),
    (r"\brichmond r(oa)?d\b", "Richmond Road"),
    (r"\bmuseum r(oa)?d\b", "Museum Road"),
    (r"\bvittal mallya r(oa)?d\b", "Vittal Mallya Road"),
]


def street_area(cafe):
    """First-mentioned central high street in the address (within 2.5 km of the CBD), else None."""
    if haversine_km(cafe["lat"], cafe["lon"], *CBD) > 2.5:
        return None
    a = cafe["address"].lower()
    hits = [(m.start(), label) for pat, label in STREETS for m in [re.search(pat, a)] if m]
    return min(hits)[1] if hits else None


def main():
    if LOCALITIES.exists() and "--refresh-localities" not in sys.argv:
        locs = json.loads(LOCALITIES.read_text(encoding="utf-8"))
    else:
        locs = fetch_localities()
    # Prefer suburbs over tiny neighbourhoods when distances are similar
    weight = {"suburb": 0.0, "quarter": 0.3, "neighbourhood": 0.5}

    # ── 1. OpenStreetMap ──
    rows = list(csv.DictReader(open(OUT_DIR / "osm_cafes.csv", encoding="utf-8")))
    cafes, dropped = [], 0
    grid = Grid()
    for r in rows:
        r["name"] = fix_text(r["name"])
        kind = r["osm_amenity"]
        tags = {"name": r["name"], "brand": r["brand"], "cuisine": r["cuisine"]}
        if kind in ("coffee", "tea", "video_games"):
            tags["shop"] = kind
        elif kind == "amusement_arcade":
            tags["leisure"] = kind
        else:
            tags["amenity"] = kind
        cats = name_rules(r["name"], guess_categories(tags))
        if not r["name"] or cats == ["cyber_cafe"] or re.search(r"(?i)\b(cafeteria|canteen)\b", r["name"]):
            dropped += 1
            continue
        lat, lon = float(r["lat"]), float(r["lon"])
        cafe = {
            "id": r["osm_id"].replace("/", "-"),
            "name": r["name"],
            "lat": lat,
            "lon": lon,
            "categories": [c for c in cats if c != "cyber_cafe"],
            "area": r["area"] or assign_area(lat, lon, locs, weight),
            "address": r["address"],
            "hours": r["opening_hours"],
            "phone": r["phone"],
            "website": r["website"],
            "instagram": r["instagram"],
            "wifi": r["wifi"] in ("wlan", "yes", "free", "wifi"),
            "outdoor": r["outdoor_seating"] == "yes",
            "wheelchair": r["wheelchair"] == "yes",
            "veg": r["diet_vegetarian"] in ("only", "yes"),
            "brand": r["brand"],
            "src": "osm",
        }
        cafes.append(cafe)
        grid.add(cafe)
    osm_count = len(cafes)

    # ── 2. Overture Maps (Meta / Microsoft / Foursquare) — merge or add ──
    merged = added = 0
    if PARQUET.exists():
        for o in sorted(load_candidates(), key=lambda x: -x["confidence"]):
            match = next((c for c in grid.near(o["lat"], o["lon"])
                          if same_place(c["name"], c["lat"], c["lon"], o["name"], o["lat"], o["lon"],
                                        chain="chain" in c["categories"] or bool(o["brand"]))), None)
            if match:
                # fill gaps in the existing record, never overwrite
                for f in ("address", "phone", "website", "instagram", "brand"):
                    if not match[f] and o[f]:
                        match[f] = o[f]
                if o["gaming"] and "gaming" not in match["categories"]:
                    match["categories"].insert(0, "gaming")
                if match["src"] == "osm":
                    match["src"] = "osm+overture"
                    merged += 1
                continue
            tags = {"name": o["name"], "amenity": "cafe"}
            if o["ov_cat"] in ("tea_room", "bubble_tea_shop"):
                tags["shop"] = "tea"
            cats = [c for c in guess_categories(tags) if c != "cyber_cafe"]
            if o["gaming"] and "gaming" not in cats:
                cats = ["gaming"] + [c for c in cats if c != "coffee_shop"]
            cats = name_rules(o["name"], cats)
            cafe = {
                "id": "ov-" + o["src_id"][:16],
                "name": o["name"],
                "lat": o["lat"],
                "lon": o["lon"],
                "categories": cats,
                "area": assign_area(o["lat"], o["lon"], locs, weight),
                "address": o["address"],
                "hours": "",
                "phone": o["phone"],
                "website": o["website"],
                "instagram": o["instagram"],
                "wifi": False,
                "outdoor": False,
                "wheelchair": False,
                "veg": False,
                "brand": o["brand"],
                "src": "overture",
            }
            cafes.append(cafe)
            grid.add(cafe)
            added += 1
    else:
        print(f"(Overture file not found: {PARQUET} — skipping. See overture.py for the download command.)")

    # ── 2b. Hand-added cafes (missing from both sources) ──
    manual_added = 0
    for m in csv.DictReader(open(MANUAL, encoding="utf-8")) if MANUAL.exists() else []:
        lat, lon = float(m["lat"]), float(m["lon"])
        if any(same_place(c["name"], c["lat"], c["lon"], m["name"], lat, lon) for c in grid.near(lat, lon)):
            print(f"Manual cafe already in data, skipped: {m['name']}")
            continue
        cafe = {
            "id": m["id"], "name": m["name"], "lat": lat, "lon": lon,
            "categories": [x for x in m["categories"].split(";") if x],
            "area": assign_area(lat, lon, locs, weight), "address": m["address"], "hours": "",
            "phone": m["phone"], "website": m["website"], "instagram": m["instagram"],
            "wifi": False, "outdoor": False, "wheelchair": False, "veg": False, "brand": "", "src": "manual",
        }
        cafes.append(cafe)
        grid.add(cafe)
        manual_added += 1
    print(f"Manual cafes added: {manual_added}")

    # ── 2c. Merge duplicates *within* the data (e.g. the same cafe mapped twice in OSM) ──
    cafes, dup_merged = dedupe(cafes)
    print(f"Duplicates merged: {dup_merged}")

    by_id = {c["id"]: c for c in cafes}
    hand_merged = 0
    for m in csv.DictReader(open(MERGES, encoding="utf-8")) if MERGES.exists() else []:
        keep, drop = by_id.get(m["keep_id"]), by_id.get(m["drop_id"])
        if not keep or not drop:
            print(f"Hand merge skipped (id not found): {m['keep_id']} / {m['drop_id']}")
            continue
        for f in FIELDS:
            if not keep[f] and drop[f]:
                keep[f] = drop[f]
        for cat in drop["categories"]:
            if cat not in keep["categories"]:
                keep["categories"].append(cat)
        if m["name"]:
            keep["name"] = m["name"]
        cafes = [c for c in cafes if c["id"] != drop["id"]]
        hand_merged += 1
    print(f"Hand merges applied: {hand_merged}")

    closed = {r["id"] for r in csv.DictReader(open(CLOSED, encoding="utf-8"))} if CLOSED.exists() else set()
    before = len(cafes)
    cafes = [c for c in cafes if c["id"] not in closed]
    print(f"Closed (hand list) removed: {before - len(cafes)}/{len(closed)}")

    pins = {r["id"]: r for r in csv.DictReader(open(LOCATIONS, encoding="utf-8"))} if LOCATIONS.exists() else {}
    for c in cafes:
        if c["id"] in pins:
            c["lat"], c["lon"] = float(pins[c["id"]]["lat"]), float(pins[c["id"]]["lon"])
    print(f"Pin corrections applied: {sum(1 for c in cafes if c['id'] in pins)}/{len(pins)}")

    # areas last, so merged records (which may have gained an address) get the best label
    for c in cafes:
        c["area"] = street_area(c) or qualify_area(c, locs)

    # ── 3. Hand-verified overrides always win ──
    overrides = {o["id"]: o for o in csv.DictReader(open(OVERRIDES, encoding="utf-8"))} if OVERRIDES.exists() else {}
    overridden = 0
    for c in cafes:
        if c["id"] in overrides:
            c["categories"] = [x for x in overrides[c["id"]]["categories"].split(";") if x]
            overridden += 1

    # ── 4. Hand-verified details (price etc.) ──
    details = {d["id"]: d for d in csv.DictReader(open(DETAILS, encoding="utf-8"))} if DETAILS.exists() else {}
    for c in cafes:
        d = details.get(c["id"])
        if d:
            c["price"] = d["price"]
            c["priceShort"] = d["price_short"]
    print(f"Hand details applied: {sum(1 for c in cafes if c['id'] in details)}/{len(details)}")

    cafes.sort(key=lambda c: c["name"].lower())
    APP_DATA.parent.mkdir(parents=True, exist_ok=True)
    APP_DATA.write_text(json.dumps(cafes, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")
    with_area = sum(1 for c in cafes if c["area"])
    cat_count = Counter(x for c in cafes for x in c["categories"])
    print(f"Localities: {len(locs)}")
    print(f"OSM cafes: {osm_count} (dropped {dropped} unnamed / cyber-cafe-only)")
    print(f"Overture: merged into OSM records {merged}, new cafes added {added}")
    print(f"Hand overrides applied: {overridden}/{len(overrides)}")
    print(f"TOTAL cafes exported: {len(cafes)}  | with area {100 * with_area / len(cafes):.0f}%")
    print("Categories:", dict(cat_count.most_common()))
    print(f"Saved: {APP_DATA} ({APP_DATA.stat().st_size // 1024} KB)")


if __name__ == "__main__":
    main()
