import {BLOCKS} from './data.mjs';
import {getStore} from '@edgeone/pages-blob';

export const MODEL = 'speech-2.8-hd';
export const VOICE = 'Chinese (Mandarin)_Wise_Women';
export const VOICES = {
  default: 'Chinese (Mandarin)_Wise_Women',
  reliable: 'Chinese (Mandarin)_Reliable_Executive',
  sincere: 'Chinese (Mandarin)_Sincere_Adult',
  anchor: 'Chinese (Mandarin)_News_Anchor',
  announcer: 'Chinese (Mandarin)_Male_Announcer',
  wise: 'Chinese (Mandarin)_Wise_Women',
};
const mem = new Map();
class SpeechQuotaExceeded extends Error {}

async function sha256(text) {
  const data = new TextEncoder().encode(text);
  const digest = await crypto.subtle.digest('SHA-256', data);
  return Array.from(new Uint8Array(digest), x => x.toString(16).padStart(2, '0')).join('');
}

async function synthesize(text, env, voiceId) {
  const key = env.SHAMAN_MINIMAX_API_KEY || env.FENGXI_MINIMAX_API_KEY || env.GUANDAN_MINIMAX_API_KEY;
  if (!key) throw new Error('missing MiniMax key');
  const response = await fetch('https://api.minimax.cn/v1/t2a_v2', {
    method: 'POST',
    headers: {'Content-Type': 'application/json', Authorization: `Bearer ${key}`},
    body: JSON.stringify({
      model: MODEL, text, stream: false, language_boost: 'Chinese',
      voice_setting: {voice_id: voiceId, speed: 0.96, vol: 1, pitch: 0},
      audio_setting: {sample_rate: 32000, bitrate: 64000, format: 'mp3', channel: 1},
      output_format: 'hex'
    }),
    signal: AbortSignal.timeout(90000)
  });
  if (!response.ok) throw new Error('MiniMax HTTP ' + response.status);
  const data = await response.json();
  const code = data?.base_resp?.status_code;
  if (code === 2056) throw new SpeechQuotaExceeded();
  const hex = data?.data?.audio;
  if (code !== 0 || typeof hex !== 'string' || !hex) throw new Error('MiniMax audio unavailable' + (Number.isInteger(code) ? ' (' + code + ')' : ''));
  return Uint8Array.from(hex.match(/../g), x => parseInt(x, 16));
}

export async function handleSpeech(request, blocks = BLOCKS, env = process.env) {
  const url = new URL(request.url);
  const block = url.searchParams.get('block') || '';
  if (!/^[a-z0-9-]{2,32}$/.test(block) || !Object.hasOwn(blocks, block)) {
    return Response.json({error: '没有这一段。'}, {status: 404, headers: {'Cache-Control': 'no-store'}});
  }
  const text = blocks[block];
  const voiceKey = url.searchParams.get('voice') || 'default';
  const voiceId = Object.hasOwn(VOICES, voiceKey) ? VOICES[voiceKey] : null;
  if (!voiceId) return Response.json({error: '没有这个音色。'}, {status: 400, headers: {'Cache-Control': 'no-store'}});
  const cacheKey = 's' + await sha256(`${MODEL}|${voiceId}|${text}`) + '.mp3';
  if (mem.has(cacheKey)) {
    return new Response(mem.get(cacheKey), {headers: {'Content-Type': 'audio/mpeg', 'Cache-Control': 'public, max-age=604800', 'X-TTS-Cache': 'mem', 'X-TTS-Voice': voiceKey}});
  }
  let store = null;
  try { store = getStore({name: 'guandan-audio', consistency: 'strong'}); } catch (e) {}
  if (store) {
    try {
      const cached = await store.get(cacheKey, {type: 'arrayBuffer', consistency: 'strong'});
      if (cached && cached.byteLength) {
        return new Response(cached, {headers: {'Content-Type': 'audio/mpeg', 'Cache-Control': 'public, max-age=604800', 'X-TTS-Cache': 'hit', 'X-TTS-Voice': voiceKey}});
      }
    } catch (e) {}
  }
  let mp3;
  try { mp3 = await synthesize(text, env, voiceId); }
  catch (error) {
    if (error instanceof SpeechQuotaExceeded) {
      return Response.json({error: '云端朗读额度已用完，请在额度恢复后再试。'}, {status: 429, headers: {'Cache-Control': 'no-store'}});
    }
    console.error('shaman_tts_failed', error?.message || String(error));
    return Response.json({error: '语音暂时生成失败，请稍后再试。'}, {status: 502, headers: {'Cache-Control': 'no-store'}});
  }
  if (store) {
    try {
      const ab = mp3.buffer.slice(mp3.byteOffset, mp3.byteOffset + mp3.byteLength);
      await store.set(cacheKey, ab);
    } catch (e) {}
  }
  mem.set(cacheKey, mp3);
  return new Response(mp3, {headers: {'Content-Type': 'audio/mpeg', 'Cache-Control': 'public, max-age=604800', 'X-TTS-Cache': 'miss', 'X-TTS-Voice': voiceKey}});
}
