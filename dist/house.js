/* Shared preliminary CAD geometry: millimetres, right-handed XYZ, Z up.
   Every part has an uncut local box, installed origin, rotation and joinery metadata.
   A wall/ceiling module is intentionally not a structural or fire-rated design. */
(function(root){
'use strict';
const E=1e-7;
const defaults={length:3640,height:2400,depth:105,stud:30,pitch:455,plate:30,opening:'window',openingX:1200,openingW:1200,openingH:1000,sill:800,frameGap:10,embed:0,fit:1,boardW:910,boardH:2420,boardT:12.5,boardGap:3,reserve:10,ceilingDepth:2730,joistW:30,joistH:40,joistPitch:303,ceilingRim:30,view:'3d',layer:'all',angle:'45'};
const num=(s,k,min,max)=>{const v=s[k],n=Number(v);if(v===''||v==null||!Number.isFinite(n)||n<min||n>max)throw Error(k+'：'+min+'〜'+max+'の範囲で入力してください。');return n};
const sum=(a,fn)=>a.reduce((n,p)=>n+fn(p),0);
const part=(id,kind,material,origin,size,axis,joints=[],extra={})=>({id,kind,material,origin,size,axis,rotation:[0,0,0],joints,...extra});
const bounds=p=>({min:p.origin,max:p.origin.map((v,i)=>v+p.size[i])});
function overlap(a,b){const A=bounds(a),B=bounds(b);return A.min.every((v,i)=>Math.min(A.max[i],B.max[i])-Math.max(v,B.min[i])>E)}
function ranges(L,w,p){const a=[0,L-w];for(let c=p;c<L;c+=p){const x=c-w/2;if(x>=w-E&&x+w<=L-w+E)a.push(x)}return a.sort((a,b)=>a-b)}
// Clip a rectangular sheet to a rectangular cutout into non-overlapping rectangles.
// Fragments retain source-sheet identity and local cut offsets.
function subtract(r,o){if(!o)return [r];const x=Math.max(r.x,o.x),z=Math.max(r.z,o.z),X=Math.min(r.x+r.w,o.x+o.w),Z=Math.min(r.z+r.h,o.z+o.h);if(X-x<E||Z-z<E)return [r];
 return [{x:r.x,z:r.z,w:x-r.x,h:r.h},{x:X,z:r.z,w:r.x+r.w-X,h:r.h},{x,z:r.z,w:X-x,h:z-r.z},{x,z:Z,w:X-x,h:r.z+r.h-Z}].filter(q=>q.w>E&&q.h>E)}
function compute(input){
 const s={...defaults,...input}, n=(k,a,b)=>num(s,k,a,b);
 const L=n('length',300,12000),H=n('height',300,5000),D=n('depth',20,250),w=n('stud',15,150),p=n('pitch',100,1000),t=n('plate',15,150),emb=n('embed',0,40),fit=n('fit',0,10);
 const BW=n('boardW',200,1500),BH=n('boardH',300,4000),BT=n('boardT',5,30),BG=n('boardGap',0,20),reserve=n('reserve',0,50);
 const CD=n('ceilingDepth',300,10000),jw=n('joistW',15,150),jh=n('joistH',15,200),jp=n('joistPitch',100,1000),rim=n('ceilingRim',15,150);
 if(p<w||jp<jw||L<=Math.max(2*w,2*jw,2*BG)||H<=2*t+2*fit||CD<=D+2*rim+2*fit||emb>=Math.min(t,rim))throw Error('部材寸法・ピッチ・飲み込み・有効距離の関係を確認してください。');
 if(!['none','window','door'].includes(s.opening))throw Error('開口種別が不正です。');
 let o=null;
 if(s.opening!=='none'){
   const x=n('openingX',0,L),ow=n('openingW',100,L),oh=n('openingH',100,H),g=n('frameGap',0,30),z=s.opening==='door'?0:n('sill',0,H);
   // Nominal opening is frame outside size, expanded by clearance on both sides and head (and sill for windows).
   o={x:x-g,z:s.opening==='door'?0:z-g,w:ow+2*g,h:oh+g+(s.opening==='door'?0:g)};
   if(o.x-w<w-E||o.x+o.w+w>L-w+E||o.z+o.h+w>H-t-E||(s.opening==='window'&&o.z-w<t+E))throw Error('開口枠・まぐさ・台輪が壁内に収まりません。位置・大きさ・逃げを確認してください。');
 }
 const parts=[], warnings=[];
 function add(kind,label,origin,size,axis,joints=[],extra={}){if(size.some(x=>x<=E))throw Error('部材の加工寸法が正になりません。接合設定を確認してください。');const id=kind+'-'+String(parts.filter(p=>p.id.startsWith(kind+'-')).length+1).padStart(3,'0');const material=kind==='B'?'石膏ボード':kind==='C'||kind==='R'?'天井木下地':'壁木下地';const a=part(id,label,material,origin,size,axis,joints,extra);parts.push(a);return a}
 function vertical(x,z0,z1,kind='S',label='間柱',lower='下枠',upper='上枠',lowerEmbed=emb,upperEmbed=emb){
   // End clearance reduces insertion (or leaves a gap if no insertion).
   const low=z0-lowerEmbed+fit,high=z1+upperEmbed-fit;
   return add(kind,label,[x,0,low],[w,D,high-low],'Z',[{end:'下',target:lower,embed:lowerEmbed,clearance:fit},{end:'上',target:upper,embed:upperEmbed,clearance:fit}]);
 }
 function plate(x,width,z,label){if(width>E)add('P',label,[x,0,z],[width,D,t],'X')}
 plate(0,L,H-t,'上枠');
 if(o&&s.opening==='door'){plate(0,o.x,0,'下枠 左');plate(o.x+o.w,L-o.x-o.w,0,'下枠 右')}else plate(0,L,0,'下枠');
 if(o){
   const right=o.x+o.w;
   vertical(o.x-w,t,H-t,'J','開口左縦枠');vertical(right,t,H-t,'J','開口右縦枠');
   add('O','開口上横枠',[o.x,0,o.z+o.h],[o.w,D,w],'X');
   if(s.opening==='window')add('O','開口下横枠',[o.x,0,o.z-w],[o.w,D,w],'X');
   // Partial studs above/below the aperture land on opening rails, without penetration.
   for(const x of ranges(L,w,p)){
     if(x+w<=o.x-w+E||x>=right+w-E)vertical(x,t,H-t);
     else if(x>=o.x-E&&x+w<=right+E){
       if(H-t-(o.z+o.h+w)>2*fit+E)vertical(x,o.z+o.h+w,H-t,'S','開口上短間柱','開口上横枠','上枠',0,emb);
       if(s.opening==='window'&&o.z-w-t>2*fit+E)vertical(x,t,o.z-w,'S','開口下短間柱','下枠','開口下横枠',emb,0);
     }else if(x<o.x-E||x+w>right+E){warnings.push('開口縦枠と重なるグリッド間柱を省略しました。')}
   }
 }else ranges(L,w,p).forEach(x=>vertical(x,t,H-t));
 // One-sided board; perimeter clearance and aperture already includes frame gap.
 const sheetSources=[];
 for(let z=BG;z<H-BG-E;z+=BH)for(let x=BG;x<L-BG-E;x+=BW){
   const cell={x,z,w:Math.min(BW,L-BG-x),h:Math.min(BH,H-BG-z)};
   const fragments=subtract(cell,o);if(!fragments.length)continue;
   const source='G-'+String(sheetSources.length+1).padStart(3,'0');
   const record={id:source,...cell,fragments:[]};sheetSources.push(record);
   for(const f of fragments){const q=add('B','石膏ボード',[f.x,-BT,f.z],[f.w,BT,f.h],'XZ',[],{source,cutOffset:[f.x-x,f.z-z]});record.fragments.push(q.id)}
 }
 // Ceiling below reference top elevation H; starts at back wall plane y=D.
 const y0=D,y1=CD; // CD is overall Y from origin, not span
 add('R','天井端部材 手前',[0,y0,H-jh],[L,rim,jh],'X');
 add('R','天井端部材 奥',[0,y1-rim,H-jh],[L,rim,jh],'X');
 for(const x of ranges(L,jw,jp)){
   const a=y0+rim-emb+fit,b=y1-rim+emb-fit;
   add('C','野縁（Y方向）',[x,a,H-jh],[jw,b-a,jh],'Y',[{end:'手前',target:'天井端部材',embed:emb,clearance:fit},{end:'奥',target:'天井端部材',embed:emb,clearance:fit}]);
 }
 // Only board vertical seams, with actual covered Z interval. Horizontal seam blocking not generated.
 const verticalSeams=[];for(let x=BG+BW;x<L-BG-E;x+=BW)verticalSeams.push(x);
 const wallWood=parts.filter(q=>q.material==='壁木下地');
 const uncovered=verticalSeams.filter(x=>!wallWood.some(q=>['間柱','開口左縦枠','開口右縦枠'].includes(q.kind)&&x>=q.origin[0]-E&&x<=q.origin[0]+q.size[0]+E&&q.origin[2]<=t+fit+E&&q.origin[2]+q.size[2]>=H-t-fit-E));
 if(uncovered.length)warnings.push('縦目地の通し下地を未確認：X='+uncovered.join('、')+' mm。開口部の短材・補強下地も個別確認。');
 if(sheetSources.some(q=>q.fragments.length>1))warnings.push('開口を矩形切片に分けた概算です。切片間の目地受け・刃厚・一体切欠きの施工仕様は別途確認。');
 if(BH<H-2*BG)warnings.push('横目地が発生します。横目地受け材は自動配置していません。');
 if(emb>0)warnings.push('飲み込みは指定方向の理論的な矩形重なりのみです。溝・欠き込み強度と工具Rは未検証。');
 const unique=[...new Set(warnings)];
 const boardArea=sum(parts.filter(q=>q.material==='石膏ボード'),q=>q.size[0]*q.size[2])/1e6;
 const cutLength=q=>q.axis==='X'?q.size[0]:q.axis==='Y'?q.size[1]:q.axis==='Z'?q.size[2]:0;
 const wood=parts.filter(q=>q.axis!=='XZ'),order=Math.ceil(sheetSources.length*(1+reserve/100)-E);
 const grouped=Object.values(parts.reduce((m,q)=>{const key=[q.kind,q.size.join('×')].join('|');if(!m[key])m[key]={kind:q.kind,material:q.material,size:q.size,qty:0,ids:[]};m[key].qty++;m[key].ids.push(q.id);return m},{}));
 return {L,H,D,CD,opening:o,parts,grouped,woodCount:wood.length,woodLength:sum(wood,cutLength)/1000,boardArea,boardCount:sheetSources.length,order,sheets:sheetSources,warnings:unique,units:'mm',coordinateSystem:'X wall length / Y room depth / Z up',schemaVersion:1};
}
// Adapter for the existing winder geometry. Legacy XY is local plan geometry;
 // origin and orientation in the building are explicit, not assumed.
function winderParts(result, origin=[0,0,0], rotationDeg=0){
 if(!result||!Array.isArray(result.boards)||origin.length!==3||!origin.every(Number.isFinite)||!Number.isFinite(rotationDeg))throw Error('階段の座標条件を確認してください。');
 const a=rotationDeg*Math.PI/180,c=Math.cos(a),s=Math.sin(a);
 return result.boards.map(b=>{
   const footprint=b.pts.map(([x,y])=>[x*c-y*s+origin[0],x*s+y*c+origin[1]]);
   const xs=footprint.map(p=>p[0]),ys=footprint.map(p=>p[1]);
   const x=Math.min(...xs),y=Math.min(...ys),z=origin[2]+b.bottom;
   return part('ST-'+b.step,'回り踏板','階段木材',[x,y,z],[Math.max(...xs)-x,Math.max(...ys)-y,b.level-b.bottom],'XY',b.faces.map(f=>({...f,embed:result.d})),{shape:'polygon-prism',footprint,referenceRotationDeg:rotationDeg,sourceStep:b.step});
 });
}
const api={defaults,part,bounds,overlap,subtract,ranges,compute,winderParts};if(typeof module!=='undefined')module.exports=api;else root.HouseCAD=api;
})(typeof globalThis!=='undefined'?globalThis:this);
