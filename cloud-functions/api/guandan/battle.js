import {handleBattle} from '../../_guandan/battle-service.mjs';
import {runtimeEnv} from '../../_guandan/runtime.mjs';
export async function onRequest({request}){
 try{const response=await handleBattle(request,runtimeEnv());response.headers.set('X-Guandan-Hosting','EdgeOne');return response;}
 catch{return Response.json({error:'AI 对战后端正在准备，请稍后再试。'},{status:503});}
}
