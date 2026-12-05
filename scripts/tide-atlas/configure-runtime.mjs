import {Makers} from '@edgeone/makers-sdk';

const token=process.env.MAKERS_API_TOKEN?.trim();
const secret=process.env.ATLAS_ORIGIN_KEY?.trim();
if (!token || !/^[0-9a-f]{64}$/.test(secret || '')) throw Error('Missing Tide Atlas deployment credentials');
const projectId='makers-czlk3nk8h40q';
const {projects}=new Makers({token,region:'china'});
const desired=[
  {key:'ATLAS_ORIGIN',value:'https://room.shuzidiantang.com',comment:'海龟群岛 HTTPS 源站'},
  {key:'ATLAS_ORIGIN_KEY',value:secret,comment:'海龟群岛源站认证，仅云函数使用'}
];
let stage='project identity';
try {
  if ((await projects.get({projectId})).name!=='shuzidiantang') throw Error();
  stage='read';
  const read=()=>projects.DescribeProjectEnvs({projectId});
  const existing=await read();
  const changes=[];
  for (const item of desired) {
    const rows=existing.filter(row=>row.key===item.key);
    if(rows.length>1) throw Error();
    if(rows[0]?.value!==item.value)changes.push({...item,...(rows[0]?.id?{id:rows[0].id}:{})});
  }
  stage='update';
  if(changes.length)await projects.ModifyProjectEnvs({projectId,envVars:changes});
  stage='verification';
  const saved=await read();
  for(const item of desired){
    const rows=saved.filter(row=>row.key===item.key);
    if(rows.length!==1 || rows[0].value!==item.value)throw Error();
  }
  console.log('Verified both Tide Atlas settings on the production site project.');
} catch { throw Error('Tide Atlas runtime configuration failed at '+stage); }
