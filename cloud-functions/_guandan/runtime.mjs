import {createMetricsRepository} from './metrics-service.mjs';
import {createFeedbackRepository} from './feedback-service.mjs';
import {createRecordsRepository} from './records-service.mjs';
import {getStore} from '@edgeone/pages-blob';
import {createTimedCache,createBlobRepository,createBlobBucket} from './edge-cache.mjs';
export function runtimeEnv(){return {MINIMAX_API_KEY:process.env.GUANDAN_MINIMAX_API_KEY,MINIMAX_MODEL:'MiniMax-M2.5',AI_UNLIMITED:'true',PUBLIC_ORIGINS:'https://shuzidiantang.com,https://www.shuzidiantang.com'};}
let resources;
export function runtime(){
  if(!resources){const reviewCache=createTimedCache(getStore({name:'guandan-reviews',consistency:'strong'}));const audioCache=createTimedCache(getStore({name:'guandan-audio',consistency:'strong'}));resources={metrics:createMetricsRepository(getStore({name:'guandan-metrics',consistency:'strong'})),feedback:createFeedbackRepository(getStore({name:'guandan-metrics',consistency:'strong'})),records:createRecordsRepository(getStore({name:'guandan-metrics',consistency:'strong'})),repository:createBlobRepository(reviewCache),bucket:createBlobBucket(audioCache)};}
  return {env:runtimeEnv(),...resources};
}
