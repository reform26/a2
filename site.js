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
  function shareUrl(){
    // The same notice may be opened on the home page or on the notice board.
    if(/^#notice\/post\/.+/.test(location.hash))
      return new URL('notice.html'+location.hash,location.href).href;
    const base=document.querySelector('link[rel="canonical"]')?.href||location.href;
    return ['#feed','#office-contact'].includes(location.hash)?new URL(location.hash,base).href:base;
  }
  if(typeof navigator!=='undefined'&&typeof navigator.share==='function'){
    document.querySelectorAll('[data-native]').forEach(btn=>btn.hidden=false);
  }
  document.addEventListener('click',async e=>{
    const button=e.target.closest('[data-copy],[data-share],[data-native]');
    if(!button)return;
    const native=button.hasAttribute('data-native');
    const value=native||button.hasAttribute('data-share')?shareUrl():button.dataset.copy;
    if(native){
      try{
        const share={title:document.title,url:value};
        if(location.hash.startsWith('#notice/post/'))share.text=document.title;
        await navigator.share(share);
        return;
      }catch(error){
        if(error.name==='AbortError')return;
        // A browser can expose native sharing while the enclosing app blocks it.
      }
    }
    try {
      await navigator.clipboard.writeText(value);
      inform(native?'공유창을 열 수 없어 링크를 복사했어요.':'복사됨');
    } catch {
      inform('복사할 수 없어요. 아래 내용을 선택해 직접 복사해 주세요.');
      const holder=button.closest?.('.share-actions')?.parentElement||button.parentElement;
      let field=holder.querySelector('input.manual');
      if(!field) {
        field=document.createElement('input'); field.className='manual';field.readOnly=true;
        field.setAttribute('aria-label','직접 복사할 내용');
        holder.append(field);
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
      hero.classList.toggle('has-stepped',true);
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
    // The container reserves the full grid before the widget responds.
    const scale=()=>{
      const width=frame.parentElement.clientWidth;
      const nativeWidth=frame.offsetWidth;
      if(width>0&&nativeWidth>0)frame.style.transform='scale('+width/nativeWidth+')';
    };
    scale();
    if('ResizeObserver' in window)new ResizeObserver(scale).observe(frame.parentElement);
    else addEventListener('resize',scale);
  }
  function setupNewsTabs(){
    const tabs=Array.from(document.querySelectorAll('.news-tabs [role="tab"]'));
    if(!tabs.length)return;
    const more=$('news-more');
    const targets={
      'tab-local':['notice.html','전체 보기','도당 공지 전체 보기'],
      'tab-central':['https://reformparty.kr/news/notice','중앙당 공지','중앙당 공지 전체 보기 (새 창)'],
      'tab-activity':['#feed','사진 보기','충남도당 활동 사진 보기']
    };
    function select(tab){
      for(const item of tabs){
        const active=item===tab;
        item.setAttribute('aria-selected',String(active));
        item.tabIndex=active?0:-1;
        $(item.getAttribute('aria-controls')).hidden=!active;
      }
      const [url,text,label]=targets[tab.id];
      more.href=url;
      more.querySelector('span').textContent=text;
      more.setAttribute('aria-label',label);
      if(url.startsWith('https:')){
        more.target='_blank';more.rel='noopener noreferrer';
      }else{
        more.removeAttribute('target');more.removeAttribute('rel');
      }
    }
    tabs.forEach((tab,i)=>{
      tab.onclick=()=>select(tab);
      tab.onkeydown=e=>{
        const next={ArrowRight:i+1,ArrowLeft:i-1,Home:0,End:tabs.length-1}[e.key];
        if(typeof next!=='number')return;
        e.preventDefault();
        const target=tabs[(next+tabs.length)%tabs.length];
        select(target);
        target.focus();
      };
    });
  }
  if(page==='index'){setupHome();setupNewsTabs();}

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
    function retryButton(){
      const button=build('button','다시 시도','secondary');
      button.onclick=refresh;
      return button;
    }
    function cachedNote(){
      const when=new Date(Board.cachedAt).toLocaleString('ko-KR',{
        timeZone:'Asia/Seoul',month:'numeric',day:'numeric',hour:'2-digit',minute:'2-digit',hourCycle:'h23'
      });
      return '최신 공지를 불러오지 못했어요. '+when+'에 확인한 목록입니다.';
    }
    function render(){
      if(central && search)central.hidden=Boolean(search.value.trim());
      if(more)more.hidden=true;
      if(total)total.textContent='도당 공지';
      if(Board.status==='loading'){posts.replaceChildren(build('p','공지를 불러오고 있어요.','hint'));return;}
      if(Board.status==='error'){
        posts.replaceChildren();
        posts.append(build('p','공지를 불러오지 못했어요.','hint'),retryButton());
        return;
      }
      const rows=Board.find(search?.value);
      const cached=Boolean(Board.cachedAt);
      if(total&&!cached)total.textContent='도당 공지 '+rows.length+'건';
      if(!rows.length&&!cached) {
        posts.replaceChildren(build('p',search?.value.trim()?'검색 결과가 없습니다.':'등록된 공지가 없습니다.','hint'));
        return;
      }
      // Preserve links and their children during revalidation, even during a tap or keyboard focus.
      const links=new Map(Array.from(posts.children,el=>[el.getAttribute('href'),el]));
      const visible=rows.slice(0,search?limit:4);
      visible.forEach((item,i)=>{
        const href='notice.html'+hashFor(item.id);
        let entry=links.get(href);
        if(!entry){
          entry=build('a','','post');
          entry.href=href;
          entry.append(build('span','','tag'),build('b',''));
          if(search)entry.append(build('small',''));
          entry.append(build('time',''));
          entry.onclick=e=>{
            if(e.metaKey||e.ctrlKey||e.shiftKey||e.altKey||e.button!==0)return;
            e.preventDefault();
            history.pushState({fromList:true},'',hashFor(item.id));
            openPost();
          };
        }
        const fields=[item.category,item.title];
        if(search){
          entry.children[2].hidden=cached;
          fields.push(cached?'':'조회 '+item.views);
        }
        fields.push(item.date);
        fields.forEach((value,j)=>{
          if(entry.children[j].textContent!==value)entry.children[j].textContent=value;
        });
        if(posts.children[i]!==entry)posts.insertBefore(entry,posts.children[i]||null);
      });
      while(posts.children.length>visible.length)posts.removeChild(posts.children[visible.length]);
      if(Board.status==='refreshing')posts.append(build('small','최신 공지를 확인하고 있어요.'));
      if(Board.status==='stale'){
        const note=search?.value.trim()?' 이전 목록의 제목과 분류만 검색할 수 있어요.':'';
        posts.append(build('p',cachedNote()+note,'hint'),retryButton());
      }
      if(more)more.hidden=rows.length<=limit;
    }
    // Render plain text, turning only explicit web addresses into links.
    function renderBody(text){
      const box=$('post-body');
      box.textContent='';
      let offset=0;
      for(const match of text.matchAll(/https?:\/\/[^\s<>"'“”‘’]+/gi)){
        const address=match[0].replace(/[.,!?;:)\]}>。，、]+$/,'');
        let url;
        try{url=new URL(address);}catch{continue;}
        if(url.username||url.password||!['https:','http:'].includes(url.protocol))continue;
        const link=build('a',address);
        link.href=url.href;
        link.target='_blank';
        link.rel='noopener noreferrer';
        box.append(text.slice(offset,match.index),link);
        offset=match.index+address.length;
      }
      if(offset)box.append(text.slice(offset));
      else box.textContent=text;
    }
    function openPost(){
      const id=activeId();
      if(id===null) {
        if(detail.open)detail.close();
        document.title=title;
        return;
      }
      const item=Board.get(id);
      const pending=Board.status==='loading'||Board.status==='refreshing';
      const error=Board.status==='error'||Board.status==='stale';
      $('post-title').textContent=item?item.title:pending?'공지사항':error?'공지를 불러오지 못했어요.':'공지를 찾을 수 없어요.';
      document.title=$('post-title').textContent+' | 개혁신당 충청남도당';
      $('post-type').textContent=item?.category||'공지사항';
      $('post-meta').textContent=item?item.date+(Board.status==='ready'?'  ·  조회 '+item.views:''):'';
      const body=$('post-body');
      if(pending)body.textContent='공지 내용을 불러오고 있어요.';
      else if(error){
        body.textContent='공지 내용을 불러오지 못했어요. 연결을 확인한 뒤 다시 시도해 주세요.';
        body.append(document.createElement('br'),retryButton());
      }else if(item)renderBody(item.body);
      else body.textContent='주소를 확인하거나 목록에서 찾아주세요.';
      if(!detail.open)detail.showModal();
      detail.scrollTop=0;
      if(item&&Board.status==='ready') Board.count(id).then(views=>{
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
    $('close-list').onclick=search?close:()=>location.replace('notice.html');
    detail.oncancel=e=>{e.preventDefault();close();};
    addEventListener('hashchange',openPost);
    if(search){
      search.oninput=()=>{limit=10;render();};
      more.onclick=()=>{limit+=10;render();};
    }
    async function refresh(){
      const pending=Board.load();
      render();openPost();
      await pending;
      render();openPost();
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
