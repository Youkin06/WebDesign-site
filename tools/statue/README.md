# 読み込み画面の福沢諭吉像

`statue.html` が3Dモデル（three.js で、台座に立つデフォルメした銅像を組み立てたもの）、
`render.mjs` がそれを1周24コマに書き出す道具。書き出したコマを横に1枚に並べたものが
`public/images/loader/statue.webp` で、読み込み画面（`components/loading-screen.tsx`）はそのコマを順に見せるだけなので、サイトでは3Dのライブラリを読み込まない。

作り直すとき：

```
node tools/statue/render.mjs node_modules/three/build/three.module.js /tmp/statue 24 240
```

できた `f00.png`〜`f23.png` を左から順に横に並べ、WebP（画質 80）で `public/images/loader/statue.webp` に保存する。
three は 3D マップ（#17）で入れたものを使う。
