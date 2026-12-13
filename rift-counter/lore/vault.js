/* rank vault: #vault — WebP grid, one shared <model-viewer> in an overlay */
(function(){
'use strict';
var L=window.Lore;if(!L)return;
var $=function(id){return document.getElementById(id)},h=L.h,D=L.D;
var GROUPS=[
  ['الرتب الرسمية','Official Ranks',[['rank_iron','حديد','Iron'],['rank_bronze','برونز','Bronze'],['rank_silver','فضة','Silver'],['rank_gold','ذهب','Gold'],
    ['rank_platinum','بلاتين','Platinum'],['rank_emerald','زمرد','Emerald'],['rank_diamond','ماس','Diamond'],['rank_master','ماستر','Master'],
    ['rank_grandmaster','جراند ماستر','Grandmaster'],['rank_challenger','تشالنجر','Challenger'],['rank_sovereign','سوفرين','Sovereign']]],
  ['الرتب الأسطورية','Legendary',[['leg_warrior','محارب','Warrior'],['leg_commander','قائد','Commander'],['leg_guardian','حارس','Guardian'],
    ['leg_vanquisher','قاهر','Vanquisher'],['leg_immortal','خالد','Immortal'],['leg_legend','أسطورة','Legend']]],
  ['جوائز الريفت','Rift Trophies',[['trophy_baron','البارون ناشور','Baron Nashor'],['trophy_elder_dragon','تنين الإلدر','Elder Dragon'],['trophy_rift_herald','رسول الريفت','Rift Herald']]]
];
var ITEMS=[];GROUPS.forEach(function(g){g[2].forEach(function(it){ITEMS.push(it)})});
var idx=-1,opener=null,swapT=0,ov=$('vt-ov');
document.body.appendChild(ov);

function ar(){return L.lang()==='ar'}
function nm(it){return L.tl(it[1],it[2])}
function info(k){return (D.ranks&&D.ranks[k])||{}}
function glb(k){return info(k).path||('models/ranks/'+k+'.glb')}
function icon(k){return info(k).icon||('assets/ranks/'+k+'.webp')}

function render(){
  var box=$('vt-groups');
  Array.prototype.slice.call(box.querySelectorAll('.vt-g')).forEach(function(e){e.remove()});
  GROUPS.forEach(function(g){
    var grid=h('div',{class:'vt-grid'});
    g[2].forEach(function(it){
      var i=ITEMS.indexOf(it);
      grid.appendChild(h('button',{type:'button',class:'vt-it','data-i':i,onclick:function(){open(i,this)}},
        [h('span',{class:'vt-im'},[h('img',{src:icon(it[0]),alt:'',width:120,height:120,loading:'lazy',decoding:'async'})]),h('b',{text:nm(it)})]));
    });
    box.appendChild(h('section',{class:'vt-g'},[h('h2',{class:'mini-h',text:L.tl(g[0],g[1])+' · '+L.num(g[2].length)}),grid]));
  });
}
function label(){
  var it=ITEMS[idx];$('vt-name').textContent=nm(it);
  $('vt-n').textContent=L.num(idx+1)+' / '+L.num(ITEMS.length);
  $('vt-x').setAttribute('aria-label',ar()?'إغلاق':'Close');
  $('vt-prev').setAttribute('aria-label',ar()?'السابق':'Previous');
  $('vt-next').setAttribute('aria-label',ar()?'التالي':'Next');
}
function mount(){
  var it=ITEMS[idx],box=$('vt-mv');
  if(window.lrTrack)lrTrack('lore_rank_vault_open',{rank_id:it[0]});
  box.classList.add('swap');clearTimeout(swapT);
  setTimeout(function(){
    if(ov.hidden)return;
    L.MV.mount(box,glb(it[0]),nm(it),icon(it[0]));
    if(L.MV.state===3){box.classList.remove('swap');return;}
    var el=L.MV.el;if(el){var done=function(){box.classList.remove('swap');el.removeEventListener('load',done)};el.addEventListener('load',done);}
    swapT=setTimeout(function(){box.classList.remove('swap')},2500);
  },160);
  label();
}
function open(i,btn){
  idx=i;opener=btn||null;
  ov.hidden=false;document.body.classList.add('noscroll');
  mount();$('vt-x').focus({preventScroll:true});
}
function step(d){if(ov.hidden)return;idx=(idx+d+ITEMS.length)%ITEMS.length;mount()}
function close(silent){
  if(ov.hidden)return;
  ov.hidden=true;document.body.classList.remove('noscroll');clearTimeout(swapT);
  L.MV.detach();$('vt-mv').classList.remove('swap');
  if(!silent&&opener&&document.contains(opener))opener.focus({preventScroll:true});
}
$('vt-x').addEventListener('click',function(){close()});
$('vt-prev').addEventListener('click',function(){step(-1)});
$('vt-next').addEventListener('click',function(){step(1)});
document.addEventListener('keydown',function(e){
  if(ov.hidden)return;
  if(e.key==='Escape'){e.preventDefault();close();return;}
  if(e.key==='ArrowRight'||e.key==='ArrowLeft'){e.preventDefault();var d=e.key==='ArrowRight'?1:-1;step(ar()?-d:d);return;}
  if(e.key==='Tab'){
    var f=[$('vt-x'),$('vt-prev'),$('vt-next')],a=document.activeElement,k=f.indexOf(a);
    if(k<0){e.preventDefault();f[0].focus();}
    else if(e.shiftKey&&k===0){e.preventDefault();f[f.length-1].focus();}
    else if(!e.shiftKey&&k===f.length-1){e.preventDefault();f[0].focus();}
  }
});
// swipe outside the 3D view (the viewer itself uses horizontal drags to rotate)
var sw=null;
ov.addEventListener('touchstart',function(e){if(e.touches.length!==1||e.target.closest('model-viewer')){sw=null;return;}var p=e.touches[0];sw={x:p.clientX,y:p.clientY}},{passive:true});
ov.addEventListener('touchend',function(e){
  if(!sw)return;var p=e.changedTouches[0],dx=p.clientX-sw.x,dy=p.clientY-sw.y;sw=null;
  if(Math.abs(dx)>50&&Math.abs(dx)>Math.abs(dy)*1.5){var d=dx<0?1:-1;step(ar()?-d:d);}
},{passive:true});

function show(){render();if(!ov.hidden)label()}
window.LoreVault={show:show,close:close};
})();
