/* Dimensioned shop-drawing SVG fragments; all labels derive from Calc.winder. */
(function(root){
const A=i=>String.fromCharCode(65+i);
const F=n=>(Math.round(n*100)/100).toLocaleString('ja-JP',{maximumFractionDigits:2});
const edgeName=(p,i)=>A(i)+'–'+A((i+1)%p.pts.length);
const innerEdge=(p,r,i)=>[p.pts[i],p.pts[(i+1)%p.pts.length]].every(q=>Math.max(Math.abs(q[0]),Math.abs(q[1]))<=r.b+1e-6);
const ln=(a,b,stroke='#406c85',dash='')=>'<line x1="'+a[0]+'" y1="'+a[1]+'" x2="'+b[0]+'" y2="'+b[1]+'" stroke="'+stroke+'" stroke-width="1.25" '+(dash?'stroke-dasharray="'+dash+'"':'')+'/>';
const txt=(x,y,t,anchor='middle',size=14,color='#243c42')=>'<text x="'+x+'" y="'+y+'" font-size="'+size+'" font-family="system-ui,sans-serif" font-weight="650" text-anchor="'+anchor+'" fill="'+color+'" paint-order="stroke" stroke="#f9fbf8" stroke-width="3.5" stroke-linejoin="round">'+t+'</text>';
const poly=(pts,project,color,stroke='#805b36')=>'<polygon points="'+pts.map(q=>project(q).join(',')).join(' ')+'" fill="'+color+'" stroke="'+stroke+'" stroke-width="1.4" stroke-linejoin="round"/>';
const point=(q,id)=>'<circle cx="'+q[0]+'" cy="'+q[1]+'" r="3" fill="#255747"/>'+txt(q[0]+8,q[1]-7,id,'start',13,'#255747');
function dim(p,q,offset,lab,normal=null){
 const dx=q[0]-p[0],dy=q[1]-p[1],len=Math.hypot(dx,dy)||1;
 const u=normal||[dy/len,-dx/len], a=[p[0]+offset*u[0],p[1]+offset*u[1]],b=[q[0]+offset*u[0],q[1]+offset*u[1]],m=[(a[0]+b[0])/2,(a[1]+b[1])/2];
 return ln(p,[a[0]+u[0]*5,a[1]+u[1]*5])+ln(q,[b[0]+u[0]*5,b[1]+u[1]*5])+ln(a,b)+ln([a[0]-u[0]*4-dx/len*4,a[1]-u[1]*4-dy/len*4],[a[0]+u[0]*4+dx/len*4,a[1]+u[1]*4+dy/len*4])+ln([b[0]-u[0]*4-dx/len*4,b[1]-u[1]*4-dy/len*4],[b[0]+u[0]*4+dx/len*4,b[1]+u[1]*4+dy/len*4])+txt(m[0]+u[0]*10,m[1]+u[1]*10+4,lab,'middle',14,'#24556e');
}
function full(p,r,color){
 const xs=p.pts.map(q=>q[0]),ys=p.pts.map(q=>q[1]),x0=Math.min(...xs),x1=Math.max(...xs),y0=Math.min(...ys),y1=Math.max(...ys);
 const scale=Math.min(400/(x1-x0||1),228/(y1-y0||1)), w=(x1-x0)*scale,h=(y1-y0)*scale;
 const x=340-w/2,y=198-h/2,project=([a,b])=>[x+(a-x0)*scale,y+(b-y0)*scale], pts=p.pts.map(project);
 const orientation=p.pts.reduce((s,q,i)=>{const a=p.pts[(i+1)%p.pts.length];return s+q[0]*a[1]-a[0]*q[1]},0)>0?1:-1;
 let d=poly(p.pts,project,'#b66c3e')+poly(p.visible,project,color);
 d+=dim([x,y],[x+w,y],38,'素材幅 '+F(p.blankW),[0,-1])+dim([x,y],[x,y+h],45,'素材高 '+F(p.blankH),[-1,0]);
 p.pts.forEach((q,i)=>{
   const a=pts[i],b=pts[(i+1)%pts.length];if(innerEdge(p,r,i))return;
   const dx=b[0]-a[0],dy=b[1]-a[1],l=Math.hypot(dx,dy)||1;
   const normal=[orientation*dy/l,-orientation*dx/l], offset=18;
   d+=dim(a,b,offset,edgeName(p,i)+' '+F(p.edge[i].length),normal);
 });
 pts.forEach((q,i)=>{if(Math.max(Math.abs(p.pts[i][0]),Math.abs(p.pts[i][1]))>r.b+1e-6)d+=point(q,A(i))});
 // Row of angles, tied to lettered corners. No saw-bevel assumption.
 d+=txt(16,379,'内角（輪郭角度）','start',13);
 const angles=p.edge.map((e,i)=>A(i)+' '+F(e.angle)+'°');
 d+=txt(16,400,angles.join('　'),'start',14,'#255747');
 return d;
}
function inner(p,r,color){
 const h=r.h,b=r.b,sign=r.sign,id='post-clip-'+p.step;
 // Display enough of both faces while keeping all signed nose coordinates.
 const xmin=sign===1?-h*.35:-h*1.35,xmax=sign===1?h*1.35:h*.35,ymin=-h*1.05,ymax=h*1.35;
 const sc=Math.min(325/(xmax-xmin),278/(ymax-ymin)),x=30,y=20,project=([a,b])=>[x+(a-xmin)*sc,y+(b-ymin)*sc];
 const post=[[-h,-h],[h,-h],[h,h],[-h,h]],core=[[-b,-b],[b,-b],[b,b],[-b,b]];
 let d='<defs><clipPath id="'+id+'"><rect x="20" y="12" width="360" height="307"/></clipPath></defs><g clip-path="url(#'+id+')">';
 d+=poly(post,project,'#dce5df','#64786e')+poly(core,project,'#b4c7bc','#64786e')+poly(p.pts,project,'#b66c3e')+poly(p.visible,project,color);
 d+='<polygon points="'+post.map(q=>project(q).join(',')).join(' ')+'" fill="none" stroke="#385f54" stroke-dasharray="5 4" stroke-width="1.5"/>';
 d+='<polygon points="'+core.map(q=>project(q).join(',')).join(' ')+'" fill="none" stroke="#ad5632" stroke-dasharray="4 3" stroke-width="1.2"/>';
 p.pts.forEach((q,i)=>{if(Math.max(Math.abs(q[0]),Math.abs(q[1]))<=b+1e-6)d+=point(project(q),A(i))});
 d+='</g>';
 // Callout rows ordered by their projected midpoint, ensuring labels remain readable.
 const innerEdges=p.pts.map((q,i)=>i).filter(i=>innerEdge(p,r,i)).map(i=>{const a=project(p.pts[i]),b=project(p.pts[(i+1)%p.pts.length]);return {i,a,b,m:[(a[0]+b[0])/2,(a[1]+b[1])/2]}}).sort((a,b)=>a.m[1]-b.m[1]);
 d+=txt(408,26,'親柱側の切断寸法','start',15);
 innerEdges.forEach((q,j)=>{const yy=60+j*47;d+=ln(q.a,q.b,'#24556e')+ln(q.m,[385,yy-5],'#24556e','3 2')+ln([385,yy-5],[401,yy-5],'#24556e')+txt(408,yy,edgeName(p,q.i)+'  '+F(p.edge[q.i].length)+' mm','start',15,'#24556e')+txt(408,yy+19,A(q.i)+' '+F(p.edge[q.i].angle)+'° / '+A((q.i+1)%p.pts.length)+' '+F(p.edge[(q.i+1)%p.pts.length].angle)+'°','start',12)});
 const startY=60+innerEdges.length*47+16;
 d+=txt(408,startY,'親柱 '+F(r.a)+'角','start',14)+txt(408,startY+22,'飲み込み '+F(r.d)+' mm','start',14,'#ad5632')+txt(408,startY+44,'溝底 柱芯から '+F(r.b)+' mm','start',14);
 p.faces.forEach((f,j)=>d+=txt(408,startY+69+j*21,f.face+'  '+F(f.from)+'〜'+F(f.to)+' mm','start',12));
 d+=txt(20,339,'破線：柱面と溝底　　寸法は mm','start',12);
 return d;
}
function stock(p,r){
 // All views use exact geometry, identical scale and a common post-centre origin.
 const all=[...p.ship,...p.target,...p.pts,...p.visible],xs=all.map(q=>q[0]),ys=all.map(q=>q[1]);
 const x0=Math.min(...xs),x1=Math.max(...xs),y0=Math.min(...ys),y1=Math.max(...ys);
 const scale=Math.min(400/(x1-x0||1),230/(y1-y0||1)),x=340-(x1-x0)*scale/2,y=195-(y1-y0)*scale/2;
 const project=([a,b])=>[x+(a-x0)*scale,y+(b-y0)*scale];
 let out=poly(p.ship,project,'#f5c17d','#bd751e')+poly(p.pts,project,'#a0c7e3','#256495')+poly(p.visible,project,'#edf2ef','#3b5449');
 if(r.errorX||r.errorY)out+='<polygon points="'+p.target.map(q=>project(q).join(',')).join(' ')+'" fill="none" stroke="#aa283d" stroke-width="2.3" stroke-dasharray="6 4" stroke-linejoin="round"/>';
 const orientation=p.ship.reduce((s,q,i)=>{const a=p.ship[(i+1)%p.ship.length];return s+q[0]*a[1]-a[0]*q[1]},0)>0?1:-1;
 const sx=p.ship.map(q=>q[0]),sy=p.ship.map(q=>q[1]),mn=project([Math.min(...sx),Math.min(...sy)]),mx=project([Math.max(...sx),Math.max(...sy)]);
 out+=dim([mn[0],mn[1]],[mx[0],mn[1]],42,'出荷素材 X '+F(p.shipW),[0,-1])+dim([mn[0],mn[1]],[mn[0],mx[1]],48,'Y '+F(p.shipH),[-1,0]);
 for(let i=0;i<p.ship.length;i++){const a=p.ship[i],b=p.ship[(i+1)%p.ship.length],limit=r.W+r.side+r.allowance;
  const isX=Math.abs(Math.abs(a[0])-limit)<1e-6&&Math.abs(Math.abs(b[0])-limit)<1e-6;
  const isY=Math.abs(a[1]-limit)<1e-6&&Math.abs(b[1]-limit)<1e-6;
  if(!isX&&!isY)continue;
  const A=project(a),B=project(b),dx=B[0]-A[0],dy=B[1]-A[1],l=Math.hypot(dx,dy)||1;
  out+=dim(A,B,16,(isX?'X側 ':'Y側 ')+F(p.shipEdge[i].length),[orientation*dy/l,-orientation*dx/l]);
 }
 out+=txt(20,367,'外周余長 '+F(r.allowance)+' mm ／ 側板飲み込み '+F(r.side)+' mm','start',15);
 out+=txt(20,390,'現場差：X '+F(r.errorX)+' mm　Y '+F(r.errorY)+' mm','start',14);
 return out;
}
const api={full,inner,innerEdge,stock};if(typeof module!=='undefined')module.exports=api;else root.WinderDrawing=api;
})(typeof globalThis!=='undefined'?globalThis:this);
