const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const C=require('./dist/calc'),D=require('./dist/winder-drawing');
const b={width:800,height:2840,risers:15,turnSteps:3,direction:'right',post:105,depth:15,thickness:36,start:1,sideDepth:15,nose:15};
const near=(a,b)=>assert.ok(Math.abs(a-b)<1e-6,`${a} != ${b}`);
const inner=(pts,r)=>pts.filter(q=>Math.max(Math.abs(q[0]),Math.abs(q[1]))<=r.b+1e-7);
let count=0;
for(const turnSteps of [3,4,6])for(const direction of ['right','left'])for(const allowance of [0,10,30])for(const nose of [0,15])for(const [errorX,errorY] of [[0,0],[5,-5],[15,-20],[-20,30],[100,-100],[-100,100]]){
 const base={...b,turnSteps,direction,nose};
 const r=C.winder({...base,allowance,errorX,errorY}),plain=C.winder(base);
 const mirror=C.winder({...base,direction:direction==='right'?'left':'right',allowance,errorX,errorY});
 for(const [i,p] of r.boards.entries()){
  const o=plain.boards[i],m=mirror.boards[i];
  assert.deepEqual(p.pts,o.pts);assert.deepEqual(p.visible,o.visible);assert.deepEqual(p.faces,o.faces);
  assert.deepEqual(inner(p.ship,r),inner(o.pts,r));assert.deepEqual(inner(p.target,r),inner(o.pts,r));
  near(p.shipArea,m.shipArea);near(p.targetW,m.targetW);near(p.shipW,m.shipW);
  assert.ok(p.shipArea>=p.area-1e-6);assert.ok(p.shipW>=p.blankW-1e-6);assert.ok(p.shipH>=p.blankH-1e-6);
  for(const [pts,edges] of [[p.ship,p.shipEdge],[p.target,p.targetEdge]]){
   assert.ok(pts.every(q=>q.every(Number.isFinite)));
   near(edges.reduce((n,e)=>n+e.angle,0),(pts.length-2)*180);
   const front=pts[0],angle=p.lo*Math.PI/180;near(r.sign*front[0]*Math.sin(angle)-front[1]*Math.cos(angle),nose);
  }
  if(allowance===0)assert.deepEqual(p.ship,p.pts);
  if(!errorX&&!errorY)assert.deepEqual(p.target,p.pts);
  const drawing=D.stock(p,r);assert.ok(!/NaN|Infinity|undefined/.test(drawing));assert.ok(drawing.includes('出荷素材'));
 }
 for(const a of r.adjustments){near(a.trim,Math.max(0,allowance-a.error));near(a.shortage,Math.max(0,a.error-allowance));near(a.engagement,Math.min(r.side,Math.max(0,r.side+allowance-a.error)));near(a.gap,Math.max(0,a.error-allowance-r.side));}
 near(r.stockArea,r.boards.reduce((a,p)=>a+p.shipW*p.shipH,0));count++;
}
for(const invalid of [{allowance:-1},{allowance:31},{errorX:101},{errorY:-101},{allowance:''}])assert.throws(()=>C.winder({...b,...invalid}));
const r=C.winder({...b,allowance:10,errorX:5,errorY:15});assert.equal(r.adjustments[0].trim,5);assert.equal(r.adjustments[0].engagement,15);assert.equal(r.adjustments[1].shortage,5);assert.equal(r.adjustments[1].engagement,10);
const zero=C.winder({...b,sideDepth:0,allowance:10,errorX:15});assert.equal(zero.adjustments[0].gap,5);assert.equal(zero.adjustments[0].ok,false);
// Screen-state integration using the actual view builder, not a browser.
const fake={classList:{toggle(){}},addEventListener(){},setAttribute(){},innerHTML:'',textContent:''},doc={getElementById(){return fake},querySelectorAll(){return []}};
const ctx=vm.createContext({document:doc,console,localStorage:{getItem(){return null}},HouseCAD:require('./dist/house'),Calc:C,WinderDrawing:D});
vm.runInContext(fs.readFileSync('dist/app.js','utf8').replace(/open\('house'\);\s*$/,''),ctx);
ctx.r=r;const v=vm.runInContext('winderView(r)',ctx);
for(const t of ['飲み込み不足・加工保留','現場調整・飲み込み確認','出荷輪郭・現場目標','踏板材料拾い出し','出荷輪郭の座標・切断寸法','4輪郭・出荷素材 CSV'])assert.ok(v.html.includes(t),t);
assert.ok(!/NaN|undefined/.test(v.html));assert.ok(v.stockCsv.includes('現場目標'));assert.ok(v.stockCsv.includes('要確認'));
vm.runInContext("active='winder';renderForm()",ctx);for(const x of ['f-allowance','f-errorX','f-errorY'])assert.ok(fake.innerHTML.includes(x),x);
console.log(count+' condition combinations, invalid inputs and UI render integration passed');
