"""日本語フォントを、サイトで使っている字だけに絞って public/fonts/ に置く。

日本語フォントをそのまま next/font/google で読むと、字が細かく分かれた何百もの宣言が CSS に入り、
CSS がそろうまで画面（読み込み画面も）が出ない。そこで、使っている字だけの1ファイルにして配る。

使い方（fonttools と brotli が要る：pip install fonttools brotli）:
  python3 tools/fonts/subset.py <元のフォント（.ttf）のフォルダ>

元のフォントは Google Fonts 公式の GitHub（https://github.com/google/fonts/tree/main/ofl）から取る（OFL）。
記事を足して新しい漢字が増えたら、もう一度これを動かして public/fonts/ を作り直す。
"""
import pathlib
import sys

from fontTools import subset

ROOT = pathlib.Path(__file__).resolve().parents[2]
SRC = pathlib.Path(sys.argv[1]) if len(sys.argv) > 1 else None
OUT = ROOT / "public" / "fonts"

FONTS = {
    "ZenKakuGothicNew-Medium.ttf": "zen-kaku-gothic-new-500.woff2",
    "ZenKakuGothicNew-Bold.ttf": "zen-kaku-gothic-new-700.woff2",
    "ZenKakuGothicNew-Black.ttf": "zen-kaku-gothic-new-900.woff2",
    "DelaGothicOne-Regular.ttf": "dela-gothic-one.woff2",
    "RocknRollOne-Regular.ttf": "rocknroll-one.woff2",
    "YuseiMagic-Regular.ttf": "yusei-magic.woff2",
}

# サイトの文字を集める場所
SCAN = ["app", "components", "lib", "content"]
EXTS = {".ts", ".tsx", ".json", ".md", ".css"}


def site_chars() -> set[str]:
    chars: set[str] = set()
    for d in SCAN:
        for p in (ROOT / d).rglob("*"):
            if p.suffix in EXTS and p.is_file():
                chars |= set(p.read_text(encoding="utf-8"))
    return chars


def base_chars() -> set[str]:
    # 英数字・記号、ひらがな・カタカナ、全角の英数字と記号、よく使う約物
    ranges = [(0x20, 0x7E), (0xA0, 0xFF), (0x2010, 0x2027), (0x2030, 0x205E), (0x2190, 0x21FF), (0x2460, 0x24FF),
              (0x2500, 0x25FF), (0x2600, 0x26FF), (0x3000, 0x303F), (0x3040, 0x309F), (0x30A0, 0x30FF), (0x31F0, 0x31FF),
              (0xFF00, 0xFFEF)]
    return {chr(c) for a, b in ranges for c in range(a, b + 1)}


def main() -> None:
    if SRC is None:
        sys.exit(__doc__)
    text = "".join(sorted((site_chars() | base_chars()) - {"\n", "\r", "\t"}))
    OUT.mkdir(parents=True, exist_ok=True)
    for src, dst in FONTS.items():
        opts = subset.Options()
        opts.flavor = "woff2"
        opts.layout_features = ["*"]
        opts.name_IDs = ["*"]
        opts.notdef_outline = True
        font = subset.load_font(str(SRC / src), opts)
        s = subset.Subsetter(opts)
        s.populate(text=text)
        s.subset(font)
        subset.save_font(font, str(OUT / dst), opts)
        print(f"{dst}: {(OUT / dst).stat().st_size // 1024} KB")
    print(f"文字数: {len(text)}")


if __name__ == "__main__":
    main()
