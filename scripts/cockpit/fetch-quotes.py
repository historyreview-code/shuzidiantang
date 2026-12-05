#!/usr/bin/env python3
"""Cockpit 行情快照抓取 —— 供 GitHub Actions 每个交易日收盘后运行。

读 public/cockpit/universe.json（指数 + 自选/持仓），批量向腾讯行情（qt.gtimg.cn）
取快照，写 public/cockpit/quotes.json。只依赖标准库（GitHub runner 无需装包）。

设计要点：
- 合并而非覆盖：本轮取不到的标的（停牌、接口抖动、港股休市）保留上一轮价格，
  并在 stale / missing 里标出来，页面据此提示「停留旧值」。
- 以数据自身的行情时间判定交易日，避免周末、节假日跑出空快照。
- 覆盖率低于 50% 或一条都没取到时不写文件（退出码 1）：宁可让上一版行情留在线上，
  也不发半截数据。
"""

from __future__ import annotations

import argparse
import datetime as dt
import json
import sys
import time
import urllib.request
from pathlib import Path
from zoneinfo import ZoneInfo

TZ = ZoneInfo("Asia/Shanghai")
API = "https://qt.gtimg.cn/q="
UA = (
    "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 "
    "(KHTML, like Gecko) Chrome/125.0 Safari/537.36"
)


def tencent_code(secid: str) -> str:
    """1.603019 -> sh603019；0.002444 -> sz002444；116.09885 -> hk09885；100.HSI -> hkHSI。"""
    market, _, code = secid.partition(".")
    prefix = {"1": "sh", "0": "sz", "116": "hk", "100": "hk"}.get(market)
    if prefix is None:
        raise ValueError(f"不认识的 secid：{secid}")
    return f"{prefix}{code}"


def http_text(url: str, retries: int = 3) -> str:
    last: Exception | None = None
    for attempt in range(retries):
        try:
            req = urllib.request.Request(
                url,
                headers={
                    "User-Agent": UA,
                    "Referer": "https://gu.qq.com/",
                    "Accept": "*/*",
                },
            )
            with urllib.request.urlopen(req, timeout=20) as resp:
                return resp.read().decode("gbk", errors="replace")
        except Exception as exc:  # noqa: BLE001 - 网络层异常一律重试
            last = exc
            time.sleep(1.5 * (attempt + 1))
    raise RuntimeError(f"行情接口连续 {retries} 次失败：{last}")


def num(value: str):
    try:
        return float(value)
    except (TypeError, ValueError):
        return None


def parse_time(raw: str) -> dt.datetime | None:
    raw = (raw or "").strip()
    for fmt in ("%Y%m%d%H%M%S", "%Y/%m/%d %H:%M:%S", "%Y-%m-%d %H:%M:%S"):
        try:
            return dt.datetime.strptime(raw, fmt).replace(tzinfo=TZ)
        except ValueError:
            continue
    return None


def chunked(items: list, size: int = 40):
    for start in range(0, len(items), size):
        yield items[start : start + size]


def fetch(secids: list[str]) -> dict[str, dict]:
    # 腾讯返回的 v_xxx 变量名才是可靠标识（A 股 market 位在不同板块并不统一），
    # 因此用 tencent code 反查 secid，而不是解析行内的市场编号。
    reverse = {tencent_code(s): s for s in secids}
    got: dict[str, dict] = {}
    for group in chunked(secids):
        codes = ",".join(tencent_code(s) for s in group)
        body = http_text(API + codes)
        for line in body.split(";"):
            line = line.strip()
            if not line.startswith("v_"):
                continue
            key, _, raw = line.partition("=")
            tcode = key[2:].strip()
            secid = reverse.get(tcode)
            parts = raw.strip().strip('"').split("~")
            if secid is None or len(parts) < 38:
                continue
            price, prev = num(parts[3]), num(parts[4])
            if price is None or price <= 0:
                continue
            change, pct = num(parts[31]), num(parts[32])
            if change is None and prev:
                change = round(price - prev, 4)
            if pct is None and prev:
                pct = round((price - prev) / prev * 100, 2)
            amount = num(parts[37])
            market = secid.partition(".")[0]
            if market in ("1", "0"):
                amount = amount * 10_000 if amount is not None else None  # 万元 -> 元
            stamp = parse_time(parts[30])
            got[secid] = {
                "secid": secid,
                "code": parts[2],
                "name": parts[1].strip(),
                "market": {"1": "SH", "0": "SZ", "116": "HK", "100": "HK"}.get(market, market),
                "price": price,
                "prev_close": prev,
                "change": change,
                "pct": pct,
                "amount": round(amount, 0) if amount is not None else None,
                "asof": stamp.strftime("%Y-%m-%d %H:%M") if stamp else None,
                "_stamp": stamp,
            }
    return got


def load_json(path: Path) -> dict:
    if not path.exists():
        return {}
    try:
        return json.loads(path.read_text(encoding="utf-8"))
    except json.JSONDecodeError:
        return {}


def main() -> int:
    root = Path(__file__).resolve().parents[2]
    parser = argparse.ArgumentParser(description="抓取 cockpit 行情快照")
    parser.add_argument("--universe", default=str(root / "public/cockpit/universe.json"))
    parser.add_argument("--out", default=str(root / "public/cockpit/quotes.json"))
    parser.add_argument("--dry-run", action="store_true", help="只打印，不写文件")
    args = parser.parse_args()

    universe_path, out_path = Path(args.universe), Path(args.out)
    universe = load_json(universe_path)
    index_ids = list(universe.get("indexes") or [])
    stocks = universe.get("stocks") or []
    stock_ids = [item["secid"] for item in stocks]
    want = index_ids + [s for s in stock_ids if s not in index_ids]

    fresh = fetch(want)
    if not fresh:
        print("未取到任何行情，放弃本次更新", file=sys.stderr)
        return 1

    previous = load_json(out_path)
    prev_map = {
        row.get("secid"): row
        for row in (previous.get("indexes") or []) + (previous.get("quotes") or [])
        if row.get("secid")
    }

    stamps = [row["_stamp"] for row in fresh.values() if row.get("_stamp")]
    trade_date = (
        max(stamps).strftime("%Y-%m-%d")
        if stamps
        else dt.datetime.now(TZ).strftime("%Y-%m-%d")
    )

    def build(secid: str) -> dict | None:
        row = fresh.get(secid) or prev_map.get(secid)
        if not row:
            return None
        clean = {k: v for k, v in row.items() if not k.startswith("_")}
        clean["stale"] = secid not in fresh
        return clean

    tag_of = {item["secid"]: item.get("tag") for item in stocks}
    indexes, quotes, missing = [], [], []
    for secid in index_ids:
        row = build(secid)
        if row:
            indexes.append(row)
        else:
            missing.append(secid)
    for secid in stock_ids:
        row = build(secid)
        if row:
            if tag_of.get(secid):
                row["tag"] = tag_of[secid]
            quotes.append(row)
        else:
            missing.append(secid)

    coverage = len(fresh) / max(len(want), 1)
    if coverage < 0.5:
        print(f"覆盖率过低（{coverage:.0%}），放弃本次更新", file=sys.stderr)
        return 1

    now = dt.datetime.now(TZ)
    payload = {
        "updated": trade_date,
        "updated_at": f"{trade_date} 收盘快照",
        "generated_at": now.isoformat(timespec="seconds"),
        "source": "tencent/qt.gtimg.cn",
        "note": "收盘价快照；停牌或取数失败的标的沿用上一版价格并标记 stale。",
        "indexes": indexes,
        "quotes": quotes,
        "missing": missing,
    }

    # 行情没动就不落地：节假日、周末跑出来的是上一交易日的同一批数字，
    # 没必要为它多提交一次、多触发一次整站重建。
    # 只比价格本身：generated_at 每次都变，asof 偶尔会跳动一分钟，都不算行情变化。
    def signature(rows):
        return [
            (
                r.get("secid"), r.get("price"), r.get("prev_close"),
                r.get("change"), r.get("pct"), r.get("amount"), bool(r.get("stale")),
            )
            for r in rows
        ]

    if previous and previous.get("updated") == trade_date:
        same = signature(previous.get("indexes") or []) == signature(payload["indexes"]) and \
            signature(previous.get("quotes") or []) == signature(payload["quotes"])
        if same and not args.dry_run:
            print(f"行情未变化（{trade_date}），不写入、不提交")
            return 0

    text = json.dumps(payload, ensure_ascii=False, indent=2) + "\n"
    if args.dry_run:
        print(text)
        return 0
    out_path.parent.mkdir(parents=True, exist_ok=True)
    out_path.write_text(text, encoding="utf-8")
    stale = [row["name"] for row in indexes + quotes if row.get("stale")]
    print(
        f"写入 {out_path} · 交易日 {trade_date} · {len(indexes)} 指数 / "
        f"{len(quotes)} 标的 · 覆盖率 {coverage:.0%}"
        + (f" · 沿用旧值：{'、'.join(stale)}" if stale else "")
    )
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
