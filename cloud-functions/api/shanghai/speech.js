import {handleSpeech} from '../../_shaman/speech.mjs';
import {BLOCKS} from '../../_shanghai/data.mjs';

export async function onRequest({request}) {
  try {
    return await handleSpeech(request, BLOCKS);
  } catch {
    return Response.json({error: '朗读暂时不可用，请稍后重试。'}, {status:503,headers:{'Cache-Control':'no-store'}});
  }
}
