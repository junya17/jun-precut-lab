const assert=require('node:assert/strict');const Calc=require('./dist/calc.js');
const w=Calc.wall({length:3640,height:2400,width:30,pitch:455,ends:'both'});assert.deepEqual(w.c,[15,455,910,1365,1820,2275,2730,3185,3625]);assert.equal(w.total,21600);
assert.deepEqual(Calc.wall({length:500,height:2400,width:30,pitch:455,ends:'none'}).c,[455]);
const s=Calc.stairs({height:2800,run:3300,steps:15});assert.equal(s.n,15);assert.equal(s.r*15,2800);assert.ok(Math.abs(s.t*14-3300)<1e-8);
const b=Calc.board({width:3640,height:2400,boardWidth:910,boardHeight:1820,orientation:'portrait',reserve:10});assert.equal(b.count,8);assert.equal(b.order,9);assert.deepEqual(b.grouped,{'910×1820':4,'910×580':4});assert.equal(b.cells.reduce((sum,p)=>sum+p.w*p.h,0),3640*2400);
const c=Calc.cut({stock:4000,kerf:3,parts:[{length:1800,qty:2}]});assert.equal(c.bins.length,1);assert.equal(c.offcut,394);assert.equal(c.kerfLoss,6);
const d=Calc.cut({stock:4000,kerf:3,parts:[{length:4000,qty:1},{length:1997,qty:1},{length:2000,qty:1}]});assert.equal(d.bins.length,2);assert.equal(d.offcut,0);assert.equal(d.kerfLoss,3);assert.equal(d.total,d.useful+d.offcut+d.kerfLoss);
assert.throws(()=>Calc.cut({stock:4000,kerf:3,parts:[{length:3999,qty:1}]}));
assert.throws(()=>Calc.stairs({height:2800,run:3300,steps:0}));assert.throws(()=>Calc.wall({length:100,height:2400,width:60,pitch:455,ends:'both'}));
console.log('All calculation tests passed');
const base={width:800,height:2840,risers:15,turnSteps:3,direction:'right',post:105,depth:15,thickness:36,start:1};
const near=(a,b)=>assert.ok(Math.abs(a-b)<1e-7,`${a} != ${b}`);
for(const n of [3,4,6]){
 const r=Calc.winder({...base,turnSteps:n}),l=Calc.winder({...base,turnSteps:n,direction:'left'});
 assert.equal(r.boards.length,n);near(r.da*n,90);near(r.area,800**2-37.5**2);
 near(r.boards.reduce((s,b)=>s+b.visibleArea,0),800**2-52.5**2);
 near(r.boards.reduce((s,b)=>s+b.area-b.visibleArea,0),52.5**2-37.5**2);
 for(let i=0;i<n;i++){const b=r.boards[i],lb=l.boards[i];near(b.level,(i+1)*2840/15);near(b.level-b.bottom,36);near(b.area,lb.area);near(b.edge.reduce((s,e)=>s+e.angle,0),(b.pts.length-2)*180);
 b.pts.forEach((q,j)=>{near(q[0],-lb.pts[j][0]);near(q[1],lb.pts[j][1]);near(b.edge[j].length,lb.edge[j].length);});
 if(i<n-1){near(b.hi,r.boards[i+1].lo);}
 }
 for(const face of ['X＋面','Y＋面']) {const ranges=r.boards.flatMap(p=>p.faces.filter(f=>f.face===face)).sort((a,b)=>a.from-b.from);near(ranges[0].from,0);near(ranges.at(-1).to,52.5);ranges.forEach((q,i)=>{if(i)near(q.from,ranges[i-1].to);});}
}
const w3=Calc.winder(base);near(w3.boards[0].pts[1][1],800*Math.tan(Math.PI/6));near(w3.boards[0].bottom,2840/15-36);near(w3.boards[0].faces[0].to,52.5*Math.tan(Math.PI/6));
assert.equal(w3.boards[1].pts.length,6);assert.ok(w3.boards[1].edge.some(e=>e.angle===270));assert.equal(w3.boards[1].faces.length,2);
near(Calc.winder({...base,start:4}).boards[0].level,4*2840/15);near(Calc.winder({...base,depth:0}).area,800**2-52.5**2);
for(const invalid of [{depth:52.5},{turnSteps:5},{start:14},{thickness:200},{direction:'unknown'},{width:''}])assert.throws(()=>Calc.winder({...base,...invalid}));
console.log('Winder geometry tests passed (3/4/6 steps, both turns, areas, face intervals, heights, angle sums, validation)');
const D=require('./dist/winder-drawing.js');
for(const steps of [3,4,6])for(const direction of ['right','left'])for(const nose of [0,10,20])for(const sideDepth of [0,15]){
 const r=Calc.winder({...base,turnSteps:steps,direction,nose,sideDepth});
 for(const p of r.boards){
  near(p.edge.reduce((s,e)=>s+e.angle,0),(p.pts.length-2)*180);
  assert.ok(p.area>=p.visibleArea);
  assert.ok(p.pts.every(q=>q.every(Number.isFinite)));
  const front=p.pts[0],rad=p.lo*Math.PI/180,sign=r.sign;
  near(sign*front[0]*Math.sin(rad)-front[1]*Math.cos(rad),nose);
  near(Math.max(Math.abs(front[0]),Math.abs(front[1])),r.W+sideDepth);
  const rear=p.pts.filter(q=>Math.max(Math.abs(q[0]),Math.abs(q[1]))<=r.b+1e-6);
  assert.ok(rear.length>=2);
  for(const f of p.faces)assert.ok(f.from>=-r.h-1e-7&&f.to<=r.h+1e-7&&f.to>f.from);
  const drawing=D.full(p,r,'#d1b389')+D.inner(p,r,'#d1b389');assert.ok(!/NaN|Infinity|undefined/.test(drawing));
  for(let i=0;i<p.edge.length;i++){const edge=String.fromCharCode(65+i)+'–'+String.fromCharCode(65+(i+1)%p.edge.length);assert.ok(drawing.includes(edge),edge);}
 }
}
assert.throws(()=>Calc.winder({...base,nose:38}));assert.throws(()=>Calc.winder({...base,sideDepth:41}));
console.log('Dimensioned winder drawings and allowances: 36 configurations passed');
