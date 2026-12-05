# Cockpit 行情面 · 自动更新说明

公网页：`https://shuzidiantang.com/cockpit/`（`public/cockpit/`）
定位：**只看行情，不碰账本**。持仓账本存在使用者本机浏览器的 localStorage 里，
换机或备份靠页面上的「导出／导入 JSON」，永不进入仓库。

## 组成

| 文件 | 作用 |
|---|---|
| `public/cockpit/index.html` | 单文件页面：指数条 + 本机账本 + 自选行情表。打开即 `fetch('./quotes.json')`，成功后顶部亮起绿色「行情 YYYY-MM-DD」；`file://` 本地双击打开时静默跳过，只留账本。 |
| `public/cockpit/quotes.json` | 收盘快照（自动生成，带占位数据，首次上线首屏就有行情）。 |
| `public/cockpit/universe.json` | 标的清单：指数 5 个 + 自选/持仓 13 只。改这里即可增减标的，页面和定时任务都读这一份。 |
| `scripts/cockpit/fetch-quotes.py` | 抓取脚本，只用 Python 标准库（GitHub runner 无需装包）。 |
| `.github/workflows/quotes.yml` | 交易日 16:30（北京时间）自动跑：抓价 → 提交 → EdgeOne 重建。 |

## 数据源与口径

- 腾讯行情 `qt.gtimg.cn`：A 股 `sh/sz` + 港股 `hk`，同一次请求批量取。
- 港股（如药师帮 `09885`）**有自动源**，会和 A 股一起更新。
- 停牌、休市、接口抖动的标的**沿用上一版价格**并标 `stale`，页面显示「旧值」，不写空值。
- 交易日取自数据自身的行情时间，周末／节假日跑不出新快照；行情没变就不提交，不产生空 commit。
- 覆盖率低于 50% 或一条都没取到 → 脚本退出 1、不写文件，线上留着上一版行情。

## 手工操作

```bash
python3 scripts/cockpit/fetch-quotes.py              # 立即抓一次（写入 quotes.json）
python3 scripts/cockpit/fetch-quotes.py --dry-run    # 只打印，不写文件
```

增删标的：编辑 `public/cockpit/universe.json`（`secid` 规则：`1.`=沪 `0.`=深 `116.`=港股 `100.`=港股指数）。
想立刻重跑定时任务：GitHub → Actions → `cockpit-quotes` → Run workflow。

## 部署链路

`git push` → EdgeOne Pages 按 `npm run assemble` 构建 → `public/cockpit/` 随框架产物落到 `dist/cockpit/` → 站点 `/cockpit/`。

工作流不自己建部署（重复构建太贵），而是在 push 后轮询 `https://shuzidiantang.com/cockpit/quotes.json`
的 `generated_at`，确认线上真的换成了这一版；等约 13 分钟还不生效就红掉，提示去看 EdgeOne 构建日志。

### 存储配额（唯一的坑）

EdgeOne 账号存储上限 **5 GiB**，而这站每次构建产物约 **480 MB**（films 里的大文件为主），
攒够了新构建就会报 `Build artifacts size exceeds the limit`。所以工作流在推送前会先跑
`scripts/edgeone/maintain.mjs prune`：只保留线上生效版本 + 1 个回滚位。
手工排障用 `.github/workflows/edgeone-maintenance.yml`（inspect / prune / deploy / log）。
真要长期稳住，得把 `dist` 里的大媒体挪到对象存储或 raw.githubusercontent（和上海图册那个 zip 一样）。
