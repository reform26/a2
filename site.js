'use strict';
(() => {
  const $ = id=>document.getElementById(id);
  const root = document.documentElement;
  const page = document.body.dataset.page;
  const live = location.hostname === 'reformchungnam.co.kr';
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  const save = (key,value)=>{try {localStorage.setItem(key,value);} catch {}};
  const theme = $('theme');
  function updateTheme() {
    const dark = root.dataset.theme==='dark';
    theme.setAttribute('aria-pressed',String(dark));
    theme.title=dark?'라이트 모드로 전환':'다크 모드로 전환';
  }
  updateTheme();
  theme.onclick=()=>{
    root.dataset.theme=root.dataset.theme==='dark'?'light':'dark';
    save('color-theme',root.dataset.theme);
    updateTheme();
  };
  const size = n=>{
    let pct=Math.max(80, Math.min(150,n));
    root.style.fontSize = $('size').textContent = pct+'%';
    root.classList.toggle('large',pct>=120);
    $('larger').disabled=pct>=150;
    $('smaller').disabled=pct<=80;
    return pct;
  };
  let pct=size(parseInt(root.style.fontSize,10)||100);
  for(const [id,step] of [['larger',10],['smaller',-10],['size',0]]){
    $(id).onclick=()=>{pct=size(step?pct+step:100);save('font-size-pct',pct);};
  }
  const menu=$('mobile-menu');
  $('hamburger').onclick=()=>menu.showModal();
  $('close-menu').onclick=()=>menu.close();
  menu.addEventListener('click',e=>{if(e.target.closest('a'))menu.close();});
  const dropDowns=document.querySelectorAll('details.settings,details.related');
  document.addEventListener('click',e=>dropDowns.forEach(el=>{if(!el.contains(e.target))el.open=false;}));
  document.addEventListener('keydown',e=>{
    if(e.key==='Escape')dropDowns.forEach(el=>{if(el.open){el.open=false;el.querySelector('summary').focus();}});
  });
  for(const d of document.querySelectorAll('dialog')){
    d.addEventListener('click',e=>{
      if(e.target!==d)return;
      const b=d.getBoundingClientRect();
      if(e.clientX<b.left || e.clientX>b.right || e.clientY<b.top || e.clientY>b.bottom){
        if(d===menu)menu.close();else $('close-post').click();
      }
    });
  }

  let toastTimer;
  function inform(message){
    const el=document.querySelector('dialog[open] .copy-message') || $('toast');
    clearTimeout(toastTimer);
    el.textContent=message; el.hidden=false;
    toastTimer=setTimeout(()=>{el.hidden=true;el.textContent='';},3500);
  }
  document.addEventListener('click',async e=>{
    const button=e.target.closest('[data-copy],[data-share]');
    if(!button)return;
    const value = button.hasAttribute('data-share')?location.href:button.dataset.copy;
    try {
      await navigator.clipboard.writeText(value);
      inform('복사됨');
    } catch {
      inform('복사할 수 없어요. 아래 내용을 선택해 직접 복사해 주세요.');
      let field=button.parentElement.querySelector('input.manual');
      if(!field) {
        field=document.createElement('input'); field.className='manual';field.readOnly=true;
        field.setAttribute('aria-label','직접 복사할 내용');
        button.parentElement.append(field);
      }
      field.value=value;field.focus();field.select();
      field.onblur=()=>field.remove();
    }
  });
  const scrollBtn=$('go-top');
  const checkTop=()=>{scrollBtn.hidden=window.scrollY<480;};
  addEventListener('scroll',checkTop,{passive:true});checkTop();
  scrollBtn.onclick=()=>{scrollTo({top:0,behavior:motion.matches?'instant':'smooth'});$('main').focus({preventScroll:true});};
  const map=document.querySelector('.map-preview img');
  if(map) {
    // Retry with the full map if only the mobile image is unavailable.
    const failed=()=>{
      const source=map.parentElement.querySelector('source');
      if(source && map.currentSrc===source.srcset) source.remove();
      else map.closest('.map-preview').hidden=true;
    };
    map.addEventListener('error',failed);
    if(map.complete&&!map.naturalWidth)failed();
  }

  function setupHome(){
    const hero=document.querySelector('.hero');
    const slides=Array.from(document.querySelectorAll('.slide'));
    let current=0,timer,auto=!motion.matches,inside=false,touch=null;
    const toggle=$('auto');
    function restart(){
      clearInterval(timer);
      toggle.classList.toggle('paused',!auto);
      toggle.setAttribute('aria-label',auto?'자동 넘김 일시정지':'자동 넘김 시작');
      if(auto&&!inside&&!document.hidden&&!document.querySelector('dialog[open]')&&!hero.matches(':focus-within'))
        timer=setInterval(()=>step(1),7000);
    }
    function step(delta){
      current=(current+delta+slides.length)%slides.length;
      slides.forEach((slide,n)=>slide.hidden=n!==current);
      $('which').textContent='0'+(current+1);
      hero.style.setProperty('--pos',current*100+'%');
    }
    $('prev').onclick=()=>{step(-1);restart();};
    $('next').onclick=()=>{step(1);restart();};
    toggle.onclick=()=>{auto=!auto;restart();};
    hero.onmouseenter=()=>{inside=matchMedia('(hover:hover)').matches;restart();};
    hero.onmouseleave=()=>{inside=false;restart();};
    hero.onfocusin=restart;hero.onfocusout=()=>queueMicrotask(restart);
    hero.addEventListener('touchstart',e=>{touch=e.touches.length===1?e.touches[0]:null;},{passive:true});
    hero.addEventListener('touchend',e=>{
      if(!touch)return;
      const x=e.changedTouches[0].clientX-touch.clientX,y=e.changedTouches[0].clientY-touch.clientY;
      if(Math.abs(x)>50 && Math.abs(x)>Math.abs(y)*1.5)step(x<0?1:-1);
      touch=null; restart();
    },{passive:true});
    document.addEventListener('visibilitychange',restart);
    document.querySelectorAll('dialog').forEach(d=>new MutationObserver(restart).observe(d,{attributes:true,attributeFilter:['open']}));
    motion.addEventListener('change',()=>{if(motion.matches)auto=false;restart();});
    restart();
    const frame=document.querySelector('#feed iframe');
    // Keep the widget at least 500px wide and scale it without restarting its feed.
    let lastWidth=0;
    const scale=()=>{
      const width=frame.parentElement.clientWidth;
      if(width<=0||width===lastWidth)return;
      lastWidth=width;
      const factor=Math.min(1,width/500);
      frame.style.width=Math.max(500,width)+'px';
      frame.style.transform='scale('+factor+')';
      frame.parentElement.style.height=(factor*Number(frame.height))+'px';
    };
    scale();
    if('ResizeObserver' in window)new ResizeObserver(scale).observe(frame.parentElement);
    else addEventListener('resize',scale);
  }
  if(page==='index')setupHome();

  function setupBoard(){
    const posts=$('posts'), total=$('total'), search=$('search'), more=$('more'), detail=$('detail');
    const central=$('central-notices');
    const title=document.title;
    let limit=10;
    const build=(tag,text,cls='')=>{
      const el=document.createElement(tag);el.className=cls;el.textContent=text;return el;
    };
    const hashFor=id=>'#notice/post/'+encodeURIComponent(id);
    const activeId=()=>{
      const hash=location.hash;
      if(!hash.startsWith('#notice/post/'))return null;
      try{return decodeURIComponent(hash.slice('#notice/post/'.length));}catch{return '';}
    };
    function render(){
      posts.replaceChildren();
      if(central && search)central.hidden=Boolean(search.value.trim());
      if(more)more.hidden=true;
      if(total)total.textContent='도당 공지';
      if(Board.status==='loading'){posts.append(build('p','공지를 불러오고 있어요.','hint'));return;}
      if(Board.status==='error'){
        const retry=build('button','다시 시도','secondary');
        retry.onclick=refresh;
        posts.append(build('p','공지를 불러오지 못했어요.','hint'),retry);
        return;
      }
      const rows=Board.find(search?.value);
      if(total)total.textContent='도당 공지 '+rows.length+'건';
      if(!rows.length) {
        posts.append(build('p',search?.value.trim()?'검색 결과가 없습니다.':'등록된 공지가 없습니다.','hint'));
        return;
      }
      for(const item of rows.slice(0,search?limit:4)){
        const entry=build('a','','post');
        entry.href='notice.html'+hashFor(item.id);
        entry.append(build('span',item.category,'tag'),build('b',item.title));
        if(search)entry.append(build('small','조회 '+item.views));
        entry.append(build('time',item.date));
        entry.onclick=e=>{
          if(e.metaKey||e.ctrlKey||e.shiftKey||e.altKey||e.button!==0)return;
          e.preventDefault();
          history.pushState({fromList:true},'',hashFor(item.id));
          openPost();
        };
        posts.append(entry);
      }
      if(more)more.hidden=rows.length<=limit;
    }
    function openPost(){
      const id=activeId();
      if(id===null) {
        if(detail.open)detail.close();
        document.title=title;
        return;
      }
      if(Board.status==='loading')return;
      const item=Board.get(id);
      const error=Board.status==='error';
      $('post-title').textContent=item?item.title:error?'공지를 불러오지 못했어요.':'공지를 찾을 수 없어요.';
      document.title=$('post-title').textContent+' | 개혁신당 충청남도당';
      $('post-type').textContent=item?.category||'공지사항';
      $('post-meta').textContent=item?item.date+'  ·  조회 '+item.views:'';
      $('post-body').textContent=item?item.body:error?'네트워크 연결을 확인하고 다시 시도해 주세요.':'주소를 확인하거나 목록에서 찾아주세요.';
      if(error){
        const retry=build('button','다시 시도','secondary');
        retry.onclick=()=>{retry.disabled=true;refresh();};
        $('post-body').append(document.createElement('br'),retry);
      }
      if(!detail.open)detail.showModal();
      detail.scrollTop=0;
      if(item) Board.count(id).then(views=>{
        if(views==null)return;
        if(activeId()===id)$('post-meta').textContent=item.date+'  ·  조회 '+views;
        render();
      });
    }
    function close(){
      if(history.state?.fromList) history.back();
      else {
        history.replaceState(null,'',location.pathname+location.search);
        openPost();
      }
    }
    $('close-post').onclick=close;
    $('close-list').onclick=close;
    detail.oncancel=e=>{e.preventDefault();close();};
    addEventListener('hashchange',openPost);
    if(search){
      search.oninput=()=>{limit=10;render();};
      more.onclick=()=>{limit+=10;render();};
    }
    async function refresh(){
      const pending=Board.load();render();await pending;render();openPost();
    }
    refresh();
  }
  if($('posts'))setupBoard();
  if(live){
    const badge=$('hits');
    if(badge){badge.src=badge.dataset.src;badge.hidden=false;}
    window.dataLayer=window.dataLayer||[];
    function gtag(){window.dataLayer.push(arguments);}
    const script=src=>{const s=document.createElement('script');s.async=true;s.src=src;document.head.append(s);};
    window.dataLayer.push({'gtm.start':Date.now(),event:'gtm.js'});
    script('https://www.googletagmanager.com/gtm.js?id=GTM-PPT8HZPD');
    script('https://www.googletagmanager.com/gtag/js?id=G-9HRSKKTX1F');
    gtag('js',new Date());gtag('config','G-9HRSKKTX1F');
  }
})();
