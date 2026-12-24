"""日本語フォントを、サイトで使っている字だけに絞って public/fonts/ に置く。

日本語フォントをそのまま next/font/google で読むと、字が細かく分かれた何百もの宣言が CSS に入り、
CSS がそろうまで画面（読み込み画面も）が出ない。そこで、使っている字だけの1ファイルにして配る。

使い方（fonttools と brotli が要る：pip install fonttools brotli）:
  python3 tools/fonts/subset.py [元のフォント（.ttf）のフォルダ]

フォルダを渡さなければ、元のフォントを Google Fonts 公式の GitHub（https://github.com/google/fonts/tree/main/ofl、OFL）から取ってくる。
記事を足して新しい漢字が増えたら、もう一度これを動かして public/fonts/ を作り直す（足りない字は check.py で分かる）。
絞った字の一覧は public/fonts/chars.txt に書き出し、check.py はそれと比べる。
"""
import pathlib
import re
import sys
import tempfile
import urllib.request

ROOT = pathlib.Path(__file__).resolve().parents[2]
OUT = ROOT / "public" / "fonts"
CHARS = OUT / "chars.txt"

# 元のフォント：Google Fonts の GitHub のフォルダ名、出力するファイル名
FONTS = {
    "ZenKakuGothicNew-Medium.ttf": ("zenkakugothicnew", "zen-kaku-gothic-new-500.woff2"),
    "ZenKakuGothicNew-Bold.ttf": ("zenkakugothicnew", "zen-kaku-gothic-new-700.woff2"),
    "ZenKakuGothicNew-Black.ttf": ("zenkakugothicnew", "zen-kaku-gothic-new-900.woff2"),
    "DelaGothicOne-Regular.ttf": ("delagothicone", "dela-gothic-one.woff2"),
    "RocknRollOne-Regular.ttf": ("rocknrollone", "rocknroll-one.woff2"),
    "YuseiMagic-Regular.ttf": ("yuseimagic", "yusei-magic.woff2"),
}
FONT_URL = "https://raw.githubusercontent.com/google/fonts/main/ofl/{dir}/{file}"

# サイトの文字を集める場所
SCAN = ["app", "components", "lib", "content"]
EXTS = {".ts", ".tsx", ".json", ".md", ".css"}

# 画面に出ないコメント（行全体の // と /* */）は、字を集めるときに除く
COMMENT = re.compile(r"/\*[\s\S]*?\*/|^[ \t]*//[^\n]*", re.M)


def site_files() -> list[pathlib.Path]:
    return [p for d in SCAN for p in sorted((ROOT / d).rglob("*")) if p.suffix in EXTS and p.is_file()]


def visible_text(p: pathlib.Path) -> str:
    text = p.read_text(encoding="utf-8")
    return text if p.suffix in {".json", ".md"} else COMMENT.sub("", text)


def site_chars() -> set[str]:
    chars: set[str] = set()
    for p in site_files():
        chars |= set(visible_text(p))
    return chars


def base_chars() -> set[str]:
    # 英数字・記号、ひらがな・カタカナ、全角の英数字と記号、よく使う約物
    ranges = [(0x20, 0x7E), (0xA0, 0xFF), (0x2010, 0x2027), (0x2030, 0x205E), (0x2190, 0x21FF), (0x2460, 0x24FF),
              (0x2500, 0x25FF), (0x2600, 0x26FF), (0x3000, 0x303F), (0x3040, 0x309F), (0x30A0, 0x30FF), (0x31F0, 0x31FF),
              (0xFF00, 0xFFEF)]
    return {chr(c) for a, b in ranges for c in range(a, b + 1)}


def download(dest: pathlib.Path) -> None:
    for src, (folder, _) in FONTS.items():
        url = FONT_URL.format(dir=folder, file=src)
        print(f"取得: {url}")
        urllib.request.urlretrieve(url, dest / src)


def main() -> None:
    from fontTools import subset

    text = "".join(sorted((site_chars() | base_chars()) - {"\n", "\r", "\t"}))
    OUT.mkdir(parents=True, exist_ok=True)
    with tempfile.TemporaryDirectory() as tmp:
        src_dir = pathlib.Path(sys.argv[1]) if len(sys.argv) > 1 else pathlib.Path(tmp)
        if len(sys.argv) <= 1:
            download(src_dir)
        for src, (_, dst) in FONTS.items():
            opts = subset.Options()
            opts.flavor = "woff2"
            opts.layout_features = ["*"]
            opts.name_IDs = ["*"]
            opts.notdef_outline = True
            font = subset.load_font(str(src_dir / src), opts)
            s = subset.Subsetter(opts)
            s.populate(text=text)
            s.subset(font)
            subset.save_font(font, str(OUT / dst), opts)
            print(f"{dst}: {(OUT / dst).stat().st_size // 1024} KB")
    CHARS.write_text(text + "\n", encoding="utf-8")
    print(f"文字数: {len(text)}")


if __name__ == "__main__":
    main()
