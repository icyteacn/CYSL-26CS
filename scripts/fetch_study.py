# -*- coding: utf-8 -*-
"""每周抓取中国青年网'青春创作/独家特稿'频道，更新 data/feed.json 的 study[]（c='特稿'）。
幂等：按 URL 去重，最多保留 40 条特稿；有新增才写回。"""
import html as html_mod
import json
import os
import re
import sys
import urllib.request
from datetime import date

SRC = "https://qnzz.youth.cn/qckc/"
FEED = "data/feed.json"
MAX = 40


def fetch(url):
    req = urllib.request.Request(url, headers={"User-Agent": "Mozilla/5.0"})
    with urllib.request.urlopen(req, timeout=30) as resp:
        raw = resp.read()
    for enc in ("utf-8", "gbk"):
        try:
            return raw.decode(enc)
        except UnicodeDecodeError:
            continue
    return raw.decode("gbk", errors="replace")


def parse_items(page):
    """解析列表页 → [{'c':'特稿','t':标题,'s':来源+日期,'b':'','u':URL}]，按 URL 去重。"""
    items, seen = [], set()
    for href, title in re.findall(r'href="([^"]+\.(?:htm|shtml)[^"]*)"[^>]*>([^<]{5,60})<', page):
        title = html_mod.unescape(title).strip()
        if not title or "更多" in title:
            continue
        url = href if href.startswith("http") else urllib.request.urljoin(SRC, href)
        m = re.search(r"t(\d{4})(\d{2})(\d{2})_", url)
        if not m or url in seen:
            continue
        seen.add(url)
        dt = f"{m.group(1)}.{int(m.group(2))}.{int(m.group(3))}"
        items.append({"c": "特稿", "t": title,
                      "s": f"中国青年网 · 独家特稿 {dt}", "b": "", "u": url})
    return items


def main():
    try:
        page = fetch(SRC)
    except Exception as e:  # 网络异常：让 CI 明确失败，方便察觉
        print(f"fetch failed: {e}", file=sys.stderr)
        sys.exit(1)
    items = parse_items(page)
    if not items:
        print("no items parsed (page layout may have changed)", file=sys.stderr)
        sys.exit(1)

    feed_path = FEED if os.path.exists(FEED) else os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", FEED)
    with open(feed_path, encoding="utf-8") as f:
        feed = json.load(f)
    study = feed.get("study", [])
    old_special = [x for x in study if x.get("c") == "特稿"]
    rest = [x for x in study if x.get("c") != "特稿"]
    seen = {x.get("u") for x in items}
    merged = items + [x for x in old_special if x.get("u") not in seen]
    merged = merged[:MAX]
    if merged == old_special:
        print("no change")
        sys.exit(0)
    new_ver = int(feed.get("version", 0)) + 1
    if "--dry-run" in sys.argv:
        print(f"dry-run: would update -> {len(merged)} 特稿, version {feed.get('version', 0)} -> {new_ver}")
        sys.exit(0)
    feed["study"] = rest + merged
    feed["version"] = new_ver
    feed["updated"] = date.today().isoformat()
    with open(feed_path, "w", encoding="utf-8", newline="\n") as f:
        json.dump(feed, f, ensure_ascii=False, indent=1)
        f.write("\n")
    print(f"updated: {len(merged)} 特稿, version -> {feed['version']}")


if __name__ == "__main__":
    main()
