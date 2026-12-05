/* 基线数据 v2.3 — 对应 股票池Excel v2.1 + 择时仪表盘(2026-12-04读数)
   v2.2: +川投能源(稳定复利,电力洼地) +中国广核(观察仓,核电挂深触发)
   v2.3: +今日视图(移动首页:状态/指令/触发榜/提醒/研究归档) + reports档案 + 自动加载quotes.json
   所有修改只写入浏览器 localStorage，本文件保持基准池稳定 */
const BASELINE = {
  version: '2.3',
  asof: '2026-12-04',
  rules: {
    rightCap: 300, rightSoft: 250, observeCap: 3,
    rightSingleLoss: 15, leftSingleLoss: 25,
    cashLadder1: 40, cashLadder2: 50,
    ddFreeze: 8, ddCut: 12,
    volWide: 80, volNarrow: 30,
    erpHigh: 6.5, erpLow: 3.0
  },
  timing: {
    pe: 13.5, y10: 1.56, rateStable: false,
    index: 4006, ma200: 4566, belowWeeks: 6,
    vol: 18.9, volPct: 83, marginPct: '', marginNote: '两融分位周五盘后查',
    updated: '2026-12-04'
  },
  bucketTarget: { '左侧-猪': 25, '左侧-光伏': 15, '压舱石': 20, '右侧-景气': 25, '稳定复利': 15, '稳定复利-类债券': 6, '观察仓': 0 },
  pool: [
    { code:'002714.SZ', name:'牧原股份', bucket:'左侧-猪', ref:43.0, zone:[34,38], upper:12, logic:'成本最低11.4元+229亿现金，底仓', add:'猪价站稳12元或能繁<3500万', exit:'猪价破9元且去化放缓', track:'周度猪价/月度能繁/头均市值', orders:[{level:37,amt:22.3},{level:35,amt:22.3},{level:34,amt:22.3}] },
    { code:'300498.SZ', name:'温氏股份', bucket:'左侧-猪', ref:16.75, zone:[13,14.5], upper:8, logic:'猪+鸡双主业平滑', add:'猪价站稳12元+成本降至11.6以下', exit:'猪价破9元且去化放缓；负债率>65%', track:'猪价/鸡价/月度出栏', orders:[{level:14.5,amt:16.7},{level:13.5,amt:16.7},{level:13,amt:16.7}] },
    { code:'603477.SH', name:'巨星农牧', bucket:'左侧-猪', ref:15.12, zone:[12,13.5], upper:5, logic:'PSY33效率基因，头均弹性最大', add:'猪价站上成本线+定增落地', exit:'现金恶化迹象', track:'猪价/定增进度/PSY', orders:[{level:13.2,amt:11},{level:12.5,amt:11},{level:12,amt:11}] },
    { code:'300761.SZ', name:'立华股份', bucket:'左侧-猪', ref:21.26, zone:[17,19], upper:5, logic:'斤成本5.75元样本最低', add:'猪价拐点确认', exit:'黄鸡价格大跌', track:'猪价/鸡价', orders:[{level:18.5,amt:6.7},{level:17.5,amt:6.7},{level:17,amt:6.7}] },
    { code:'000876.SZ', name:'新希望', bucket:'左侧-猪', ref:6.74, zone:[5.2,6.0], upper:4, logic:'降本最快+头均2360元，彩票仓', add:'扣非转正', exit:'负债率回升>72%', track:'月度成本/出栏', orders:[{level:6,amt:4.3},{level:5.5,amt:4.3},{level:5.2,amt:4.3}] },
    { code:'600438.SH', name:'通威股份', bucket:'左侧-光伏', ref:11.25, zone:[8.5,9.5], upper:6, logic:'硅料+电池成本龙头，2026E仍亏', add:'多晶硅站稳现金成本+实质退出案', exit:'龙头复产抢量(证伪)', track:'多晶硅周价/开工率', orders:[{level:9.3,amt:15},{level:8.8,amt:15},{level:8.5,amt:15}] },
    { code:'601012.SH', name:'隆基绿能', bucket:'左侧-光伏', ref:10.76, zone:[8,9.5], upper:5, logic:'组件龙头，BC技术期权', add:'行业产能出清公告落地', exit:'HPBC放量失败', track:'组件价格/出货量', orders:[{level:9.3,amt:7.7},{level:8.8,amt:7.7},{level:8,amt:7.7}] },
    { code:'688303.SH', name:'大全能源', bucket:'左侧-光伏', ref:17.5, zone:[14.5,16], upper:4, logic:'硅料纯弹性，PB≈1', add:'硅料价格>现金成本', exit:'新产能投放', track:'硅料价/库存', orders:[{level:15.8,amt:5.7},{level:15,amt:5.7},{level:14.5,amt:5.7}] },
    { code:'300274.SZ', name:'阳光电源', bucket:'左侧-光伏', ref:69.5, zone:[62,66], upper:8, logic:'光伏链唯一盈利兑现：逆变器+储能全球龙头', add:'回调即买，PE26E 13x', exit:'美国大储政策突变', track:'季度出货/毛利率', orders:[{level:65,amt:11.5},{level:62,amt:11.5}] },
    { code:'601088.SH', name:'中国神华', bucket:'压舱石', ref:49.66, zone:[42,45], upper:8, logic:'煤电路港一体化，2026E股息≈4.5%', add:'股息率>5.5%', exit:'股息率<3.5%/煤价破长协', track:'煤价/月度发电量', orders:[{level:44,amt:13.3},{level:42.5,amt:13.3},{level:42,amt:13.3}] },
    { code:'600900.SH', name:'长江电力', bucket:'压舱石', ref:31.15, zone:[26,28], upper:8, logic:'水电永续资产', add:'股息率>4%', exit:'股息率<3%', track:'来水/分红政策', orders:[{level:28,amt:11},{level:27,amt:11},{level:26,amt:11}] },
    { code:'600036.SH', name:'招商银行', bucket:'压舱石', ref:42.18, zone:[38,40], upper:10, logic:'零售银行龙头，PE6.9x/PB0.9，股息≈5%', add:'PB<0.85', exit:'净息差继续收窄超预期', track:'息差/不良率', orders:[{level:39.5,amt:22.5},{level:38.5,amt:22.5}] },
    { code:'600026.SH', name:'中远海能', bucket:'右侧-景气', ref:16.1, zone:[13.5,15], upper:8, logic:'油运主升后段，2026E PE5.4x', add:'VLCC TCE>5万美元且Q4兑现≥70亿', exit:'TCE<3万或股价≥24元清仓', track:'周度TCE/季度业绩', orders:[{level:14.8,amt:17.7},{level:13.8,amt:17.7},{level:13.5,amt:17.7}] },
    { code:'002463.SZ', name:'沪电股份', bucket:'右侧-景气', ref:85.16, zone:[57,65], upper:6, logic:'AI PCB兑现确定性最强', add:'CCL涨价持续+应收增速回落至营收增速', exit:'涨价函停发/英伟达链第二利空', track:'月度CCL价格/应收', orders:[{level:68,amt:11.7},{level:62,amt:11.7},{level:58,amt:11.7}] },
    { code:'600183.SH', name:'生益科技', bucket:'右侧-景气', ref:70.41, zone:[50,56], upper:6, logic:'M9大陆唯一认证+涨价弹性', add:'M9放量+Q4毛利兑现', exit:'涨价停发', track:'M9订单/毛利率', orders:[{level:58,amt:11.7},{level:53,amt:11.7},{level:50,amt:11.7}] },
    { code:'002371.SZ', name:'北方华创', bucket:'右侧-景气', ref:548.87, zone:[390,430], upper:5, logic:'设备利润兑现，但PE57x偏贵', add:'PE回到40x以下或订单超预期', exit:'合同负债连续两季下滑', track:'合同负债/订单', orders:[{level:440,amt:10},{level:410,amt:10},{level:392,amt:10}] },
    { code:'300308.SZ', name:'中际旭创', bucket:'右侧-景气', ref:440, zone:[290,330], upper:5, logic:'1.6T光模块龙头，PE26E15x', add:'PE回到10x(≈290)或英伟达风险落地', exit:'英伟达capex指引下修', track:'月度出货/英伟达事件', orders:[{level:340,amt:11.7},{level:310,amt:11.7},{level:292,amt:11.7}] },
    { code:'300502.SZ', name:'新易盛', bucket:'右侧-景气', ref:196.5, zone:[140,155], upper:5, logic:'光模块双雄，PE26E14x', add:'同旭创', exit:'同旭创', track:'同旭创', orders:[{level:158,amt:11.7},{level:148,amt:11.7},{level:140,amt:11.7}] },
    { code:'601899.SH', name:'紫金矿业', bucket:'右侧-景气', ref:23.0, zone:null, upper:4, logic:'铜金双击，2026E+51.5%；减半线铜价8500美元', add:'动态PE≤7x', exit:'铜价跌破8500美元→减半', track:'铜价/金价/季度产量', trigText:'动态PE≤7x', trigAmt:40 },
    { code:'603259.SH', name:'药明康德', bucket:'右侧-景气', ref:160.0, zone:null, upper:4, logic:'CXO+TIDES，2026E+24.7%', add:'动态PE≤20x', exit:'生物安全立法重启→无条件减半', track:'TIDES订单/美国立法动态', trigText:'动态PE≤20x', trigAmt:40 },
    { code:'603939.SH', name:'益丰药房', bucket:'稳定复利', ref:32.2, zone:null, upper:2, logic:'负营运资本现金奶牛，ROE23%', add:'PE回到16x', exit:'门诊统筹恶化/连续两季扣非<5%', track:'季报扣非/经营现金流/医保政策', trigText:'PE≤16x(≈27元)', trigAmt:20 },
    { code:'300012.SZ', name:'华测检测', bucket:'稳定复利', ref:15.8, zone:null, upper:2, logic:'检测龙头现金流+55%，估值历史低位', add:'动态PE≤20x', exit:'单季营收增速<10%', track:'单季营收/经营现金流/新签订单', trigText:'动态PE≤20x(≈14元)', trigAmt:20 },
    { code:'000333.SZ', name:'美的集团', bucket:'稳定复利', ref:70.0, zone:null, upper:5, logic:'全球家电现金牛，分红+回购', add:'动态PE≤10x', exit:'股息率<3%', track:'分红/回购/海外收入', trigText:'动态PE≤10x(≈62元)', trigAmt:50 },
    { code:'600941.SH', name:'中国移动', bucket:'稳定复利', ref:null, zone:null, upper:3, logic:'类债券，国债替代品', add:'A股股息率≥5%', exit:'股息率<3.5%', track:'股息率/ARPU/资本开支', trigText:'股息率≥5%', trigAmt:30 },
    { code:'600066.SH', name:'宇通客车', bucket:'稳定复利', ref:null, zone:null, upper:3, logic:'高分红出口周期，动态PE约10x', add:'股息率≥7%', exit:'客车出口连续两月负增长→减半', track:'月度出口/股息率', trigText:'股息率≥7%', trigAmt:30 },
    { code:'600674.SH', name:'川投能源', bucket:'稳定复利', ref:18.59, zone:null, upper:2, logic:'雅砻江48%股权，电力组最低动态PE(18x)+26E正增长', add:'动态PE≤15x(约15.5元)', exit:'雅砻江连续两季电量负增长', track:'雅砻江来水/两河口水位/市场电价折价', trigText:'动态PE≤15x(≈15.5元)', trigAmt:20 },
    { code:'001872.SZ', name:'招商港口', bucket:'稳定复利-类债券', ref:null, zone:null, upper:3, logic:'PB1.01x全球港口收租', add:'股息率≥5%', exit:'股息率<4%', track:'股息率/集装箱吞吐量', trigText:'股息率≥5%(现金桶出)', trigAmt:30 },
    { code:'000690.SZ', name:'宝新能源', bucket:'稳定复利-类债券', ref:null, zone:null, upper:3, logic:'PB0.93破净火电+高股息', add:'股息率≥6%', exit:'电价下调或煤价反弹', track:'煤价/电价/股息率', trigText:'股息率≥6%(现金桶出)', trigAmt:30 },
    { code:'003816.SZ', name:'中国广核', bucket:'观察仓', ref:4.71, zone:null, upper:2, logic:'核电防御+漳州爬坡，唯一26E双位数增长核电', add:'动态PE≤18x(约3.9元)', exit:'商运进度连续不及预期/电价新政侵蚀超预期', track:'机组商运/辽宁广西电价新政/市场化电量占比', trigText:'动态PE≤18x(≈3.9元)', trigAmt:15 },
    { code:'688361.SH', name:'中科飞测', bucket:'观察仓', ref:287.0, zone:null, upper:3, logic:'国产替代真成长，估值极端', add:'PS<20x(≈170元)或扣非两季转正', exit:'扣非亏损扩大', track:'扣非/PS/应收', trigText:'PS<20x(≈170元)或扣非转正', trigAmt:30 },
    { code:'000725.SZ', name:'京东方A', bucket:'观察仓', ref:4.3, zone:[null,3.6], upper:3, logic:'面板底部弱平衡', add:'<3.6元或连续2月涨价+库存去化', exit:'龙头率先复产', track:'月度面板价/稼动率', trigText:'<3.6元或连续2月涨价', trigAmt:30 },
    { code:'300750.SZ', name:'宁德时代', bucket:'观察仓', ref:null, zone:null, upper:3, logic:'市场杀至13x不信2026E的+25%，逆向点', add:'毛利率/单位盈利连续两季企稳', exit:'电池价格战再升级', track:'单季毛利率/单位盈利/储能占比', trigText:'单位盈利企稳两季(右侧确认)', trigAmt:0 },
    { code:'600887.SH', name:'伊利股份', bucket:'观察仓', ref:null, zone:null, upper:3, logic:'2026E-12%盈利下修中，底部区域但不便宜', add:'PB≤3.0x或原奶两月连涨', exit:'原奶继续下行+大额减值', track:'生鲜乳价格/季报收入', trigText:'PB≤3.0x或原奶两月连涨', trigAmt:0 },
    { code:'002832.SZ', name:'比音勒芬', bucket:'观察仓', ref:null, zone:null, upper:2, logic:'低基数反弹趋势票', add:'动态PE≤15x且营收增速≥20%', exit:'季度营收增速<20%→离场', track:'季度营收/存货/应收/销售费用', trigText:'动态PE≤15x且增速≥20%', trigAmt:0 },
    { code:'603345.SH', name:'安井食品', bucket:'观察仓', ref:85.0, zone:null, upper:2, logic:'速冻龙头回暖，合理不便宜', add:'PB≤1.7x', exit:'资产减值扩大(前三季已1.12亿)', track:'减值/存货/预制菜收入', trigText:'PB≤1.7x', trigAmt:0 },
    { code:'9885.HK', name:'药师帮', bucket:'观察仓', ref:3.4, zone:null, upper:3, logic:'净现金>市值烟蒂+58日回购+CEO激励绑300亿', add:'重回港股通名单公布当天', exit:'自营收入转负增长/现金<30亿', track:'港股通名单/回购/自营收入增速', trigText:'重回港股通名单当天', trigAmt:0 }
  ],
  checklist: [
    { id:'w1', freq:'W', text:'更新持仓市值与盈亏（改价格与持仓）' },
    { id:'w2', freq:'W', text:'周度指标：猪价/鸡价、VLCC TCE、CCL涨价函、硅料价、铜价/金价、CXO立法、股息率面板' },
    { id:'w3', freq:'W', text:'逐只核对触发器（右侧周检、左侧月检）' },
    { id:'w4', freq:'W', text:'无效挂单重挂；基本面证伪→撤单不等价格' },
    { id:'w5', freq:'W', text:'更新择时仪表盘四读数（ERP/200日线/波动/两融）' },
    { id:'w6', freq:'W', text:'输出本周操作指令并存档' },
    { id:'m1', freq:'M', text:'桶级再平衡：偏离目标±5pp→调回' },
    { id:'m2', freq:'M', text:'月度数据：能繁母猪、面板价、多晶硅开工率、客车出口、生鲜乳价' },
    { id:'m3', freq:'M', text:'药师帮港股通名单检查' },
    { id:'m4', freq:'M', text:'现金阶梯检查：>40%持续4周→类债券；>50%→加密一档' },
    { id:'m5', freq:'M', text:'川投：雅砻江来水/两河口水位/市场电价折价' },
    { id:'m6', freq:'M', text:'广核：机组商运进度/辽宁广西电价新政/市场化电量占比' },
    { id:'q1', freq:'Q', text:'财报季复核：兑现度/应收/合同负债/头均市值/PB-PS锚重算' },
    { id:'q2', freq:'Q', text:'触发价季度滚动：用新一致预期重算全部PE/PB/PS触发器' }
  ],
  state: {
    cash: 782.0,
    navHigh: 1000.0,
    lots: {
      '002714.SZ':{mv:33,cost:33},'603477.SH':{mv:17,cost:17},'300761.SZ':{mv:10,cost:10},
      '000876.SZ':{mv:7,cost:7},'601012.SH':{mv:12,cost:12},'688303.SH':{mv:8,cost:8},
      '300274.SZ':{mv:22,cost:22},'600036.SH':{mv:45,cost:45},'601088.SH':{mv:20,cost:20},
      '600900.SH':{mv:17,cost:17},'600026.SH':{mv:27,cost:27}
    },
    trigHit: {}, todoDone: {}, logs: [], planMode: true, reports: []
  }
};
