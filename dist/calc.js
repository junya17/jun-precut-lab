(function(root){
const fail=m=>{throw Error(m)};
const num=(v,name,min,max,integer=false)=>{const n=Number(v);if(v===''||v===null||!Number.isFinite(n)||n<min||n>max||(integer&&!Number.isInteger(n)))fail(name+'は '+min+'〜'+max+(integer?' の整数':'')+'で入力してください。');return n};
function wall(s){
 const L=num(s.length,'壁長',100,30000), H=num(s.height,'部材高さ',100,10000), w=num(s.width,'部材幅',10,200), p=num(s.pitch,'ピッチ',100,1500);
 if(L<2*w||p<w)fail('壁長・部材幅・ピッチの関係を確認してください。');
 const c=[];if(s.ends==='both')c.push(w/2);
 for(let x=p;x<=L-w/2+1e-8;x+=p)if(s.ends==='both'?x>=1.5*w-1e-8&&x<=L-1.5*w+1e-8:x>=w/2)c.push(x);
 if(s.ends==='both')c.push(L-w/2);
 if(!c.length)fail('部材が配置されません。壁長またはピッチを確認してください。');
 return {L,H,w,p,c,total:c.length*H, gaps:c.slice(1).map((x,i)=>x-c[i])};
}
function stairs(s){
 const H=num(s.height,'階高',100,10000), L=num(s.run,'水平距離',100,20000), n=num(s.steps,'蹴上げ数',2,60,true);
 const r=H/n,t=L/(n-1), angle=Math.atan2(r,t)*180/Math.PI;
 return {H,L,n,r,t,angle,slope:Math.hypot(r,t)*(n-1),comfort:2*r+t};
}
function board(s){
 const W=num(s.width,'面の幅',100,30000),H=num(s.height,'面の高さ',100,30000),a=num(s.boardWidth,'板の幅',100,3000),b=num(s.boardHeight,'板の長さ',100,6000),reserve=num(s.reserve,'予備率',0,100);
 const bw=s.orientation==='landscape'?b:a,bh=s.orientation==='landscape'?a:b;
 const cols=Math.ceil(W/bw),rows=Math.ceil(H/bh);
 if(cols*rows>1000)fail('配置枚数が多すぎます。面を分割して計算してください。');
 const cells=[];for(let y=0;y<rows;y++)for(let x=0;x<cols;x++)cells.push({x:x*bw,y:y*bh,w:Math.min(bw,W-x*bw),h:Math.min(bh,H-y*bh)});
 const count=cells.length,order=Math.ceil(count*(1+reserve/100)-1e-9);const grouped={};cells.forEach(c=>{const k=c.w+'×'+c.h;grouped[k]=(grouped[k]||0)+1});
 return {W,H,bw,bh,cols,rows,cells,count,order,grouped,area:W*H/1e6,usage:W*H/(count*a*b)*100};
}
function cut(s){
 const length=num(s.stock,'定尺長さ',100,20000), k=num(s.kerf,'刃厚',0,20);
 const pieces=[];
 if(!s.parts.length)fail('切り出す部材を追加してください。');
 for(const row of s.parts){const l=num(row.length,'切り出し寸法',1,length),q=num(row.qty,'数量',1,500,true);if(l!==length&&l+k>length)fail('部材寸法＋刃厚が定尺を超えています。');for(let i=0;i<q;i++)pieces.push(l)}
 if(pieces.length>500)fail('1回の計算は500本以下にしてください。');
 pieces.sort((a,b)=>b-a);
 const bins=[];
 for(const l of pieces){let chosen=null,loss=0;for(const bin of bins){const need=Math.abs(bin.remaining-l)<1e-7?l:l+k;if(need<=bin.remaining+1e-7){chosen=bin;loss=need-l;break}}
 if(!chosen){chosen={remaining:length,parts:[],kerf:0};bins.push(chosen);loss=Math.abs(length-l)<1e-7?0:k}
 chosen.parts.push({length:l,kerf:loss});chosen.kerf+=loss;chosen.remaining=Math.max(0,chosen.remaining-l-loss);
 }
 const useful=pieces.reduce((a,b)=>a+b,0),total=bins.length*length;
 return {length,k,bins,pieces,useful,total,usage:useful/total*100,offcut:bins.reduce((a,b)=>a+b.remaining,0),kerfLoss:bins.reduce((a,b)=>a+b.kerf,0)};
}
// 90-degree square-sector model, centred on a square newel.
function winder(s){
 const W=num(s.width,'柱芯〜外周',200,3000), H=num(s.height,'階高',300,10000),
 n=num(s.risers,'全蹴上げ数',2,60,true), steps=num(s.turnSteps,'回り段数',3,6,true),
 a=num(s.post,'親柱の角寸法',60,300), d=num(s.depth,'飲み込み',0,149),
 t=num(s.thickness,'踏板厚',1,100), start=num(s.start,'回り開始段',1,59,true);
 if(![3,4,6].includes(steps))fail('回り段数は3・4・6段から選択してください。');
 if(s.direction!=='right'&&s.direction!=='left')fail('回り方向を選択してください。');
 if(start+steps-1>=n)fail('回りの最終段は上階床より下にしてください。');
 const h=a/2, b=h-d, rise=H/n, da=90/steps, sign=s.direction==='left'?-1:1;
 const side=num(s.sideDepth??0,'側板への飲み込み',0,40),nose=num(s.nose??0,'段鼻の出',0,50);
 const allowance=num(s.allowance??0,'外周の加工余長',0,30),errorX=num(s.errorX??0,'X側の実測差',-100,100),errorY=num(s.errorY??0,'Y側の実測差',-100,100);
 if(W+Math.min(errorX,errorY)<=h)fail('実測した外周が親柱面より内側になります。実測差を確認してください。');
 if(b<=0)fail('飲み込みは親柱の半分未満にしてください。');
 if(nose>=b)fail('段鼻は親柱の溝底までの距離より小さくしてください。このモデルでは柱芯を越える段鼻は扱いません。');
 if(W<=h)fail('柱芯〜外周は親柱の半幅より大きくしてください。');
 if(t>=rise)fail('踏板厚が蹴上げ以上です。溝の高さが重なるため寸法を確認してください。');
 // The inner post remains square; the outer X and Y limits can move independently.
 // The leading nose line is always the same translated ray.
 const point=(rad,deg,radY=rad)=>{const q=deg*Math.PI/180,c=Math.cos(q),s=Math.sin(q),k=rad===radY?rad/Math.max(c,s):Math.min(c>1e-10?rad/c:Infinity,s>1e-10?radY/s:Infinity);return [Math.abs(c*k)<1e-9?0:c*k,Math.abs(s*k)<1e-9?0:s*k]};
 const front=(rad,deg,radY=rad)=>{
  if(nose===0)return point(rad,deg,radY);
  const q=deg*Math.PI/180,c=Math.cos(q),s=Math.sin(q),x=nose*s,y=-nose*c;
  const k=Math.min(c>1e-10?(rad-x)/c:Infinity,s>1e-10?(radY-y)/s:Infinity);
  return [x+k*c,y+k*s].map(v=>Math.abs(v)<1e-9?0:v);
 };
 const arc=(rad,lo,hi,radY=rad)=>{
  const f=front(rad,lo,radY),e=point(rad,hi,radY),out=[f];
  if(Math.abs(f[0]-rad)<1e-7&&Math.abs(e[1]-radY)<1e-7&&f[1]<radY-1e-7&&e[0]<rad-1e-7)out.push([rad,radY]);
  if(Math.hypot(f[0]-e[0],f[1]-e[1])>1e-7)out.push(e);
  return out;
 };
 const polygon=(outer,inner,lo,hi,outerY=outer)=>[...arc(outer,lo,hi,outerY),...arc(inner,lo,hi).reverse()].map(([x,y])=>[sign*x,y]);
 const box=pts=>{const xs=pts.map(q=>q[0]),ys=pts.map(q=>q[1]);return {width:Math.max(...xs)-Math.min(...xs),height:Math.max(...ys)-Math.min(...ys)}};
 const shippedLimit=W+side+allowance;
 const targetX=W+side+errorX,targetY=W+side+errorY;
 const adjustment=(axis,error)=>{const remaining=allowance-error,available=side+remaining;return {axis,error,face:W+error,shipped:shippedLimit,target:W+side+error,trim:Math.max(0,remaining),shortage:Math.max(0,-remaining),engagement:Math.max(0,Math.min(side,available)),gap:Math.max(0,-available),ok:remaining>=-1e-7}};
 const adjustments=[adjustment('X',errorX),adjustment('Y',errorY)];
 const outerFaces=(pts,rx,ry)=>{const faces=[];for(let i=0;i<pts.length;i++){const p=pts[i],q=pts[(i+1)%pts.length];if(Math.abs(Math.abs(p[0])-rx)<1e-6&&Math.abs(Math.abs(q[0])-rx)<1e-6&&Math.abs(p[1]-q[1])>1e-7)faces.push('X');if(Math.abs(p[1]-ry)<1e-6&&Math.abs(q[1]-ry)<1e-6&&Math.abs(p[0]-q[0])>1e-7)faces.push('Y');}return faces;};
 const area=pts=>Math.abs(pts.reduce((sum,p,i)=>{const q=pts[(i+1)%pts.length];return sum+p[0]*q[1]-p[1]*q[0]},0))/2;
 const dims=pts=>pts.map((p,i)=>{const q=pts[(i+1)%pts.length],v=pts[(i+pts.length-1)%pts.length];
  const u=[v[0]-p[0],v[1]-p[1]],w=[q[0]-p[0],q[1]-p[1]];
  const cross=u[0]*w[1]-u[1]*w[0], dot=u[0]*w[0]+u[1]*w[1];
  let ang=Math.atan2(Math.abs(cross),dot)*180/Math.PI;
  // At the concave inner corner, the angle is 270 degrees.
  const orient=pts.reduce((sum,p,j)=>{const q=pts[(j+1)%pts.length];return sum+p[0]*q[1]-p[1]*q[0]},0);
  if(cross*orient>1e-7)ang=360-ang;
  return {length:Math.hypot(w[0],w[1]),angle:ang};
 });
 const boards=Array.from({length:steps},(_,i)=>{
  const lo=i*da,hi=(i+1)*da,pts=polygon(W+side,b,lo,hi),visible=polygon(W,h,lo,hi),level=(start+i)*rise,faces=[];
  const postArc=arc(h,lo,hi);
  for(let j=0;j<postArc.length-1;j++){const p=postArc[j],q=postArc[j+1];
   if(Math.abs(p[0]-h)<1e-7&&Math.abs(q[0]-h)<1e-7)faces.push({face:sign===1?'X＋面':'X−面',from:Math.min(p[1],q[1]),to:Math.max(p[1],q[1])});
   else if(Math.abs(p[1]-h)<1e-7&&Math.abs(q[1]-h)<1e-7)faces.push({face:'Y＋面',from:Math.min(p[0],q[0]),to:Math.max(p[0],q[0])});
  }
  const xs=pts.map(p=>p[0]),ys=pts.map(p=>p[1]);
  const ship=polygon(shippedLimit,b,lo,hi),target=polygon(targetX,b,lo,hi,targetY);
  const stockBox=box(ship),targetBox=box(target);
  const shipFaces=outerFaces(ship,shippedLimit,shippedLimit),targetFaces=outerFaces(target,targetX,targetY);
  const affected=[...new Set([...shipFaces,...targetFaces])];
  const fit=adjustments.filter(a=>affected.includes(a.axis));
  const cornerChanged=shipFaces.join(',')!==targetFaces.join(',');
  return {ship,target,shipEdge:dims(ship),targetEdge:dims(target),shipArea:area(ship),shipW:stockBox.width,shipH:stockBox.height,targetW:targetBox.width,targetH:targetBox.height,shipFaces,targetFaces,fit,cornerChanged,index:i+1,step:start+i,lo,hi,pts,visible,faces,level,bottom:level-t,edge:dims(pts),area:area(pts),visibleArea:area(visible),blankW:Math.max(...xs)-Math.min(...xs),blankH:Math.max(...ys)-Math.min(...ys)};
 });
 return {W,H,n,steps,a,d,t,start,h,b,rise,da,sign,side,nose,allowance,errorX,errorY,adjustments,boards,shipArea:boards.reduce((s,p)=>s+p.shipArea,0),stockArea:boards.reduce((s,p)=>s+p.shipW*p.shipH,0),area:boards.reduce((s,p)=>s+p.area,0)};
}
 const api={wall,stairs,board,cut,winder}; if(typeof module!=='undefined')module.exports=api;else root.Calc=api;
})(typeof window!=='undefined'?window:globalThis);
