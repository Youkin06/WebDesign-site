"""PLATEAU（藤沢市 2025年度）と OpenStreetMap から、SFC の 3D マップのデータを作る。

使い方（Python 3.10 以上、標準ライブラリだけで動く）:
  python3 tools/plateau/build-sfc-model.py <PLATEAU の udx フォルダ> <OSM の JSON> public/models/sfc-campus.json

- PLATEAU: https://www.geospatial.jp/ckan/dataset/plateau-14205-fujisawa-shi-2025
  （CityGML の zip から udx/bldg・udx/tran・udx/dem の SFC 周辺のファイルを取り出して使う）
- OSM: Overpass API で取った建物名・池・緑地・道（out geom の JSON）
"""

import json
import math
import re
import sys
from pathlib import Path

# 地図の中心と範囲（中心から東西南北に HALF メートル）
LAT0, LON0 = 35.3888, 139.4278
HALF = 400
GRID = 4  # 地形の格子の間隔（m）
M_LAT = 110_950
M_LON = 111_320 * math.cos(math.radians(LAT0))

POS = re.compile(r"<gml:posList>([^<]+)</gml:posList>")


def xy(lat, lon):
  return (lon - LON0) * M_LON, (lat - LAT0) * M_LAT


def inside(x, y, pad=0):
  return -HALF - pad <= x <= HALF + pad and -HALF - pad <= y <= HALF + pad


def triples(text):
  v = [float(t) for t in text.split()]
  return [(v[i], v[i + 1], v[i + 2]) for i in range(0, len(v), 3)]


def flat(ring):
  # 閉じた環の最後の点は落とし、0.1m 単位に丸める
  pts = ring[:-1] if ring[0] == ring[-1] else ring
  out = []
  for x, y in pts:
    out += [round(x, 1), round(y, 1)]
  return out


def buildings(udx):
  out = []
  for f in sorted((udx / "bldg").glob("*_bldg_6697_op.gml")):
    s = f.read_text()
    for chunk in s.split("<bldg:Building ")[1:]:
      edge = chunk.split("</bldg:lod0RoofEdge>")[0]
      solid = chunk.split("<bldg:lod1Solid>")[1].split("</bldg:lod1Solid>")[0] if "<bldg:lod1Solid>" in chunk else ""
      if not solid:
        continue
      zs = [p[2] for m in POS.findall(solid) for p in triples(m)]
      base, top = min(zs), max(zs)
      rings = []
      for poly in edge.split("<gml:Polygon")[1:]:
        ext = poly.split("</gml:exterior>")[0]
        holes = poly.split("<gml:interior>")[1:]
        for part in [ext] + holes:
          m = POS.search(part)
          if m:
            rings.append([xy(a, b) for a, b, _ in triples(m.group(1))])
        break  # 1棟は外周1つ（と穴）として扱う
      if not rings:
        continue
      cx = sum(p[0] for p in rings[0]) / len(rings[0])
      cy = sum(p[1] for p in rings[0]) / len(rings[0])
      if not inside(cx, cy):
        continue
      out.append({"base": round(base, 1), "h": round(top - base, 1), "rings": [flat(r) for r in rings]})
  return out


def roads(udx):
  out = []
  for f in sorted((udx / "tran").glob("*_tran_6697.gml")):
    s = f.read_text()
    for chunk in s.split("<tran:Road ")[1:]:
      surf = chunk.split("</tran:lod1MultiSurface>")[0]
      for poly in surf.split("<gml:Polygon")[1:]:
        m = POS.search(poly)
        if not m:
          continue
        ring = [xy(a, b) for a, b, _ in triples(m.group(1))]
        if any(inside(x, y) for x, y in ring):
          out.append(flat(ring))
  return out


def terrain(udx):
  n = HALF * 2 // GRID + 1
  h = [[None] * n for _ in range(n)]
  tri = re.compile(r"<gml:Triangle>.*?<gml:posList>([^<]+)</gml:posList>", re.S)
  lat_lo, lat_hi = LAT0 - (HALF + 20) / M_LAT, LAT0 + (HALF + 20) / M_LAT
  lon_lo, lon_hi = LON0 - (HALF + 20) / M_LON, LON0 + (HALF + 20) / M_LON
  for f in sorted((udx / "dem").glob("*.gml")):
    with f.open() as fp:
      buf = ""
      while True:
        block = fp.read(1 << 24)
        if not block:
          break
        buf += block
        cut = buf.rfind("</gml:Triangle>")
        if cut < 0:
          continue
        body, buf = buf[: cut + 15], buf[cut + 15 :]
        for m in tri.finditer(body):
          p = triples(m.group(1))[:3]
          if not all(lat_lo <= a <= lat_hi and lon_lo <= b <= lon_hi for a, b, _ in p):
            continue
          q = [(*xy(a, b), z) for a, b, z in p]
          rasterize(q, h, n)
  # 穴は近くの値で埋める
  for _ in range(n):
    empty = False
    for j in range(n):
      for i in range(n):
        if h[j][i] is None:
          nb = [h[jj][ii] for jj, ii in ((j - 1, i), (j + 1, i), (j, i - 1), (j, i + 1)) if 0 <= jj < n and 0 <= ii < n and h[jj][ii] is not None]
          if nb:
            h[j][i] = sum(nb) / len(nb)
          else:
            empty = True
    if not empty:
      break
  lo = min(min(r) for r in h)
  # 南から北へ、西から東へ。0.1m 単位の整数
  return {"size": n, "step": GRID, "min": round(lo, 1), "data": [round((v - lo) * 10) for r in h for v in r]}


def rasterize(q, h, n):
  (x1, y1, z1), (x2, y2, z2), (x3, y3, z3) = q
  d = (y2 - y3) * (x1 - x3) + (x3 - x2) * (y1 - y3)
  if abs(d) < 1e-9:
    return
  i0 = max(0, math.ceil((min(x1, x2, x3) + HALF) / GRID))
  i1 = min(n - 1, math.floor((max(x1, x2, x3) + HALF) / GRID))
  j0 = max(0, math.ceil((min(y1, y2, y3) + HALF) / GRID))
  j1 = min(n - 1, math.floor((max(y1, y2, y3) + HALF) / GRID))
  for j in range(j0, j1 + 1):
    y = j * GRID - HALF
    for i in range(i0, i1 + 1):
      x = i * GRID - HALF
      a = ((y2 - y3) * (x - x3) + (x3 - x2) * (y - y3)) / d
      b = ((y3 - y1) * (x - x3) + (x1 - x3) * (y - y3)) / d
      c = 1 - a - b
      if a >= -1e-6 and b >= -1e-6 and c >= -1e-6:
        h[j][i] = a * z1 + b * z2 + c * z3


def osm(path):
  d = json.loads(Path(path).read_text())
  areas = {"campus": [], "water": [], "wood": [], "field": [], "pitch": [], "parking": []}
  paths, names, labels = [], [], {}
  for e in d["elements"]:
    t = e.get("tags", {})
    if e["type"] == "relation" and t.get("amenity") == "university":
      parts = [[xy(p["lat"], p["lon"]) for p in m["geometry"]] for m in e["members"] if m.get("role") == "outer" and "geometry" in m]
      areas["campus"] += [flat(r) for r in stitch(parts)]
      continue
    if e["type"] == "node":
      labels[t["name"]] = [round(v, 1) for v in xy(e["lat"], e["lon"])]
      continue
    if "geometry" not in e:
      continue
    ring = [xy(p["lat"], p["lon"]) for p in e["geometry"]]
    if not any(inside(x, y, 50) for x, y in ring):
      continue
    if "highway" in t:
      w = {"tertiary": 7, "unclassified": 5, "residential": 5, "service": 4, "pedestrian": 4}.get(t["highway"], 2)
      paths.append({"w": w, "pts": [v for p in ring for v in (round(p[0], 1), round(p[1], 1))]})
    elif t.get("natural") == "water":
      areas["water"].append(flat(ring))
      if "name" in t:
        labels[t["name"]] = center(ring)
    elif t.get("natural") in ("wood", "scrub") or t.get("landuse") in ("forest",):
      areas["wood"].append(flat(ring))
    elif t.get("landuse") in ("farmland", "meadow", "grass", "orchard"):
      areas["field"].append(flat(ring))
    elif t.get("leisure") in ("pitch", "track"):
      areas["pitch"].append(flat(ring))
    elif t.get("amenity") == "parking":
      areas["parking"].append(flat(ring))
    if "building" in t and "name" in t:
      x, y = center(ring)
      names.append({"name": t["name"], "x": x, "y": y, "ring": ring})
      labels[t["name"]] = [x, y]
  return areas, paths, names, labels


def center(ring):
  pts = ring[:-1] if ring[0] == ring[-1] else ring
  return [round(sum(p[0] for p in pts) / len(pts), 1), round(sum(p[1] for p in pts) / len(pts), 1)]


def stitch(parts):
  # relation の外周の way をつないで、閉じた環にする
  rings = []
  parts = [p for p in parts if p]
  while parts:
    ring = parts.pop(0)
    while ring[0] != ring[-1]:
      for k, p in enumerate(parts):
        if p[0] == ring[-1]:
          ring += p[1:]
        elif p[-1] == ring[-1]:
          ring += p[::-1][1:]
        else:
          continue
        parts.pop(k)
        break
      else:
        break
    rings.append(ring)
  return rings


def point_in(x, y, pts):
  c = False
  for k in range(len(pts) // 2):
    x1, y1 = pts[2 * k], pts[2 * k + 1]
    x2, y2 = pts[(2 * k + 2) % len(pts)], pts[(2 * k + 3) % len(pts)]
    if (y1 > y) != (y2 > y) and x < (x2 - x1) * (y - y1) / (y2 - y1) + x1:
      c = not c
  return c


def main():
  udx, osm_path, out = Path(sys.argv[1]), sys.argv[2], Path(sys.argv[3])
  bl = buildings(udx)
  areas, paths, names, labels = osm(osm_path)
  # OSM の建物名を、重なる PLATEAU の建物に付ける（いちばん大きく重なるもの）
  for nm in names:
    best, score = None, 0
    for b in bl:
      hit = sum(point_in(x, y, b["rings"][0]) for x, y in nm["ring"][:-1]) + 3 * point_in(nm["x"], nm["y"], b["rings"][0])
      if hit > score:
        best, score = b, hit
    if best is not None:
      best.setdefault("osm", []).append(nm["name"])
  data = {
    "source": "PLATEAU 藤沢市 2025年度（国土交通省）、© OpenStreetMap contributors",
    "origin": {"lat": LAT0, "lon": LON0},
    "half": HALF,
    "buildings": bl,
    "roads": roads(udx),
    "areas": areas,
    "paths": paths,
    "labels": labels,
    "terrain": terrain(udx),
  }
  out.write_text(json.dumps(data, ensure_ascii=False, separators=(",", ":")))
  print(f"建物 {len(bl)} 棟、名前付き {sum('osm' in b for b in bl)} 棟、道 {len(data['roads'])}、{out.stat().st_size // 1024} KB")
  for b in bl:
    if "osm" in b:
      print(" ", b["osm"], b["h"], "m")


main()
