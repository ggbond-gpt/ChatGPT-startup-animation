const {createCanvas,loadImage}=require('@napi-rs/canvas'),fs=require('fs'),cp=require('child_process'),{once}=require('events')
const W=1920,H=1080,pi=Math.PI,tau=pi*2,cos=Math.cos,sin=Math.sin,pow=Math.pow
const C=createCanvas(W,H),c=C.getContext('2d')
let seed=816,random=()=>((seed=seed*16807%2147483647)/2147483647),stars=Array.from({length:620},()=>Array.from({length:7},random))
const sat=x=>Math.min(1,Math.max(0,x)),S=(a,b,t)=>{let q=sat((t-a)/(b-a));return q*q*(3-2*q)},lin=(x,y,q)=>x+(y-x)*q,exp=x=>Math.exp(-x*x)
function light(x,y,w,h,color,al=1){
 if(al<.001)return
 c.save();c.translate(x,y);c.scale(w,h);c.globalAlpha*=sat(al);let g=c.createRadialGradient(0,0,0,0,0,1)
 for(let [s,k] of [[0,'ff'],[.12,'b0'],[.36,'53'],[.64,'18'],[1,'00']])g.addColorStop(s,color+k)
 c.fillStyle=g;c.fillRect(-1,-1,2,2);c.restore()
}
function path(points,col,width,alpha,fill=false){
 c.save();c.globalAlpha*=sat(alpha);c.strokeStyle=c.fillStyle=col;c.lineWidth=width;c.beginPath()
 for(let [x,y] of points)c.lineTo(x,y)
 if(fill)c.fill();else c.stroke();c.restore()
}
function ring(r,a,b,col,w,al){
 c.save();c.globalAlpha*=sat(al);c.strokeStyle=col;c.lineWidth=w;c.beginPath();c.arc(0,0,r,a,b);c.stroke();c.restore()
}
function flare(x,y,r,a){
 c.save();c.globalCompositeOperation='lighter';light(x,y,5*r,5*r,'#138aff',a*.63);light(x,y,10*r,.24*r,'#c4ceff',a*.5)
 path([[x,y-1.4*r],[x+r*.13,y-.13*r],[x+r,y],[x+r*.13,y+.13*r],[x,y+r*1.4],[x-.13*r,y+.13*r],[x-r,y],[x-.13*r,y-.13*r]],'#fffaff',1,a,true);c.restore()
}
const purple='#ae99ff',ice='#d2faff',rose='#f1c5ff'
const aqua='#52e9ff',cold='#d4faff',gold='#ffc074',blue='#539eff'
function txt(s,x,y,size,col=cold,a=1,space=2,center=false){
 c.save();c.globalAlpha*=sat(a);c.fillStyle=col;c.font=size+'px Consolas'
 let w=c.measureText('0').width+space
 if(center)x-=w*s.length/2
 for(let m of s){c.fillText(m,x,y);x+=w}
 c.restore()
}
function seg(x,y,u,v,k=aqua,w=1,al=.5){path([[x,y],[u,v]],k,w,al)}
function dial(t,r,th,n,speed,color,wide,on){
 if(on<=.01)return
 let start=speed*t+th
 for(let i=0;i<n;i++){
  let a=start+i*tau/n
  if(i/n>on)break
  let gap=.35+.56*stars[i*3][1]
  ring(r,a,a+tau*gap/n,color,wide,on*(.34+.64*stars[i][4]))
 }
}
function tick(r,n,step,len,a,col,alpha){
 c.save();c.rotate(a);c.strokeStyle=col;c.globalAlpha*=alpha
 for(let b of [true,false]){
 c.beginPath();c.lineWidth=b?2.5:1
 for(let i=0;i<n;i++){
  if((i%step===0)!=b)continue
  let ph=tau*i/n,m=r+(b?len:len*.38)
  c.moveTo(r*cos(ph),r*sin(ph));c.lineTo(m*cos(ph),m*sin(ph))
 }
 c.stroke()}
 c.restore()
}
function reactor(t,z,x,y){
 if(z>=1)return
 let on=S(.01,.54,t),q=1-z,rr=(.7+.3*on+exp((t-1.36)/.2)*.096)*q+.085*z
 c.save();c.translate(lin(960,x,z),lin(540,y,z));c.scale(rr,rr);c.globalAlpha=S(0,.24,t)*(1-S(.84,1,z));c.globalCompositeOperation='lighter'
 light(0,0,858,735,'#0052b5',.41);light(0,0,410,410,'#007bcd',.52)
 for(let [r,th,n,v,col,w,to] of [[200,1,4,2,aqua,3,.4],[209,2,17,-1.2,blue,7,.39],[222,0,5,-2.3,cold,2,.28],[240,1,10,.5,aqua,1,.42],[274,3,8,-.7,aqua,6,.61],[282,1,32,2,blue,2,.59],[299,2,5,.44,cold,1.5,.58],[325,0,8,-.78,blue,1,.57],[342,3,74,.41,aqua,2,.69],[355,1,6,-.45,gold,3,.89],[384,0,12,.27,blue,1.5,.78],[408,2,5,-.35,aqua,1,.83],[432,1,16,.55,blue,1,.98]]){
 let k=S(to-.42,to,t)
 dial(t,r+(1-k)*156,th,n,v,col,w,k)
 }
 tick(245+110*(1-on),180,10,18,.25*t,aqua,on*.76)
 tick(305,96,8,15,-t*.6,cold,on*.57)
 tick(388,240,20,16,t*.21,blue,on*.57)
 for(let i=0;i<12;i++){
  let a=tau*i/12+.21*t
  c.save();c.rotate(a);c.translate(0,-365)
  if(i%3==0){path([[-8,-8],[8,-8],[0,2]],gold,1,.95,true);seg(0,-45,0,-19,gold,2,.93)}
  else txt(String(i*30).padStart(3,'0'),0,7,14,cold,.84,1,true)
  c.restore()
 }
 // Perspective-projected particle sphere, continuously rotating on two axes.
 let ay=t*1.75,ax=.7+.52*sin(2.4*t),rot=(u,v,w)=>{
 let a=u*cos(ay)+w*sin(ay),b=w*cos(ay)-u*sin(ay),Y=v*cos(ax)-b*sin(ax),Z=v*sin(ax)+b*cos(ax)
 let d=680/(680-Z)
 return [a*d,Y*d,d]
 }
 let radius=162+sin(t*6)*5
 for(let j=-16;j<=16;j++){
 let b=j*.09,v=radius*sin(b),r=radius*cos(b),ps=[]
 for(let i=0;i<=88;i++){
 let a=i*tau/88+.2*sin(j*.5+t*3)
 let [u,y,d]=rot(r*cos(a),v,r*sin(a))
 ps.push([u,y])
 let size=d*(1.5+.58*sin(a*4+j*.3+t*6))
 c.fillStyle=d>1?'#60edff':'#1875a3';c.fillRect(u,y,size,size)
 if(i%22==0&&j%5==0&&d>1)light(u,y,12,12,'#30c3ff',.94)
 }
 if(j%3==0)path(ps,aqua,1,.37)
 }
 for(let j=0;j<9;j++){
 let b=j*pi/9,ps=[]
 for(let i=0;i<101;i++){
 let a=tau*i/100;ps.push(rot(radius*sin(a)*cos(b),radius*cos(a),radius*sin(a)*sin(b)))}
 path(ps,blue,1,.55)
 }
 for(let j=0;j<3;j++){
 c.save();c.rotate(j*pi/3+t*.6);c.scale(1,.32+.18*sin(t*2+j))
 ring(463,0,tau,aqua,1.6,.23);ring(463,2*t+j,2*t+j+.69,aqua,3,.9)
 let a=2*t+j+.69;light(463*cos(a),463*sin(a),28,56,'#47deff',1);c.restore()
 }
 let b=exp((t-1.54)/.22)
 light(0,0,152,140,'#229cff',.94);light(0,0,48+120*b,48+120*b,'#86fcff',1);light(0,0,730,6+20*b,'#3cdcff',.65)
 flare(0,0,20+22*b,.94)
 c.restore()
}

const duration=8.30,limit=6
let wide,hero,cast,head,body;
function luminous(fn){c.save();c.globalCompositeOperation='lighter';fn();c.restore()}
function sceneSprite(i,src,part=0){
 const d=createCanvas(i.width,i.height),g=d.getContext('2d')
 g.drawImage(i,0,0)
 let pix=g.getImageData(0,0,i.width,i.height),data=pix.data
 // Resolve black stage coverage for use as layers over the animated environment.
 for(let k=0;k<data.length;k+=4){
  let x=k/4%i.width,y=Math.floor(k/4/i.width)
  let v=Math.max(data[k],data[k+1],data[k+2])
  let m=S(6,94,v)
  if(src=='hero'){
   if(Math.abs(x-637)<135&&y>300&&y<520)m=1
   m*=S(0,44,Math.min(x,i.width-1-x))
   if(part==1)m*=1-S(600,663,y)
   if(part==2)m*=S(554,602,y)
  }
  data[k+3]=Math.round(255*m)
 }
 g.putImageData(pix,0,0)
 return d
}
function stardust(t,boost=0,X=955,Y=520,front=false){
 c.save();c.globalCompositeOperation='lighter'
 for(let i=0;i<stars.length;i++){
  let [a,b,d,e,f,g,h]=stars[i]
  if((front&&i%5)||(front&&a<.33))continue
  let ang=b*tau+.067*sin(pi*t/3+e*7),z=(a+t*(front?2:1)/6)%1
  let near=1/(1.07-z),r=(40+d*580)*near
  let x=X+cos(ang)*r,y=Y+sin(ang)*r*.64
  if(x<-20||x>1940||y<-20||y>1100)continue
  let l=(.004+boost*.26)*near*.39
  let bright=S(.0,.18,z)*(1-S(.87,1,z))*(.34+g*.58)
  if(boost>.1)seg(x,y,lin(x,X,l),lin(y,Y,l),i%4?blue:rose,h*2+.6,bright*.76)
  c.fillStyle=i%4?ice:rose;c.globalAlpha=bright*(front?.65:.71)
  let size=(front?2:.9)*(.7+near*.68)*f+.45
  c.fillRect(x,y,size,size);c.globalAlpha=1
  if(h>.87)light(x,y,size*8,size*8,i%3?'#407dff':'#ac82ff',bright*.51)
 }
 c.restore()
}
function nebula(t,x,y,boost=0){
 c.fillStyle='#010413';c.fillRect(0,0,W,H)
 luminous(()=>{
 light(x,y,1300,910,'#192862',.91)
 light(x-200,y+80,785,860,'#481480',.6)
 light(x+70,y-200,610,700,'#095eb6',.55)
 for(let i=0;i<42;i++){
  let [a,b,d,e,f]=stars[i]
  light(x+(a-.5)*2030+90*sin(t*pi/3+f*6),y-100+(b-.5)*1360+95*cos(t*pi/3+d*7),240+240*d,185+160*e,i%3?'#254cc9':'#9b40eb',.07+f*.08)
 }})
 stardust(t,boost,x,y)
}
function portal(t,x,y,r,k,alpha){
 c.save();c.translate(x,y);c.scale(r/490,r/490);c.globalAlpha=sat(alpha);c.globalCompositeOperation='lighter'
 ring(469,0,tau,blue,1.4,.6);ring(442,0,tau,purple,1.7,.5)
 tick(454,180,9,12,k,ice,.56)
 for(let i=0;i<12;i++){
  let a=i*pi/6+k,b=i*pi/6-k
  ring(479,a,a+.38,ice,1.6,.7);ring(490,b,b+.27,blue,5,.52)
  ring(429,b,b+.4,purple,3,.65)
  if(i%2==0)flare(479*cos(a),479*sin(a),8,.81)
  c.save();c.rotate(b);path([[425,0],[441,-5],[453,0],[441,5]],ice,1,.72,true);c.restore()
 }
 c.restore()
}
function curve(P,color,w,alpha){
 c.save();c.globalAlpha*=alpha;c.strokeStyle=color;c.lineWidth=w;c.lineCap='round';c.beginPath()
 c.moveTo(...P[0]);c.bezierCurveTo(...P[1],...P[2],...P[3]);c.stroke();c.restore()
}
function bez(P,t){
 let q=1-t;return [0,1].map(i=>P[0][i]*q*q*q+3*P[1][i]*q*q*t+3*P[2][i]*q*t*t+P[3][i]*t*t*t)
}
function strand(p,col,w,k=.8){
 let L=[],R=[]
 for(let n=0;n<=26;n++){
  let u=n/26,[x,y]=bez(p,u),[x2,y2]=bez(p,u+.0001)
  let r=(.01+sin(pi*u)**.77)*w/(Math.hypot(x-x2,y-y2)+.000001)
  L.push([x+(y2-y)*r,y-(x2-x)*r]);R.push([x-(y2-y)*r,y+(x2-x)*r])
 }
 path(L.concat(R.reverse()),col,1,k,true)
}
// Articulated, perspective projected wing with a radial fan of membrane spars.
function wing(t,side,X,Y,scale,spread,flap,cam){
 c.save();c.translate(X,Y);c.scale(side*scale,scale)
 let angle=.048-.16*flap,fold=1-spread,depth=cam*side
 function project(u,v,w=0){
  let alpha=angle+.44*fold
  let X=u*cos(alpha)-v*sin(alpha),Y=u*sin(alpha)+v*cos(alpha)
  let Z=w+.17*u*flap-u*.68*fold+.07*u*depth
  let d=1650/(1650-Z)
  return [(X*(1-.24*fold)+Z*.16*depth)*d,Y*d]
 }
 let root=project(0,0),elbow=project(232,-55+fold*92,-38),joint=project(411,-261+fold*125,40)
 let tips=[[879,75],[717,221],[517,247],[319,222],[101,170]]
 let P=tips.map(([u,v],i)=>{
  let bend=sin(t*pi+i*.53),dx=fold*(411-u)*.71,dy=fold*(370-v)*.47
  let u1=u+dx,v1=v+dy-68*flap+23*bend
  return [joint,project(430+(u1-410)*.42,-205+(v1+261)*.12,-40),
   project(u1*.83+410*.17,v1*.45-78+13*bend,38*bend),project(u1,v1,43*bend)]
 })
 let back=project(56,47)
 P.push([joint,elbow,root,back])
 function web(i,u){
  let a=bez(P[i],u),b=bez(P[i+1],u),dy=u*u*[156,140,114,75,28][i]*(1-.81*fold)
  return [a, [lin(a[0],b[0],.25),lin(a[1],b[1],.25)-dy],[lin(a[0],b[0],.87),lin(a[1],b[1],.84)-dy*.91],b]
 }
 for(let i=P.length-2;i>=0;i--){
  let l=P[i],r=P[i+1],p=web(i,1)
  let color=c.createLinearGradient(...joint,...p[0])
  color.addColorStop(0,'#2c2c6f');color.addColorStop(.4,'#5c4aaa');color.addColorStop(.76,'#b194ea');color.addColorStop(1,'#90dfff')
  c.save();c.beginPath();c.moveTo(...joint);c.bezierCurveTo(...l[1],...l[2],...l[3]);c.bezierCurveTo(...p[1],...p[2],...p[3])
  c.bezierCurveTo(...r[2],...r[1],...joint);c.closePath()
  c.globalAlpha*=.79;c.fillStyle=color;c.fill();c.clip()
  c.globalCompositeOperation='lighter'
  light(...bez(l,.61),162,191,'#7179fc',.36)
  for(let j=0;j<11;j++){
    let q=j/11,pts=[]
    for(let k=0;k<=8;k++)pts.push(bez(web(i,k/8),q))
    path(pts,'#b8bdff',j%3?1:3,.12+.14*q)
  }
  for(let k=0;k<48;k++){
   let [a,b,f]=stars[i*48+k],u=(a+t/6)%1
   let [x,y]=bez(web(i,u),b)
   c.globalAlpha=f*.73;c.fillStyle=ice;c.fillRect(x,y,1.5+f,1.5+f)
  }
  let q=(t/3+.13*i)%1;curve(web(i,q),ice,3,.44*sin(pi*q))
  c.restore();curve(p,ice,2,.7)
 }
 for(let i=0;i<P.length;i++){
  let p=P[i]
  strand(p,'#14183c',i==0?14:6,1);strand(p,'#aeaff1',i==0?9:4,.95)
  curve(p,'#e7e7ff',2.5,.95)
  if(i<4)flare(...bez(p,(t/3+i*.22)%1),6,.85)
 }
 let arm=[root,project(210,-85),elbow,joint]
 strand(arm,'#252454',22);strand(arm,'#958dc9',15);curve(arm,ice,2,.8)
 let tip=[joint,project(386,-290+120*fold),project(356,-336+120*fold),project(301,-348+120*fold)]
 strand(tip,ice,14);strand(tip,'#7269b2',11);curve(tip,cold,1.7,.87)
 c.translate(...joint)
 for(let j=0;j<6;j++){
   c.rotate(pi/3);path([[0,-6],[-9,-13],[0,-35],[9,-11]],'#c5c1ed',1,1,true)
   path([[0,-7],[0,-35],[9,-11]],'#6b5f9a',1,1,true)
 }
 flare(0,0,12,.95);c.restore()
}
function arc3(x,y,rad,ax,ay,roll,t,color,alpha,thick=1.5,section=1){
 let points=[]
 for(let j=0;j<=96;j++){
  let p=t+j*tau*section/96,u=rad*cos(p),v=rad*sin(p)
  let a=u*cos(ay)+v*sin(ax)*sin(ay),b=v*cos(ax),z=-u*sin(ay)+v*sin(ax)*cos(ay)
  let d=1900/(1900-z)
  points.push([x+d*(a*cos(roll)-b*sin(roll)),y+d*(b*cos(roll)+a*sin(roll))])
 }
 path(points,color,thick,alpha)
 return points[0]
}
function arrival(t){
 let progress=S(.26,1.68,t),launch=S(2.06,2.57,t),p=S(.42,1.93,t)
 let q=.18+.32*progress+.133*S(1.2,2.45,t)+.6*launch
 let x=960+45*(1-progress),y=548+115*(1-progress)-74*launch-14*sin(t*4)
 let y0=y-q*761
 nebula(t,x,y,.14+.78*launch)
 portal(t,x,y-78,190+250*p+280*launch,t*.42,.84)
 c.save();c.globalCompositeOperation='lighter'
 for(let j=0;j<5;j++){
  let pt=arc3(x,922+12*j,(145+j*60)*(1+.35*p),1.39,.05,.006,j+1.3*t,j%2?ice:blue,.6,1.8,.94)
  flare(...pt,6,.85)
 }
 light(960,724,82,710,'#327cff',.5*(1-progress))
 light(960,901,652,92,'#0e86ff',.65)
 for(let j=0;j<41;j++){
  let [a,b,d,e]=stars[j],xx=960+(a-.5)*1240,h=(e+1.8*t)%1
  seg(xx,1020-h*1142,xx,1020-h*1142+65*d,blue,1.4,b*.53)
 }
 c.restore()
 let flap=-.57+1.44*S(.55,1.25,t)-1.52*S(1.31,1.87,t)+1.38*S(1.87,2.42,t)
 c.save();c.translate(x,y);c.rotate(.095*(1-progress)-.12*launch);c.translate(-x,-y)
 for(let side of [-1,1])wing(t,side,x+side*97*q,y0+351*q,q*1.19,S(.49,1.51,t),flap,.61*(1-progress))
 c.save();c.translate(x,y0);c.scale(q,q);c.drawImage(wide,-512,0)
 luminous(()=>{
 for(let side of [-1,1]){
  let x=side*383,y=609
  light(x,y,133,133,'#5acbff',.49*progress);flare(x,y,20*progress,.92)
  for(let j=0;j<3;j++)arc3(x,y,80+14*j,.83+j*.46,t*3,.8*j,t,ice,.71,1.8)
  for(let j=0;j<12;j++){
    let [a,b,d,e]=stars[j]
    let u=side*(85+65*b),v=231+98*d,m=sin(t*4+e*4)
    let A=[[u,v],[u+side*(110+a*130),v+100+m*97],[side*(454+85*m),224+m*112+a*264],[side*(478+155*b+66*m),350+280*d+87*m]]
    strand(A,j%4?rose:ice,1+2*d,.6)
  }
 }
 flare(7,300,27*exp((t-1.46)/.29),.88)
 });c.restore();c.restore()
 for(let i=0;i<5;i++){
  let k=t*2+i*1.2
  let B=arc3(x,y+157-i*47,335+i*95,1.32,.08,.38-i*.16,k,ice,.37,1.6,.42)
  flare(...B,8,.82)
 }
 stardust(t,.47+launch,x,y,true)
 if(t<1.47){
  c.save();c.globalAlpha=1-S(.44,1.36,t)
  light(960,540,485,566,'#010616',1);c.restore()
  reactor(t*1.58,S(.44,1.38,t),x,y0+312*q)
 }
}

function title(t){
 let k=S(1.94,2.8,t),re=S(2.58,3.15,t),end=S(4.18,4.47,t)
 if(!k)return
 c.save();c.translate(460,535)
 c.globalAlpha=k
 c.save();c.rotate(-.18);c.scale(1,.17)
 ring(424,pi*.84,pi*1.93,aqua,2.5,.6);ring(424,.05,.86*pi,blue,2,.46)
 c.restore()
 let theta=4.63*1.75-2+(t-4.63)*tau/6
 let xx=424*cos(theta),yy=72*sin(theta)
 flare(xx*.984+yy*.179,-xx*.179+yy*.984,9,.92)
 c.save();c.transform(1,0,-.17,1,0,0)
 c.font='bold 154px "Segoe UI"';c.textAlign='center'
 let w=c.measureText('ChatGPT').width
 c.scale(680/w,1)
 let g=c.createLinearGradient(0,-85,0,74)
 for(let [a,b] of [[0,'#fffeff'],[.25,'#b3d2f5'],[.52,'#6489ac'],[.53,'#426287'],[.71,'#94b7d9'],[1,'#eefbff']])g.addColorStop(a,b)
 c.lineWidth=1.8;c.strokeStyle='#ceefff';c.globalAlpha*=.87;c.strokeText('ChatGPT',0,45)
 c.beginPath();c.rect(-w*.56,-125,w*1.12*k,220);c.clip()
 c.fillStyle=g;c.globalAlpha=.96;c.fillText('ChatGPT',0,45)
 let sx=lin(-w*.69,w*.69,S(2.57,3.62,t)),sh=c.createLinearGradient(sx-90,0,sx+90,0)
 sh.addColorStop(0,'#e2fdff00');sh.addColorStop(.5,'#ffffffec');sh.addColorStop(1,'#e2fdff00')
 c.fillStyle=sh;c.fillText('ChatGPT',0,45)
 c.restore()
 if(k<1)flare(-389+778*k,-20,19,sin(pi*k))
 c.globalAlpha=re
 c.fillStyle=cold;c.textAlign='center';c.font='30px "Microsoft YaHei"'
 let s='欢迎进入工作模式'
 for(let i=0;i<s.length;i++)c.fillText(s[i],(i-3.5)*49,132)
 for(let d of [-1,1])for(let j=0;j<5;j++)seg(d*(230+j*13),122,d*(237+j*13),112,aqua,2,.84-.11*j)
 txt('L U N A   /   W O R K   M O D E',0,174,17,'#b0cced',.94,1,true)
 c.restore()
}

function ui(t,z){
 let fade=S(.04,.56,t),p=.09*S(0,.36,t)+.28*S(.36,1.59,t)+.34*S(1.59,2.57,t)+.29*S(2.57,4.39,t)
 c.save();c.globalAlpha=fade
 // Corner guides
 for(let a of [-1,1])for(let b of [-1,1]){
 c.save();c.translate(960+a*906,540+b*489);c.scale(-a,-b)
 path([[0,36],[0,0],[48,0]],cold,2,.64)
 seg(55,0,80,0,aqua,3,.9)
 c.restore()}
 c.save();c.translate(120,110);c.scale(.96,1)
 for(let d of [-1,1]){path([[-29,0],[0,16*d],[29,0]],cold,2.5,1)}
 path([[0,-11],[5,0],[0,11],[-5,0]],aqua,1,1,true);c.restore()
 txt('L U N A',173,120,27,cold,1,1)
 seg(312,111,442,111,blue,1,.78);seg(442,111,471,111,aqua,2,.85)
 txt('DRAGON   //   AI',94,163,15,aqua,.86,3)
 txt('HUD    02',1724,109,18,cold,.94,3)
 seg(1698,128,1822,128,cold,1,.55);seg(1766,128,1822,128,aqua,3,.94)
 for(let i=0;i<31;i++){
 let y=356+i*12,n=i%5?6:15
 seg(59,y,59+n,y,ice,1.5,.46)
 seg(1861,y,1861-n,y,ice,1.5,.46)
 }
 let v=356+360*p
 path([[75,v],[86,v-6],[86,v+6]],gold,1,.9,true)
 path([[1845,v],[1834,v-6],[1834,v+6]],gold,1,.9,true)
 let score=Math.floor(p*100+.00001)
 txt(t>=4.63?'LUNA':String(score).padStart(3,'0')+'%',92,968,23,cold,.98,1)
 for(let j=0;j<46;j++)seg(180+7*j,967,183+7*j,954,j/46<p?aqua:blue,3,j/46<p?.92:.34)
 for(let j=0;j<61;j++){
 let a=5+(11+14*sin(t*tau+.3*j))*sin(2*tau*t+j*1.58)*(.5+.5*cos(j*.17+t*pi))
 seg(1540+j*4.5,957-a,1540+j*4.5,957+a,cold,2,.74)
 }
 c.save();c.globalAlpha*=1-S(1.37,1.85,t)
 for(let m=0;m<2;m++){
 let x=m?1512:153,y=397
 txt(m?'SPECTRUM':'SYNCHRONIZE',x,y,19,ice,.92,3)
 path([[x,y+25],[x+210,y+25],[x+245,y+61]],aqua,1.4,.7)
 for(let j=0;j<38;j++){
 let h=15+60*stars[j][3]*(.55+.45*sin(t*18+j*.41))
 seg(x+j*5,y+137,x+j*5,y+137-h,j%7?aqua:gold,3,.8)
 }
 txt(('00'+Math.floor(t*3098+2741+151*m)).slice(-4)+'   /   '+('0'+score).slice(-2),x,y+181,20,aqua,.79)
 for(let j=0;j<4;j++)seg(x+19*j,y+210,x+19*j+12,y+210,j===Math.floor(t*7)%4?gold:blue,4,.9)
 }
 c.restore()
 if(t>2.06){
 let h=S(2.05,2.46,t)
 c.globalAlpha=h
 let line=t>=4.63?'loading chatgpt'+'.'.repeat(1+Math.floor((t-4.63)*2)%3):t<3.38?'initializing luna...':t<4.39?'synchronizing...':'luna awake'
 txt('>',142,828,22,aqua,1);txt(line.slice(0,Math.floor((t-2.07)*23)),170,828,21,'#74fff4',1,1)
 let bx=170+Math.min(Math.floor((t-2.07)*23),line.length)*13.6+6
 seg(bx,811,bx,829,aqua,9,.6+.4*cos(t*tau*2))
 }
 c.restore()
}

// The eyelids are drawn with separate upper lash lines, creases and occlusion masks.
function eyelid(side,amt){
 if(amt<=.001)return
 c.save()
 let x=side==1?718:548,y=side==1?395:411
 c.translate(x,y);c.rotate(side==1?-.126:-.035);c.scale(side,1)
 let r=amt
 let upper=[[-43,5],[-23,lin(-19,16,r)],[16,lin(-24,26,r)],[45,lin(-5,2,r)]]
 let g=c.createLinearGradient(0,-32,0,28)
 g.addColorStop(0,'#deb7c3');g.addColorStop(.41,'#d0a3b5');g.addColorStop(.72,'#efced6');g.addColorStop(1,'#edc9d1')
 c.globalAlpha=S(0,.23,r)
 c.fillStyle=g
 c.beginPath();c.moveTo(-43,5)
 c.bezierCurveTo(-35,-25,12,-37,44,-17)
 c.lineTo(56,-8);c.lineTo(45,upper[3][1])
 c.bezierCurveTo(...upper[2],...upper[1],...upper[0]);c.fill()
 let lower=[[-43,5],[-23,lin(23,16,r)],[16,lin(26,26,r)],[45,lin(-5,2,r)]]
 c.beginPath();c.moveTo(-43,5);c.bezierCurveTo(-18,37,32,32,45,lower[3][1]);c.bezierCurveTo(...lower[2],...lower[1],...lower[0]);c.fill()
 curve([[-39,-4],[-25,-20+16*r],[17,-28+22*r],[42,-14+13*r]],'#85576a',1.2,.54)
 strand(upper,'#3c1934',3.8,.94);curve(upper,'#290d2e',1.8,.95)
 let [u,v]=upper[3]
 strand([[u-15,v+3],[u-7,v],[u+2,v+2],[u+22,v-1+9*r]],'#34162f',2.3,.95)
 for(let j=0;j<9;j++){
  let [a,b]=bez(upper,.54+.055*j)
  strand([[a,b],[a+3,b-1],[a+5,b+3*r],[a+6+j*.8,b+(r*1.8-.8)*(5+j*.55)]],'#3d1537',.79,.88)
 }
 c.restore()
}
function hair(t,wind,front){
 for(let side of [-1,1]){
  for(let i=0;i<(front?10:22);i++){
   let [a,b,d,e,f]=stars[17+i+(side+1)*18]
   let ph=t*tau/6+e*5,sw=sin(ph*2)*wind,tip=sin(ph*2-1.16)*wind
   let startX=side==1?918:348,startY=290+e*264
   if(front){startX=side==1?881:389;startY=416+157*e}
   let curveP=[[startX,startY],[startX+side*(53+105*f+18*sw),startY+160+70*sw],
   [startX+side*(215+76*b+77*sw),startY+190+170*tip-124*e],[startX+side*(393+134*a+111*tip),startY+139+263*d+260*tip]]
   if(front&&i<4){
    let x=side==1?806:456
    curveP=[[x,334+100*f],[x-42*side,602],[x+side*(57+46*sw),613+48*d],[x+side*(41+80*tip),785+80*d+20*sw]]
   }
   let k=front?.7:.48,w=(front?.54:1.1)+a*a*(front?2.2:5.8)
   strand(curveP,i%4?'#cfc0fa':'#a5f7ff',w,k)
   curve(curveP,'#f4e7ff',.7,k)
  }
 }
}
function face(t,amount,wind,angle,blink,glow){
 let phase=t*tau/6
 hair(t,wind,false)
 c.drawImage(body,0,0)
 c.save();c.translate(642,584);c.rotate(angle);c.translate(-642,-584)
 c.drawImage(head,0,0)
 eyelid(-1,blink);eyelid(1,blink)
 luminous(()=>{
 for(let [x,y] of [[549,411],[717,395]]){
 let k=glow*(1-blink)
 light(x,y,65,45,'#453dff',k*.68)
 light(x,y,24,16,'#2fcfff',k*.53)
 light(x,y,201,2.5,'#61f6ff',k*.36)
 c.save();c.translate(x,y);c.scale(1,.84)
 if(k>0){
  for(let i=0;i<5;i++)ring(17,i*tau/5+phase*3,i*tau/5+phase*3+.94,ice,1.1,.74*k)
  flare(-4,-5,3.8,k*.92)
 }
 c.restore()
 }
 for(let [x,y,d] of [[898,280,1],[430,603,2],[864,560,3],[388,108,4],[846,109,6]]){
 let p=.26+.26*cos(phase*2+d)
 light(x,y,70,80,'#6741ff',p*.57);flare(x,y,11,p*p*2.7)
 }
 })
 for(let j=0;j<5;j++){
  let shift=sin(phase*2+j*.5)*11*wind
  let v=[[572+j*12,154],[534+j*16,275],[610+shift+j*14,416],[651+shift+j*11,420+4*j]]
  strand(v,'#cbbbf0',j==1?2.1:.93,.72);curve(v,'#f8eaff',.68,.73)
 }
 c.restore()
 hair(t,wind,true)
 luminous(()=>{
 let f=.24+.21*cos(phase*2)
 light(651,751,122,123,'#6333ed',f*.85);flare(651,749,10,.48+f)
 for(let i=0;i<3;i++)flare(654,751+58*i,12,Math.pow(.5+.5*cos(phase*2-i),8)*.78)
 })
}
function awaken(t){
 const u=S(2.42,3.78,t),open=S(2.74,3.14,t),charge=exp((t-3.24)/.23)
 let k=1.37+.33*u
 nebula(t,960,530)
 c.save();c.translate(935+123*u,498+22*u);c.scale(k,k);c.rotate(.085-.136*u);c.translate(-631,-402)
 face(t,1,.73,.025*(1-u),1-open,.22+.78*charge)
 c.restore()
 luminous(()=>{
 light(945,519,1810,7,'#6187ed',charge*.57)
 light(973,88,1500,284,'#321780',.2)
 for(let j=0;j<3;j++){
 let x=800+123*u,y=512+22*u
 let s=(t-3.02-j*.05)*2
 if(s>0&&s<1){
 c.save();c.translate(x,y);ring(36+500*s*s,0,tau,ice,1.6,(1-s)*.59);tick(43+500*s*s,72,6,7,t+j,blue,(1-s)*.63);c.restore()
 }}
 })
 stardust(t,.2,930,500,true)
}
function castShot(t){
 let u=S(3.62,5.43,t),hit=S(4.83,5.50,t),kick=exp((t-5.16)/.19),charge=S(3.64,4.83,t)
 let k=1.005+.105*(1-S(3.52,4.25,t))+.074*u+.18*hit
 let roll=.021*(1-u)+.006*sin(t*50)*kick
 let x=566-55*u+12*kick*cos(t*84),y=596+21*u+8*kick*sin(t*67)
 c.save();c.translate(x,y);c.rotate(roll);c.scale(k,k)
 c.drawImage(cast,-546,-616,1920,1080)
 luminous(()=>{
 for(let [a,b] of [[656,-173],[806,-185]]){
  light(a,b,91,47,'#6834ff',.45+.36*charge)
  light(a,b,169,3.4,'#96daff',.52*charge)
  flare(a,b,6,.68*charge)
 }
 })
 c.restore()
 stardust(t,1.14,1090,507,true)
 luminous(()=>{
 for(let i=0;i<132;i++){
 let [a,b,d,e]=stars[i],ph=(a+1.1*t)%1,ang=b*tau+1.6*ph
 let r=152+(1-ph)**2*810
 let X=x+cos(ang)*r,Y=y+sin(ang)*r
 seg(X,Y,x+cos(ang-.093)*(r+61),y+sin(ang-.093)*(r+61),i%6?ice:gold,1.3+2*d,.83*sin(pi*ph))
 }
 light(x,y,640,640,'#302df6',.58+.38*u);light(x,y,820,11,'#9afaff',.78*charge)
 })
 let size=.13+.31*charge+.09*sin(6.3*t)+hit**3*4.7
 c.save();c.translate(x+hit*119,y);c.scale(size,size)
 let core=c.createRadialGradient(0,0,18,0,0,350)
 for(let [j,cl] of [[0,'#092674'],[.40,'#09174b'],[.45,'#103269'],[.47,'#5cdfff'],[.49,'#122065d9'],[1,'#16087300']])core.addColorStop(j,cl)
 c.fillStyle=core;c.fillRect(-350,-350,700,700)
 c.translate(-960,-540);reactor(t*1.79,0,960,540);c.restore()
 luminous(()=>{
 for(let q=0;q<7;q++){
 let k=(1.53*t+q/7)%1,r=(47+k*306)*(.55+charge+.63*hit)
 let w=arc3(x+hit*119,y,r,.5*sin(q+t*2),.64*sin(t*3+q),q*t*.11,t*q,q%2?ice:purple,(1-k)*.64,3*(1-k),.85)
 flare(...w,9,.72*(1-k))
 }
 for(let j=0;j<7;j++){
 let a=j*tau/7+t*3.2+2*sin(t+j),pts=[]
 for(let i=0;i<27;i++){
 let r=size*(91+18*i),th=a+.1*sin(i*1.24+t*38)+.05*cos(i*3.75+t*15)
 pts.push([x+hit*119+r*cos(th),y+r*sin(th)])}
 path(pts,blue,5,.35);path(pts,ice,1.5,.84)
 }
 light(x+hit*119,y,395,398,'#4296ff',charge*.22)
 light(x+hit*119,y,33+hit**4*1180,33+hit**4*1180,'#e6feff',.35+1.15*hit**3)
 })
}
function finish(t,waiting){
 let tm=waiting?t+duration:t
 let p=tm-duration, ang=p*tau/6,settle=1-S(5.41,6.72,tm)
 let breath=sin(ang*2),glance=-.024*cos(ang)+.012*breath-.049*settle
 let openTime=waiting?2.38:7.28
 let blink=S(openTime-.10,openTime,t)*(1-S(openTime+.043,openTime+.227,t))
 let x=1369+24*settle+3.1*breath,y=43-60*settle+3.4*breath
 let k=.877+.169*settle+.003*breath
 nebula(p,1380,436,.18*settle)
 portal(p,1373,471,445+4*breath,ang/12,.77)
 for(let side of [-1,1])wing(p,side,x+side*115,y+586,.668,.93+.068*sin(ang),.28+.24*sin(ang*2)+.09*cos(ang*3),.23)
 c.save();c.translate(x,y);c.scale(k,k);c.translate(-631,0)
 face(p,1,.71+settle*.68,glance,blink,.18+.1*breath+.56*exp((t-5.86)/.19)*(waiting?0:1))
 c.restore()
 c.save()
 let g=c.createLinearGradient(0,0,1120,0)
 g.addColorStop(0,'#0106158c');g.addColorStop(.62,'#060921a9');g.addColorStop(.82,'#0408276c');g.addColorStop(1,'#04082500')
 c.fillStyle=g;c.fillRect(0,0,1120,H)
 g=c.createLinearGradient(0,814,0,H);g.addColorStop(0,'#05091e00');g.addColorStop(1,'#0808188c')
 c.fillStyle=g;c.fillRect(0,813,W,H)
 c.restore()
 stardust(p,.08,875,490,true)
 title(tm-3.67)
 ui(tm-3.67,1)
}
function scene(t,wait){
 c.globalCompositeOperation='source-over';c.globalAlpha=1
 if(wait){finish(t,true);return}
 if(t<2.53)arrival(t)
 else if(t<3.71)awaken(t)
 else if(t<5.47)castShot(t)
 else finish(t,false)
 let shade=1-S(0,.29,t)
 if(shade>0){c.fillStyle='rgba(1,3,13,'+shade+')';c.fillRect(0,0,W,H)}
 luminous(()=>{
 for(let [at,width,x,y,color] of [[1.45,.129,960,465,'#1468be'],[2.53,.091,960,373,'#9fb5ff'],[3.71,.068,848,468,'#6ca6ff'],[5.47,.164,886,553,'#c5dfff']]){
 let a=exp((t-at)/width)
 if(a<.003)continue
 light(x,y,2900,1590,color,a);light(x,y,2500,70,'#cdfaff',a*.96)
 c.save();c.globalAlpha=.73*a;c.fillStyle=color;c.fillRect(0,0,W,H);c.restore()
 }
 })
}
async function main(){
 let [i,j,h]=await Promise.all(['wide','cast','luna-HD'].map(n=>loadImage('work/'+n+'.png')))
 wide=sceneSprite(i,'wide');cast=j;head=sceneSprite(h,'hero',1);body=sceneSprite(h,'hero',2)
 const mode=process.argv[2]
 if(!mode){
 let d=createCanvas(1536,1728),ctx=d.getContext('2d')
 for(let [i,t] of [.45,1.15,1.95,2.65,3.22,3.92,4.64,5.19,5.86,6.8,7.30,8.29].entries()){
 scene(t,false);ctx.drawImage(C,i%2*768,Math.floor(i/2)*432,768,432)
 if(i===3||i===4||i===11)fs.writeFileSync('work/screen'+i+'.jpg',C.toBuffer('image/jpeg',95))
 if(i===7){fs.writeFileSync('work/show1.jpg',d.toBuffer('image/jpeg',90));ctx.clearRect(0,0,1536,1728);ctx.translate(0,-1728)}
 }
 for(let [i,t] of [.04,1.54,2.43,5.94].entries()){
 scene(t,true);ctx.drawImage(C,i%2*768,Math.floor((12+i)/2)*432,768,432)
 }
 fs.writeFileSync('work/show2.jpg',d.toBuffer('image/jpeg',90));return
 }
 const wait=mode==='Wait',fps=wait?30:60,N=Math.round(fps*(wait?limit:duration))
 let args=['-v','error','-y','-f','rawvideo','-pixel_format','rgba','-video_size','1920x1080','-framerate',''+fps,'-i','pipe:0']
 if(!wait)args.push('-i','work/Eclipse.wav','-c:a','aac','-b:a','192k')
 const ff=cp.spawn(process.argv[3],args.concat(['-c:v','libx264','-threads','5','-preset','veryfast','-crf','15','-pix_fmt','yuv420p','-vf','scale=out_color_matrix=bt709','-colorspace','bt709','-color_trc','bt709','-color_primaries','bt709','-movflags','+faststart','work/Cinema/'+mode+'.mp4']),{stdio:['pipe','inherit','inherit']})
 for(let n=0;n<N;n++){
 scene(n/fps,wait)
 if(!n&&wait)fs.writeFileSync('work/Cinema/Wait.jpg',C.toBuffer('image/jpeg',95))
 if(!ff.stdin.write(Buffer.from(C.data())))await once(ff.stdin,'drain')
 if(n%60===0)console.log(mode,n,N)
 }
 ff.stdin.end();let [code]=await once(ff,'exit');if(code)throw Error('encoder '+code)
}
main().catch(e=>{console.error(e);process.exit(1)})
