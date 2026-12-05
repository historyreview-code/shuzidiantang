// File-based route on the existing EdgeOne Pages site.
export async function onRequest({request, env = {}}) {
  const failure = (status,error) => Response.json({error},{status,headers:{'Cache-Control':'private, no-store'}});
  const endpoint = env.ATLAS_ORIGIN || process.env.ATLAS_ORIGIN;
  const key = env.ATLAS_ORIGIN_KEY || process.env.ATLAS_ORIGIN_KEY;
  if (!endpoint || !key || key.length < 32) return failure(503,'海图源站尚未接通。');
  if (!['GET','POST'].includes(request.method)) return failure(405,'不支持此请求方法。');
  try {
    const target = new URL('/api/tide-atlas/world',endpoint);
    // EdgeOne's function URL can use an internal host, even on the production domain.
    const caller=request.headers.get('Origin') || request.headers.get('Referer');
    if(target.hostname==='room.shuzidiantang.com' && caller){
      let site;
      try{site=new URL(caller).origin;}catch{return failure(403,'请求来源无效。');}
      if(!['https://shuzidiantang.com','https://www.shuzidiantang.com'].includes(site))
        return failure(403,'请从数字殿堂正式游戏厅进入这份公共海图。');
    }
    if (target.protocol !== 'https:') return failure(503,'海图源站需要 HTTPS。');
    const query = new URL(request.url).searchParams;
    for (const field of ['volume','tile','before','view','scope']) if (query.has(field)) target.searchParams.set(field,query.get(field));
    const headers = new Headers({'X-Atlas-Origin-Key':key});
    const auth = request.headers.get('Authorization');
    if (auth) headers.set('Authorization',auth);
    let payload;
    if (request.method === 'POST') {
      if (request.headers.get('Content-Type')?.split(';')[0] !== 'application/json') return failure(415,'指令格式有误。');
      if (Number(request.headers.get('Content-Length')) > 4096) return failure(413,'指令太长了。');
      payload = await request.text();
      if (new TextEncoder().encode(payload).length > 4096) return failure(413,'指令太长了。');
      headers.set('Content-Type','application/json');
    }
    const response = await fetch(target,{method:request.method,headers,body:payload,redirect:'error',signal:AbortSignal.timeout(9000)});
    if (!response.headers.get('content-type')?.includes('application/json')) return failure(502,'海图源站返回异常。');
    return new Response(response.body,{status:response.status,headers:{'Content-Type':'application/json; charset=utf-8','Cache-Control':'private, no-store','Vary':'Authorization'}});
  } catch { return failure(503,'海图源站暂时无法连接，请稍后再试。'); }
}
