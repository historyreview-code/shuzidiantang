/**
 * EdgeOne Pages 部署维护：查看存储占用 / 清理历史部署 / 触发构建。
 *
 * 背景：EdgeOne 账号级存储上限 5 GiB（"Build artifacts size exceeds the limit.
 * Please delete some deployments to proceed."）。每次成功部署都占一份构建产物，
 * 失败（Invalid）的部署也可能留下残片，攒够就把新部署挤掉。
 *
 * 用法（MAKERS_API_TOKEN 从环境变量取）：
 *   node scripts/edgeone/maintain.mjs inspect      查看项目与部署清单
 *   node scripts/edgeone/maintain.mjs prune        删掉 Invalid 部署 + 只留最近 2 个成功部署
 *   node scripts/edgeone/maintain.mjs deploy       为 HEAD commit 创建生产部署并等到结束
 */

import { summarizeBuildLog } from './log-summary.mjs';

const token = process.env.MAKERS_API_TOKEN?.trim();
const projectId = process.env.EDGEONE_PROJECT_ID?.trim() || 'makers-czlk3nk8h40q';
const mode = (process.argv[2] || 'inspect').trim();
if (!token) throw new Error('Missing MAKERS_API_TOKEN');

async function call(Action, fields = {}) {
  const response = await fetch('https://pages-api.cloud.tencent.com/v1', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
    body: JSON.stringify({ Action, Region: 'ap-guangzhou', ...fields }),
  });
  const raw = await response.json();
  const data = raw.Data?.Response || raw.Response || raw.Data || raw;
  if (!response.ok || data.Error) {
    throw new Error(`EdgeOne ${Action} failed: HTTP ${response.status}`);
  }
  return data;
}

const delay = (ms) => new Promise((r) => setTimeout(r, ms));

async function describe() {
  const projects = await call('DescribePagesProjects', { ProjectIds: [projectId], Offset: 0, Limit: 10 });
  const project = projects.Projects?.find((p) => p.ProjectId === projectId);
  if (!project) throw new Error('Project not found');
  return project;
}

async function listDeployments() {
  const out = [];
  for (let offset = 0; offset < 100; offset += 30) {
    const page = await call('DescribePagesDeployments', { ProjectId: projectId, Limit: 30, Offset: offset });
    const rows = page.Deployments || [];
    out.push(...rows);
    if (rows.length < 30) break;
  }
  return out;
}

function summarize(rows) {
  return rows.map((d) => ({
    id: d.DeploymentId,
    status: d.Status,
    env: d.Env,
    prod: !!d.UsedInProd,
    commit: (d.RepoCommitHash || '').slice(0, 7),
    created: d.CreatedOn,
  }));
}

if (mode === 'inspect') {
  const project = await describe();
  const rows = await listDeployments();
  console.log(JSON.stringify({ project: { id: project.ProjectId, name: project.Name, status: project.Status, provider: project.Provider } }, null, 2));
  console.log(JSON.stringify({ total: rows.length, deployments: summarize(rows) }, null, 2));
  process.exit(0);
}

if (mode === 'prune') {
  const rows = await listDeployments();
  const keepLive = rows.filter((d) => d.UsedInProd);
  const successes = rows
    .filter((d) => d.Status === 'Success' && !d.UsedInProd)
    .sort((a, b) => String(b.CreatedOn).localeCompare(String(a.CreatedOn)));
  // 只保留正在生效的生产部署（新构建失败时线上不受影响），
  // 其余历史成功部署也删掉——每个都占一份完整构建产物，480 MB 级别。
  const keepSuccess = successes.slice(0, Number(process.env.KEEP_EXTRA || 1));
  const keep = new Set([...keepLive, ...keepSuccess].map((d) => d.DeploymentId));

  const targets = rows.filter((d) => {
    if (keep.has(d.DeploymentId)) return false;
    if (['Process', 'Pending'].includes(d.Status)) return false; // 正在跑的不动
    return true;
  });

  console.log(`共 ${rows.length} 个部署，保留 ${keep.size} 个（含线上生效版本），准备删除 ${targets.length} 个`);
  let removed = 0;
  for (const d of targets) {
    try {
      await call('DeletePagesDeployment', { ProjectId: projectId, DeploymentId: d.DeploymentId });
      removed += 1;
      console.log(`- 删除 ${d.DeploymentId} (${d.Status} ${d.Env} ${String(d.CreatedOn).slice(0, 16)})`);
    } catch (err) {
      console.log(`! 删除失败 ${d.DeploymentId}: ${err.message}`);
    }
  }
  console.log(JSON.stringify({ removed, kept: keep.size }));
  process.exit(0);
}

if (mode === 'log') {
  const id = (process.argv[3] || '').trim();
  if (!id) throw new Error('用法：maintain.mjs log <DeploymentId>');
  const info = await call('DescribePagesDeploymentLog', { ProjectId: projectId, DeploymentId: id });
  if (!info.LogUrl) throw new Error('该部署没有可用日志');
  const text = await (await fetch(info.LogUrl)).text();
  console.log(summarizeBuildLog(text));
  process.exit(0);
}

if (mode === 'deploy') {
  const project = await describe();
  if (project.Name !== 'shuzidiantang' || project.Provider !== 'Github') {
    throw new Error('Unexpected project identity');
  }
  const Env = 'Production';
  const created = await call('CreatePagesDeployment', {
    ProjectId: projectId,
    ViaMeta: 'Api',
    Provider: 'Github',
    Env,
    RepoBranch: process.env.GITHUB_REF_NAME || 'main',
    RepoCommitHash: process.env.GITHUB_SHA,
  });
  if (!created.DeploymentId) throw new Error('No deployment ID returned');
  console.log(`部署 ${created.DeploymentId} @ ${process.env.GITHUB_SHA}`);
  for (let i = 0; i < 120; i += 1) {
    const listed = await call('DescribePagesDeployments', {
      ProjectId: projectId,
      DeploymentIds: [created.DeploymentId],
      Limit: 10,
      Offset: 0,
    });
    const d = listed.Deployments?.[0];
    if (i % 6 === 0) console.log('status:', d?.Status);
    if (d?.Status === 'Success') {
      console.log(JSON.stringify({ id: d.DeploymentId, status: d.Status, url: d.PreviewUrl }));
      process.exit(0);
    }
    if (['Failed', 'Invalid', 'Timeout', 'Cancelled'].includes(d?.Status)) {
      try {
        const info = await call('DescribePagesDeploymentLog', { ProjectId: projectId, DeploymentId: created.DeploymentId });
        if (info.LogUrl) {
          const text = await (await fetch(info.LogUrl)).text();
          console.log(summarizeBuildLog(text));
        }
      } catch (err) {
        console.log('未能读取部署日志');
      }
      throw new Error(`Deployment ${d.Status}`);
    }
    await delay(10000);
  }
  throw new Error('Deployment verification timed out');
}

throw new Error('Unknown maintenance mode');
