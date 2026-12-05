#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
操盘驾驶舱 · 行情拉取脚本
从驾驶舱 src/data.js 读取股票池清单，用 baostock 拉取最新收盘价，
生成 quotes.json / quotes.csv 到本目录，然后在驾驶舱点「行情刷新」选文件导入。

用法：
    pip install baostock        # 首次使用需安装
    python fetch_quotes.py

说明：
- A股收盘后运行；盘中运行拿到的是最近一个交易日收盘。
- 不复权价（与触发价判定口径一致）。
- 港股（如 9885.HK）baostock 不支持，会列入 skipped，请在驾驶舱内手工改价。
"""
import json, os, re, sys, csv

HERE = os.path.dirname(os.path.abspath(__file__))

def load_pool_codes():
    """从 src/data.js 取股票池代码。

    data.js 是手写的，`pool: [` 前后空格、以及 pool 之后紧跟哪个键都可能变，
    所以不再依赖 'pool:[' / '],checklist' 这种硬编码切片：能定位到 pool 块就在块内取，
    定位不到就退化为全文取 code:'...'（checklist/todo 里没有 code 字段，不会误伤）。
    """
    with open(os.path.join(HERE, 'src', 'data.js'), encoding='utf-8') as f:
        js = f.read()

    codes = []
    m = re.search(r"pool\s*:\s*\[", js)
    if m:
        depth, i, in_str, quote, esc = 0, m.end() - 1, False, '', False
        while i < len(js):
            ch = js[i]
            if in_str:
                if esc:
                    esc = False
                elif ch == '\\':
                    esc = True
                elif ch == quote:
                    in_str = False
            elif ch in ('"', "'"):
                in_str, quote = True, ch
            elif ch == '[':
                depth += 1
            elif ch == ']':
                depth -= 1
                if depth == 0:
                    break
            i += 1
        codes = re.findall(r"code\s*:\s*'([^']+)'", js[m.end():i])
    if not codes:
        codes = re.findall(r"code\s*:\s*'([^']+)'", js)

    seen, out = set(), []
    for c in codes:
        if c not in seen:
            seen.add(c)
            out.append(c)
    return out

def to_bs(code):
    c = code.upper()
    if c.endswith('.SH'): return 'sh.' + c[:-3]
    if c.endswith('.SZ'): return 'sz.' + c[:-3]
    return None

def main():
    codes = load_pool_codes()
    print(f'股票池共 {len(codes)} 只，开始拉取…')
    try:
        import baostock as bs
    except ImportError:
        sys.exit('缺少 baostock：请先运行  pip install baostock')
    lg = bs.login()
    if lg.error_code != '0':
        sys.exit(f'baostock 登录失败：{lg.error_msg}')
    quotes, skipped = [], []
    for code in codes:
        bs_code = to_bs(code)
        if not bs_code:
            skipped.append(code); continue
        q = bs.query_history_k_data_plus(bs_code, 'date,close',
                                         start_date='2026-01-01',
                                         frequency='d', adjustflag='3')
        rows = []
        while (q.error_code == '0') and q.next():
            rows.append(q.get_row_data())
        if not rows:
            skipped.append(code); continue
        d, close = rows[-1][0], float(rows[-1][1])
        quotes.append({'code': code, 'price': close, 'date': d})
        print(f'  {code}  {close:.2f}  ({d})')
    bs.logout()

    # 港股/无数据的标的没有自动源：沿用上一版 quotes.json 里的价格（保留原日期），
    # 页面上就是「停留在旧值」，而不是价格直接消失。要更新请在驾驶舱里手工改价。
    prev = {}
    try:
        with open(os.path.join(HERE, 'quotes.json'), encoding='utf-8') as f:
            for row in json.load(f):
                if isinstance(row, dict) and row.get('code'):
                    prev[row['code']] = row
    except (OSError, ValueError):
        prev = {}
    carried = []
    for code in skipped:
        if code in prev:
            quotes.append(prev[code])
            carried.append(code)
    # 按股票池顺序输出，便于 diff 和人工核对
    order = {c: i for i, c in enumerate(codes)}
    quotes.sort(key=lambda r: order.get(r['code'], 9999))

    with open(os.path.join(HERE, 'quotes.json'), 'w', encoding='utf-8') as f:
        json.dump(quotes, f, ensure_ascii=False, indent=1)
    with open(os.path.join(HERE, 'quotes.csv'), 'w', newline='', encoding='utf-8-sig') as f:
        w = csv.writer(f); w.writerow(['code', 'price', 'date'])
        for r in quotes: w.writerow([r['code'], r['price'], r['date']])
    print(f'\n完成：{len(quotes)} 只写入 quotes.json / quotes.csv（{quotes[0]["date"] if quotes else "-"}）')
    if skipped:
        note = f'（其中 {len(carried)} 只沿用上一版价格：{"、".join(carried)}）' if carried else ''
        print(f'跳过 {len(skipped)} 只（港股/无数据，请手工改价）{note}：{"、".join(skipped)}')

if __name__ == '__main__':
    main()
