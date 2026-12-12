/* one lightweight canvas for per-region ambient effects */
(function(){
'use strict';
var cv=document.getElementById('ambient');if(!cv||!cv.getContext){window.LoreAmbient={start:function(){},stop:function(){}};return;}
var x=cv.getContext('2d'),W=0,H=0,P=[],X=[],kind=null,raf=0,last=0,T=0;
var rm=matchMedia('(prefers-reduced-motion: reduce)');
var FX={freljord:'snow',noxus:'embers',demacia:'rays',ionia:'petals',piltover:'gears',zaun:'chem',shurima:'sand',targon:'stars',
  'shadow-isles':'mist',bilgewater:'spray',ixtal:'fireflies',void:'void','bandle-city':'sparks',runeterra:'motes'};
var N={snow:70,embers:50,rays:30,petals:24,gears:0,chem:28,sand:80,stars:90,mist:0,spray:55,fireflies:30,void:34,sparks:40,motes:50};
var SPARK=['#ffd36e','#ff9ad5','#9be7ff','#c9a6ff','#a6ffcb'];
function R(a,b){return a+Math.random()*(b-a)}
function size(){var d=Math.min(window.devicePixelRatio||1,1.5);W=innerWidth;H=innerHeight;cv.width=W*d|0;cv.height=H*d|0;x.setTransform(d,0,0,d,0,0)}

function spawn(p,init){
  p.a=R(.3,.9);p.ph=R(0,6.28);
  switch(kind){
    case 'snow':p.x=R(0,W);p.y=init?R(0,H):-8;p.vx=R(-.25,.25);p.vy=R(.35,1.1);p.r=R(.8,2.8);break;
    case 'embers':p.x=R(0,W);p.y=init?R(H*.3,H):H+8;p.vx=R(-.3,.3);p.vy=R(-1.4,-.45);p.r=R(.8,2.2);p.c=Math.random()<.5?'255,90,54':'255,170,70';break;
    case 'rays':case 'motes':p.x=R(0,W);p.y=R(0,H);p.vx=R(-.15,.15);p.vy=R(-.15,.1);p.r=R(.6,1.8);break;
    case 'petals':p.x=init?R(0,W):R(-40,W*.6);p.y=init?R(0,H):-12;p.vx=R(.25,.9);p.vy=R(.35,.9);p.r=R(3,6);p.rot=R(0,6.28);p.vr=R(-.03,.03);break;
    case 'chem':p.x=R(0,W);p.y=init?R(H*.2,H):H+8;p.vx=R(-.15,.15);p.vy=R(-.9,-.3);p.r=R(1.5,4.5);break;
    case 'sand':p.x=init?R(0,W):-6;p.y=R(H*.15,H);p.vx=R(.5,1.7);p.vy=R(-.08,.08);p.r=R(.5,1.5);break;
    case 'stars':p.x=R(0,W);p.y=R(0,H*.85);p.r=R(.4,1.6);p.sp=R(.01,.04);break;
    case 'spray':p.x=init?R(0,W):R(-20,W);p.y=init?R(0,H):H+6;p.vx=R(.4,1.4);p.vy=R(-1.3,-.4);p.r=R(.5,1.6);break;
    case 'fireflies':p.x=R(0,W);p.y=R(H*.2,H);p.ang=R(0,6.28);p.r=R(1.2,2.4);break;
    case 'void':p.x=R(0,W);p.y=R(0,H);p.vx=0;p.vy=0;p.r=R(.6,1.8);p.life=R(40,140);break;
    case 'sparks':p.x=R(0,W);p.y=init?R(0,H):H+6;p.vx=R(-.2,.2);p.vy=R(-.6,-.2);p.r=R(1.5,3);p.c=SPARK[(Math.random()*SPARK.length)|0];break;
  }
  return p;
}
function build(){
  P=[];X=[];var n=N[kind]||0;if(W<700)n=Math.round(n*.6);
  for(var i=0;i<n;i++)P.push(spawn({},true));
  if(kind==='rays')for(i=0;i<4;i++)X.push({x:R(W*.1,W*.9),w:R(60,160),ph:R(0,6.28)});
  if(kind==='gears')for(i=0;i<5;i++)X.push({x:R(0,W),y:R(0,H),r:R(50,150),n:(R(9,16))|0,rot:R(0,6.28),v:R(-.0025,.0025)||.001});
  if(kind==='mist'||kind==='chem')for(i=0;i<(kind==='mist'?9:6);i++)X.push({x:R(0,W),y:R(H*.72,H*1.05),r:R(180,420),vx:R(-.25,.25),ph:R(0,6.28)});
  if(kind==='spray')for(i=0;i<3;i++)X.push({x:R(W*.1,W*.9),y:R(H*.25,H*.8),ph:R(0,6.28)});
  if(kind==='void')for(i=0;i<3;i++)X.push({x:R(0,W),y:R(0,H),r:R(0,200),m:R(220,380)});
}
function glow(px,py,r,c,a){var g=x.createRadialGradient(px,py,0,px,py,r);g.addColorStop(0,'rgba('+c+','+a+')');g.addColorStop(1,'rgba('+c+',0)');x.fillStyle=g;x.fillRect(px-r,py-r,r*2,r*2)}
function dot(px,py,r,c,a){x.fillStyle='rgba('+c+','+a+')';x.beginPath();x.arc(px,py,r,0,6.2832);x.fill()}
function gear(g){
  x.save();x.translate(g.x,g.y);x.rotate(g.rot);x.beginPath();
  for(var i=0;i<g.n*2;i++){var a=i/(g.n*2)*6.2832,rr=i%2?g.r:g.r*.86;x.lineTo(Math.cos(a)*rr,Math.sin(a)*rr);}
  x.closePath();x.moveTo(g.r*.38,0);x.arc(0,0,g.r*.38,0,6.2832);x.stroke();x.restore();
}
function frame(now){
  raf=0;if(!kind||document.hidden)return;
  var dt=Math.min(3,(now-(last||now))/16.67);last=now;T+=dt*.016;
  x.clearRect(0,0,W,H);
  var i,p,g,a;
  // backdrop layers
  if(kind==='rays'){x.save();x.globalCompositeOperation='lighter';
    for(i=0;i<X.length;i++){g=X[i];a=.05+.035*Math.sin(T*.8+g.ph);
      x.save();x.translate(g.x,-40);x.rotate(.38);var lg=x.createLinearGradient(-g.w/2,0,g.w/2,0);
      lg.addColorStop(0,'rgba(255,220,140,0)');lg.addColorStop(.5,'rgba(255,220,140,'+a+')');lg.addColorStop(1,'rgba(255,220,140,0)');
      x.fillStyle=lg;x.fillRect(-g.w/2,0,g.w,H*1.4);x.restore();}
    x.restore();}
  if(kind==='gears'){x.lineWidth=2;x.strokeStyle='rgba(217,168,90,.09)';for(i=0;i<X.length;i++){X[i].rot+=X[i].v*dt;gear(X[i])}}
  if(kind==='mist'||kind==='chem'){var mc=kind==='mist'?'111,240,208':'125,252,106';
    for(i=0;i<X.length;i++){g=X[i];g.x+=g.vx*dt;if(g.x<-g.r)g.x=W+g.r;if(g.x>W+g.r)g.x=-g.r;
      glow(g.x,g.y+Math.sin(T*.5+g.ph)*14,g.r,mc,kind==='mist'?.09:.07);}}
  if(kind==='spray'){x.save();x.globalCompositeOperation='lighter';for(i=0;i<X.length;i++){g=X[i];glow(g.x,g.y,70,'255,170,70',.05+.04*Math.abs(Math.sin(T*2.3+g.ph)+Math.sin(T*5.1+g.ph)*.3))}x.restore();}
  if(kind==='void'){x.lineWidth=1.5;for(i=0;i<X.length;i++){g=X[i];g.r+=1.1*dt;if(g.r>g.m){g.r=0;g.x=R(0,W);g.y=R(0,H)}
      x.strokeStyle='rgba(200,80,255,'+(.22*(1-g.r/g.m)).toFixed(3)+')';x.beginPath();x.arc(g.x,g.y,g.r,0,6.2832);x.stroke();}}
  // particles
  if(kind==='fireflies'||kind==='sparks'||kind==='embers')x.globalCompositeOperation='lighter';
  for(i=0;i<P.length;i++){p=P[i];
    switch(kind){
      case 'snow':p.x+=(p.vx+Math.sin(T*1.5+p.ph)*.3)*dt;p.y+=p.vy*dt;if(p.y>H+8)spawn(p);dot(p.x,p.y,p.r,'230,245,255',p.a);break;
      case 'embers':p.x+=(p.vx+Math.sin(T*2+p.ph)*.25)*dt;p.y+=p.vy*dt;if(p.y<-8)spawn(p);dot(p.x,p.y,p.r,p.c,p.a*(.6+.4*Math.sin(T*9+p.ph)));break;
      case 'rays':case 'motes':p.x+=p.vx*dt;p.y+=p.vy*dt;if(p.x<0)p.x=W;if(p.x>W)p.x=0;if(p.y<0)p.y=H;if(p.y>H)p.y=0;
        dot(p.x,p.y,p.r,'240,210,138',p.a*(.4+.6*Math.abs(Math.sin(T*1.2+p.ph))));break;
      case 'petals':p.x+=(p.vx+Math.sin(T+p.ph)*.4)*dt;p.y+=p.vy*dt;p.rot+=p.vr*dt;if(p.y>H+12||p.x>W+40)spawn(p);
        x.save();x.translate(p.x,p.y);x.rotate(p.rot);x.fillStyle='rgba(247,168,207,'+(p.a*.8).toFixed(2)+')';x.beginPath();x.ellipse(0,0,p.r,p.r*.55,0,0,6.2832);x.fill();x.restore();break;
      case 'chem':p.x+=(p.vx+Math.sin(T*1.3+p.ph)*.2)*dt;p.y+=p.vy*dt;if(p.y<-8)spawn(p);
        x.strokeStyle='rgba(150,255,130,'+(p.a*.6).toFixed(2)+')';x.lineWidth=1;x.beginPath();x.arc(p.x,p.y,p.r,0,6.2832);x.stroke();break;
      case 'sand':p.x+=p.vx*dt;p.y+=(p.vy+Math.sin(T*2+p.ph)*.1)*dt;if(p.x>W+6)spawn(p);dot(p.x,p.y,p.r,'255,205,110',p.a*.7);break;
      case 'stars':dot(p.x,p.y,p.r,'225,220,255',.15+.75*Math.abs(Math.sin(T*p.sp*60+p.ph)));break;
      case 'spray':p.x+=p.vx*dt;p.y+=p.vy*dt;if(p.y<-6||p.x>W+6)spawn(p);dot(p.x,p.y,p.r,'200,240,255',p.a*.45);break;
      case 'fireflies':p.ang+=R(-.12,.12)*dt;p.x+=Math.cos(p.ang)*.35*dt;p.y+=Math.sin(p.ang)*.35*dt;
        if(p.x<0||p.x>W||p.y<0||p.y>H)spawn(p);a=.25+.6*Math.abs(Math.sin(T*1.8+p.ph));glow(p.x,p.y,p.r*6,'90,255,170',a*.35);dot(p.x,p.y,p.r*.7,'200,255,220',a);break;
      case 'void':p.life-=dt;p.x+=R(-1.2,1.2)*dt;p.y+=R(-1.2,1.2)*dt;if(p.life<0)spawn(p);dot(p.x,p.y,p.r,'255,90,230',p.a*Math.min(1,p.life/30));break;
      case 'sparks':p.x+=(p.vx+Math.sin(T*1.6+p.ph)*.3)*dt;p.y+=p.vy*dt;if(p.y<-6)spawn(p);
        a=.3+.7*Math.abs(Math.sin(T*3+p.ph));x.strokeStyle=p.c;x.globalAlpha=a*.8;x.lineWidth=1.2;x.beginPath();
        x.moveTo(p.x-p.r,p.y);x.lineTo(p.x+p.r,p.y);x.moveTo(p.x,p.y-p.r);x.lineTo(p.x,p.y+p.r);x.stroke();x.globalAlpha=1;break;
    }
  }
  x.globalCompositeOperation='source-over';
  raf=requestAnimationFrame(frame);
}
function run(){if(!raf&&kind&&!document.hidden){last=0;raf=requestAnimationFrame(frame)}}
function stop(){kind=null;if(raf)cancelAnimationFrame(raf);raf=0;cv.classList.remove('on');x.clearRect(0,0,W,H)}
function start(slug){
  var k=FX[slug]||null;
  if(rm.matches||!k){stop();return;}
  if(k===kind)return;
  kind=k;size();build();cv.classList.add('on');run();
}
addEventListener('resize',function(){if(!kind)return;var w=W;size();if(Math.abs(w-W)>40)build()});
document.addEventListener('visibilitychange',function(){if(document.hidden){if(raf)cancelAnimationFrame(raf);raf=0}else run()});
if(rm.addEventListener)rm.addEventListener('change',function(){if(rm.matches)stop()});
window.LoreAmbient={start:start,stop:stop};
})();
