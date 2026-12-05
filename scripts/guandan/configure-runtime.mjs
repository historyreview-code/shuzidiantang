import {Makers} from '@edgeone/makers-sdk';

const projectId = 'makers-czlk3nk8h40q';
const key = 'GUANDAN_MINIMAX_API_KEY';
const value = process.env[key]?.trim();
const token = process.env.MAKERS_API_TOKEN?.trim();
if (!token || !value) throw new Error('Missing runtime deployment credentials');

const {projects} = new Makers({token, region: 'china'});
let stage = 'project identity';
try {
  const project = await projects.get({projectId});
  if (project.name !== 'shuzidiantang') throw new Error();

  stage = 'read project variables';
  const read = () => projects.DescribeProjectEnvs({projectId});
  const variables = await read();
  const matches = variables.filter(row => row.key === key);
  if (matches.length > 1) throw new Error();

  if (matches[0]?.value !== value) {
    stage = 'update speech credential';
    const row = matches[0];
    await projects.ModifyProjectEnvs({projectId, envVars: [{
      key, value, ...(row?.id ? {id: row.id} : {}),
      comment: row?.comment ?? '掼蛋研习室与网站朗读，仅后端使用',
    }]});
  }
  stage = 'verify stored speech credential';
  const saved = (await read()).filter(row => row.key === key);
  if (saved.length !== 1 || saved[0].value !== value) throw new Error();
  console.log('Verified the speech credential on the formal Digital Hall project.');
} catch {
  throw new Error('Runtime credential synchronization failed at: ' + stage);
}
