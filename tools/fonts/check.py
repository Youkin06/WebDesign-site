"""サイトで使っている字が、絞ったフォント（public/fonts/）に入っているかを確かめる。

入っていない字があれば、その字と場所を出して失敗する。直すには subset.py でフォントを作り直す。
Python の標準の機能だけで動く（fonttools は要らない）。./scripts/task.sh check と CI から呼ぶ。
"""
import sys

from subset import CHARS, ROOT, base_chars, site_files, visible_text


def main() -> None:
    if not CHARS.exists():
        sys.exit(f"{CHARS.relative_to(ROOT)} がありません。python3 tools/fonts/subset.py で作ってください。")
    known = set(CHARS.read_text(encoding="utf-8")) | base_chars() | {"\n", "\r", "\t"}
    missing: dict[str, list[str]] = {}
    for p in site_files():
        for n, line in enumerate(visible_text(p).splitlines(), 1):
            for c in set(line) - known:
                missing.setdefault(c, []).append(f"{p.relative_to(ROOT)}:{n}")
    if not missing:
        print("フォントの字：足りない字はありません。")
        return
    print("フォントに入っていない字があります。その字だけ別の字体で出ます。", file=sys.stderr)
    for c, places in sorted(missing.items()):
        print(f"  「{c}」(U+{ord(c):04X})  {', '.join(places[:3])}", file=sys.stderr)
    print("直し方：pip install fonttools brotli のあと python3 tools/fonts/subset.py を実行し、"
          "public/fonts/ の変更もコミットする。", file=sys.stderr)
    sys.exit(1)


if __name__ == "__main__":
    main()
