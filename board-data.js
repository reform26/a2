// Existing public Apps Script. Columns: id, type, title, date, views, content.
const NOTICE_SHEET_API_URL = 'https://script.google.com/macros/s/AKfycbxe1mD95jWSTDM89ubELbAGznGjZqtSHrqzcrl5htcb1LBsAZ5bx9s4q6CcU4f3cigQ/exec';

const Board = (() => {
  const entries = new Map();
  const counted = new Set();
  // Reuse only the public index. Bodies and view counts always come from the server.
  const cacheKey = 'chungnam-notices-v1';
  const maxAge = 15 * 60 * 1000;
  let cachedAt = 0;
  let status = 'loading';
  let request = null;

  function mapRows(rows) {
    if (!Array.isArray(rows)) throw Error('Invalid notice response');
    const posts = new Map();
    for (const row of rows) {
      if (!row || row.id == null) continue;
      const id = String(row.id).trim();
      const title = String(row.title || '').trim();
      if (!id || !title) continue;
      try { encodeURIComponent(id); } catch { continue; }
      const body = (Array.isArray(row.content) ? row.content : [row.content])
        .map(p => String(p ?? '')).join('\n').trim();
      const date = String(row.date || '').trim();
      const parts = date.match(/^(\d{4})[.\-/]\s*(\d{1,2})[.\-/]\s*(\d{1,2})/);
      const key = parts ? Date.UTC(+parts[1], +parts[2]-1, +parts[3]) : 0;
      const prettyDate = parts ? [parts[1],parts[2].padStart(2,'0'),parts[3].padStart(2,'0')].join('.') : date;
      posts.set(id,{id,title,body,date:prettyDate,key,category:String(row.type || '공지사항').trim() || '공지사항',
        views:Math.max(0, Math.floor(Number(row.views) || 0))});
    }
    if (rows.length && !posts.size) throw Error('No valid rows');
    return [...posts.values()].sort((a,b)=>b.key-a.key || b.id.localeCompare(a.id,'ko',{numeric:true}));
  }

  function saveIndex(rows) {
    try {
      const items=rows.map(({id,title,category,date})=>({id,title,type:category,date}));
      const json=JSON.stringify({time:Date.now(),items});
      if (!items.length || json.length>128000) localStorage.removeItem(cacheKey);
      else localStorage.setItem(cacheKey,json);
    } catch { /* Storage can be unavailable in private browsing. */ }
  }

  function restoreIndex() {
    entries.clear();
    cachedAt=0;
    try {
      const json=localStorage.getItem(cacheKey);
      if (!json) return;
      if (json.length>128000) throw Error('Oversized index');
      const {time,items}=JSON.parse(json);
      const age=Date.now()-time;
      if (!Number.isSafeInteger(time) || age<0 || age>=maxAge || !Array.isArray(items) || !items.length)
        throw Error('Expired or invalid index');
      const rows=mapRows(items.map(({id,title,type,date})=>{
        if (![id,title,type,date].every(value=>typeof value==='string')) throw Error('Invalid row');
        return {id,title,type,date};
      }));
      if (rows.length!==items.length) throw Error('Invalid index');
      for (const row of rows) entries.set(row.id,row);
      cachedAt=time;
    } catch {
      try { localStorage.removeItem(cacheKey); } catch {}
    }
  }

  async function read(url) {
    const controller = new AbortController();
    const timer = setTimeout(()=>controller.abort(),12000);
    try {
      const response = await fetch(url,{cache:'no-store',signal:controller.signal,credentials:'omit'});
      if (!response.ok) throw Error('HTTP '+response.status);
      return await response.json();
    } finally { clearTimeout(timer); }
  }

  function load() {
    if (request) return request;
    restoreIndex();
    status = cachedAt ? 'refreshing' : 'loading';
    request = read(NOTICE_SHEET_API_URL).then(mapRows).then(rows=>{
      entries.clear();
      for (const row of rows) entries.set(row.id,row);
      status = 'ready';
      cachedAt=0;
      saveIndex(rows);
    }).catch(()=>{
      restoreIndex();
      status = cachedAt ? 'stale' : 'error';
    }).finally(()=>{ request=null; });
    return request;
  }

  function find(query='') {
    const q = query.normalize().trim().toLowerCase();
    return [...entries.values()].filter(p=>[p.title,p.category,p.body].join(' ').normalize().toLowerCase().includes(q));
  }

  // No counter writes while previewing locally. Record only confirmed responses.
  async function count(id) {
    const post=entries.get(id);
    if (status!=='ready' || !post || counted.has(id) || location.hostname !== 'reformchungnam.co.kr') return;
    const key='notice_viewed_'+id;
    try { if(sessionStorage.getItem(key)) return; } catch {}
    counted.add(id);
    try {
      const result=await read(NOTICE_SHEET_API_URL+'?action=incrementView&id='+encodeURIComponent(id));
      if(!result || result.error || result.success===false || result.ok===false) return;
      const views = result.views ?? result.data?.views;
      if (Number.isSafeInteger(Number(views)) && views != null && Number(views)>=post.views) {
        post.views=Number(views);
      } else if(result.success===true || result.ok===true || result.status==='success') {
        post.views++;
      } else return;
      try { sessionStorage.setItem(key,'1'); } catch {}
      return post.views;
    } catch { /* Reading stays available if the optional counter fails. */ }
  }
  return {load, find, count, get:id=>entries.get(id), get status(){return status;}, get cachedAt(){return cachedAt;}};
})();
