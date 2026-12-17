# キャンパスマップの 3D データと素材

キャンパスマップ（`/map`）の 3D 表示で使うファイルと、その出どころ。ファイルは `public/models/` に置く。

| ファイル | 中身 | 出どころ | 利用条件 |
|---|---|---|---|
| `sfc-campus.json` | 建物の形と高さ、地形の高さ、道・池・緑地の形、建物名 | 国土交通省 [PLATEAU 藤沢市 2025年度](https://www.geospatial.jp/ckan/dataset/plateau-14205-fujisawa-shi-2025)（建物 LOD1・道路・地形）、[OpenStreetMap](https://www.openstreetmap.org/copyright)（道・池・緑地・建物名） | PLATEAU：出典を書けば加工・商用も可（PLATEAU サイトポリシー）。OSM：ODbL。「© OpenStreetMap contributors」を表示する |
| `sfc-ground.jpg`、`sfc-ground-wide.jpg` | 地面に貼る航空写真（中心から 400m 四方、1800m 四方） | 国土地理院 [地理院タイル（全国最新写真・シームレス）](https://maps.gsi.go.jp/development/ichiran.html) | 国土地理院コンテンツ利用規約。出典（国土地理院）を表示する |
| `sky.hdr` | 映り込みと環境光に使う空の写真（HDRI） | Poly Haven「Kloofendal 48d Partly Cloudy (Pure Sky)」 | CC0 |
| `concrete.jpg` | 建物の壁のコンクリートの模様（512px に縮小） | Poly Haven「Concrete Wall 008」 | CC0 |
| `leafy-grass.jpg`、`forest-leaves.jpg` | 近くで見たときに地面に重ねる芝生・落ち葉の模様 | Poly Haven「Leafy Grass」「Forest Leaves 02」 | CC0 |
| `sfc-trees.json`、`sfc-grass.png` | 航空写真から読み取った木の位置・大きさ・色と、芝生の場所 | `sfc-ground.jpg` と `sfc-campus.json` から `build-vegetation.py` で作る | 元の素材と同じ |
| `water-normals.jpg` | 池のさざ波 | three.js の examples/textures/waternormals.jpg | MIT（Copyright © 2010-2025 three.js authors） |

木は npm の `@dgreenheck/ez-tree`（MIT）で、ブラウザの中で作っている。草はシェーダーで 1 本ずつ描いている。

地形の高さは、高低差が分かるように 1.7 倍にして表示している（`campus-scene.ts` の `EXAG`）。建物の高さはそのまま。

## `sfc-campus.json` を作り直すとき

1. PLATEAU 藤沢市の CityGML の zip から、次を取り出す
   - `udx/bldg/53390363_bldg_6697_op.gml`、`53390364`、`53390373`、`53390374`
   - `udx/tran/` の同じ 4 つのメッシュ
   - `udx/dem/533903_dem_6697_50_op.gml`
2. Overpass API で SFC 周辺（南西 35.3840,139.4215 〜 北東 35.3935,139.4325）の建物名・池・緑地・道・キャンパスの外周を `out geom` の JSON で取る
3. 次を実行する

```sh
python3 tools/plateau/build-sfc-model.py <取り出した udx フォルダ> <OSM の JSON> public/models/sfc-campus.json
```

## 木と芝生の場所を作り直すとき

`sfc-ground.jpg` か `sfc-campus.json` を変えたら、次を実行する（numpy と Pillow が要る）。

```sh
python3 tools/plateau/build-vegetation.py public/models
```
