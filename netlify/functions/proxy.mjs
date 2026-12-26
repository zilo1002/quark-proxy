// 夸克分享解析+下载中转代理（Netlify Functions 版）
const ROUTES = {
  '/token': { method: 'POST', url: 'https://drive-pc.quark.cn/1/clouddrive/share/sharepage/token?pr=ucpro&fr=pc' },
  '/detail': { method: 'GET', url: 'https://drive-pc.quark.cn/1/clouddrive/share/sharepage/detail' },
  '/preview': { method: 'GET', url: 'https://drive.quark.cn/1/clouddrive/share/sharepage/rich_text/preview' },
};

function cors(origin) {
  const allowed = origin === 'https://zilo1002.github.io' || /^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(origin || '');
  return {
    'Access-Control-Allow-Origin': allowed ? origin : 'https://zilo1002.github.io',
    'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type, Range',
    'Vary': 'Origin',
  };
}

export default async (req) => {
  const url = new URL(req.url);
  const origin = req.headers.get('Origin') || '';
  if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers: cors(origin) });
  if (url.pathname === '/' || url.pathname === '/health') {
    return new Response(JSON.stringify({ ok: true, service: 'quark-proxy' }), {
      headers: { 'Content-Type': 'application/json', ...cors(origin) },
    });
  }
  if (url.pathname.endsWith('/download')) {
    const target = url.searchParams.get('url') || '';
    let host = '';
    try { host = new URL(target).hostname; } catch { /* ignore */ }
    if (!/(^|\.)drive\.quark\.cn$/.test(host)) {
      return new Response(JSON.stringify({ error: 'bad host' }), {
        status: 400,
        headers: { 'Content-Type': 'application/json', ...cors(origin) },
      });
    }
    const headers = {
      'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0 Safari/537.36',
      'Referer': 'https://pan.quark.cn/',
    };
    const range = req.headers.get('Range');
    if (range) headers['Range'] = range;
    const upstream = await fetch(target, { headers });
    const out = new Headers(cors(origin));
    out.set('Content-Type', 'application/octet-stream');
    for (const h of ['content-length', 'content-range', 'accept-ranges']) {
      const v = upstream.headers.get(h);
      if (v) out.set(h, v);
    }
    out.set('Access-Control-Expose-Headers', 'Content-Range, Content-Length');
    return new Response(upstream.body, { status: upstream.status, headers: out });
  }
  const key = Object.keys(ROUTES).find((k) => url.pathname.endsWith(k));
  const route = key ? ROUTES[key] : null;
  if (!route || req.method !== route.method) {
    return new Response(JSON.stringify({ error: 'not found' }), {
      status: 404,
      headers: { 'Content-Type': 'application/json', ...cors(origin) },
    });
  }
  const target = new URL(route.url);
  for (const [k, v] of url.searchParams) target.searchParams.set(k, v);
  const upstream = await fetch(target.toString(), {
    method: route.method,
    headers: {
      'Content-Type': 'application/json',
      'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0 Safari/537.36',
      'Referer': 'https://pan.quark.cn/',
    },
    body: route.method === 'POST' ? await req.text() : undefined,
  });
  return new Response(await upstream.text(), {
    status: upstream.status,
    headers: { 'Content-Type': 'application/json; charset=utf-8', ...cors(origin) },
  });
};

export const config = { path: ['/token', '/detail', '/preview', '/download', '/health'] };
