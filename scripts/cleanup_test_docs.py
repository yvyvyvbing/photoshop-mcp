"""关闭联调过程中产生的测试文档（默认只匹配测试命名，--all 关闭全部）。"""

from __future__ import annotations

import re
import sys

from psmcp.tools._util import run

TEST_NAME = re.compile(r"^(__|MCP\s|描边测试|doc_save|smoke_|grad_|layer_|text_|draw_|select_|filter_|adjust_)", re.I)


def main() -> int:
    close_all = "--all" in sys.argv
    closed = 0
    for _ in range(200):
        listing = run("doc", "list")
        if not listing.get("ok"):
            print("列文档失败:", listing)
            return 1
        docs = listing.get("documents", [])
        target = None
        for doc in docs:
            if close_all or TEST_NAME.search(doc["name"]):
                target = doc["name"]
                break
        if target is None:
            break
        result = run("doc", "close", document=target, mode="discard")
        if not result.get("ok"):
            print("关闭失败:", target, result)
            return 1
        closed += 1
        print("closed:", target)

    left = run("doc", "list")
    print(f"共关闭 {closed} 个文档，剩余 {left.get('count', '?')} 个")
    if left.get("ok"):
        for doc in left.get("documents", []):
            print("  -", doc["name"])
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
