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
    with open(os.path.join(HERE, 'src', 'data.js'), encoding='utf-8') as f:
        js = f.read()
    # 提取 pool 数组里所有 code 字段
    block = js[js.index('pool:['):]
    block = block[:block.index('],checklist') + 1] if '],checklist' in block else block
    return re.findall(r"code:'([^']+)'", block)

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
    with open(os.path.join(HERE, 'quotes.json'), 'w', encoding='utf-8') as f:
        json.dump(quotes, f, ensure_ascii=False, indent=1)
    with open(os.path.join(HERE, 'quotes.csv'), 'w', newline='', encoding='utf-8-sig') as f:
        w = csv.writer(f); w.writerow(['code', 'price', 'date'])
        for r in quotes: w.writerow([r['code'], r['price'], r['date']])
    print(f'\n完成：{len(quotes)} 只写入 quotes.json / quotes.csv（{quotes[0]["date"] if quotes else "-"}）')
    if skipped:
        print(f'跳过 {len(skipped)} 只（港股/无数据，请手工改价）：{"、".join(skipped)}')

if __name__ == '__main__':
    main()
