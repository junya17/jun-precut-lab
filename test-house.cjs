const assert=require('node:assert/strict');
const H=require('./dist/house.js');
let count=0;
const test=(name,fn)=>{fn();count++;console.log('PASS '+name)};
const near=(a,b)=>assert.ok(Math.abs(a-b)<1e-6,`${a} != ${b}`);
const board=r=>r.parts.filter(p=>p.axis==='XZ');
const wood=r=>r.parts.filter(p=>p.axis!=='XZ');
const collision=(a,b)=>a.origin.every((v,i)=>Math.min(v+a.size[i],b.origin[i]+b.size[i])-Math.max(v,b.origin[i])>1e-7);
function validate(r){
 assert.equal(new Set(r.parts.map(p=>p.id)).size,r.parts.length);
 for(const p of r.parts){assert.ok(p.size.every(v=>v>0&&Number.isFinite(v)));assert.ok(p.origin.every(Number.isFinite));assert.equal(p.origin.length,3);assert.equal(p.rotation.length,3);}
 for(let i=0;i<r.parts.length;i++)for(let j=i+1;j<r.parts.length;j++)assert.ok(!collision(r.parts[i],r.parts[j]),r.parts[i].id+' collides with '+r.parts[j].id);
 near(r.boardArea,board(r).reduce((s,p)=>s+p.size[0]*p.size[2],0)/1e6);
 assert.equal(r.grouped.reduce((n,g)=>n+g.qty,0),r.parts.length);
 assert.equal(r.woodCount,wood(r).length);
 for(const p of board(r))assert.ok(r.sheets.some(s=>s.id===p.source&&s.fragments.includes(p.id)&&p.cutOffset[0]>=0&&p.cutOffset[1]>=0&&p.cutOffset[0]+p.size[0]<=s.w+1e-7&&p.cutOffset[1]+p.size[2]<=s.h+1e-7));
}
test('default geometry, distinct IDs, no unintended intersecting solid boxes',()=>validate(H.compute({})));
test('no opening, exact material area, continuous plates',()=>{const r=H.compute({opening:'none',boardGap:0,fit:0});validate(r);near(r.boardArea,3640*2400/1e6);assert.equal(r.boardCount,4);assert.equal(r.order,5);assert.equal(r.parts.filter(p=>p.kind==='上枠'||p.kind==='下枠').length,2);assert.equal(r.parts.filter(p=>p.kind==='間柱').length,9);});
test('window clear dimensions, board area and no framing inside aperture',()=>{const r=H.compute({boardGap:0});validate(r);assert.deepEqual(r.opening,{x:1190,z:790,w:1220,h:1020});near(r.boardArea,(3640*2400-1220*1020)/1e6);const o=r.opening;const hole={origin:[o.x,-12.5,o.z],size:[o.w,117.5,o.h]};assert.ok(r.parts.every(p=>!collision(p,hole)));});
test('door has split bottom plate and board cutout from finished floor',()=>{const r=H.compute({opening:'door',openingH:2000,boardGap:0});validate(r);assert.equal(r.opening.z,0);assert.equal(r.parts.filter(p=>p.kind.startsWith('下枠')).length,2);near(r.boardArea,(3640*2400-1220*2010)/1e6);});
test('joint insertions and clearance alter cut lengths and origin as specified',()=>{const r=H.compute({opening:'none',embed:10,fit:2});const stud=r.parts.find(p=>p.kind==='間柱');near(stud.origin[2],22);near(stud.size[2],2400-60+20-4);assert.equal(stud.joints[0].embed,10);const joist=r.parts.find(p=>p.axis==='Y');near(joist.size[1],2730-105-60+20-4);assert.ok(r.warnings.some(w=>w.includes('飲み込み')));});
test('ceiling and wall extents are in shared XYZ',()=>{const r=H.compute({opening:'none',length:4550,ceilingDepth:3640,height:2700,fit:0});validate(r);const q=r.parts.filter(p=>p.material==='天井木下地');near(Math.min(...q.map(p=>p.origin[1])),105);near(Math.max(...q.map(p=>p.origin[1]+p.size[1])),3640);near(Math.max(...q.map(p=>p.origin[2]+p.size[2])),2700);});
test('multiple horizontal board rows and stock sheet conservation',()=>{const r=H.compute({boardH:1820,boardGap:0});validate(r);near(r.boardArea,(3640*2400-1220*1020)/1e6);assert.ok(r.warnings.some(w=>w.includes('横目地')));assert.ok(r.sheets.every(s=>s.w<=910&&s.h<=1820));});
test('arbitrary openings and sizes do not overlap material',()=>{for(const x of [250,620,1400,2100])for(const opening of ['window','door'])for(const g of [0,10]){const r=H.compute({opening,openingX:x,openingW:600,openingH:1000,frameGap:g,fit:0,boardW:900,boardH:1800});validate(r);}});
test('invalid inputs rejected',()=>{for(const x of [{length:''},{height:0},{openingX:0},{openingH:5000},{embed:30},{ceilingDepth:120},{pitch:0},{opening:'unknown'}])assert.throws(()=>H.compute(x));});
console.log(count+' housing calculation tests passed');
test('legacy winder adapter preserves height, footprint and rotation',()=>{const C=require('./dist/calc.js');const old=C.winder({width:800,height:2840,risers:15,turnSteps:3,direction:'right',post:105,depth:15,thickness:36,start:1});const ps=H.winderParts(old,[1000,2000,300],90);assert.equal(ps.length,3);near(ps[0].origin[2],old.boards[0].bottom+300);near(ps[0].size[2],36);old.boards[0].pts.forEach(([x,y],i)=>{near(ps[0].footprint[i][0],1000-y);near(ps[0].footprint[i][1],2000+x)});assert.equal(ps[0].shape,'polygon-prism')});
console.log(count+' total housing/adapter tests passed');
