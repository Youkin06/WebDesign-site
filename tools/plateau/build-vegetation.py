"""航空写真（public/models/sfc-ground.jpg）から、木と芝生の場所を読み取る。

使い方（numpy と Pillow が要る）:
  python3 tools/plateau/build-vegetation.py public/models

出力:
  sfc-trees.json  木の位置（m）・樹冠の半径・種類（0=広葉樹、1=針葉樹）・写真の色
  sfc-grass.png   芝生の濃さ（白いほど草が多い）。地図の範囲と同じ向き（上が北）

読み取り方:
  - 建物・道・駐車場・池・グラウンドは sfc-campus.json の形で除く
  - 木：暗めで、模様が細かい（明るさのばらつきが大きい）ところ
  - 芝生：木ではなく、模様がなめらかで、緑か枯れ草色のところ
"""

import json
import sys
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw, ImageFilter

N = 1024  # 解析の解像度（800m / 1024px ≒ 0.78m）
CELL = 5.0  # 木を置く升目（m）


def box(a, r):
  # 一辺 2r+1 の平均（積分画像で求める）
  p = np.pad(a, r + 1, mode="edge")
  c = p.cumsum(0).cumsum(1)
  k = 2 * r + 1
  s = c[k:, k:] - c[:-k, k:] - c[k:, :-k] + c[:-k, :-k]
  return s[: a.shape[0], : a.shape[1]] / (k * k)


def main():
  root = Path(sys.argv[1])
  data = json.loads((root / "sfc-campus.json").read_text())
  half = data["half"]
  img = Image.open(root / "sfc-ground.jpg").convert("RGB").resize((N, N), Image.LANCZOS)
  rgb = np.asarray(img).astype(np.float32) / 255
  r, g, b = rgb[..., 0], rgb[..., 1], rgb[..., 2]
  lum = 0.3 * r + 0.59 * g + 0.11 * b
  mx = rgb.max(-1)
  sat = (mx - rgb.min(-1)) / np.maximum(mx, 1e-3)
  exg = 2 * g - r - b
  tex = np.sqrt(np.maximum(box(lum**2, 3) - box(lum, 3) ** 2, 0))

  # 除く場所
  px = lambda x, y: (((x + half) / (2 * half)) * N, ((half - y) / (2 * half)) * N)
  m2px = N / (2 * half)
  block = Image.new("L", (N, N), 0)
  d = ImageDraw.Draw(block)
  ring = lambda pts: [px(pts[i], pts[i + 1]) for i in range(0, len(pts), 2)]
  for bld in data["buildings"]:
    d.polygon(ring(bld["rings"][0]), fill=255, outline=255, width=2)
  for p in data["roads"] + data["areas"]["parking"] + data["areas"]["water"] + data["areas"]["pitch"]:
    d.polygon(ring(p), fill=255)
  for p in data["paths"]:
    d.line(ring(p["pts"]), fill=255, width=max(1, int((p["w"] + 1) * m2px)))
  blocked = np.asarray(block.filter(ImageFilter.MaxFilter(3))) > 0

  tree = (~blocked) & (tex > 0.05) & (lum < 0.5) & ((sat > 0.1) | (lum < 0.22))
  tree = box(tree.astype(np.float32), 2) > 0.5
  grass = (~blocked) & (~tree) & (tex < 0.045) & (lum > 0.2) & (lum < 0.7) & (sat > 0.14) & ((exg > 0.02) | ((r > g * 0.95) & (g > b * 1.08)))

  # 木：升目ごとに、木の画素が多ければ 1 本置く
  rng = np.random.default_rng(5)
  c = int(CELL * m2px)
  trees = []
  for j in range(0, N - c, c):
    for i in range(0, N - c, c):
      t = tree[j : j + c, i : i + c]
      frac = t.mean()
      if frac < 0.45:
        continue
      ys, xs = np.nonzero(t)
      cy, cx = ys.mean() + j + rng.uniform(-1, 1), xs.mean() + i + rng.uniform(-1, 1)
      col = rgb[j : j + c, i : i + c][t].mean(0)
      cl = 0.3 * col[0] + 0.59 * col[1] + 0.11 * col[2]
      conifer = col[1] >= col[0] * 0.98 and cl < 0.3
      x = cx / N * 2 * half - half
      y = half - cy / N * 2 * half
      rad = 2.4 + 1.8 * frac + rng.uniform(-0.4, 0.6)
      trees.append([round(x, 1), round(y, 1), round(rad, 1), int(conifer), "#%02x%02x%02x" % tuple(int(v * 255) for v in col)])

  (root / "sfc-trees.json").write_text(json.dumps({"half": half, "trees": trees}, separators=(",", ":")))
  gimg = Image.fromarray((grass * 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(1.2))
  gimg.save(root / "sfc-grass.png", optimize=True)
  print(f"木 {len(trees)} 本（針葉樹 {sum(t[3] for t in trees)}）、芝生 {grass.mean() * 100:.1f}%")


main()
