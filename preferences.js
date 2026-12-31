// Apply the saved appearance before paint. Keep links shared by the old site usable.
(() => {
  const hash = location.hash.slice(1);
  const old = {'intro':'intro','intro/greeting':'intro','intro/org':'org','intro/about':'directions',
    people:'people',notice:'notice','notice/notice':'notice',privacy:'privacy',terms:'terms'};
  if (location.pathname.endsWith('/') || location.pathname.endsWith('/index.html')) {
    if (Object.hasOwn(old,hash)) location.replace(old[hash]+'.html');
    else if (/^notice\/post\/.+/.test(hash)) location.replace('notice.html#'+hash);
    else if (/^(?:notice_)?\d+$/.test(hash)) location.replace('notice.html#notice/post/'+hash);
  }
  try {
    const theme=localStorage.getItem('color-theme');
    const pct=parseInt(localStorage.getItem('font-size-pct'),10) || 100;
    document.documentElement.style.fontSize = Math.max(80, Math.min(150,pct))+'%';
    if (theme==='dark' || (!theme && matchMedia('(prefers-color-scheme: dark)').matches))
      document.documentElement.dataset.theme='dark';
  } catch {}
})();
