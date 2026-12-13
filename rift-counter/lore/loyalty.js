/* loyalty card: #card · #card/<champion> · #card/<champion>/<saga> */
(function(){
'use strict';
var L=window.Lore;if(!L)return;
var $=function(id){return document.getElementById(id)},h=L.h,D=L.D,pal=L.pal,reg=L.reg,SIG=L.SIG;
var W=1080,H=1350,ART_H=960,ART_DY=80,BG='#070B12';
var RANKS=[
  ['rank_iron','حديد','Iron'],['rank_bronze','برونز','Bronze'],['rank_silver','فضة','Silver'],['rank_gold','ذهب','Gold'],
  ['rank_platinum','بلاتين','Platinum'],['rank_emerald','زمرد','Emerald'],['rank_diamond','ماس','Diamond'],['rank_master','ماستر','Master'],
  ['rank_grandmaster','جراند ماستر','Grandmaster'],['rank_challenger','تشالنجر','Challenger'],['rank_sovereign','سوفرين','Sovereign'],
  ['leg_warrior','محارب','Warrior'],['leg_commander','قائد','Commander'],['leg_guardian','حارس','Guardian'],
  ['leg_vanquisher','قاهر','Vanquisher'],['leg_immortal','خالد','Immortal'],['leg_legend','أسطورة','Legend']];
var LANES=[['baron','البارون','Baron'],['jungle','الغابة','Jungle'],['mid','الوسط','Mid'],['dragon','التنين','Dragon'],['support','الدعم','Support']];
var RID=/^[^#\u0000-\u001f<>]{3,16}#[A-Za-z0-9]{2,5}$/;

var saved=L.lsj('lr-card',{})||{};
var S={kf:null,champ:L.ls('lr-card-champ')||null,region:null,rank:saved.rank||null,lane:saved.lane||null,rid:typeof saved.rid==='string'?saved.rid:'',quote:saved.quote!==false,saga:null};
var built=false,uiLang=null,imgCache={},hiCache={},drawT=0,drawSeq=0;

function lang(){return L.lang()}
function tl(a,e){return L.tl(a,e)}
function rankIcon(k){var r=D.ranks&&D.ranks[k];return (r&&r.icon)||('assets/ranks/'+k+'.webp')}
function ridOk(v){v=String(v||'').trim();return !!v&&v.length<=22&&RID.test(v)}
function persist(){
  L.ls('lr-card',JSON.stringify({rank:S.rank,lane:S.lane,rid:S.rid,quote:S.quote}));
  if(S.champ)L.ls('lr-card-champ',S.champ);
}
function shareUrl(){return location.origin+location.pathname+'#card/'+S.champ+(S.saga?'/'+S.saga:'')}
function syncHash(){try{history.replaceState(null,'','#card/'+S.champ+(S.saga?'/'+S.saga:''))}catch(e){}}
function champName(c){return tl(c.name_ar,c.name_en)||L.cn(c)}

/* ---------- images ---------- */
function loadImg(src){
  if(!src)return Promise.resolve(null);
  if(imgCache[src])return imgCache[src];
  return imgCache[src]=new Promise(function(res){var i=new Image();i.decoding='async';i.onload=function(){res(i)};i.onerror=function(){res(null)};i.src=src});
}
function tainted(img){
  try{var c=document.createElement('canvas');c.width=c.height=2;var x=c.getContext('2d');x.drawImage(img,0,0,2,2);x.getImageData(0,0,1,1);return false}catch(e){return true}
}
function canvasOk(cv){try{cv.getContext('2d').getImageData(0,0,1,1);return true}catch(e){return false}}
function hiUrls(c){
  var u;try{u=new URL(c.splash||'')}catch(e){return []}
  if(u.protocol!=='https:'||u.hostname!=='ddragon.leagueoflegends.com')return [];
  var s=u.href,out=[];
  if(s.indexOf('/img/champion/splash/')>=0)out.push(s.replace('/img/champion/splash/','/img/champion/centered/'));
  out.push(s);return out;
}
function loadHi(id){
  if(hiCache[id])return hiCache[id];
  var urls=hiUrls(D.champions[id]);
  return hiCache[id]=new Promise(function(res){
    if(!urls.length)return res(null);
    var done=false,cur=null,tm=setTimeout(function(){finish(null)},6000);
    function finish(v){if(done)return;done=true;clearTimeout(tm);if(cur&&!v)cur.src='';res(v)}
    function next(k){
      if(done)return;if(k>=urls.length)return finish(null);
      var i=cur=new Image();i.crossOrigin='anonymous';i.decoding='async';
      i.onload=function(){if(done)return;if(tainted(i))next(k+1);else finish(i)};
      i.onerror=function(){next(k+1)};
      i.src=urls[k];
    }
    next(0);
  });
}
function fontsReady(){
  var f=document.fonts;if(!f||!f.load)return Promise.resolve();
  var all=Promise.all([f.load('700 80px Amiri','أبت Ab'),f.load('400 48px Amiri','أبت Ab'),f.load('700 40px Cairo','أبت Ab#1')]).catch(function(){});
  return Promise.race([all,new Promise(function(r){setTimeout(r,3000)})]);
}
function localSet(){
  var c=D.champions[S.champ],rg=S.region||c.region;
  return Promise.all([loadImg(L.portrait(S.champ)),loadImg('assets/panoramas/'+rg+'.webp'),loadImg('assets/emblems/'+rg+'.webp'),loadImg('assets/pins/'+rg+'.webp'),
    S.rank?loadImg(rankIcon(S.rank)):null,S.lane?loadImg('assets/lanes/'+S.lane+'.webp'):null])
    .then(function(a){return {port:a[0],pano:a[1],emb:a[2],pin:a[3],rank:a[4],lane:a[5],hi:null}});
}

/* ---------- drawing helpers ---------- */
function octo(x,X,Y,w,hh,c){x.beginPath();x.moveTo(X+c,Y);x.lineTo(X+w-c,Y);x.lineTo(X+w,Y+c);x.lineTo(X+w,Y+hh-c);x.lineTo(X+w-c,Y+hh);x.lineTo(X+c,Y+hh);x.lineTo(X,Y+hh-c);x.lineTo(X,Y+c);x.closePath()}
function dia(x,cx,cy,r){x.beginPath();x.moveTo(cx,cy-r);x.lineTo(cx+r,cy);x.lineTo(cx,cy+r);x.lineTo(cx-r,cy);x.closePath()}
function poly(x,pts){x.beginPath();x.moveTo(pts[0][0],pts[0][1]);for(var i=1;i<pts.length;i++)x.lineTo(pts[i][0],pts[i][1])}
function gold(x,x0,y0,x1,y1){var g=x.createLinearGradient(x0,y0,x1,y1);g.addColorStop(0,'#8a6a2a');g.addColorStop(.5,'#f0d28a');g.addColorStop(1,'#c89b3c');return g}
function wrap(x,text,maxW){
  var words=String(text).split(/\s+/).filter(Boolean),lines=[],line='';
  words.forEach(function(w){var tt=line?line+' '+w:w;if(x.measureText(tt).width>maxW&&line){lines.push(line);line=w}else line=tt});
  if(line)lines.push(line);return lines;
}
function fit(x,text,font,size,maxW){var s=size;x.font=font.replace('#',s);while(x.measureText(text).width>maxW&&s>14){s-=2;x.font=font.replace('#',s)}return s}
function dims(img){return [img.naturalWidth||img.width||0,img.naturalHeight||img.height||0]}
function cover(x,img,X,Y,w,hh,bias){
  var d=dims(img),iw=d[0],ih=d[1];if(!iw||!ih)return;
  var r=Math.max(w/iw,hh/ih),sw=w/r,sh=hh/r;
  x.drawImage(img,(iw-sw)/2,(ih-sh)*(bias==null?.5:bias),sw,sh,X,Y,w,hh);
}
// like cover(), but the art starts dy px lower; the strip above is the image's top row stretched (no gap)
function coverDown(x,img,w,hh,bias,dy){
  var d=dims(img),iw=d[0],ih=d[1];if(!iw||!ih)return;
  var r=Math.max(w/iw,hh/ih),sw=w/r,sh=hh/r,sx=(iw-sw)/2,sy=(ih-sh)*bias,vis=hh-dy;
  x.drawImage(img,sx,sy,sw,1,0,0,w,dy+2);
  x.drawImage(img,sx,sy,sw,sh*vis/hh,0,dy,w,vis);
}
function contain(x,img,cx,cy,size){
  var d=dims(img);if(!d[0]||!d[1])return;var r=size/Math.max(d[0],d[1]),w=d[0]*r,hh=d[1]*r;
  x.drawImage(img,cx-w/2,cy-hh/2,w,hh);
}
// gold ribbon plate with pointed ends (optional tails)
function ribbon(x,cx,cy,text,font,size,maxW,hh,tails,dir){
  var s=fit(x,text,font,size,maxW),tw=x.measureText(text).width,w=Math.max(tw+hh*2.2,hh*4),a=hh/2,l=cx-w/2,r=cx+w/2;
  x.save();
  if(tails){
    x.fillStyle='#2a1d0a';x.strokeStyle=gold(x,l-40,0,r+40,0);x.lineWidth=2;
    [[-1,l],[1,r]].forEach(function(q){var sd=q[0],e=q[1];
      poly(x,[[e-sd*6,cy-a+8],[e+sd*34,cy-a+8],[e+sd*20,cy+4],[e+sd*34,cy+a+4],[e-sd*6,cy+a+4]]);x.closePath();x.fill();x.stroke();});
  }
  var fg=x.createLinearGradient(0,cy-a,0,cy+a);fg.addColorStop(0,'#3a2a10');fg.addColorStop(.5,'#1c1407');fg.addColorStop(1,'#2e210c');
  poly(x,[[l,cy],[l+a,cy-a],[r-a,cy-a],[r,cy],[r-a,cy+a],[l+a,cy+a]]);x.closePath();
  x.shadowColor='rgba(0,0,0,.6)';x.shadowBlur=14;x.fillStyle=fg;x.fill();x.shadowBlur=0;
  x.strokeStyle=gold(x,l,cy-a,r,cy+a);x.lineWidth=3;x.stroke();
  poly(x,[[l+9,cy],[l+a+4,cy-a+6],[r-a-4,cy-a+6],[r-9,cy],[r-a-4,cy+a-6],[l+a+4,cy+a-6]]);x.closePath();
  x.globalAlpha=.55;x.lineWidth=1.2;x.strokeStyle='#f0d28a';x.stroke();x.globalAlpha=1;
  x.fillStyle='#F8E7B5';x.textAlign='center';x.textBaseline='middle';x.direction=dir;x.font=font.replace('#',s);
  x.fillText(text,cx,cy+2);
  x.restore();
}

/* ---------- card ---------- */
function drawArt(x,im,p){
  x.fillStyle=BG;x.fillRect(0,0,W,H);
  if(im.hi)coverDown(x,im.hi,W,ART_H,.04,ART_DY);
  else{
    if(im.pano){x.save();x.globalAlpha=.7;cover(x,im.pano,0,0,W,ART_H,.5);x.restore();}
    x.save();x.globalAlpha=.35;x.fillStyle=p[2];x.fillRect(0,0,W,ART_H);x.restore();
    if(im.port){
      var s=780,oc=document.createElement('canvas');oc.width=oc.height=s;var o=oc.getContext('2d');
      o.imageSmoothingQuality='high';cover(o,im.port,0,0,s,s,.3);
      o.globalCompositeOperation='destination-in';
      var m=o.createRadialGradient(s/2,s*.45,s*.26,s/2,s*.5,s*.5);m.addColorStop(0,'#000');m.addColorStop(1,'rgba(0,0,0,0)');
      o.fillStyle=m;o.fillRect(0,0,s,s);
      x.drawImage(oc,(W-s)/2,150+ART_DY,s,s);
    }
  }
  var gl=x.createRadialGradient(540,430,40,540,430,640);gl.addColorStop(0,p[1]+'2e');gl.addColorStop(1,'rgba(0,0,0,0)');x.fillStyle=gl;x.fillRect(0,0,W,ART_H);
  var tp=x.createLinearGradient(0,0,0,300);tp.addColorStop(0,'rgba(7,11,18,.78)');tp.addColorStop(1,'rgba(7,11,18,0)');x.fillStyle=tp;x.fillRect(0,0,W,300);
  var sl=x.createLinearGradient(0,0,180,0);sl.addColorStop(0,'rgba(7,11,18,.6)');sl.addColorStop(1,'rgba(7,11,18,0)');x.fillStyle=sl;x.fillRect(0,0,180,ART_H);
  var sr=x.createLinearGradient(W,0,W-180,0);sr.addColorStop(0,'rgba(7,11,18,.6)');sr.addColorStop(1,'rgba(7,11,18,0)');x.fillStyle=sr;x.fillRect(W-180,0,180,ART_H);
  var bf=x.createLinearGradient(0,540,0,ART_H);bf.addColorStop(0,'rgba(7,11,18,0)');bf.addColorStop(.55,'rgba(7,11,18,.72)');bf.addColorStop(1,BG);
  x.fillStyle=bf;x.fillRect(0,540,W,ART_H-538);
  // lower field: soft region glow + faint hex weave
  var lg=x.createRadialGradient(540,1010,20,540,1010,560);lg.addColorStop(0,p[0]+'26');lg.addColorStop(1,'rgba(0,0,0,0)');x.fillStyle=lg;x.fillRect(0,760,W,H-760);
  x.save();x.globalAlpha=.05;x.strokeStyle='#C89B3C';x.lineWidth=1.4;
  for(var yy=880;yy<H;yy+=52)for(var xx=(yy/52%2)*30;xx<W;xx+=60){x.beginPath();for(var k=0;k<6;k++){var an=Math.PI/3*k+Math.PI/6;x.lineTo(xx+18*Math.cos(an),yy+18*Math.sin(an))}x.closePath();x.stroke()}
  x.restore();
}
function drawFrame(x){
  var g=x.createLinearGradient(0,0,W,H);
  g.addColorStop(0,'#c89b3c');g.addColorStop(.22,'#f0d28a');g.addColorStop(.5,'#8a6a2a');g.addColorStop(.78,'#f0d28a');g.addColorStop(1,'#c89b3c');
  x.save();x.lineJoin='miter';
  x.shadowColor='rgba(0,0,0,.7)';x.shadowBlur=12;x.strokeStyle=g;x.lineWidth=7;octo(x,24,24,W-48,H-48,44);x.stroke();x.shadowBlur=0;
  x.lineWidth=2.5;octo(x,46,46,W-92,H-92,30);x.stroke();
  [[1,1,0,0],[-1,1,W,0],[1,-1,0,H],[-1,-1,W,H]].forEach(function(q){
    x.save();x.translate(q[2],q[3]);x.scale(q[0],q[1]);x.strokeStyle=g;x.fillStyle='#e6c47a';
    x.lineWidth=3.5;poly(x,[[64,196],[64,98],[98,64],[196,64]]);x.stroke();
    x.lineWidth=1.6;poly(x,[[78,150],[78,106],[106,78],[150,78]]);x.stroke();
    x.lineWidth=3.5;poly(x,[[64,214],[64,236]]);x.stroke();poly(x,[[214,64],[236,64]]);x.stroke();
    dia(x,64,205,4);x.fill();dia(x,205,64,4);x.fill();
    dia(x,92,92,8);x.fill();
    x.fillStyle='rgba(240,210,138,.9)';poly(x,[[24,68],[46,76],[46,60]]);x.closePath();x.fill();poly(x,[[68,24],[76,46],[60,46]]);x.closePath();x.fill();
    x.restore();
  });
  [35,W-35].forEach(function(sx){
    x.save();x.translate(sx,H/2);x.strokeStyle=g;x.lineWidth=2.5;
    poly(x,[[0,-30],[0,-86]]);x.stroke();poly(x,[[0,30],[0,86]]);x.stroke();
    dia(x,0,0,26);x.fillStyle='#0b111b';x.fill();x.stroke();
    dia(x,0,0,17);x.lineWidth=1.2;x.stroke();
    x.shadowColor='#0BC4E2';x.shadowBlur=18;dia(x,0,0,9);x.fillStyle='#4fe3f7';x.fill();
    x.restore();
  });
  x.restore();
}
function drawCrest(x,im,p,rg,dir,ar){
  var cx=540,cy=80,R=66,g=gold(x,cx-R,cy-R,cx+R,cy+R);
  x.save();
  x.save();x.translate(0,-20);
  [-1,1].forEach(function(s){
    var wg=x.createLinearGradient(cx,0,cx+s*210,0);wg.addColorStop(0,'#3a2a10');wg.addColorStop(1,'#120d05');
    poly(x,[[cx+s*48,54],[cx+s*212,30],[cx+s*172,62],[cx+s*120,74],[cx+s*58,124]]);x.closePath();
    x.fillStyle=wg;x.fill();x.strokeStyle=gold(x,cx,0,cx+s*210,0);x.lineWidth=2.5;x.stroke();
    x.lineWidth=1.2;x.globalAlpha=.6;poly(x,[[cx+s*70,70],[cx+s*170,48]]);x.stroke();x.globalAlpha=1;
  });
  x.restore();
  x.shadowColor=p[1];x.shadowBlur=46;x.beginPath();x.arc(cx,cy,R+14,0,Math.PI*2);x.fillStyle='#0a0f18';x.fill();x.shadowBlur=0;
  var dg=x.createRadialGradient(cx,cy-10,6,cx,cy,R);dg.addColorStop(0,p[2]);dg.addColorStop(1,'#04070c');
  x.beginPath();x.arc(cx,cy,R,0,Math.PI*2);x.fillStyle=dg;x.fill();
  var em=im.pin||im.emb,rnd=!!im.pin;
  if(em){x.save();x.beginPath();x.arc(cx,cy,R-4,0,Math.PI*2);x.clip();x.shadowColor=p[1];x.shadowBlur=22;contain(x,em,cx,cy,rnd?(R-2)*2:R*1.5);x.restore();}
  else{x.save();x.translate(cx-38,cy-38);x.scale(.76,.76);x.strokeStyle=p[0];x.lineWidth=7;x.lineCap='round';x.lineJoin='round';x.shadowColor=p[1];x.shadowBlur=16;x.stroke(new Path2D(SIG[rg]||SIG.runeterra));x.restore();}
  x.strokeStyle=g;x.lineWidth=6;x.beginPath();x.arc(cx,cy,R+3,0,Math.PI*2);x.stroke();
  x.lineWidth=1.6;x.globalAlpha=.85;x.beginPath();x.arc(cx,cy,R+14,0,Math.PI*2);x.stroke();x.globalAlpha=1;
  x.shadowColor='#0BC4E2';x.shadowBlur=16;dia(x,cx,12,9);x.fillStyle='#4fe3f7';x.fill();x.shadowBlur=0;x.strokeStyle=g;x.lineWidth=2;x.stroke();
  x.restore();
  var r=reg(rg),rn=tl(r.name_ar,r.name_en);
  if(rn)ribbon(x,cx,cy+R+44,ar?rn:String(rn).toUpperCase(),ar?'700 #px Amiri':'700 #px Cairo',ar?34:24,520,50,false,dir);
}
function draw(cv,im){
  var x=cv.getContext('2d'),c=D.champions[S.champ],rg=S.region||c.region,p=pal(rg),ar=lang()==='ar',dir=ar?'rtl':'ltr';
  x.setTransform(1,0,0,1,0,0);x.clearRect(0,0,W,H);x.imageSmoothingEnabled=true;x.imageSmoothingQuality='high';
  x.shadowBlur=0;x.shadowOffsetY=0;x.globalAlpha=1;x.globalCompositeOperation='source-over';
  drawArt(x,im,p);

  var saga=S.saga&&D.sagas[S.saga]?D.sagas[S.saga]:null;
  var q=S.quote?tl(c.quote_ar,c.quote_en):'',ti=tl(c.title_ar,c.title_en),nm=champName(c);
  var off=(q?0:44)+(ti?0:30),ny=890+off,BY=1130,BB=H-62;

  // name
  x.textAlign='center';x.textBaseline='alphabetic';x.direction=dir;
  var ns=fit(x,nm,'700 #px Amiri',ar?165:150,880);
  var ng=x.createLinearGradient(0,ny-ns*.8,0,ny+ns*.08);ng.addColorStop(0,'#fff3cf');ng.addColorStop(.35,'#f0d28a');ng.addColorStop(.72,'#c89b3c');ng.addColorStop(1,'#8a6a2a');
  x.save();x.shadowColor='rgba(0,0,0,.85)';x.shadowBlur=26;x.shadowOffsetY=6;x.fillStyle=ng;x.fillText(nm,540,ny);x.restore();
  x.save();x.lineWidth=1.4;x.strokeStyle='rgba(255,236,190,.35)';x.strokeText(nm,540,ny);x.restore();
  var y=ny,nd=x.measureText(nm).actualBoundingBoxDescent;if(!(nd>0))nd=ns*.3;nd=Math.min(nd,ns*.5);
  if(ti){fit(x,ti,'400 #px Amiri',48,880);x.save();x.shadowColor='rgba(0,0,0,.7)';x.shadowBlur=12;x.fillStyle='#F0E6D2';y=ny+nd+70;x.fillText(ti,540,y);x.restore();}
  // divider
  y+=28;x.save();var dg=x.createLinearGradient(400,0,680,0);dg.addColorStop(0,'rgba(200,155,60,0)');dg.addColorStop(.5,'#f0d28a');dg.addColorStop(1,'rgba(200,155,60,0)');
  x.strokeStyle=dg;x.lineWidth=1.5;x.beginPath();x.moveTo(390,y);x.lineTo(690,y);x.stroke();x.fillStyle='#f0d28a';dia(x,540,y,6);x.fill();x.restore();
  // quote
  if(q){
    x.font='400 34px Amiri';x.fillStyle='#E4D8BE';x.direction=dir;
    var max=Math.max(1,Math.min(saga?2:3,Math.floor((BY-20-(y+6))/38))),ls=wrap(x,ar?'«'+q+'»':'“'+q+'”',840);
    if(ls.length>max){ls=ls.slice(0,max);ls[max-1]=ls[max-1].replace(/\s*\S*$/,'')+(ar?'…»':'…”');}
    y+=6;ls.forEach(function(l){x.fillText(l,540,y+=38)});
  }

  // bottom bar
  x.save();
  var bg=x.createLinearGradient(0,BY,0,BB);bg.addColorStop(0,'rgba(12,19,31,.88)');bg.addColorStop(1,'rgba(5,9,16,.95)');x.fillStyle=bg;x.fillRect(48,BY,W-96,BB-BY);
  x.strokeStyle=gold(x,60,0,W-60,0);x.lineWidth=2.2;x.beginPath();x.moveTo(48,BY);x.lineTo(W-48,BY);x.stroke();
  x.globalAlpha=.6;x.lineWidth=1.2;x.beginPath();x.moveTo(70,BB);x.lineTo(W-70,BB);x.stroke();x.globalAlpha=1;
  var my=(BY+BB)/2+4,vg=x.createLinearGradient(0,BY+20,0,BB-20);vg.addColorStop(0,'rgba(200,155,60,0)');vg.addColorStop(.5,'#c89b3c');vg.addColorStop(1,'rgba(200,155,60,0)');
  x.strokeStyle=vg;x.lineWidth=1.6;[340,W-340].forEach(function(dx){x.beginPath();x.moveTo(dx,BY+18);x.lineTo(dx,BB-18);x.stroke()});
  if(!saga){x.fillStyle='#f0d28a';dia(x,540,BY,7);x.fill();}
  var rx=ar?W-194:194,lx=ar?194:W-194;
  if(im.rank){x.save();x.shadowColor='rgba(0,0,0,.65)';x.shadowBlur=16;contain(x,im.rank,rx,my,150);x.restore();}
  if(im.lane){x.save();x.shadowColor='rgba(240,210,138,.35)';x.shadowBlur=14;contain(x,im.lane,lx,my,134);x.restore();}
  if(ridOk(S.rid)){
    var rid=S.rid.trim();x.direction='ltr';x.textBaseline='middle';var rs=fit(x,rid,'700 #px Cairo',67,380);
    var rg2=x.createLinearGradient(0,my-rs/2,0,my+rs/2);rg2.addColorStop(0,'#f8e2a6');rg2.addColorStop(1,'#c89b3c');
    x.shadowColor='rgba(0,0,0,.7)';x.shadowBlur=10;x.fillStyle=rg2;x.fillText(rid,540,my);x.shadowBlur=0;x.textBaseline='alphabetic';
  }else{
    var pg=x.createLinearGradient(440,0,640,0);pg.addColorStop(0,'rgba(200,155,60,0)');pg.addColorStop(.5,'rgba(240,210,138,.45)');pg.addColorStop(1,'rgba(200,155,60,0)');
    x.strokeStyle=pg;x.lineWidth=2;x.beginPath();x.moveTo(430,my);x.lineTo(650,my);x.stroke();
  }
  x.restore();

  drawFrame(x);
  drawCrest(x,im,p,rg,dir,ar);
  if(saga){
    var st=tl(saga.title_ar,saga.title_en);
    if(st)ribbon(x,540,BY,ar?'أتمّ ملحمة '+st:'Completed: '+st,ar?'700 #px Amiri':'700 #px Cairo',ar?36:27,700,58,true,dir);
  }
  ribbon(x,540,H-35,ar?'أساطير الريفت':'Rift Legends','700 #px Cairo',ar?21:19,300,34,false,dir);
}

/* ---------- render / export ---------- */
function redraw(){
  clearTimeout(drawT);
  drawT=setTimeout(function(){
    if(!S.champ)return;var seq=++drawSeq,id=S.champ;
    Promise.all([fontsReady(),localSet()]).then(function(r){
      if(seq!==drawSeq)return;var im=r[1],cv=$('cd-cv');
      draw(cv,im);
      cv.setAttribute('aria-label',champName(D.champions[id]));
      loadHi(id).then(function(hi){
        if(!hi||seq!==drawSeq)return;im.hi=hi;
        try{draw(cv,im)}catch(e){im.hi=null;draw(cv,im)}
      });
    });
  },60);
}
function blobOf(cv){
  return new Promise(function(res){try{cv.toBlob(function(b){res(b||null)},'image/png')}catch(e){res(null)}});
}
function dataBlob(cv){
  var d=cv.toDataURL('image/png'),bin=atob(d.split(',')[1]),u=new Uint8Array(bin.length);for(var i=0;i<bin.length;i++)u[i]=bin.charCodeAt(i);
  return new Blob([u],{type:'image/png'});
}
function makeBlob(){
  return Promise.all([fontsReady(),localSet(),loadHi(S.champ)]).then(function(r){
    var im=r[1],hi=r[2];
    function render(useHi){
      var cv=document.createElement('canvas');cv.width=W;cv.height=H;im.hi=useHi?hi:null;
      try{draw(cv,im)}catch(e){if(!useHi)throw e;return render(false)}
      if(useHi&&!canvasOk(cv))return render(false);
      return cv;
    }
    var cv=render(!!hi);
    return blobOf(cv).then(function(b){
      if(b)return b;
      if(im.hi)cv=render(false);
      return blobOf(cv).then(function(b2){return b2||dataBlob(cv)});
    });
  });
}

/* ---------- editor ---------- */
function grid(){return $('cd-champs')}
function chBtns(){return [].slice.call(grid().children)}
function visBtns(){return chBtns().filter(function(b){return !b.hidden})}
function buildGrid(){
  var g=L.clear(grid()),f=document.createDocumentFragment();
  L.ids().forEach(function(id){
    var c=D.champions[id];
    f.appendChild(h('button',{type:'button',class:'cd-ch',role:'radio','aria-checked':'false',tabindex:'-1','data-id':id,
      'data-k':'|'+L.norm(c.name_ar)+'|'+L.norm(c.name_en)+'|'+id,onclick:function(){setChamp(id)}},
      [h('img',{src:L.portrait(id),alt:'',width:60,height:60,loading:'lazy',decoding:'async'}),h('span',{text:champName(c)})]));
  });
  g.appendChild(f);
}
function filterGrid(){
  var q=L.norm($('cd-q').value),n=0,all=chBtns();
  if(q)S.kf=null;
  all.forEach(function(b){
    var on=q?b.getAttribute('data-k').indexOf(q)>=0:(!S.kf||D.champions[b.getAttribute('data-id')].region===S.kf);
    b.hidden=!on;if(on)n++});
  markKf();
  $('cd-cnt').textContent='('+L.num(n)+' / '+L.num(all.length)+')';
  rove();
}
function rove(){
  var vis=visBtns(),sel=null;
  chBtns().forEach(function(b){var on=b.getAttribute('data-id')===S.champ;b.setAttribute('aria-checked',String(on));b.tabIndex=-1;if(on&&!b.hidden)sel=b});
  (sel||vis[0]||{}).tabIndex=0;
}
function reveal(b){
  var g=grid();if(!b||b.hidden||!g.clientHeight)return;
  var top=b.offsetTop,bot=top+b.offsetHeight;
  if(top<g.scrollTop||bot>g.scrollTop+g.clientHeight)g.scrollTop=top-(g.clientHeight-b.offsetHeight)/2;
}
function selBtn(){return grid().querySelector('[aria-checked="true"]')}
function toggleBtn(key,src,name,on,fn,cls,size){
  return h('button',{type:'button',class:cls,'aria-pressed':String(on),'data-k':key,title:name,onclick:fn},
    [h('img',{src:src,alt:'',width:size,height:size,loading:'lazy',decoding:'async'}),h('span',{text:name})]);
}
function markKf(){var a=$('cd-reg').firstChild;if(a&&a.classList.contains('cd-all'))a.setAttribute('aria-pressed',String(!S.kf))}
function buildPickers(){
  var pins=L.clear($('cd-reg'));
  pins.appendChild(h('button',{type:'button',class:'cd-all','aria-pressed':String(!S.kf),'data-k':'*',
    onclick:function(){S.kf=null;$('cd-q').value='';filterGrid();reveal(selBtn())}},[tl('الكل','All')+' ('+L.num(L.ids().length)+')']));
  L.ORDER.forEach(function(slug){
    if(!D.regions[slug])return;var nm=L.rn(slug);
    pins.appendChild(h('button',{type:'button',class:'cd-pin','aria-pressed':'false','data-k':slug,title:nm,'aria-label':nm,
      onclick:function(){S.region=slug;S.kf=slug;$('cd-q').value='';filterGrid();mark();redraw();reveal(selBtn())}},[h('img',{src:'assets/pins/'+slug+'.webp',alt:'',width:36,height:36,loading:'lazy',decoding:'async'})]));
  });
  var lb=L.clear($('cd-lane'));
  LANES.forEach(function(l){lb.appendChild(toggleBtn(l[0],'assets/lanes/'+l[0]+'.webp',tl(l[1],l[2]),false,
    function(){S.lane=S.lane===l[0]?null:l[0];persist();mark();redraw()},'cd-ln',28))});
  var ro=L.clear($('cd-rank-o')),rl=L.clear($('cd-rank-l'));
  RANKS.forEach(function(r){(r[0].indexOf('leg_')===0?rl:ro).appendChild(toggleBtn(r[0],rankIcon(r[0]),tl(r[1],r[2]),false,
    function(){S.rank=S.rank===r[0]?null:r[0];persist();mark();redraw()},'cd-ic',52))});
}
function mark(){
  var rg=S.region||(S.champ&&D.champions[S.champ].region);
  [['cd-reg',rg],['cd-lane',S.lane],['cd-rank-o',S.rank],['cd-rank-l',S.rank]].forEach(function(q){
    [].forEach.call($(q[0]).children,function(b){if(b.getAttribute('data-k')==='*')return;b.setAttribute('aria-pressed',String(b.getAttribute('data-k')===q[1]))});
  });
}
function setChamp(id){
  var c=D.champions[id];if(!c)return;
  if(id!==S.champ){S.champ=id;S.region=c.region;if(c.lane)S.lane=c.lane;persist();syncHash();redraw();}
  rove();mark();
}
function share(){
  var u=shareUrl(),ar=lang()==='ar',ok=function(){L.toast(ar?'تم نسخ الرابط':'Link copied')};
  function legacy(){var i=h('input',{value:u,readonly:true,style:'position:fixed;opacity:0;top:0'});document.body.appendChild(i);i.select();
    try{document.execCommand('copy');ok()}catch(e){}i.remove();}
  function copy(){if(navigator.clipboard&&navigator.clipboard.writeText)navigator.clipboard.writeText(u).then(ok,legacy);else legacy();}
  if(navigator.share){
    var c=D.champions[S.champ];
    navigator.share({title:(ar?'أساطير الريفت':'Rift Legends')+' — '+champName(c),url:u}).catch(function(e){if(!e||e.name!=='AbortError')copy()});
  }else copy();
}
function build(){
  built=true;
  var q=$('cd-q'),g=grid();
  q.addEventListener('input',filterGrid);
  q.addEventListener('keydown',function(e){
    if(e.key==='Enter'){e.preventDefault();var b=visBtns()[0];if(b){setChamp(b.getAttribute('data-id'));reveal(b)}}
    else if(e.key==='ArrowDown'){var t=grid().querySelector('.cd-ch[tabindex="0"]');if(t){e.preventDefault();t.focus({preventScroll:true});reveal(t)}}
  });
  g.addEventListener('keydown',function(e){
    var t=e.target.closest&&e.target.closest('.cd-ch');if(!t)return;
    var vis=visBtns(),i=vis.indexOf(t),cols=getComputedStyle(g).gridTemplateColumns.split(' ').filter(Boolean).length||5,
        rtl=document.documentElement.dir==='rtl',j=i;
    switch(e.key){
      case 'ArrowRight':j=i+(rtl?-1:1);break;case 'ArrowLeft':j=i+(rtl?1:-1);break;
      case 'ArrowDown':j=i+cols;break;case 'ArrowUp':j=i-cols;break;
      case 'Home':j=0;break;case 'End':j=vis.length-1;break;default:return;
    }
    e.preventDefault();j=Math.max(0,Math.min(vis.length-1,j));var b=vis[j];if(!b)return;
    setChamp(b.getAttribute('data-id'));b.focus({preventScroll:true});reveal(b);
  });
  $('cd-rid').addEventListener('input',function(){
    var v=this.value.slice(0,22);if(v!==this.value)this.value=v;S.rid=v;
    var bad=!!v.trim()&&!ridOk(v);this.setAttribute('aria-invalid',String(bad));$('cd-rid-err').hidden=!bad;
    persist();redraw();
  });
  $('cd-quote').addEventListener('change',function(){S.quote=this.checked;persist();redraw()});
  $('cd-ed').addEventListener('submit',function(e){e.preventDefault()});
  $('cd-dl').addEventListener('click',function(){
    var btn=this;if(!S.champ||btn.disabled)return;btn.disabled=true;btn.setAttribute('aria-busy','true');
    var trk={champion_id:S.champ};if(S.rank&&/^[a-z_]+$/.test(S.rank))trk.rank_id=S.rank;
    makeBlob().then(function(blob){
      var url=URL.createObjectURL(blob),a=h('a',{href:url,download:'rift-legends-'+S.champ+'.png'});
      document.body.appendChild(a);a.click();a.remove();if(window.lrTrack)lrTrack('lore_card_download',trk);setTimeout(function(){URL.revokeObjectURL(url)},8000);
    }).catch(function(e){console.error(e)}).then(function(){btn.disabled=false;btn.removeAttribute('aria-busy')});
  });
  $('cd-copy').addEventListener('click',share);
}
function show(id,saga){
  if(!built)build();
  var ids=L.ids(),prevC=S.champ;
  if(id)S.champ=id;
  if(!S.champ||!D.champions[S.champ])S.champ=L.current()&&D.champions[L.current()]?L.current():ids[0];
  var c=D.champions[S.champ];
  if(S.champ!==prevC||!S.region||!D.regions[S.region])S.region=c.region;
  if((S.champ!==prevC&&prevC)||!S.lane)S.lane=c.lane||S.lane;
  S.saga=saga||null;
  persist();
  var ar=lang()==='ar';
  if(uiLang!==lang()){uiLang=lang();buildGrid();buildPickers();}
  $('cd-q').placeholder=ar?'ابحث عن بطل…':'Search a champion…';
  $('cd-q').setAttribute('aria-label',ar?'ابحث عن بطل':'Search a champion');
  $('cd-rid').placeholder=ar?'اسمك#1234':'Name#TAG';
  $('cd-rid').value=S.rid;$('cd-quote').checked=S.quote;
  var bad=!!S.rid.trim()&&!ridOk(S.rid);$('cd-rid').setAttribute('aria-invalid',String(bad));$('cd-rid-err').hidden=!bad;
  filterGrid();mark();redraw();
  requestAnimationFrame(function(){reveal(selBtn())});
}
window.LoreCard={show:show};
})();
