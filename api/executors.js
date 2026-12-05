// For the SCRIPTBLOX PROXY project (scriptblox-proxy-pzq8), not for the NexScript site.
// Put this file at api/executors.js in the proxy repo -> GET /api/executors
// It returns the executor list of ScriptBlox (https://docs.scriptblox.com/docs/executors/fetch) in a trimmed, safe shape.
// Note: Vercel Hobby allows at most 12 functions per project. If the proxy is already at 12, merge this into an existing file instead.
const UPSTREAM = 'https://scriptblox.com/api/executor/list';

const httpUrl = u => {
  try { const x = new URL(String(u || '')); return (x.protocol === 'https:' || x.protocol === 'http:') ? x.href : ''; }
  catch (e) { return ''; }
};
const str = (v, n) => String(v == null ? '' : v).slice(0, n);

module.exports = async function handler(req, res) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
  if (req.method === 'OPTIONS') return res.status(204).end();
  if (req.method !== 'GET') return res.status(405).json({ message: 'Method not allowed' });

  const ac = new AbortController();
  const timer = setTimeout(() => ac.abort(), 10000);
  try {
    const r = await fetch(UPSTREAM, { signal: ac.signal, headers: { Accept: 'application/json', 'User-Agent': 'NexScript-proxy' } });
    if (!r.ok) return res.status(502).json({ message: 'ScriptBlox answered ' + r.status });
    const d = await r.json();
    const list = Array.isArray(d) ? d : [];
    const out = list
      .filter(x => x && typeof x.name === 'string' && x.name.trim())
      .slice(0, 200)
      .map(x => ({
        _id: str(x._id, 40),
        name: str(x.name, 60),
        patched: !!x.patched,
        platform: str(x.platform, 40),
        website: httpUrl(x.website),
        discord: httpUrl(x.discord),
        version: str(x.version, 30),
        versionDate: str(x.versionDate, 40),
        thumbnail: str(x.thumbnail, 300),
        store: httpUrl(x.store),
        type: x.type === 'Paid' ? 'Paid' : 'Free',
      }));
    res.setHeader('Cache-Control', 'public, s-maxage=900, stale-while-revalidate=3600');
    return res.status(200).json(out);
  } catch (e) {
    return res.status(502).json({ message: 'Could not reach ScriptBlox.' });
  } finally {
    clearTimeout(timer);
  }
};
