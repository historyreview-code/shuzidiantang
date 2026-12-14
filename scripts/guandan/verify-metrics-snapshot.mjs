import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createMetricsRepository, handleMetrics} from '../../cloud-functions/_guandan/metrics-service.mjs';

const SNAPSHOT_KEY = 'snapshot/latest.json';
const BASE_TIME = Date.UTC(2026, 11, 14, 2, 0, 0); // 2026-12-14 10:00 北京时间

function makeStore(initial = {}) {
  const data = new Map(Object.entries(initial));
  let listCalls = 0;
  let getCalls = 0;
  return {
    data,
    get listCalls() { return listCalls; },
    get getCalls() { return getCalls; },
    async list({ prefix = '', cursor, limit = 1000 } = {}) {
      listCalls += 1;
      const keys = [...data.keys()].filter((key) => key.startsWith(prefix)).sort();
      const start = Number(cursor || 0);
      const page = keys.slice(start, start + limit);
      return {
        blobs: page.map((key) => ({ key })),
        ...(start + limit < keys.length ? { cursor: String(start + limit) } : {}),
      };
    },
    async get(key, options = {}) {
      getCalls += 1;
      const raw = data.get(key);
      if (raw === undefined) return null;
      return options.type === 'json' ? JSON.parse(raw) : raw;
    },
    async setJSON(key, value) {
      data.set(key, JSON.stringify(value));
    },
  };
}

function seedDay(day) {
  return {
    [`day/${day}/started/dev-1/game-1`]: '{}',
    [`day/${day}/finished/dev-1/game-1`]: '{}',
    [`day/${day}/started/dev-2/game-2`]: '{}',
    [`day/${day}/finished/dev-2/game-2`]: '{}',
    [`day/${day}/win/dev-1/game-1`]: '{}',
    [`hour/${day}/10/finished/dev-1/game-1`]: '{}',
    [`hour/${day}/10/finished/dev-2/game-2`]: '{}',
    [`ev/${day}/site/started/dev-1/game-1`]: '{}',
    [`ev/${day}/wx/started/dev-2/game-2`]: '{}',
    [`newdev/${day}/dev-1`]: '{}',
    [`newdev/${day}/dev-2`]: '{}',
  };
}

function seeded() {
  return {
    'players/dev-1': '{}',
    'started/dev-1/game-1': '{}',
    'finished/dev-1/game-1': '{}',
    'results/win/dev-1/game-1': '{}',
    ...seedDay('2026-12-14'),
    ...seedDay('2026-12-15'),
  };
}

test('共享统计快照在 30 分钟内复用，过期后才重新列举', async () => {
  let current = BASE_TIME;
  const store = makeStore(seeded());
  const repository = createMetricsRepository(store, {now: () => current, ttl: 0});

  const first = await repository.snapshot();
  assert.equal(first.started, 1);
  assert.equal(first.todayStarted, 2);
  assert.equal(first.todayPlayers, 2);
  assert.ok(store.data.has(SNAPSHOT_KEY));
  const listsAfterFirst = store.listCalls;
  assert.ok(listsAfterFirst > 0);

  await repository.snapshot();
  assert.equal(store.listCalls, listsAfterFirst, '内存缓存的第二次读取不应列举');

  await repository.snapshot({force: true});
  assert.equal(store.listCalls, listsAfterFirst, '刷新检查遇到未过期快照也不应重算');

  current += 31 * 60 * 1000;
  const refreshed = await repository.snapshot();
  assert.ok(store.listCalls > listsAfterFirst, '超过 30 分钟后应重算一次');
  assert.equal(refreshed.asOf, new Date(current).toISOString());
});

test('定时预热早于 30 分钟也补一次，普通读取仍等到 30 分钟', async () => {
  let current = BASE_TIME;
  const store = makeStore(seeded());
  const repository = createMetricsRepository(store, {now: () => current, ttl: 0});
  await repository.snapshot();
  const lists = store.listCalls;

  current += 29 * 60 * 1000;
  await repository.snapshot();
  assert.equal(store.listCalls, lists, '普通读取在 30 分钟内继续复用旧快照');

  await repository.snapshot({force: true});
  assert.ok(store.listCalls > lists, '定时预热给 5 分钟余量，应刷新 29 分钟前的快照');
});

test('同一天内的过期快照先用旧值响应，再通过 waitUntil 后台刷新', async () => {
  let current = BASE_TIME;
  const store = makeStore(seeded());
  const repository = createMetricsRepository(store, {now: () => current, ttl: 0});
  const initial = await repository.snapshot();

  current += 31 * 60 * 1000;
  let deferred = null;
  const first = await handleMetrics(new Request('https://shuzidiantang.com/api/guandan/metrics'), {
    repository,
    waitUntil: (task) => { deferred = task; },
  });
  assert.equal(first.status, 200);
  assert.equal((await first.json()).asOf, initial.asOf, '过期快照应先快速返回旧值');
  assert.ok(deferred, '后台刷新应注册到 waitUntil');

  await deferred;
  const second = await handleMetrics(new Request('https://shuzidiantang.com/api/guandan/metrics'), {repository});
  assert.equal((await second.json()).asOf, new Date(current).toISOString(), '后台刷新完成后应读到新快照');
});

test('内存缓存跨日也不复用前一天的快照', async () => {
  let current = Date.UTC(2026, 11, 14, 15, 59, 30); // 2026-12-14 23:59:30 北京时间
  const store = makeStore(seeded());
  const repository = createMetricsRepository(store, {now: () => current, ttl: 0});
  const before = await repository.snapshot();
  assert.equal(before.day, '2026-12-14');
  const lists = store.listCalls;

  current += 40 * 1000; // 2026-12-15 00:00:10，仍在 60 秒内存缓存窗口内
  const after = await repository.snapshot();
  assert.equal(after.day, '2026-12-15');
  assert.ok(store.listCalls > lists, '换日后不能直接命中前一天的实例缓存');
});

test('跨过北京时间零点后，即使不足 30 分钟也重算当日口径', async () => {
  let current = Date.UTC(2026, 11, 14, 15, 50, 0); // 2026-12-14 23:50 北京时间
  const store = makeStore(seeded());
  const repository = createMetricsRepository(store, {now: () => current, ttl: 0});

  const before = await repository.snapshot();
  assert.equal(before.day, '2026-12-14');
  const listsBeforeRollover = store.listCalls;

  current += 20 * 60 * 1000; // 2026-12-15 00:10 北京时间
  const after = await repository.snapshot();
  assert.equal(after.day, '2026-12-15');
  assert.ok(store.listCalls > listsBeforeRollover, '换日后不能继续使用前一天的快照');
});

test('GET 返回快照并带缓存头；refresh=1 绕过缓存但不强制重算', async () => {
  const current = BASE_TIME;
  const store = makeStore(seeded());
  const repository = createMetricsRepository(store, {now: () => current, ttl: 0});
  await repository.snapshot();
  const lists = store.listCalls;

  const normal = await handleMetrics(new Request('https://shuzidiantang.com/api/guandan/metrics'), {repository});
  assert.equal(normal.status, 200);
  assert.match(normal.headers.get('Cache-Control') || '', /public/);
  assert.equal((await normal.json()).started, 1);

  const refresh = await handleMetrics(new Request('https://shuzidiantang.com/api/guandan/metrics?refresh=1'), {repository});
  assert.equal(refresh.status, 200);
  assert.equal(refresh.headers.get('Cache-Control'), 'no-store');
  assert.equal((await refresh.json()).started, 1);
  assert.equal(store.listCalls, lists, '未过期快照被 refresh=1 访问时不应重新列举');
});
