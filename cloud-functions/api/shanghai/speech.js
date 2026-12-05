import {handleSpeech} from '../../_shaman/speech.mjs';
import {BLOCKS} from '../../_shanghai/data.mjs';

export async function onRequest({request, env}) {
  try {
    return await handleSpeech(request, BLOCKS, {
      SHAMAN_MINIMAX_API_KEY: env?.SHAMAN_MINIMAX_API_KEY || process.env.SHAMAN_MINIMAX_API_KEY,
      FENGXI_MINIMAX_API_KEY: env?.FENGXI_MINIMAX_API_KEY || process.env.FENGXI_MINIMAX_API_KEY,
      GUANDAN_MINIMAX_API_KEY: env?.GUANDAN_MINIMAX_API_KEY || process.env.GUANDAN_MINIMAX_API_KEY,
    });
  } catch {
    return Response.json({error: '朗读暂时不可用，请稍后重试。'}, {status:503,headers:{'Cache-Control':'no-store'}});
  }
}
