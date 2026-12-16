/* Navigation active state, back button, bottom nav, and A2HS prompt (externalized for strict CSP script-src 'self'). */
'use strict';
(function(){
  var p=location.pathname,nl=document.querySelectorAll('#navlist a');
  [].forEach.call(nl,function(a){
    var h=a.getAttribute('href');if(!h||h.charAt(0)==='#')return;
    var u=new URL(h,location.href).pathname;
    if(u===p||(u.length>4&&p.indexOf(u)===0&&!/^\/(hk\/|en\/)?$/.test(u)))a.setAttribute('aria-current','page');
  });
  var mn=document.getElementById('main');
  if(mn&&!/^\/(hk\/|en\/)?$/.test(p)&&!document.querySelector('.backrow')){
    var homeHref=/^\/(hk|en)\//.test(p)?('/'+p.split('/')[1]+'/'):'/';
    var r=document.createElement('div');r.className='wrap backrow';
    var ba=document.createElement('a');ba.className='backbtn';ba.href=homeHref;ba.textContent='← Back';
    ba.addEventListener('click',function(e){if(history.length>1){e.preventDefault();history.back()}});
    r.appendChild(ba);mn.parentNode.insertBefore(r,mn);
  }
  var n=document.querySelector('.bnav');
  if(n){
    var m=p.match(/\/\d{4}-\d{2}\//);
    var k=m?'issue':/\/give\//.test(p)?'give':/\/programs\//.test(p)?'apply':/\/install\//.test(p)?'install':/\/notices\//.test(p)?'events':'';
    var e=k&&n.querySelector('[data-k="'+k+'"]');if(e)e.setAttribute('aria-current','page');
  }
  var ib=document.querySelector('.bnav [data-k="install"]');
  if(ib)ib.addEventListener('click',function(e){
    if(window.__dp){e.preventDefault();window.__dp.prompt();return}
    if(navigator.share&&/iPhone|iPad|iPod|Android/i.test(navigator.userAgent)){
      e.preventDefault();
      navigator.share({title:document.title,url:location.origin+'/'+(/^\/(hk|en)\//.test(p)?p.split('/')[1]+'/':'')}).catch(function(){});
    }
  });
  window.addEventListener('beforeinstallprompt',function(ev){ev.preventDefault();window.__dp=ev});
  var b=document.querySelector('.a2hs');if(!b)return;
  var st=window.matchMedia('(display-mode: standalone)').matches||navigator.standalone;
  var home=/^\/(hk\/|en\/)?$/.test(p);
  var gone=false;try{gone=localStorage.getItem('a2hs-x')==='1'}catch(x){}
  var dp=null;
  window.addEventListener('beforeinstallprompt',function(ev){
    ev.preventDefault();dp=ev;
    var g=b.querySelector('.a2-go');
    if(g){g.textContent='Install';g.removeAttribute('href');g.setAttribute('role','button');g.addEventListener('click',function(){dp.prompt();b.hidden=true})}
  });
  if(!st&&home&&!gone&&window.innerWidth<=760)setTimeout(function(){b.hidden=false},4000);
  var ax=b.querySelector('.a2-x');if(ax)ax.addEventListener('click',function(){b.hidden=true;try{localStorage.setItem('a2hs-x','1')}catch(x){}});
})();

(function(){
  var btn=document.querySelector('.menu-btn'),panel=document.getElementById('navpanel');
  btn.addEventListener('click',function(){var o=panel.classList.toggle('open');btn.setAttribute('aria-expanded',o);document.documentElement.classList.toggle('menu-open',o)});
  panel.addEventListener('click',function(e){if(e.target.closest('a')){panel.classList.remove('open');btn.setAttribute('aria-expanded','false');document.documentElement.classList.remove('menu-open')}});

  // scroll-spy over this issue's contents (top bar and mobile menu share the same section ids)
  var links=Object.create(null);document.querySelectorAll('.issue-links a').forEach(function(a){var id=a.getAttribute('href').slice(1);(links[id]=links[id]||[]).push(a)});
  var spy=new IntersectionObserver(function(es){es.forEach(function(e){if(e.isIntersecting){Object.keys(links).forEach(function(k){links[k].forEach(function(l){l.classList.remove('on')})});(links[e.target.id]||[]).forEach(function(l){l.classList.add('on')});var bar=document.querySelector('.issue-bar ul'),cur=bar&&bar.querySelector('a.on');if(cur&&bar.scrollWidth>bar.clientWidth){bar.scrollTo({left:cur.offsetLeft-bar.clientWidth/2+cur.offsetWidth/2,behavior:'smooth'})}}})},{rootMargin:'-45% 0px -50% 0px'});
  Object.keys(links).forEach(function(id){var s=document.getElementById(id);if(s)spy.observe(s)});

  // reveal (progressive enhancement: visible by default without JS)
  var els=document.querySelectorAll('.reveal');
  if(els.length&&'IntersectionObserver' in window&&!(matchMedia&&matchMedia('(prefers-reduced-motion:reduce)').matches)){
    document.documentElement.classList.add('has-reveal');
    var ro=new IntersectionObserver(function(es){es.forEach(function(e){if(e.isIntersecting){e.target.classList.add('in');ro.unobserve(e.target)}})},{rootMargin:'0px 0px -4% 0px'});
    els.forEach(function(el){if(el.getBoundingClientRect().top<innerHeight){el.classList.add('in')}else{ro.observe(el)}});
    setTimeout(function(){els.forEach(function(el){if(el.getBoundingClientRect().top<innerHeight*1.2)el.classList.add('in')})},1200);
  }else els.forEach(function(el){el.classList.add('in')});

  // tabs (arrow keys supported)
  document.querySelectorAll('[role=tablist]').forEach(function(tl){
    var tabs=[].slice.call(tl.querySelectorAll('[role=tab]'));
    function show(t){tabs.forEach(function(x){var on=x===t;x.setAttribute('aria-selected',on);x.tabIndex=on?0:-1;document.getElementById(x.getAttribute('aria-controls')).hidden=!on})}
    // real physical tabs need no 'click to switch' instructions (Krug Ch. 5 & 6)
    tabs.forEach(function(t,i){
      var nx=tabs[i+1],pn=document.getElementById(t.getAttribute('aria-controls'));
      if(nx&&pn){var b=document.createElement('button');b.type='button';b.className='tab-next';b.textContent='Next: {t} →'.replace('{t}',nx.textContent.trim());
        b.addEventListener('click',function(){show(nx);nx.focus({preventScroll:true});tl.scrollIntoView({block:'center',behavior:'smooth'})});pn.appendChild(b)}
    });
    tabs.forEach(function(t,i){
      t.addEventListener('click',function(){show(t)});
      t.addEventListener('keydown',function(e){var n=e.key==='ArrowRight'?i+1:e.key==='ArrowLeft'?i-1:null;if(n===null)return;n=(n+tabs.length)%tabs.length;tabs[n].focus();show(tabs[n]);e.preventDefault()});
    });
  });

  // the footer has its own back-to-top link: keep the floating buttons off it
  var ft=document.querySelector('footer');
  if(ft&&'IntersectionObserver' in window)new IntersectionObserver(function(es){document.documentElement.classList.toggle('at-foot',es[0].isIntersecting)},{threshold:0}).observe(ft);
  // back-to-top
  var top=document.querySelector('.top');
  if(!top){top=document.createElement('button');top.className='top';top.type='button';top.textContent='\u2191';top.setAttribute('aria-label',document.documentElement.lang.toLowerCase().indexOf('en')===0?'Back to top':'\u56de\u5230\u9876\u90e8');top.addEventListener('click',function(){window.scrollTo({top:0})});document.body.appendChild(top)}
  if(top){if(!top.__wired){top.addEventListener('click',function(){window.scrollTo({top:0})});top.__wired=1}addEventListener('scroll',function(){top.classList.toggle('show',scrollY>900)},{passive:true});}
})();

// notices: mark expired ones (home page hides them, the notices page greys them out)
(function(){
  var today=new Date();today.setHours(0,0,0,0);
  document.querySelectorAll('.notice[data-expires]').forEach(function(n){
    var e=new Date(n.getAttribute('data-expires')+'T23:59:59');
    if(e<today||e<new Date()){
      n.classList.add('past');
      if(document.getElementById('notices')) n.hidden=true;
    }
  });
  var home=document.getElementById('notices');
  if(home){var any=home.querySelectorAll('.notice:not([hidden])').length;if(!any)home.style.display='none'}
})();

// text-size control (标准 / 大 / 特大), remembered in this browser
(function(){
  var key='teds-fs',root=document.documentElement,sizes=['Standard','Large','Extra large'];
  function get(){try{var v=localStorage.getItem(key);return v==='1'?1:v==='2'?2:0}catch(e){return 0}}
  function set(n){n=(n===1||n===2)?n:0;var a=null,t=0;
    if(window.scrollY>50){var e=document.elementFromPoint(innerWidth/2,Math.min(170,innerHeight/3));a=e&&e.closest('p,li,h1,h2,h3,h4,figure,.card,tr,summary,.big-bar,.stat');if(a)t=a.getBoundingClientRect().top}
    root.classList.remove('fs-1','fs-2');if(n)root.classList.add('fs-'+n);try{localStorage.setItem(key,n)}catch(e){}
    if(a){var d=a.getBoundingClientRect().top-t;if(d)window.scrollBy({top:d,left:0,behavior:'instant'})}  /* keep the reader on the same paragraph when the text reflows */
    document.querySelectorAll('.fs-ctl button:not(.theme-btn)').forEach(function(b,i){b.setAttribute('aria-pressed',String(i===n))})}
  var d=document.createElement('div');d.className='fs-ctl';d.setAttribute('role','group');d.setAttribute('aria-label','Adjust text size');
  var fl=document.createElement('span');fl.textContent='Text size';d.appendChild(fl);sizes.forEach(function(sz){var b=document.createElement('button');b.type='button';b.setAttribute('aria-label','Text size: '+sz);b.setAttribute('aria-pressed','false');b.textContent='A';d.appendChild(b)});
  document.body.appendChild(d);
  (function(){var mq=window.matchMedia("(max-width:768px)"),np=document.getElementById("navpanel");function place(){if(!np)return;if(mq.matches){if(d.parentNode!==np)np.insertBefore(d,np.firstChild)}else{if(d.parentNode!==document.body)document.body.appendChild(d)}}place();if(mq.addEventListener)mq.addEventListener("change",place);else window.addEventListener("resize",place)})();
  d.querySelectorAll('button').forEach(function(b,i){b.addEventListener('click',function(){set(i)})});
  set(get());
})();

// ---------- reader helpers (lightbox, copy, progress bar, issue-contents sheet, share, night mode) ----------
(function(){
  var toastEl;
  function toast(msg){
    if(!toastEl){toastEl=document.createElement('div');toastEl.className='toast';toastEl.setAttribute('role','status');document.body.appendChild(toastEl)}
    toastEl.textContent=msg;toastEl.classList.add('show');clearTimeout(toast.t);toast.t=setTimeout(function(){toastEl.classList.remove('show')},2200);
  }
  function copyText(txt,ok){
    function done(){toast(ok||'Copied')}
    if(navigator.clipboard&&window.isSecureContext){navigator.clipboard.writeText(txt).then(done,fallback)}else fallback();
    function fallback(){var t=document.createElement('textarea');t.value=txt;t.style.cssText='position:fixed;opacity:0;top:0';document.body.appendChild(t);t.focus();t.select();try{document.execCommand('copy');done()}catch(e){toast('Press and hold the text to copy it')}t.remove()}
  }

  // copy buttons: <button data-copy="text">
  document.addEventListener('click',function(e){
    var b=e.target.closest&&e.target.closest('[data-copy]');
    if(b){e.preventDefault();copyText(b.getAttribute('data-copy'));var o=b.textContent;b.textContent='Copied ✓';b.classList.add('done');setTimeout(function(){b.textContent=o;b.classList.remove('done')},1800)}
    var s=e.target.closest&&e.target.closest('[data-share]');
    if(s){e.preventDefault();var u=s.getAttribute('data-url')||location.href.split('#')[0],t=document.title;
      if(navigator.share){navigator.share({title:t,url:u}).catch(function(){})}else copyText(u,'Link copied. You can paste it into any app')}
    var c=e.target.closest&&e.target.closest('[data-copylink]');
    if(c){e.preventDefault();copyText(c.getAttribute('data-url')||location.href.split('#')[0],c.getAttribute('data-msg')||'Link copied')}
  });

  // ---- image lightbox with pinch / drag / double-tap zoom
  var imgs=[].slice.call(document.querySelectorAll('.shots img,.photo img,.signup img,.qr-side img,.scroll-frame img,.qrs img')).filter(function(i){return !i.closest('a.qr-a')});
  if(imgs.length){
    imgs.forEach(function(i){var f=i.closest('figure,.qr-side,.signup');if(f)f.classList.add('zoomable');i.classList.add('zoom-img');i.tabIndex=0;i.setAttribute('role','button');i.setAttribute('aria-label','Tap to enlarge: '+(i.alt||'image'))});
    var lb=document.createElement('div');lb.className='lb';lb.hidden=true;lb.setAttribute('role','dialog');lb.setAttribute('aria-modal','true');lb.setAttribute('aria-label','Enlarged image');
    var lbx=document.createElement('button');lbx.className='lb-x';lbx.type='button';lbx.setAttribute('aria-label','Close');lbx.textContent='✕';
    var st=document.createElement('div');st.className='lb-stage';var im=document.createElement('img');im.alt='';st.appendChild(im);
    var cap=document.createElement('p');cap.className='lb-cap';
    var lbh=document.createElement('p');lbh.className='lb-hint';lbh.textContent='Pinch to zoom, drag to pan, double-tap to reset';
    lb.appendChild(lbx);lb.appendChild(st);lb.appendChild(cap);lb.appendChild(lbh);
    document.body.appendChild(lb);
    var sc=1,tx=0,ty=0,ptrs=Object.create(null),d0=0,s0=1,last=0,lastEl=null;
    function apply(){im.style.transform='translate('+tx+'px,'+ty+'px) scale('+sc+')'}
    function clamp(){var w=im.clientWidth*sc,h=im.clientHeight*sc,mx=Math.max(0,(w-st.clientWidth)/2),my=Math.max(0,(h-st.clientHeight)/2);tx=Math.max(-mx,Math.min(mx,tx));ty=Math.max(-my,Math.min(my,ty))}
    function reset(){sc=1;tx=ty=0;apply()}
    function open(el){lastEl=el;im.src=el.currentSrc||el.src;im.alt=el.alt||'';var f=el.closest('figure'),fc=f&&f.querySelector('figcaption');cap.textContent=(fc&&fc.textContent.trim())||el.alt||'';reset();lb.hidden=false;document.body.classList.add('lb-open');lb.querySelector('.lb-x').focus()}
    function close(){lb.hidden=true;document.body.classList.remove('lb-open');if(lastEl)lastEl.focus({preventScroll:true})}
    imgs.forEach(function(i){i.addEventListener('click',function(){open(i)});i.addEventListener('keydown',function(e){if(e.key==='Enter'||e.key===' '){e.preventDefault();open(i)}})});
    lb.querySelector('.lb-x').addEventListener('click',close);
    addEventListener('keydown',function(e){if(!lb.hidden&&e.key==='Escape')close()});
    lb.addEventListener('click',function(e){if(e.target===lb||(e.target===st&&sc===1))close()});
    function dist(){var k=Object.keys(ptrs);if(k.length<2)return 0;var a=ptrs[k[0]],b=ptrs[k[1]];return Math.hypot(a.x-b.x,a.y-b.y)}
    st.addEventListener('pointerdown',function(e){st.setPointerCapture(e.pointerId);ptrs[e.pointerId]={x:e.clientX,y:e.clientY};if(Object.keys(ptrs).length===2){d0=dist();s0=sc}
      var n=Date.now();if(Object.keys(ptrs).length===1){if(n-last<300){sc=sc>1?1:2.5;if(sc===1){tx=ty=0}clamp();apply()}last=n}});
    st.addEventListener('pointermove',function(e){var p=ptrs[e.pointerId];if(!p)return;var k=Object.keys(ptrs).length;
      if(k===2){ptrs[e.pointerId]={x:e.clientX,y:e.clientY};var d=dist();if(d0){sc=Math.max(1,Math.min(6,s0*d/d0));clamp();apply()}}
      else if(k===1&&sc>1){tx+=e.clientX-p.x;ty+=e.clientY-p.y;ptrs[e.pointerId]={x:e.clientX,y:e.clientY};clamp();apply()}});
    function up(e){delete ptrs[e.pointerId];d0=0}
    st.addEventListener('pointerup',up);st.addEventListener('pointercancel',up);
    st.addEventListener('wheel',function(e){e.preventDefault();sc=Math.max(1,Math.min(6,sc*(e.deltaY<0?1.15:0.87)));if(sc===1){tx=ty=0}clamp();apply()},{passive:false});
  }

  // ---- reading progress bar
  var bar=document.createElement('div');bar.className='read-bar';var fill=document.createElement('i');bar.appendChild(fill);document.body.appendChild(bar);
  function prog(){var h=document.documentElement.scrollHeight-innerHeight;fill.style.width=(h>0?Math.min(100,scrollY/h*100):0)+'%'}
  addEventListener('scroll',prog,{passive:true});addEventListener('resize',prog);prog();

  // ---- phone: floating "This issue" button + bottom sheet
  var src=document.querySelector('.grp-issue ul.issue-links'),tocLabel='This issue';
  if(!src){ // FAQ page: use its category headings
    var cats=[].slice.call(document.querySelectorAll('h2.faq-cat[id]'));
    if(cats.length>2){src=document.createElement('ul');cats.forEach(function(h){var li=document.createElement('li'),a=document.createElement('a');a.setAttribute('href','#'+h.id);a.textContent=h.textContent.trim();li.appendChild(a);src.appendChild(li)});tocLabel='FAQ categories'}
  }
  if(src){
    var fab=document.createElement('button');fab.type='button';fab.className='toc-fab';
    var fsp=document.createElement('span');fsp.setAttribute('aria-hidden','true');fsp.textContent='☰';
    fab.appendChild(fsp);fab.appendChild(document.createTextNode(' '+tocLabel));fab.setAttribute('aria-haspopup','dialog');
    var sh=document.createElement('div');sh.className='toc-sheet';sh.hidden=true;sh.setAttribute('role','dialog');sh.setAttribute('aria-label',tocLabel);
    var head=document.querySelector('.grp-issue .grp-t');
    var tbox=document.createElement('div');tbox.className='toc-box';
    var th=document.createElement('div');th.className='toc-h';
    var tb=document.createElement('b');tb.textContent=(head&&tocLabel==='This issue'?head.textContent:tocLabel);
    var tx=document.createElement('button');tx.type='button';tx.className='toc-x';tx.setAttribute('aria-label','Close');tx.textContent='✕';
    th.appendChild(tb);th.appendChild(tx);
    var tul=document.createElement('ul');
    [].forEach.call(src.querySelectorAll('a'),function(sa){var href=sa.getAttribute('href')||'';if(href.charAt(0)!=='#')return;var li=document.createElement('li'),a=document.createElement('a');a.setAttribute('href',href);a.textContent=sa.textContent.trim();li.appendChild(a);tul.appendChild(li)});
    var pct=document.createElement('p');pct.className='toc-pct';
    tbox.appendChild(th);tbox.appendChild(tul);tbox.appendChild(pct);sh.appendChild(tbox);
    document.body.appendChild(fab);document.body.appendChild(sh);
    function openS(){var h=document.documentElement.scrollHeight-innerHeight;pct.textContent='Read '+Math.round(h>0?Math.min(100,scrollY/h*100):0)+'%';sh.hidden=false;document.body.classList.add('lb-open')}
    function closeS(){sh.hidden=true;document.body.classList.remove('lb-open')}
    fab.addEventListener('click',openS);sh.addEventListener('click',function(e){if(e.target===sh||e.target.closest('.toc-x')||e.target.tagName==='A')closeS()});
    addEventListener('keydown',function(e){if(!sh.hidden&&e.key==='Escape')closeS()});
    var spyS=new IntersectionObserver(function(es){es.forEach(function(e){if(e.isIntersecting){sh.querySelectorAll('a').forEach(function(a){a.classList.toggle('on',a.getAttribute('href')==='#'+e.target.id)})}})},{rootMargin:'-45% 0px -50% 0px'});
    sh.querySelectorAll('a').forEach(function(a){var s=document.getElementById(a.getAttribute('href').slice(1));if(s)spyS.observe(s)});
    addEventListener('scroll',function(){fab.classList.toggle('show',scrollY>360)},{passive:true});
  }

  // ---- calendar buttons: hide for events that are already over
  document.querySelectorAll('[data-end]').forEach(function(el){var e=Date.parse(el.getAttribute('data-end'));if(e&&e<Date.now())el.querySelectorAll('.cal').forEach(function(c){c.hidden=true})});
})();

// night / eye-care mode: follows the phone's setting until the reader chooses
(function(){
  var key='teds-theme',root=document.documentElement;
  function stored(){try{var v=localStorage.getItem(key);return (v==='dark'||v==='light')?v:null}catch(e){return null}}
  function isDark(){var s=stored();return s?s==='dark':(matchMedia&&matchMedia('(prefers-color-scheme: dark)').matches)}
  function paint(){var on=isDark();root.classList.toggle('dark',on);var b=document.querySelector('.theme-btn');if(b){b.setAttribute('aria-pressed',on);b.textContent=on?'☀':'☾';b.setAttribute('aria-label',on?'Switch to day mode':'Switch to night mode')}}
  var ctl=document.querySelector('.fs-ctl');
  if(ctl){var b=document.createElement('button');b.type='button';b.className='theme-btn';b.addEventListener('click',function(){try{localStorage.setItem(key,isDark()?'light':'dark')}catch(e){}paint()});ctl.appendChild(b)}
  paint();
  if(matchMedia)try{matchMedia('(prefers-color-scheme: dark)').addEventListener('change',function(){if(!stored())paint()})}catch(e){}
})();

// offline reading + "add to home screen": service worker (only over http/https)
(function(){
  if(!('serviceWorker' in navigator)||!/^https?:$/.test(location.protocol))return;
  var el=document.currentScript||document.querySelector('script[src*="assets/site"]');
  if(!el)return;
  var base=new URL('../',el.src).href;
  var swUrl=base+'sw.js';
  if(window.trustedTypes&&window.trustedTypes.createPolicy){
    try{
      var swPol=window.trustedTypes.createPolicy('teds-sw',{
        createScriptURL:function(u){
          var parsed=new URL(u,location.href);
          if(parsed.origin===location.origin&&/\/sw\.js$/.test(parsed.pathname))return parsed.href;
          throw new TypeError('Untrusted ServiceWorker URL');
        }
      });
      swUrl=swPol.createScriptURL(swUrl);
    }catch(e){return}
  }
  addEventListener('load',function(){navigator.serviceWorker.register(swUrl,{scope:base}).catch(function(){})});
})();

// remember the chosen language (简 / 繁 / EN); the Chinese home page then opens that edition next time
document.addEventListener('click',function(e){var a=e.target.closest&&e.target.closest('a[data-lang]');if(a){try{var dl=a.getAttribute('data-lang');if(dl==='zh'||dl==='hk'||dl==='en')localStorage.setItem('teds-lang',dl)}catch(_){}
  // keep the reader's place: open the other edition at the same section (or event) instead of the top
  if(a.hasAttribute('aria-current')||e.defaultPrevented||e.ctrlKey||e.metaKey||e.shiftKey||e.button)return;
  var cur=null;[].forEach.call(document.querySelectorAll('main section[id], article.event[id]'),function(el){if(el.id!=='home'&&el.getBoundingClientRect().top<=160)cur=el});
  if(cur&&scrollY>200){e.preventDefault();location.href=a.href.split('#')[0]+'#'+cur.id}}});

/* Jumping to #section from another page: lazy images above the target change the page height while loading, so re-align once they have settled */
(function(){
  var h=location.hash;if(!h||h.length<2)return;
  function go(){var el;try{el=document.getElementById(decodeURIComponent(h.slice(1)))}catch(e){}if(el)el.scrollIntoView({block:'start',behavior:'instant'})}
  window.addEventListener('load',function(){go();setTimeout(go,500);setTimeout(go,1500)});
})();

/* Same-page #links: lazy images above the target shift the layout while the smooth scroll is running, so the first click could land short. Load the images, jump, and re-align as they settle. */
(function(){
  document.addEventListener('click',function(e){
    var a=e.target.closest&&e.target.closest('a[href^="#"]');if(!a)return;
    var id=a.getAttribute('href').slice(1);if(!id)return;
    var dec=id;try{dec=decodeURIComponent(id)}catch(ex){}
    var el=document.getElementById(dec);if(!el)return;
    e.preventDefault();
    var pend=[].filter.call(document.querySelectorAll('img[loading="lazy"]'),function(i){i.loading='eager';return !i.complete});
    function go(){el.scrollIntoView({block:'start',behavior:'instant'})}
    /* wait (max 1.2 s) until the images above have loaded so the page height is final, then jump once: no repeated re-jumps = no flicker */
    var done=false;function fin(){if(done)return;done=true;go();try{history.pushState(null,'','#'+id)}catch(_){}setTimeout(function(){var y=el.getBoundingClientRect().top;if(Math.abs(y)>4)go()},350)}
    if(!pend.length)fin();else{var left=pend.length;pend.forEach(function(i){var d=function(){if(--left<=0)fin()};i.addEventListener('load',d,{once:true});i.addEventListener('error',d,{once:true})});setTimeout(fin,1200)}
  });
})();

;(function(){document.addEventListener('click',function(e){document.querySelectorAll('details.lang-dd[open]').forEach(function(d){if(!d.contains(e.target))d.removeAttribute('open')})});document.addEventListener('keydown',function(e){if(e.key==='Escape')document.querySelectorAll('details.lang-dd[open]').forEach(function(d){d.removeAttribute('open')})})})();

;(function(){
  /* desktop outline: a left "本页目录" panel (or "This issue" on newsletter issues) listing the page's sections; open by default, pushes the content aside */
  var mq=window.matchMedia('(min-width:1024px)');
  function init(){
    if(!mq.matches||document.querySelector('.pg-toc'))return;
    var main=document.querySelector('main');if(!main)return;
    var items=[],label='On this page',bar=document.querySelector('.issue-bar');
    if(bar){
      var t=bar.querySelector('.ib-t');if(t)label=t.textContent.trim();
      [].slice.call(bar.querySelectorAll('.issue-links a')).forEach(function(a){var id=(a.getAttribute('href')||'').slice(1),el=id&&document.getElementById(id);if(el)items.push({id:id,text:a.textContent.trim(),el:el})});
    }else{
      var n=0;[].slice.call(main.querySelectorAll('h2')).filter(function(h){return h.offsetParent&&h.textContent.trim()&&!h.closest('.crumbs,.toc-sheet,.foot-grid,footer')}).forEach(function(h){
        if(!h.id){var s=h.closest('section[id],div[id]');h.id=s&&s.id?s.id+'-h':'sec-'+(++n)}
        var lk=h.closest('a[href]');items.push({id:h.id,text:h.textContent.trim(),el:h,href:lk?lk.getAttribute('href'):''});
      });
    }
    var isHome=/^\/(hk\/|en\/)?$/.test(location.pathname);var isShortHub=/\/(about-us|programs|contact|give|archive|notices|spiritual-formation|vision)\/?$/.test(location.pathname);var isFaq=document.querySelectorAll("h2.faq-cat").length>=3;if(!bar&&!isFaq&&(isHome||isShortHub||items.length<5))return;
    var btn=document.createElement('button');btn.type='button';btn.className='pg-toc-tab';btn.textContent=label;btn.setAttribute('aria-expanded','false');
    var nav=document.createElement('nav');nav.className='pg-toc';nav.setAttribute('aria-label',label);
    var hd=document.createElement('div');hd.className='pg-toc-hd';var hb=document.createElement('b');hb.textContent=label;var xb=document.createElement('button');xb.type='button';xb.className='pg-toc-close';xb.setAttribute('aria-label','Hide outline');xb.setAttribute('title','Hide outline');xb.textContent='‹';hd.appendChild(hb);hd.appendChild(xb);var ul=document.createElement('ul');items.forEach(function(x){var li=document.createElement('li'),a=document.createElement('a');var href=(x.href&&!/^\s*(javascript|data|vbscript):/i.test(x.href))?x.href:('#'+x.id);a.setAttribute('href',href);a.textContent=x.text;li.appendChild(a);ul.appendChild(li)});nav.appendChild(hd);nav.appendChild(ul);
    document.body.appendChild(btn);document.body.appendChild(nav);
    var KEY='teds-toc-closed';
    function set(o){nav.classList.toggle('open',o);btn.setAttribute('aria-expanded',o?'true':'false');document.documentElement.classList.toggle('toc-pinned',o);try{localStorage.setItem(KEY,o?'':'1')}catch(e){}}
    btn.addEventListener('click',function(){set(!nav.classList.contains('open'))});var xbtn=nav.querySelector('.pg-toc-close');if(xbtn)xbtn.addEventListener('click',function(){set(false)});
    var closed=false;try{closed=localStorage.getItem(KEY)==='1'}catch(e){}
    set(!closed);
    var links=[].slice.call(nav.querySelectorAll('a'));
    function spy(){var y=window.scrollY+120,cur=0;items.forEach(function(x,i){if(x.el.getBoundingClientRect().top+window.scrollY<=y)cur=i});links.forEach(function(a,i){a.classList.toggle('on',i===cur)})}
    window.addEventListener('scroll',spy,{passive:true});spy();
  }
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init);else init();
})();
/* InDesign-style CJK orphan composer: pull 1-2 character orphan last lines onto the previous line
   using subtle micro-tracking (never changing right margins/padding). */
(function () {
  var CJK = /[\u3400-\u9FFF]/;
  var PUNCT = /[\s。，、；：？！…—–·「」『』《》〈〉（）()【】\[\]“”‘’.,;:?!]/;
  function lastTextNode(el) {
    var w = document.createTreeWalker(el, NodeFilter.SHOW_TEXT, null);
    var last = null, n;
    while ((n = w.nextNode())) {
      if (n.nodeValue && n.nodeValue.trim()) last = n;
    }
    return last;
  }
  function charRect(node, idx) {
    var r = document.createRange();
    r.setStart(node, idx);
    r.setEnd(node, idx + 1);
    var rects = r.getClientRects();
    return rects.length ? rects[rects.length - 1] : null;
  }
  function firstLineTop(el) {
    var w = document.createTreeWalker(el, NodeFilter.SHOW_TEXT, null);
    var n;
    while ((n = w.nextNode())) {
      var s = n.nodeValue;
      for (var i = 0; i < s.length; i++) {
        if (!/\s/.test(s[i])) {
          var rc = charRect(n, i);
          if (rc) return rc.top;
        }
      }
    }
    return null;
  }
  function orphanInfo(el) {
    var t = lastTextNode(el);
    if (!t) return null;
    var s = t.nodeValue;
    var end = s.length - 1;
    while (end >= 0 && /\s/.test(s[end])) end--;
    if (end < 2) return null;
    var lastRc = charRect(t, end);
    if (!lastRc) return null;
    var top0 = firstLineTop(el);
    if (top0 === null || lastRc.top - top0 < 8) return null; // single line already
    var count = 0;
    for (var i = end; i >= 0 && count <= 3; i--) {
      if (/\s/.test(s[i])) continue;
      var rc = charRect(t, i);
      if (!rc) continue;
      if (Math.abs(rc.top - lastRc.top) > 6) break;
      if (!PUNCT.test(s[i])) count++;
    }
    return { count: count, lastTop: lastRc.top };
  }
  function compose() {
    var els = document.querySelectorAll("main p, main li, main td, main h3, main h4, main blockquote, main figcaption");
    for (var i = 0; i < els.length; i++) {
      var el = els[i];
      if (el.style.letterSpacing) el.style.letterSpacing = "";
      if (!el.offsetParent || !CJK.test(el.textContent)) continue;
      if (el.querySelector("p,li,ul,ol,table,div,blockquote")) continue;
      var info = orphanInfo(el);
      if (!info || info.count !== 1) continue;
      var steps = (el.tagName === "TD" || el.tagName === "H3" || el.tagName === "H4")
        ? ["-0.008em", "-0.016em", "-0.025em"]
        : ["-0.006em", "-0.012em", "-0.018em"];
      var fixed = false;
      for (var k = 0; k < steps.length; k++) {
        el.style.letterSpacing = steps[k];
        var t = lastTextNode(el);
        if (!t) break;
        var s = t.nodeValue, end = s.length - 1;
        while (end >= 0 && /\s/.test(s[end])) end--;
        var rc = end >= 0 ? charRect(t, end) : null;
        if (rc && rc.top < info.lastTop - 6) {
          fixed = true;
          break;
        }
      }
      if (!fixed) el.style.letterSpacing = "";
    }
  }
  var tm;
  function run() { clearTimeout(tm); tm = setTimeout(compose, 100); }
  window.__tedsCompose = run;
  (document.fonts && document.fonts.ready ? document.fonts.ready : Promise.resolve()).then(run);
  window.addEventListener("load", run);
  window.addEventListener("resize", run);
  document.addEventListener("click", function (e) {
    if (e.target && e.target.closest && e.target.closest(".fs-ctl button, summary, [role=tab]")) {
      setTimeout(run, 60);
    }
  });
})();

/* Steve Krug ("Don't Make Me Think"): Trunk Test parent "You are here", touch-safe dropdowns, and instant Site Search */
(function(){
  var LANG = 'en';
  var L = {
    btnText: 'Search',
    btnAria: 'Search this site',
    btnTitle: 'Search this site (press /)',
    placeholder: 'Search programs, MDiv, ThM, tuition, faculty, FAQ…',
    close: 'Close search',
    quickTitle: 'Popular searches',
    quick: ['MDiv', 'ThM', 'Tuition', 'Scholarships', 'Faculty', 'Cantonese'],
    loading: 'Loading search index…',
    empty: 'No results for “{q}”. Try another keyword such as MDiv, tuition, or scholarships.',
    err: 'Unable to load the search index right now. Please try again.',
    hint: 'Use ↑ ↓ to select, Enter to open, Esc to close'
  };
  var nav = document.getElementById('navlist');

  // 1. Trunk Test "You Are Here": light up parent section when on any child page or newsletter issue
  if (nav) {
    var p = location.pathname;
    if (/\/\d{4}-\d{2}\//.test(p)) {
      var arch = nav.querySelector('a[href*="archive/"]');
      if (arch && !arch.getAttribute('aria-current')) arch.setAttribute('aria-current', 'page');
    }
    [].forEach.call(nav.querySelectorAll('li.has-sub'), function(li){
      var cur = li.querySelector('ul.sub a[aria-current="page"]');
      if (cur) {
        li.classList.add('on-parent');
        var topA = li.querySelector(':scope > a');
        if (topA && !topA.getAttribute('aria-current')) topA.setAttribute('aria-current', 'true');
      }
    });

    // 2. Mobile / Tablet Touch Affordance ("No cursor = no hover"): first touch opens submenu, second tap navigates
    var lastTouch = 0;
    function closeSubs(except){
      [].forEach.call(nav.querySelectorAll('li.has-sub.sub-open'), function(li){
        if (li !== except) {
          li.classList.remove('sub-open');
          var a = li.querySelector(':scope > a');
          if (a) a.setAttribute('aria-expanded', 'false');
        }
      });
    }
    [].forEach.call(nav.querySelectorAll('li.has-sub > a'), function(a){
      a.setAttribute('aria-haspopup', 'true');
      a.setAttribute('aria-expanded', 'false');
      a.addEventListener('pointerdown', function(e){
        if (e.pointerType === 'touch') lastTouch = Date.now();
      });
      a.addEventListener('click', function(e){
        if (window.innerWidth < 1160) return;
        if (Date.now() - lastTouch < 700) {
          var li = a.parentNode;
          if (!li.classList.contains('sub-open')) {
            e.preventDefault();
            closeSubs(li);
            li.classList.add('sub-open');
            a.setAttribute('aria-expanded', 'true');
          }
        }
      });
    });
    document.addEventListener('click', function(e){
      if (!e.target.closest || !e.target.closest('#navlist li.has-sub')) closeSubs(null);
    });
    document.addEventListener('keydown', function(e){
      if (e.key === 'Escape') closeSubs(null);
    });
  }

  // 3. Trunk Test #6: Lightweight Instant Site-Wide Search (lazy-loaded per language)
  var headerWrap = document.querySelector('header.nav > .wrap');
  if (!headerWrap) return;

  var scriptEl = document.querySelector('script[src*="assets/site"]');
  var ROOT = scriptEl ? new URL('../', scriptEl.src).href : (location.origin + '/');
  var indexData = null, loading = false;

  var sBtn = document.createElement('button');
  sBtn.type = 'button';
  sBtn.className = 'nav-search-btn';
  sBtn.setAttribute('aria-label', L.btnAria);
  sBtn.setAttribute('title', L.btnTitle);
  function makeSearchSvg(sz, sw, cls){
    var NS = 'http://www.w3.org/2000/svg';
    var svg = document.createElementNS(NS, 'svg');
    if (cls) svg.setAttribute('class', cls);
    svg.setAttribute('viewBox', '0 0 24 24');
    svg.setAttribute('width', String(sz));
    svg.setAttribute('height', String(sz));
    svg.setAttribute('fill', 'none');
    svg.setAttribute('stroke', 'currentColor');
    svg.setAttribute('stroke-width', String(sw));
    svg.setAttribute('stroke-linecap', 'round');
    svg.setAttribute('stroke-linejoin', 'round');
    svg.setAttribute('aria-hidden', 'true');
    var ci = document.createElementNS(NS, 'circle');
    ci.setAttribute('cx', '11'); ci.setAttribute('cy', '11'); ci.setAttribute('r', '7');
    var pa = document.createElementNS(NS, 'path');
    pa.setAttribute('d', 'm20 20-3.5-3.5');
    svg.appendChild(ci); svg.appendChild(pa);
    return svg;
  }
  sBtn.appendChild(makeSearchSvg(18, 2.1, ''));
  var nsLbl = document.createElement('span'); nsLbl.className = 'ns-lbl'; nsLbl.textContent = L.btnText;
  var nsKbd = document.createElement('kbd'); nsKbd.className = 'ns-kbd'; nsKbd.setAttribute('aria-hidden', 'true'); nsKbd.textContent = '/';
  sBtn.appendChild(nsLbl); sBtn.appendChild(nsKbd);

  var langDd = headerWrap.querySelector('.lang-dd');
  if (langDd) headerWrap.insertBefore(sBtn, langDd);
  else headerWrap.appendChild(sBtn);

  var dlg = document.createElement('div');
  dlg.className = 'smodal';
  dlg.hidden = true;
  dlg.setAttribute('role', 'dialog');
  dlg.setAttribute('aria-modal', 'true');
  dlg.setAttribute('aria-label', L.btnAria);
  var smBox = document.createElement('div'); smBox.className = 'smodal-box';
  var smHead = document.createElement('div'); smHead.className = 'smodal-head';
  var inp = document.createElement('input');
  inp.type = 'search'; inp.className = 'smodal-in'; inp.maxLength = 120;
  inp.placeholder = L.placeholder; inp.setAttribute('aria-label', L.btnAria);
  inp.autocomplete = 'off'; inp.spellcheck = false;
  var closeBtn = document.createElement('button');
  closeBtn.type = 'button'; closeBtn.className = 'smodal-x'; closeBtn.setAttribute('aria-label', L.close); closeBtn.textContent = '✕';
  smHead.appendChild(makeSearchSvg(20, 2, 'smodal-ic')); smHead.appendChild(inp); smHead.appendChild(closeBtn);
  var body = document.createElement('div'); body.className = 'smodal-body'; body.setAttribute('aria-live', 'polite');
  var smFoot = document.createElement('div'); smFoot.className = 'smodal-foot';
  var smHint = document.createElement('span'); smHint.textContent = L.hint; smFoot.appendChild(smHint);
  smBox.appendChild(smHead); smBox.appendChild(body); smBox.appendChild(smFoot); dlg.appendChild(smBox);
  document.body.appendChild(dlg);
  var lastFocus = null, activeIdx = -1;

  function appendHi(parent, text, toks){
    var s = String(text || ''), sl = s.toLowerCase();
    var pos = 0, len = s.length;
    while (pos < len) {
      var bestIdx = -1, bestLen = 0;
      for (var i = 0; i < toks.length; i++) {
        var tk = toks[i];
        if (!tk) continue;
        var idx = sl.indexOf(tk, pos);
        if (idx !== -1 && (bestIdx === -1 || idx < bestIdx || (idx === bestIdx && tk.length > bestLen))) {
          bestIdx = idx; bestLen = tk.length;
        }
      }
      if (bestIdx === -1) { parent.appendChild(document.createTextNode(s.slice(pos))); break; }
      if (bestIdx > pos) parent.appendChild(document.createTextNode(s.slice(pos, bestIdx)));
      var mk = document.createElement('mark');
      mk.textContent = s.slice(bestIdx, bestIdx + bestLen);
      parent.appendChild(mk);
      pos = bestIdx + bestLen;
    }
  }
  function resolveUrl(u){
    try {
      var resolved = new URL(String(u || '').replace(/^\//, ''), ROOT);
      if (resolved.origin === new URL(ROOT).origin) return resolved.href;
    } catch (e) {}
    return ROOT;
  }
  function setMsg(msg){
    body.textContent = '';
    var p = document.createElement('p');
    p.className = 'smodal-empty';
    p.textContent = msg;
    body.appendChild(p);
  }

  function renderQuick(){
    activeIdx = -1;
    body.textContent = '';
    var sec = document.createElement('p'); sec.className = 'smodal-sec'; sec.textContent = L.quickTitle;
    var chipsWrap = document.createElement('div'); chipsWrap.className = 'smodal-chips';
    L.quick.forEach(function(q){
      var b = document.createElement('button');
      b.type = 'button'; b.className = 'smodal-chip'; b.setAttribute('data-q', q); b.textContent = q;
      chipsWrap.appendChild(b);
    });
    body.appendChild(sec);
    body.appendChild(chipsWrap);
  }

  function renderResults(q){
    q = String(q || '').trim().slice(0, 120);
    if (!q) { renderQuick(); return; }
    if (!indexData) { setMsg(L.loading); return; }
    var ql = q.toLowerCase();
    var rawToks = ql.split(/\s+/).filter(Boolean), toks = [];
    for (var ti = 0; ti < rawToks.length && toks.length < 6; ti++) {
      if (toks.indexOf(rawToks[ti]) === -1) toks.push(rawToks[ti]);
    }
    var scored = [];
    for (var i = 0; i < indexData.length; i++) {
      var it = indexData[i];
      var tl = (it.t || '').toLowerCase();
      var cl = (it.c || '').toLowerCase();
      var dl = (it.d || '').toLowerCase();
      var kl = (it.k || '').toLowerCase();
      var hay = tl + ' ' + cl + ' ' + dl + ' ' + kl;
      var ok = true;
      for (var j = 0; j < toks.length; j++) {
        if (hay.indexOf(toks[j]) === -1) { ok = false; break; }
      }
      if (!ok) continue;
      var sc = 0;
      if (tl === ql) sc += 140;
      else if (tl.indexOf(ql) === 0) sc += 100;
      else if (tl.indexOf(ql) !== -1) sc += 70;
      else {
        var tHits = 0;
        toks.forEach(function(tk){ if (tl.indexOf(tk) !== -1) tHits++; });
        sc += tHits * 30;
      }
      if (it.u.indexOf('#') === -1) sc += 18;
      if (/\/programs\/degree\/#(mdiv|macs|thm)$/.test(it.u)) sc += 28;
      if (cl.indexOf(ql) !== -1) sc += 14;
      if (dl.indexOf(ql) !== -1) sc += 10;
      if (kl.indexOf(ql) !== -1) sc += 5;
      scored.push({ it: it, sc: sc });
    }
    scored.sort(function(a, b){ return b.sc - a.sc; });
    var top = scored.slice(0, 12);
    activeIdx = -1;
    if (!top.length) {
      setMsg(L.empty.replace('{q}', q));
      return;
    }
    body.textContent = '';
    var ul = document.createElement('ul');
    ul.className = 'smodal-list';
    ul.setAttribute('role', 'listbox');
    top.forEach(function(row, idx){
      var it = row.it;
      var li = document.createElement('li'); li.setAttribute('role', 'option');
      var a = document.createElement('a'); a.className = 'smodal-item'; a.setAttribute('data-idx', String(idx)); a.href = resolveUrl(it.u);
      var r = document.createElement('span'); r.className = 'sm-row';
      var b = document.createElement('b'); b.className = 'sm-t'; appendHi(b, it.t, toks);
      var c = document.createElement('span'); c.className = 'sm-c'; c.textContent = it.c || '';
      r.appendChild(b); r.appendChild(c); a.appendChild(r);
      if (it.d) {
        var d = document.createElement('span'); d.className = 'sm-d'; appendHi(d, it.d, toks);
        a.appendChild(d);
      }
      li.appendChild(a); ul.appendChild(li);
    });
    body.appendChild(ul);
  }

  function loadIndex(){
    if (indexData || loading) return;
    loading = true;
    fetch(ROOT + 'assets/search-' + LANG + '.json?v=20261209m')
      .then(function(r){ if (!r.ok) throw new Error('HTTP ' + r.status); return r.json(); })
      .then(function(d){ if (!Array.isArray(d)) throw new Error('Invalid index'); indexData = d; loading = false; if (!dlg.hidden && inp.value.trim()) renderResults(inp.value); })
      .catch(function(){ loading = false; setMsg(L.err); });
  }

  function openSearch(){
    lastFocus = document.activeElement;
    dlg.hidden = false;
    document.body.classList.add('lb-open');
    loadIndex();
    if (inp.value.trim()) renderResults(inp.value);
    else renderQuick();
    setTimeout(function(){ inp.focus(); inp.select(); }, 20);
  }
  function closeSearch(){
    if (dlg.hidden) return;
    dlg.hidden = true;
    document.body.classList.remove('lb-open');
    if (lastFocus && lastFocus.focus) lastFocus.focus({ preventScroll: true });
  }

  sBtn.addEventListener('click', openSearch);
  closeBtn.addEventListener('click', closeSearch);
  dlg.addEventListener('click', function(e){
    if (e.target === dlg) { closeSearch(); return; }
    var chip = e.target.closest && e.target.closest('.smodal-chip');
    if (chip) { inp.value = chip.getAttribute('data-q'); renderResults(inp.value); inp.focus(); return; }
    var a = e.target.closest && e.target.closest('a.smodal-item');
    if (a) { closeSearch(); }
  });
  inp.addEventListener('input', function(){ renderResults(inp.value); });
  inp.addEventListener('keydown', function(e){
    var items = body.querySelectorAll('a.smodal-item');
    if (e.key === 'ArrowDown' && items.length) {
      e.preventDefault();
      activeIdx = (activeIdx + 1) % items.length;
      items.forEach(function(a, i){ a.classList.toggle('is-active', i === activeIdx); });
      items[activeIdx].scrollIntoView({ block: 'nearest' });
    } else if (e.key === 'ArrowUp' && items.length) {
      e.preventDefault();
      activeIdx = (activeIdx - 1 + items.length) % items.length;
      items.forEach(function(a, i){ a.classList.toggle('is-active', i === activeIdx); });
      items[activeIdx].scrollIntoView({ block: 'nearest' });
    } else if (e.key === 'Enter' && items.length) {
      var target = items[activeIdx >= 0 ? activeIdx : 0];
      if (target) { e.preventDefault(); closeSearch(); location.href = target.href; }
    }
  });
  document.addEventListener('keydown', function(e){
    if (!dlg.hidden && e.key === 'Escape') { e.preventDefault(); closeSearch(); return; }
    var tag = (e.target && e.target.tagName) || '';
    var editable = tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || (e.target && e.target.isContentEditable);
    if ((e.key === 'k' || e.key === 'K') && (e.metaKey || e.ctrlKey)) {
      e.preventDefault();
      if (dlg.hidden) openSearch(); else closeSearch();
    } else if ((e.key === 'f' || e.key === 'F') && (e.metaKey || e.ctrlKey) && !e.shiftKey && !e.altKey && dlg.hidden) {
      e.preventDefault();
      openSearch();
    } else if (e.key === '/' && !editable && !e.ctrlKey && !e.metaKey && !e.altKey && dlg.hidden) {
      e.preventDefault();
      openSearch();
    }
  });
})();
