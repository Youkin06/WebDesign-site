# 日本語フォントを使う字だけに絞る

`subset.py` は、サイトで使っている字（`app/`・`components/`・`lib/`・`content/` の中の文字）と、
ひらがな・カタカナ・英数字・記号だけに日本語フォントを絞って、`public/fonts/` に置く。
フォントは `app/layout.tsx` で `next/font/local` から読む。

**記事を足して新しい漢字が増えたら、作り直す。** 作り直さないと、その字だけ別の字体で出る。

```
pip install fonttools brotli
python3 tools/fonts/subset.py <元のフォント（.ttf）のフォルダ>
```

元のフォント（どれも SIL Open Font License 1.1）は Google Fonts 公式の GitHub から取る。

| ファイル | 元のフォント |
|---|---|
| ZenKakuGothicNew-Medium/Bold/Black.ttf | https://github.com/google/fonts/tree/main/ofl/zenkakugothicnew |
| DelaGothicOne-Regular.ttf | https://github.com/google/fonts/tree/main/ofl/delagothicone |
| RocknRollOne-Regular.ttf | https://github.com/google/fonts/tree/main/ofl/rocknrollone |
| YuseiMagic-Regular.ttf | https://github.com/google/fonts/tree/main/ofl/yuseimagic |
