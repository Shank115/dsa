"""
Load cafe candidates from the Overture Maps places download (includes Meta, Microsoft and Foursquare data).

Download first (≈40 MB, ~2 min):
  overturemaps download --bbox=77.40,12.80,77.80,13.15 -f geoparquet -t place -o output/overture_places_blr.parquet

Licences: CDLA-Permissive-2.0 (Overture/Meta/Microsoft), Apache-2.0 (Foursquare), CC0 (AllThePlaces).
Attribution required in the app: "© Overture Maps Foundation".
"""

import re
from pathlib import Path

import duckdb

PARQUET = Path(__file__).parent / "output" / "overture_places_blr.parquet"
MIN_CONFIDENCE = 0.5

CAFE_TYPES = ("cafe", "coffee_shop", "tea_room", "bubble_tea_shop", "coffee_roastery")
GAMING_TYPES = ("arcade", "internet_cafe")
GAME_WORDS = re.compile(r"\b(gaming|gamer|gamers|game ?zone|games? (cafe|lounge|arena)|esports?|playstation|ps5|lan)\b")
CAFE_WORDS = re.compile(r"\b(cafe|café|caffe|coffee|chai|chaay?|brew|espresso|tea ?(house|room|bar))\b")


def load_candidates() -> list[dict]:
    con = duckdb.connect()
    con.execute("INSTALL spatial; LOAD spatial;")
    rows = con.execute(
        f"""
        SELECT id, names.primary AS name, ST_Y(geometry) AS lat, ST_X(geometry) AS lon, confidence,
               taxonomy.primary AS cat, coalesce(taxonomy.alternates, []) AS alts,
               coalesce(websites, []) AS websites, coalesce(socials, []) AS socials, coalesce(phones, []) AS phones,
               addresses, brand.names.primary AS brand, operating_status,
               list_transform(sources, lambda s: s.dataset) AS datasets
        FROM '{PARQUET.as_posix()}'
        WHERE names.primary IS NOT NULL
          AND coalesce(operating_status, 'open') = 'open'
          AND confidence >= {MIN_CONFIDENCE}
          AND (
                taxonomy.primary IN {CAFE_TYPES}
             OR list_has_any(coalesce(taxonomy.alternates, []), ['cafe', 'coffee_shop', 'tea_room'])
             OR taxonomy.primary IN {GAMING_TYPES}
             OR taxonomy.primary IN ('restaurant', 'bakery', 'dessert_shop', 'bookstore', 'art_school', 'arts_and_crafts')
          )
        """
    ).fetchall()
    cols = ["id", "name", "lat", "lon", "confidence", "cat", "alts", "websites", "socials", "phones",
            "addresses", "brand", "operating_status", "datasets"]
    out = []
    for r in rows:
        d = dict(zip(cols, r))
        name = fix_text(d["name"])
        lname = name.lower()
        if NOT_CAFE.search(lname):
            continue
        is_cafe_type = d["cat"] in CAFE_TYPES or any(a in ("cafe", "coffee_shop", "tea_room") for a in d["alts"])
        is_gaming = (d["cat"] in GAMING_TYPES or "cafe" in lname or "lounge" in lname) and bool(GAME_WORDS.search(lname))
        # restaurants/bakeries/bookstores/art places only if the name says it's a cafe
        named_cafe = bool(CAFE_WORDS.search(lname))
        if not (is_cafe_type or is_gaming or named_cafe):
            continue
        if d["cat"] == "internet_cafe" and not is_gaming:
            continue  # xerox / browsing centres (D12)
        addr = (d["addresses"] or [{}])[0] or {}
        instagram = next((s for s in d["socials"] if "instagram.com" in s), "")
        out.append({
            "src_id": d["id"],
            "name": name,
            "lat": round(d["lat"], 7),
            "lon": round(d["lon"], 7),
            "confidence": round(d["confidence"], 2),
            "ov_cat": d["cat"],
            "gaming": is_gaming,
            "address": fix_text(addr.get("freeform") or ""),
            "phone": d["phones"][0] if d["phones"] else "",
            "website": next((w for w in d["websites"] if "instagram.com" not in w and "facebook.com" not in w), ""),
            "instagram": instagram,
            "brand": d["brand"] or "",
            "datasets": ",".join(sorted(set(d["datasets"] or []) - {"Overture"})),
        })
    return out


NOT_CAFE = re.compile(
    r"\b(mcdonald'?s|kfc|domino'?s|burger king|pizza hut|subway|cafeteria|canteen|mess|layout|road|nagar|cross|"
    r"main road|block|stage|phase|apartments?|residency|pg|hostel|lodge|lodging|xerox|hospital|clinic)\b"
)


def fix_text(s: str) -> str:
    """Repair names where an accented letter was lost (e.g. 'Caf\ufffd Coffee Day')."""
    s = s.strip()
    s = re.sub(r"(?i)\bcaf\ufffd", "Café", s)
    return re.sub(r"\s*\ufffd\s*", " - ", s).strip(" -")


STOP = {"cafe", "café", "caffe", "the", "coffee", "and", "&", "co", "bangalore", "bengaluru", "restaurant", "by", "a"}


def norm_name(n: str) -> str:
    words = re.findall(r"[a-z0-9]+", n.lower().replace("é", "e"))
    core = [w for w in words if w not in STOP]
    return " ".join(core or words)
