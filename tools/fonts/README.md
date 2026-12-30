# 日本語フォントを使う字だけに絞る

`subset.py` は、サイトで使っている字（`app/`・`components/`・`lib/`・`content/` の中の文字）と、
ひらがな・カタカナ・英数字・記号だけに日本語フォントを絞って、`public/fonts/` に置く。
フォントは `app/layout.tsx` で `next/font/local` から読む。

**記事を足して新しい漢字が増えたら、作り直す。** 作り直さないと、その字だけ別の字体で出る。

```
pip install fonttools brotli
python3 tools/fonts/subset.py
```

元のフォント（どれも SIL Open Font License 1.1）は Google Fonts 公式の GitHub から自動で取ってくる。
手元にあるなら、そのフォルダを `python3 tools/fonts/subset.py <フォルダ>` のように渡す。

- 画面に出ないコメント（行全体の `//` と `/* */`）の字は集めない
- 絞った字の一覧を `public/fonts/chars.txt` に書き出す
- `check.py` は、サイトの字が `chars.txt` にあるかを確かめる（`./scripts/task.sh check` と CI から動く）。足りなければ、字と場所を出して失敗する
- 元のフォントにもともとない字（Zen Kaku Gothic New のギリシャ文字や「✕」、絵文字など）は、作り直しても別の字体で出る

| ファイル | 元のフォント |
|---|---|
| ZenKakuGothicNew-Medium/Bold/Black.ttf | https://github.com/google/fonts/tree/main/ofl/zenkakugothicnew |
| DelaGothicOne-Regular.ttf | https://github.com/google/fonts/tree/main/ofl/delagothicone |
| RocknRollOne-Regular.ttf | https://github.com/google/fonts/tree/main/ofl/rocknrollone |
| YuseiMagic-Regular.ttf | https://github.com/google/fonts/tree/main/ofl/yuseimagic |
