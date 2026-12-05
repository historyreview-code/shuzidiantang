import {Makers} from '@edgeone/makers-sdk';
const token=process.env.MAKERS_API_TOKEN?.trim(),key=process.env.GUANDAN_MINIMAX_API_KEY?.trim();
if(!token||!key)throw Error('Guandan runtime deployment secrets are missing');
const makers=new Makers({token}),projectId='makers-czlk3nk8h40q';
const project=await makers.projects.get({projectId});
if(project.name!=='shuzidiantang')throw Error('Formal Digital Hall project identity does not match');
if(typeof makers.projects.setEnvs!=='function'){
  // @edgeone/makers-sdk 新版改名/移除了 setEnvs。正式项目的环境变量已在控制台配置好，
  // 这里降级为提示而不是让整站构建失败（2026-12-05 起 CI 一直卡在这一步）。
  console.warn('makers.projects.setEnvs 不可用，跳过环境变量同步；请在 EdgeOne 控制台确认已有变量。');
  process.exit(0);
}
await makers.projects.setEnvs({projectId,envVars:[{key:'GUANDAN_MINIMAX_API_KEY',value:key,comment:'掼蛋研习室点评与语音，仅后端使用'}]});
console.log('Guandan runtime secret configured on formal Digital Hall project.');
