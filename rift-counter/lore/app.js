(function(){
'use strict';
window.lrTrack=function(n,p){try{if(typeof gtag==='function')gtag('event',n,p||{})}catch(e){}};
var lastSaga=null,lastChamp=null;
var html=document.documentElement,$=function(id){return document.getElementById(id)};

/* ================= config ================= */
var ORDER=['freljord','demacia','noxus','piltover','zaun','ionia','shurima','targon','ixtal','bilgewater','shadow-isles','bandle-city','void','runeterra'];
// painted map; set to null to fall back to the inline SVG map (pins then use lore.json x/y)
var MAP_IMG='assets/runeterra_map.webp';
// pin positions on the painted map (left%, top%)
var PAINTED_COORDS={
  freljord:[22,18], demacia:[25,38], noxus:[44,26], piltover:[58,36], zaun:[56,49],
  ionia:[73,18], bilgewater:[72,54], 'shadow-isles':[82,73], shurima:[49,72], targon:[36,74],
  ixtal:[64,58], void:[60,67], 'bandle-city':[11,64], runeterra:[10,83]
};
// saga card backdrop region
var SAGA_REGION={ruination:'shadow-isles','mage-rebellion':'demacia','ionian-invasion':'ionia','two-cities':'piltover','shurima-darkin':'shurima','freljord-war':'freljord','targon-aspects':'targon'};
// accent, glow, tint
var PAL={
  freljord:['#9fdcff','#4fb6ff','#0b2340'], demacia:['#f3dc9a','#5b8fe0','#13284a'], noxus:['#e0464a','#8c1218','#2a0b10'],
  piltover:['#d9a85a','#2fc4b6','#1d2a35'], zaun:['#7dfc6a','#2fa05a','#0e2418'], ionia:['#f49ac8','#a46cff','#2a1438'],
  shurima:['#ffc94a','#e08a1e','#33240c'], targon:['#b9b4ff','#5a5cf0','#151845'], ixtal:['#45e0a0','#17a070','#0b2a24'],
  bilgewater:['#4fd1c5','#c0603a','#0c2a33'], 'shadow-isles':['#6ff0d0','#127a6a','#06201f'], 'bandle-city':['#d6b3ff','#ff9ad5','#241a40'],
  void:['#ff4fd8','#7a2cff','#25082e'], runeterra:['#C89B3C','#0BC4E2','#0A192F']
};
var SIG={
  freljord:'M50 8V92M14 29L86 71M14 71L86 29M50 8l-9 9M50 8l9 9M50 92l-9-9M50 92l9-9',
  demacia:'M50 10L80 22V50C80 72 64 86 50 92C36 86 20 72 20 50V22ZM50 26V78M34 44H66',
  noxus:'M50 8L62 40L92 30L70 58L80 92L50 72L20 92L30 58L8 30L38 40Z',
  piltover:'M50 8L82 26V74L50 92L18 74V26ZM50 36L66 45V63L50 72L34 63V45Z',
  zaun:'M50 10C50 10 22 46 22 64A28 28 0 0 0 78 64C78 46 50 10 50 10Z',
  ionia:'M50 12C64 32 64 56 50 80C36 56 36 32 50 12ZM50 80C30 72 16 56 12 36C30 40 44 56 50 80ZM50 80C70 72 84 56 88 36C70 40 56 56 50 80Z',
  shurima:'M50 32A18 18 0 1 1 49.99 32ZM50 6V20M50 80V94M6 50H20M80 50H94',
  targon:'M10 88L42 36L56 58L66 44L90 88Z',
  ixtal:'M50 8L88 76H12ZM50 30L70 66H30Z',
  bilgewater:'M50 18V82M34 28H66M18 58C20 80 36 90 50 90C64 90 80 80 82 58',
  'shadow-isles':'M20 80L28 30L40 52L50 18L60 52L72 30L80 80Z',
  'bandle-city':'M50 14A36 36 0 1 1 49.99 14M50 28A22 22 0 1 0 50.01 28',
  void:'M8 50C28 22 72 22 92 50C72 78 28 78 8 50ZM50 36L56 50L50 64L44 50Z',
  runeterra:'M50 6L58 42L94 50L58 58L50 94L42 58L6 50L42 42Z'
};
var REL={rival:['منافس','Rival'],ally:['حليف','Ally'],family:['عائلة','Family'],nemesis:['عدو لدود','Nemesis']};
var MV_SRC='vendor/model-viewer.min.js?v=20261213d';
var FS=[16,18,20,22,24,26];

var D={regions:{},champions:{},sagas:{},sagaIds:[],weapons:{},medals:{}},ids=[],lang='ar',view=null,homeY=0,filter=null,cur={},
    reduce=matchMedia('(prefers-reduced-motion: reduce)'),canHover=matchMedia('(hover: hover)');

/* ================= helpers ================= */
function h(tag,attrs,kids){
  var e=document.createElement(tag);
  if(attrs)for(var k in attrs){var v=attrs[k];if(v==null||v===false)continue;
    if(k==='text')e.textContent=v;else if(k==='class')e.className=v;else if(k==='style')e.setAttribute('style',v);
    else if(k.slice(0,2)==='on')e.addEventListener(k.slice(2),v);else e.setAttribute(k,v===true?'':v);}
  (kids||[]).forEach(function(c){if(c!=null)e.appendChild(typeof c==='string'?document.createTextNode(c):c)});
  return e;
}
function clear(e){while(e.firstChild)e.removeChild(e.firstChild);return e}
function sigil(slug){
  var s=document.createElementNS('http://www.w3.org/2000/svg','svg');
  s.setAttribute('viewBox','0 0 100 100');s.setAttribute('fill','none');s.setAttribute('stroke','currentColor');
  s.setAttribute('stroke-width','6');s.setAttribute('stroke-linecap','round');s.setAttribute('stroke-linejoin','round');s.setAttribute('aria-hidden','true');s.setAttribute('class','sig');
  var p=document.createElementNS('http://www.w3.org/2000/svg','path');p.setAttribute('d',SIG[slug]||SIG.runeterra);s.appendChild(p);return s;
}
// image that swaps itself for the region sigil if the file can't load
function emblemImg(src,slug,w,cls){
  var i=h('img',{src:src,alt:'',width:w,height:w,loading:'lazy',decoding:'async',class:cls||null});
  i.addEventListener('error',function(){if(i.parentNode)i.parentNode.replaceChild(sigil(slug),i)},{once:true});
  return i;
}
function norm(s){
  return String(s||'').toLowerCase()
    .replace(/[ً-ٰـ]/g,'')
    .replace(/[أإآٱ]/g,'ا').replace(/ة/g,'ه').replace(/ى/g,'ي')
    .replace(/[\s\-'’`.·_]+/g,'');
}
function pal(slug){return PAL[slug]||PAL.runeterra}
function portrait(id){var c=D.champions[id];return (c&&c.portrait)||('assets/portraits/'+id+'.webp')}
function reg(slug){return D.regions[slug]||{name_ar:slug,name_en:slug}}
function ls(k,v){try{if(v===undefined)return localStorage.getItem(k);localStorage.setItem(k,v)}catch(e){return null}}
function lsj(k,def){try{var v=JSON.parse(localStorage.getItem(k));return v==null?def:v}catch(e){return def}}
function t(ar,en){return lang==='ar'?(ar||en||''):(en||ar||'')}
function tl(ar,en){return lang==='ar'?(ar||''):(en||'')}
function rn(slug){var r=reg(slug);return t(r.name_ar,r.name_en)}
function cn(c){return t(c.name_ar,c.name_en)}
function num(n){return lang==='ar'?Number(n).toLocaleString('ar-EG'):String(n)}
function plural(n,one,two,few,many){return n===1?one:n===2?two:(n>=3&&n<=10)?num(n)+' '+few:num(n)+' '+many}
function minsTxt(n){return lang==='ar'?plural(n,'دقيقة واحدة','دقيقتان','دقائق','دقيقة'):n+(n===1?' min':' min')}
function champsTxt(n){return lang==='ar'?plural(n,'بطل واحد','بطلان','أبطال','بطلًا'):n+(n===1?' champion':' champions')}
function chapsTxt(n){return lang==='ar'?plural(n,'فصل واحد','فصلان','فصول','فصلًا'):n+(n===1?' chapter':' chapters')}
function minutesOf(id){var m=parseInt(D.champions[id]&&D.champions[id].read_minutes,10);return m>0?m:1}
function chapters(sid){return (D.sagas[sid].chapters||[]).slice().sort(function(a,b){return a.order-b.order}).filter(function(c){return D.champions[c.id]})}
function sagaMinutes(sid){return chapters(sid).reduce(function(s,c){return s+minutesOf(c.id)},0)}
function sagaOf(id){
  for(var i=0;i<D.sagaIds.length;i++){var ch=chapters(D.sagaIds[i]);for(var j=0;j<ch.length;j++)if(ch[j].id===id)return {id:D.sagaIds[i],n:j+1};}
  return null;
}
function regionChamps(slug){return ids.filter(function(id){return D.champions[id].region===slug})}
function smooth(){return reduce.matches?'auto':'smooth'}
function paras(text){return String(text||'').split(/\n\s*\n/).map(function(s){return s.trim()}).filter(Boolean)}
function toast(msg){var e=$('toast');e.textContent=msg;e.classList.add('on');clearTimeout(toast.t);toast.t=setTimeout(function(){e.classList.remove('on')},2200)}

/* ================= theme ================= */
function theme(slug){
  var p=pal(slug),r=html.style;
  r.setProperty('--region-accent',p[0]);r.setProperty('--region-glow',p[1]);r.setProperty('--region-tint',p[2]);
  var m=document.querySelector('meta[name="theme-color"]');if(m)m.setAttribute('content','#070B12');
}

/* ================= model-viewer: one element, moved between stages ================= */
var MV={el:null,img:null,state:0,box:null,fb:null,alt:'',
  load:function(){
    if(this.state)return;this.state=1;var self=this,done=false,tm=0;
    function fail(){if(done)return;done=true;clearTimeout(tm);self.state=3;self.to2d()}
    function ok(){if(done)return;done=true;clearTimeout(tm);self.state=2}
    function chk(){if(window.customElements&&customElements.get('model-viewer'))ok();else fail()}
    tm=setTimeout(chk,10000);
    try{var s=document.createElement('script');s.type='module';s.src=MV_SRC;s.onerror=fail;s.onload=chk;document.head.appendChild(s)}catch(x){fail()}
  },
  to2d:function(){
    if(this.el&&this.el.parentNode)this.el.parentNode.removeChild(this.el);
    var box=this.box;if(!box)return;
    if(!this.img){this.img=document.createElement('img');this.img.className='mv-2d';this.img.decoding='async';this.img.width=512;this.img.height=512}
    this.img.alt=this.alt||'';this.img.src=this.fb||'';
    if(this.img.parentNode!==box)box.appendChild(this.img);
  },
  mount:function(box,src,alt,fb){
    this.box=box;this.fb=fb;this.alt=alt;this.load();
    if(this.state===3){this.to2d();return;}
    var e=this.el;
    if(!e){
      e=this.el=document.createElement('model-viewer');
      var A={loading:'lazy','camera-controls':'','auto-rotate':'','auto-rotate-delay':'1200','rotation-per-second':'18deg',
        'shadow-intensity':'0.8',exposure:'1.15','camera-orbit':'28deg 80deg 130%','min-camera-orbit':'auto auto 85%','max-camera-orbit':'auto auto 240%','field-of-view':'32deg',bounds:'tight','environment-image':'neutral','interaction-prompt':'auto','touch-action':'pan-y'};
      for(var k in A)e.setAttribute(k,A[k]);
      e.addEventListener('load',function(){try{if(e.updateFraming)Promise.resolve(e.updateFraming()).then(function(){e.cameraOrbit='28deg 80deg 130%'}).catch(function(){})}catch(x){}});
      this.mkPoster(e);
    }
    if(e.parentNode!==box)box.appendChild(e);
    this.poTxt(this.po.b.hidden===false);
    if(e.getAttribute('src')!==src){this.arm(e,src,fb);e.setAttribute('src',src);}
    e.setAttribute('alt',alt||'');
  },
  mkPoster:function(e){
    var self=this,r=h('div',{class:'mv-poster',slot:'poster'},[
      h('span',{class:'mv-orb'},[h('i',{class:'mv-ring'}),h('i',{class:'mv-ring r2'}),h('img',{alt:'',width:160,height:160,decoding:'async'})]),
      h('span',{class:'mv-pt'}),h('button',{type:'button',class:'btn mv-retry',hidden:true})]);
    this.po={r:r,img:r.querySelector('img'),t:r.querySelector('.mv-pt'),b:r.querySelector('.mv-retry')};
    e.appendChild(r);
    function stop(){clearTimeout(self.tm);self.po.r.classList.remove('on');self.po.b.hidden=true;self.poTxt(false)}
    e.addEventListener('load',function(){if(e.getAttribute('src')!==self.cs)return;stop();try{if(e.dismissPoster)e.dismissPoster()}catch(x){}});
    e.addEventListener('error',function(){if(e.getAttribute('src')===self.cs)self.stuck()});
    this.po.b.addEventListener('click',function(){
      var s=self.cs;if(!s)return;self.arm(e,s,null);e.removeAttribute('src');
      setTimeout(function(){if(self.cs===s)e.setAttribute('src',s)},60);
    });
  },
  poTxt:function(bad){var p=this.po;if(!p)return;p.t.textContent=bad?(lang==='ar'?'تعذّر تحميل الأثر':'Couldn\'t load the relic'):(lang==='ar'?'جاري استحضار الأثر…':'Summoning the relic…');p.b.textContent=lang==='ar'?'إعادة المحاولة':'Retry'},
  arm:function(e,src,fb){
    var p=this.po,self=this;if(!p)return;
    if(fb)p.img.src=fb;
    this.cs=src;clearTimeout(this.tm);
    p.r.classList.add('on');p.b.hidden=true;this.poTxt(false);
    try{if(e.showPoster)e.showPoster()}catch(x){}
    this.tm=setTimeout(function(){if(self.cs===src)self.stuck()},12000);
  },
  stuck:function(){clearTimeout(this.tm);if(this.po){this.po.r.classList.add('on');this.po.b.hidden=false;this.poTxt(true)}},
  detach:function(){this.box=null;[this.el,this.img].forEach(function(n){if(n&&n.parentNode)n.parentNode.removeChild(n)})}
};

/* ================= language ================= */
function setLang(l,silent){
  lang=l;html.lang=l;html.dir=l==='ar'?'rtl':'ltr';
  document.title=l==='ar'?'أساطير الريفت — عالم رونتيرا':'Rift Legends — World of Runeterra';
  var b=$('lang');b.querySelector('span').textContent=l==='ar'?'EN':'عربي';
  b.setAttribute('aria-label',l==='ar'?'Switch to English':'التبديل للعربية');
  var q=$('q');q.placeholder=l==='ar'?'ابحث عن بطل…':'Search a champion…';q.setAttribute('aria-label',l==='ar'?'ابحث عن بطل':'Search a champion');
  $('q-open').setAttribute('aria-label',l==='ar'?'بحث':'Search');$('q-open').setAttribute('aria-expanded','false');
  $('menu').setAttribute('aria-label',l==='ar'?'القائمة':'Menu');
  $('links').setAttribute('aria-label',l==='ar'?'الأقسام':'Sections');
  $('fs-x').setAttribute('aria-label',l==='ar'?'إغلاق':'Close');
  $('fs-up').setAttribute('aria-label',l==='ar'?'تكبير الخط':'Larger text');
  $('fs-dn').setAttribute('aria-label',l==='ar'?'تصغير الخط':'Smaller text');
  ls('rc-lang',l);
  if(!silent&&ids.length){renderHome();route(true);}
}
$('lang').addEventListener('click',function(){setLang(lang==='ar'?'en':'ar')});

/* ================= nav / menu ================= */
var nav=$('nav');
function closeMenu(){nav.classList.remove('open');$('menu').setAttribute('aria-expanded','false')}
$('menu').addEventListener('click',function(){var o=!nav.classList.contains('open');nav.classList.toggle('open',o);this.setAttribute('aria-expanded',String(o))});
document.querySelectorAll('#links a').forEach(function(a){
  a.addEventListener('click',function(){closeMenu();if(location.hash===a.getAttribute('href'))route()});
});
function setActiveNav(k){document.querySelectorAll('[data-nav]').forEach(function(a){a.classList.toggle('on',a.getAttribute('data-nav')===k);if(a.getAttribute('data-nav')===k)a.setAttribute('aria-current','true');else a.removeAttribute('aria-current')})}

/* ================= search ================= */
var index=[],qList=$('q-list'),qIn=$('q'),qAct=-1,qHits=[];
function closeSearch(){qList.hidden=true;qIn.setAttribute('aria-expanded','false');qIn.removeAttribute('aria-activedescendant');qAct=-1}
function renderHits(){
  clear(qList);
  if(!qHits.length){qList.appendChild(h('li',{class:'q-empty',role:'presentation',text:lang==='ar'?'مفيش بطل بالاسم ده':'No champion by that name'}));}
  qHits.forEach(function(id,i){
    var c=D.champions[id];
    qList.appendChild(h('li',{role:'option',id:'q-o-'+i,'aria-selected':String(i===qAct),class:i===qAct?'act':null,
      onmousedown:function(e){e.preventDefault()},onclick:function(){pick(id)}},
      [h('img',{src:portrait(id),alt:'',width:36,height:36,loading:'lazy',decoding:'async'}),
       h('span',null,[h('b',{text:cn(c)}),h('small',{text:rn(c.region)})])]));
  });
  qList.hidden=false;qIn.setAttribute('aria-expanded','true');
  if(qAct>-1)qIn.setAttribute('aria-activedescendant','q-o-'+qAct);else qIn.removeAttribute('aria-activedescendant');
}
function pick(id){qIn.value='';closeSearch();nav.classList.remove('searching');$('q-open').setAttribute('aria-expanded','false');qIn.blur();location.hash='c/'+id}
qIn.addEventListener('input',function(){
  var q=norm(this.value);qAct=-1;
  if(!q){qHits=[];closeSearch();return;}
  qHits=index.filter(function(e){return e.k.indexOf(q)>-1}).map(function(e){return e.id}).slice(0,8);
  renderHits();
});
qIn.addEventListener('keydown',function(e){
  if(e.key==='ArrowDown'||e.key==='ArrowUp'){if(!qHits.length)return;e.preventDefault();
    qAct=(qAct+(e.key==='ArrowDown'?1:-1)+qHits.length)%qHits.length;renderHits();}
  else if(e.key==='Enter'){if(qHits.length){e.preventDefault();pick(qHits[Math.max(qAct,0)])}}
  else if(e.key==='Escape'){if(!qList.hidden){e.stopPropagation();closeSearch()}else if(nav.classList.contains('searching')){e.stopPropagation();closeSearchBox();$('q-open').focus()}}
});
qIn.addEventListener('blur',function(){setTimeout(function(){closeSearch();if(!qIn.value&&document.activeElement!==qIn)closeSearchBox()},120)});
function closeSearchBox(){nav.classList.remove('searching');$('q-open').setAttribute('aria-expanded','false');closeSearch()}
$('q-open').addEventListener('mousedown',function(e){e.preventDefault()});
$('q-open').addEventListener('click',function(){
  if(nav.classList.contains('searching')){closeSearchBox();return;}
  closeMenu();nav.classList.add('searching');this.setAttribute('aria-expanded','true');qIn.focus();
});
document.addEventListener('click',function(e){if(nav.classList.contains('searching')&&!e.target.closest('#search,#q-open'))closeSearchBox()});

/* ================= map ================= */
var mapEl=$('map'),tiltEl=$('map-tilt'),tip=$('tip'),armed=null;
function pinPos(slug){
  if(mapEl.classList.contains('has-img'))return PAINTED_COORDS[slug]||[50,50];
  var r=D.regions[slug]||{};return [+r.x||50,+r.y||50];
}
function placePins(){document.querySelectorAll('.pin').forEach(function(b){var p=pinPos(b.getAttribute('data-r'));b.style.left=p[0]+'%';b.style.top=p[1]+'%'})}
function buildMap(){
  if(MAP_IMG){
    mapEl.classList.add('has-img');
    var img=h('img',{class:'raster',src:MAP_IMG,alt:'',width:2048,height:1152,decoding:'async',sizes:'(max-width:1240px) 100vw, 1200px'});
    img.addEventListener('error',function(){img.remove();mapEl.classList.remove('has-img');placePins()},{once:true});
    $('map-in').insertBefore(img,$('map-in').firstChild);
  }
  var glows=$('glows');
  ORDER.forEach(function(slug){
    var r=D.regions[slug];if(!r||r.x==null||slug==='runeterra'||slug==='void'||slug==='bandle-city')return;
    var c=document.createElementNS('http://www.w3.org/2000/svg','circle');
    c.setAttribute('cx',r.x*10);c.setAttribute('cy',r.y*7);c.setAttribute('r',95);c.setAttribute('fill',pal(slug)[0]);c.setAttribute('filter','url(#soft)');
    glows.appendChild(c);
  });
}
function renderPins(){
  var box=clear($('pins'));
  ORDER.forEach(function(slug){
    if(!D.regions[slug])return;
    var n=regionChamps(slug).length;
    var b=h('button',{type:'button',class:'pin','data-r':slug,style:'--pc:'+pal(slug)[0],
      'aria-label':rn(slug)+' — '+champsTxt(n)},
      [h('span',{class:'pin-ring'},[emblemImg('assets/pins/'+slug+'.webp',slug,64)]),h('span',{class:'pin-lbl',text:rn(slug)})]);
    b.addEventListener('mouseenter',function(){showTip(b)});
    b.addEventListener('focus',function(){showTip(b)});
    b.addEventListener('mouseleave',hideTip);b.addEventListener('blur',hideTip);
    b.addEventListener('click',function(){
      if(lp.sup)return;
      if(!canHover.matches&&armed!==slug){armed=slug;showTip(b);return;}
      location.hash='r/'+slug;
    });
    box.appendChild(b);
  });
  placePins();
}
function showTip(b){
  var slug=b.getAttribute('data-r'),n=regionChamps(slug).length;
  clear(tip).appendChild(h('b',{text:rn(slug)}));
  tip.appendChild(h('small',{text:champsTxt(n)}));
  if(!canHover.matches)tip.appendChild(h('em',{text:lang==='ar'?'اضغط مرة أخرى للدخول':'Tap again to enter'}));
  tip.style.left=b.style.left;tip.style.top=b.style.top;tip.style.setProperty('--pc',pal(slug)[0]);
  tip.classList.toggle('below',parseFloat(b.style.top)<30);var lx=parseFloat(b.style.left);tip.style.setProperty('--tx',lx<22?'-12%':lx>78?'-88%':'-50%');
  tip.hidden=false;
}
function hideTip(){tip.hidden=true}
document.addEventListener('click',function(e){if(armed&&!e.target.closest('.pin')){armed=null;hideTip()}});

// tilt: desktop follows the mouse; touch only after a long-press
var tiltRaf=0,tiltV=[0,0];
function setTilt(rx,ry){tiltV=[rx,ry];if(tiltRaf)return;tiltRaf=requestAnimationFrame(function(){tiltRaf=0;
  tiltEl.style.transform=(tiltV[0]||tiltV[1])?'perspective(1200px) rotateX('+tiltV[0].toFixed(2)+'deg) rotateY('+tiltV[1].toFixed(2)+'deg)':''})}
function tiltFrom(cx,cy){var r=mapEl.getBoundingClientRect(),x=Math.max(-.5,Math.min(.5,(cx-r.left)/r.width-.5)),y=Math.max(-.5,Math.min(.5,(cy-r.top)/r.height-.5));setTilt(-y*5,x*5)}
mapEl.addEventListener('mousemove',function(e){if(reduce.matches||!canHover.matches)return;tiltFrom(e.clientX,e.clientY)});
mapEl.addEventListener('mouseleave',function(){setTilt(0,0)});
var lp={t:0,on:false,x:0,y:0,sup:false};
mapEl.addEventListener('touchstart',function(e){
  if(reduce.matches||e.touches.length>1){clearTimeout(lp.t);return;}
  var p=e.touches[0];lp.x=p.clientX;lp.y=p.clientY;clearTimeout(lp.t);
  lp.t=setTimeout(function(){lp.on=true;mapEl.classList.add('tilting');tiltFrom(lp.x,lp.y)},350);
},{passive:true});
mapEl.addEventListener('touchmove',function(e){
  var p=e.touches[0];
  if(lp.on){e.preventDefault();tiltFrom(p.clientX,p.clientY);return;}
  if(Math.abs(p.clientX-lp.x)>8||Math.abs(p.clientY-lp.y)>8)clearTimeout(lp.t);
},{passive:false});
function endLp(){clearTimeout(lp.t);if(!lp.on)return;lp.on=false;lp.sup=true;setTimeout(function(){lp.sup=false},400);mapEl.classList.remove('tilting');setTilt(0,0)}
mapEl.addEventListener('touchend',endLp);mapEl.addEventListener('touchcancel',endLp);
mapEl.addEventListener('contextmenu',function(e){if(lp.on||lp.sup)e.preventDefault()});

function setMapView(v){
  $('map-view').hidden=v!=='map';$('cards-view').hidden=v!=='cards';
}

/* ================= home ================= */
function renderCards(){
  var box=clear($('cards-view'));
  ORDER.forEach(function(slug){
    var r=D.regions[slug];if(!r)return;
    var n=regionChamps(slug).length;
    box.appendChild(h('a',{class:'rcard',href:'#r/'+slug,style:'--pc:'+pal(slug)[0]},
      [emblemImg('assets/emblems/'+slug+'.webp',slug,88,'emb'),h('b',{text:rn(slug)}),h('small',{text:champsTxt(n)}),
       tl(r.motto_ar,r.motto_en)?h('span',{class:'motto',text:tl(r.motto_ar,r.motto_en)}):null]));
  });
}
function avatarRow(list,max){
  var row=h('span',{class:'avs'});
  list.slice(0,max).forEach(function(id){row.appendChild(h('img',{src:portrait(id),alt:'',width:40,height:40,loading:'lazy',decoding:'async'}))});
  if(list.length>max)row.appendChild(h('span',{class:'more-n',text:'+'+num(list.length-max)}));
  return row;
}
function renderSagas(){
  var box=clear($('sagas'));
  D.sagaIds.forEach(function(sid){
    var s=D.sagas[sid],ch=chapters(sid);if(!ch.length)return;
    var rg=SAGA_REGION[sid]||D.champions[ch[0].id].region;
    box.appendChild(h('a',{class:'saga',href:'#s/'+sid+'/1',style:'--pc:'+pal(rg)[0]},[
      h('img',{class:'pano',src:'assets/panoramas/'+rg+'.webp',alt:'',width:1600,height:900,loading:'lazy',decoding:'async',sizes:'(max-width:760px) 100vw, 1200px'}),
      h('span',{class:'saga-in'},[
        h('span',{class:'kick',text:chapsTxt(ch.length)+' · '+minsTxt(sagaMinutes(sid))}),
        h('b',{class:'saga-t',text:t(s.title_ar,s.title_en)}),
        h('span',{class:'saga-i',text:t(s.intro_ar,s.intro_en)}),
        avatarRow(ch.map(function(c){return c.id}),8)
      ])
    ]));
  });
}
function tile(id){
  var c=D.champions[id],pc=pal(c.region)[0];
  return h('a',{class:'tile',href:'#c/'+id,style:'--pc:'+pc},[
    h('span',{class:'ring'},[h('img',{src:portrait(id),alt:'',loading:'lazy',decoding:'async',width:76,height:76})]),
    h('b',{text:cn(c)}),tl(c.title_ar,c.title_en)?h('small',{text:tl(c.title_ar,c.title_en)}):null]);
}
function fillGrid(el,list){var f=document.createDocumentFragment();list.forEach(function(id){f.appendChild(tile(id))});clear(el).appendChild(f)}
function renderChips(){
  var box=clear($('chips'));
  [null].concat(ORDER).forEach(function(slug){
    if(slug&&!D.regions[slug])return;
    box.appendChild(h('button',{type:'button',class:'chip','aria-pressed':String(filter===slug),style:slug?'--pc:'+pal(slug)[0]:null,
      onclick:function(){filter=slug;renderChips();renderGrid()}},[slug?rn(slug):(lang==='ar'?'الكل':'All')]));
  });
}
function renderGrid(){
  var list=filter?regionChamps(filter):ids;
  fillGrid($('grid'),list);
  $('g-count').textContent=champsTxt(list.length);
}
function renderBookmarks(){
  var bm=lsj('lr-bm',[]).filter(function(id){return D.champions[id]});
  $('bm-wrap').hidden=!bm.length;fillGrid($('bm'),bm);
}
function renderHome(){renderPins();renderCards();renderSagas();renderChips();renderGrid();renderBookmarks()}

/* ================= views ================= */
function crumbs(el,items){
  clear(el);
  items.forEach(function(it,i){
    if(i)el.appendChild(h('span',{class:'sep','aria-hidden':'true',text:'/'}));
    el.appendChild(it[1]?h('a',{href:it[1],text:it[0]}):h('span',{'aria-current':'page',text:it[0]}));
  });
}
function setView(name){
  closeFake();
  if(view==='home'&&name!=='home')homeY=scrollY;
  if(view==='vault'&&name!=='vault'&&window.LoreVault)LoreVault.close(true);
  ['home','region','reader','card','vault'].forEach(function(v){$('v-'+v).hidden=v!==name});
  if(name==='home'||name==='card'||name==='vault'){MV.detach();if(window.LoreAmbient)LoreAmbient.stop();theme('runeterra');}
  $('readbar').hidden=name!=='reader';
  var prev=view;view=name;return prev;
}
function showHome(sec){
  var prev=setView('home');
  var target={map:'sec-map',regions:'sec-map',sagas:'sec-sagas',champions:'sec-champions'}[sec];
  setActiveNav(!sec||sec==='home'||sec==='map'?'map':/^(sagas$|s\/)/.test(sec)?'sagas':/^(regions$|r\/)/.test(sec)?'regions':/^(champions$|c\/)/.test(sec)?'champions':null);
  if(sec==='map')setMapView('map');else if(sec==='regions')setMapView('cards');
  if(target){requestAnimationFrame(function(){var el=$(target),y=el.getBoundingClientRect().top+scrollY-76;scrollTo({top:Math.max(0,y),behavior:prev==='home'?smooth():'auto'})});}
  else if(prev&&prev!=='home')scrollTo(0,homeY);
  else if(sec==='home')scrollTo({top:0,behavior:smooth()});
}
function showRegion(slug,keep){
  var prev=setView('region'),r=reg(slug),list=regionChamps(slug);
  lrTrack('lore_region_open',{region_id:slug});
  setActiveNav('regions');theme(slug);
  if(window.LoreAmbient)LoreAmbient.start(slug);
  var pano=$('rv-pano');pano.hidden=false;pano.onerror=function(){pano.hidden=true};
  if(pano.getAttribute('src')!=='assets/panoramas/'+slug+'.webp')pano.src='assets/panoramas/'+slug+'.webp';
  crumbs($('rv-crumbs'),[[lang==='ar'?'رونتيرا':'Runeterra','#map'],[rn(slug)]]);
  $('rv-name').textContent=rn(slug);
  $('rv-en').textContent='';$('rv-en').hidden=true;
  var mo=$('rv-motto');var mt=tl(r.motto_ar,r.motto_en);mo.textContent=mt?'«'+mt+'»':'';mo.dir=lang==='ar'?'rtl':'ltr';mo.hidden=!mo.textContent;
  var useEn=lang==='en',ds=$('rv-desc');
  ds.textContent=tl(r.desc_ar,r.desc_en);ds.dir=useEn?'ltr':'rtl';ds.lang=useEn?'en':'ar';ds.hidden=!ds.textContent;
  $('rv-count').textContent=champsTxt(list.length);
  fillGrid($('rv-grid'),list);
  var med=D.medals[slug.replace(/-/g,'_')];
  $('rv-stage').hidden=!med;
  if(med)MV.mount($('rv-mv'),med,rn(slug),'assets/pins/'+slug+'.webp');else MV.detach();
  if(!keep&&(prev!=='region'||cur.region!==slug))scrollTo(0,0);
  cur={region:slug};
}

/* ---------- reader ---------- */
var rdId=null,rdKey=null,rdMax=0,rdSaga=null;
function readSet(sid){var a=lsj('lr-read-'+sid,[]);return Array.isArray(a)?a:[]}
function sagaDone(sid){if(!D.sagas[sid])return false;var a=readSet(sid),ch=chapters(sid);return ch.length>0&&ch.every(function(c){return a.indexOf(c.id)>-1})}
function markRead(sid,cid){if(!sid)return;var a=readSet(sid);if(a.indexOf(cid)<0){a.push(cid);ls('lr-read-'+sid,JSON.stringify(a))}}
var PFS=new Set();
function prefetchNb(chs,n,cur){
  if(MV.state===3||(navigator.connection&&navigator.connection.saveData))return;
  var go=function(){[n-2,n].forEach(function(i){
    var ch=chs[i],u=ch&&D.weapons[ch.id];
    if(!u||u===cur||PFS.has(u))return;PFS.add(u);
    try{fetch(u,{priority:'low',credentials:'same-origin'}).catch(function(){})}catch(x){}
  })};
  if(window.requestIdleCallback)requestIdleCallback(go,{timeout:3000});else setTimeout(go,1500);
}
function showReader(sid,n,cid,keep){
  var ctx;
  if(cid){ctx=sagaOf(cid);}else{cid=chapters(sid)[n-1].id;ctx={id:sid,n:n};}
  var prev=setView('reader'),same=prev==='reader'&&cur.cid===cid&&cur.sid===(ctx&&ctx.id);
  var c=D.champions[cid],s=ctx&&D.sagas[ctx.id],chs=ctx?chapters(ctx.id):null,chap=ctx?chs[ctx.n-1]:null;
  if(!same&&ctx&&(ctx.id!==lastSaga||ctx.n===1)){lastSaga=ctx.id;lrTrack('lore_saga_open',{saga_id:ctx.id});}
  if(cid!==lastChamp){lastChamp=cid;lrTrack('lore_champion_view',{champion_id:cid});}
  setActiveNav(ctx?'sagas':'champions');theme(c.region);
  if(window.LoreAmbient)LoreAmbient.start(c.region);
  rdId=cid;cur={cid:cid,sid:ctx&&ctx.id};

  // header
  var pano=$('rd-pano'),ps='assets/panoramas/'+c.region+'.webp';pano.hidden=false;pano.onerror=function(){pano.hidden=true};
  if(pano.getAttribute('src')!==ps)pano.src=ps;
  var cr=[[lang==='ar'?'رونتيرا':'Runeterra','#map'],[rn(c.region),'#r/'+c.region]];
  cr.push(s?[t(s.title_ar,s.title_en),ctx.n===1&&!/^#c/.test(location.hash)?null:'#s/'+ctx.id+'/1']:[cn(c)]);
  crumbs($('rd-crumbs'),cr);
  $('rd-saga').textContent=s?t(s.title_ar,s.title_en):cn(c);
  $('rd-sub').textContent=s?(t(chap.chapter_ar,chap.chapter_en)+' · '+(lang==='ar'?'مدة القراءة: ':'Reading time: ')+minsTxt(sagaMinutes(ctx.id))):tl(c.title_ar,c.title_en);
  var tlEl=clear($('rd-tl'));tlEl.hidden=!s;
  if(s)chs.forEach(function(ch,i){
    var k=i+1,on=k===ctx.n,cc=D.champions[ch.id];
    tlEl.appendChild(h('li',{class:on?'on':null,style:'--pc:'+pal(cc.region)[0]},[
      h('a',{href:'#s/'+ctx.id+'/'+k,'aria-current':on?'step':null,'aria-label':t(ch.chapter_ar,ch.chapter_en)+' — '+cn(cc)},[
        h('span',{class:'av'},[h('img',{src:portrait(ch.id),alt:'',width:72,height:72,loading:'lazy',decoding:'async'})]),
        h('span',{class:'tl-l'},[h('i',{text:(k<10?'0':'')+k}),' • ',cn(cc)])])]));
  });

  // reader card
  $('rd-chap').textContent=s?t(chap.chapter_ar,chap.chapter_en):(lang==='ar'?'الحكاية':'The Story');
  var who=clear($('rd-who'));
  who.appendChild(h('span',{class:'ring sm'},[h('img',{src:portrait(cid),alt:'',width:44,height:44,decoding:'async'})]));
  who.appendChild(h('span',null,[h('b',{text:cn(c)}),(tl(c.title_ar,c.title_en)?' — '+tl(c.title_ar,c.title_en):'')]));
  var en=lang==='en',st=clear($('rd-story'));
  st.dir=en?'ltr':'rtl';st.lang=en?'en':'ar';
  paras(en?c.lore_en:c.story_ar).forEach(function(p){st.appendChild(h('p',{text:p}))});
  var q1=tl(c.quote_ar,c.quote_en);
  $('rd-quote').hidden=!q1;
  $('rd-q1').textContent=q1?'«'+q1+'»':'';$('rd-q1').dir=lang==='ar'?'rtl':'ltr';
  $('rd-q2').textContent='';$('rd-q2').hidden=true;
  $('rd-cite').textContent='— '+cn(c)+(tl(c.title_ar,c.title_en)?(lang==='ar'?'، ':', ')+tl(c.title_ar,c.title_en):'');
  var wy=tl(c.quote_context_ar,c.quote_context_en),why=$('rd-why');
  why.hidden=!(q1&&wy);why.dir=lang==='ar'?'rtl':'ltr';
  $('rd-why-t').textContent=lang==='ar'?'ليه بيقول كده في الجيم؟':'Why they say this in-game';$('rd-why-p').textContent=wy;
  var pv=$('rd-prev'),nx=$('rd-next');
  pv.hidden=!(s&&ctx.n>1);nx.hidden=!(s&&ctx.n<chs.length);
  if(s){pv.href='#s/'+ctx.id+'/'+(ctx.n-1);nx.href='#s/'+ctx.id+'/'+(ctx.n+1);}
  renderBm();
  rdKey='lr-prog-'+cid;rdMax=parseInt(ls(rdKey),10)||0;rdSaga=s?{id:ctx.id,n:ctx.n,total:chs.length,cid:cid}:null;showProg(rdMax);

  // weapon stage
  var w=D.weapons[cid];
  $('rd-stage').hidden=!w;
  if(w)MV.mount($('rd-mv'),w,(lang==='ar'?'سلاح ':'Weapon of ')+cn(c),portrait(cid));else MV.detach();
  if(w&&ctx&&chs)prefetchNb(chs,ctx.n,w);
  $('rd-build').href='/rift-counter/ios/#/champion/'+encodeURIComponent(cid);
  $('rd-build').onclick=function(){lrTrack('lore_build_click',{champion_id:cid})};

  renderMore(c,cid,ctx,chs);
  if(!keep&&!same){
    if(prev==='reader'){var top=$('v-reader').getBoundingClientRect().top+scrollY;scrollTo({top:Math.max(0,top-64),behavior:smooth()});}
    else scrollTo(0,0);
  }
  requestAnimationFrame(onScroll);
}
function renderMore(c,cid,ctx,chs){
  var box=clear($('rd-more')),items=[],seen={};seen[cid]=1;
  if(ctx)for(var k=ctx.n+1;k<=chs.length&&items.length<3;k++){var ch=chs[k-1];seen[ch.id]=1;
    items.push({id:ch.id,href:'#s/'+ctx.id+'/'+k,title:cn(D.champions[ch.id])+(lang==='ar'?': ':': ')+t(ch.chapter_ar,ch.chapter_en).replace(/^[^:]*:\s*/,''),
      desc:t(ch.hook_ar,ch.hook_en),tag:t(ch.chapter_ar,ch.chapter_en).split(':')[0]});}
  (c.related||[]).forEach(function(x){
    if(items.length>=3||!x||!D.champions[x.id]||seen[x.id])return;seen[x.id]=1;
    var rc=D.champions[x.id],lab=REL[x.rel]||[x.rel,x.rel];
    items.push({id:x.id,href:'#c/'+x.id,title:cn(rc)+(tl(rc.title_ar,rc.title_en)?': '+tl(rc.title_ar,rc.title_en):''),
      desc:tl(x.why_ar,x.why_en),tag:t(lab[0],lab[1]),rtl:true});
  });
  box.closest('.more').hidden=!items.length;
  items.forEach(function(it){
    box.appendChild(h('a',{class:'more-card',href:it.href,style:'--pc:'+pal(D.champions[it.id].region)[0]},[
      h('span',{class:'ring'},[h('img',{src:portrait(it.id),alt:'',width:64,height:64,loading:'lazy',decoding:'async'})]),
      h('span',{class:'mc-t'},[h('em',{text:it.tag}),h('b',{text:it.title}),it.desc?h('span',{class:'mc-d',text:it.desc}):null])]));
  });
}
$('rd-next').addEventListener('click',function(){if(rdSaga)markRead(rdSaga.id,rdSaga.cid)});
// bookmarks
function renderBm(){
  var on=lsj('lr-bm',[]).indexOf(rdId)>-1,b=$('rd-bm');
  b.setAttribute('aria-pressed',String(on));b.setAttribute('aria-label',on?(lang==='ar'?'إزالة من المحفوظات':'Remove bookmark'):(lang==='ar'?'حفظ':'Bookmark'));
}
$('rd-bm').addEventListener('click',function(){
  var bm=lsj('lr-bm',[]),i=bm.indexOf(rdId);
  if(i>-1)bm.splice(i,1);else bm.unshift(rdId);
  ls('lr-bm',JSON.stringify(bm));renderBm();renderBookmarks();
});
// font size
var fsI=parseInt(ls('lr-fs'),10);if(!(fsI>=0&&fsI<FS.length))fsI=1;
function applyFs(){html.style.setProperty('--story-fs',FS[fsI]+'px');ls('lr-fs',String(fsI));$('fs-up').disabled=fsI>=FS.length-1;$('fs-dn').disabled=fsI<=0}
$('fs-up').addEventListener('click',function(){if(fsI<FS.length-1){fsI++;applyFs()}});
$('fs-dn').addEventListener('click',function(){if(fsI>0){fsI--;applyFs()}});
applyFs();
// progress
function rdCardBtn(){return $('rd-mkcard')}
function cardHref(){var pickC=ls('lr-card-champ'),inSaga=chapters(rdSaga.id).some(function(c){return c.id===pickC});
  return '#card/'+(inSaga?pickC:rdSaga.cid)+'/'+rdSaga.id}
rdCardBtn().addEventListener('click',function(){if(rdSaga)this.href=cardHref()});
function showProg(p){
  $('readbar').firstElementChild.style.width=p+'%';
  var pr=$('rd-prog');pr.hidden=!rdSaga;if(!rdSaga){$('rd-done').hidden=true;return;}
  if(p>=98)markRead(rdSaga.id,rdSaga.cid);
  var done=readSet(rdSaga.id).length;if(done>rdSaga.total)done=rdSaga.total;
  var fin=rdSaga.n===rdSaga.total&&sagaDone(rdSaga.id);$('rd-done').hidden=!fin;
  if(fin)rdCardBtn().href=cardHref();
  $('rd-bar').style.width=Math.round(done/rdSaga.total*100)+'%';
  $('rd-pct').textContent=lang==='ar'?'الفصل '+num(rdSaga.n)+' من '+num(rdSaga.total):'Chapter '+rdSaga.n+' of '+rdSaga.total;
}
var scrollRaf=0;
function onScroll(){
  scrollRaf=0;if(view!=='reader'||!rdKey)return;
  var r=$('rd-story').getBoundingClientRect();if(!r.height)return;
  var p=Math.round(Math.max(0,Math.min(1,(innerHeight*.9-r.top)/r.height))*100);
  if(p>rdMax){rdMax=p;ls(rdKey,String(p));}
  showProg(rdMax);
}
addEventListener('scroll',function(){if(!scrollRaf)scrollRaf=requestAnimationFrame(onScroll)},{passive:true});

// inspect: fullscreen stage, overlay fallback (iOS)
var stage=$('rd-stage');
function fsEl(){return document.fullscreenElement||document.webkitFullscreenElement}
function openFake(){stage.classList.add('fs-fake');document.body.classList.add('noscroll');$('fs-x').hidden=false;$('fs-x').focus()}
function closeFake(){if(!stage.classList.contains('fs-fake'))return;stage.classList.remove('fs-fake');document.body.classList.remove('noscroll');$('fs-x').hidden=true;$('rd-inspect').focus({preventScroll:true})}
$('rd-inspect').addEventListener('click',function(){
  var rq=stage.requestFullscreen||stage.webkitRequestFullscreen,ok=document.fullscreenEnabled||document.webkitFullscreenEnabled;
  if(rq&&ok){try{var p=rq.call(stage);if(p&&p.catch)p.catch(openFake)}catch(e){openFake()}}else openFake();
});
function onFs(){var on=fsEl()===stage;stage.classList.toggle('is-fs',on);$('fs-x').hidden=!on&&!stage.classList.contains('fs-fake')}
document.addEventListener('fullscreenchange',onFs);document.addEventListener('webkitfullscreenchange',onFs);
$('fs-x').addEventListener('click',function(){
  if(fsEl()){(document.exitFullscreen||document.webkitExitFullscreen).call(document)}else closeFake();
});
document.addEventListener('keydown',function(e){
  if(e.key!=='Escape')return;
  if(stage.classList.contains('fs-fake')){closeFake();return;}
  if(nav.classList.contains('open')){closeMenu();$('menu').focus();return;}
  if(armed){armed=null;hideTip();}
});

/* ================= router ================= */
function route(keep){
  keep=keep===true;
  var hs=decodeURIComponent(location.hash.replace(/^#/,'')),m;
  closeMenu();
  if((m=/^(?:c|champion)\/([a-z0-9-]+)$/.exec(hs))&&D.champions[m[1]])return showReader(null,0,m[1],keep);
  if((m=/^s\/([a-z0-9-]+)\/(\d+)$/.exec(hs))&&D.sagas[m[1]]){var n=+m[2];if(n>=1&&n<=chapters(m[1]).length)return showReader(m[1],n,null,keep);}
  if((m=/^r\/([a-z0-9-]+)$/.exec(hs))&&D.regions[m[1]])return showRegion(m[1],keep);
  if((m=/^card(?:\/([a-z0-9-]+)(?:\/([a-z0-9-]+))?)?$/.exec(hs))&&window.LoreCard){var pc=setView('card');setActiveNav('card');
    LoreCard.show(m[1]&&D.champions[m[1]]?m[1]:null,m[2]&&sagaDone(m[2])?m[2]:null);if(!keep&&pc!=='card')scrollTo(0,0);return;}
  if(hs==='vault'&&window.LoreVault){var pv=setView('vault');setActiveNav('vault');LoreVault.show();if(!keep&&pv!=='vault')scrollTo(0,0);return;}
  if(keep&&view==='home')return;
  showHome(hs);
}
addEventListener('hashchange',function(){route()});

/* ================= boot ================= */
function getJSON(u){return fetch(u,{cache:'no-cache'}).then(function(r){if(!r.ok)throw new Error(u+' '+r.status);return r.json()})}
if(ls('rc-lang')==='en')setLang('en',true);
setMapView(matchMedia('(max-width:700px)').matches?'cards':'map');
Promise.all([
  getJSON('data/lore.json?v=20261213d'),
  getJSON('data/sagas.json?v=20261213d').catch(function(){return {}}),
  getJSON('models/manifest.json?v=20261213d').catch(function(){return {}}),
  new Promise(function(res){if(document.readyState==='complete')res();else document.addEventListener('DOMContentLoaded',res,{once:true})})
]).then(function(r){
  var d=r[0];D.regions=d.regions||{};D.champions=d.champions||{};D.sagas=r[1]||{};
  D.sagaIds=Object.keys(D.sagas).filter(function(k){return D.sagas[k]&&Array.isArray(D.sagas[k].chapters)});
  var mf=r[2]||{};
  Object.keys(mf.weapons||{}).forEach(function(k){if(mf.weapons[k]&&mf.weapons[k].path)D.weapons[k]=mf.weapons[k].path});
  Object.keys(mf.regions||{}).forEach(function(k){if(mf.regions[k]&&mf.regions[k].path)D.medals[k]=mf.regions[k].path});
  D.ranks=mf.ranks||{};
  ids=Object.keys(D.champions).sort(function(a,b){return String(D.champions[a].name_en||a).localeCompare(String(D.champions[b].name_en||b))});
  index=ids.map(function(id){var c=D.champions[id];return {id:id,k:'|'+norm(c.name_ar)+'|'+norm(c.name_en)+'|'+norm(id)}});
  buildMap();renderHome();route();
}).catch(function(e){console.error(e);$('grid').appendChild(h('p',{class:'empty',text:lang==='ar'?'تعذّر التحميل':'Could not load'}))});

window.Lore={D:D,pal:pal,SIG:SIG,reg:reg,portrait:portrait,h:h,ls:ls,lsj:lsj,clear:clear,norm:norm,num:num,MV:MV,toast:toast,ORDER:ORDER,
  chapters:chapters,sagaDone:sagaDone,current:function(){return rdId},lang:function(){return lang},ids:function(){return ids},
  t:t,tl:tl,cn:cn,rn:rn};
})();
