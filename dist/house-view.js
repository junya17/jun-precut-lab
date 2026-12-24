/* SVG orthographic and orbitable isometric projections of the same CAD boxes. */
function houseForm(){
 return '<div class="house-section">基準寸法・壁下地</div>'+field('length','壁の長さ X','mm',[2730,3640,4550])+field('height','壁の高さ Z','mm',[2400,2700])+'<div class="row2">'+field('depth','壁下地奥行 Y','mm',[90,105])+field('plate','上下枠の厚さ','mm',[30,45])+'</div><div class="row2">'+field('stud','間柱幅','mm',[30,45])+field('pitch','間柱芯ピッチ','mm',[303,455])+'</div><div class="house-section">開口部</div>'+select('opening','開口タイプ',[['none','なし'],['window','窓'],['door','建具（床から）']])+field('openingX','枠外寸 左端 X','mm')+'<div class="row2">'+field('openingW','枠外幅','mm')+field('openingH','枠外高さ','mm')+'</div>'+field('sill','窓枠外 下端 Z（建具では無効）','mm')+field('frameGap','枠との逃げ（各辺）','mm')+'<div class="house-section">接合・公差</div><div class="row2">'+field('embed','木下地端部の飲み込み','mm',[0,5,10])+field('fit','端部の逃げ（片側）','mm',[0,1,2])+'</div><div class="hint">加工長＝面間距離＋両端の飲み込み−両端の逃げ。開口横枠への短間柱は飲み込みなし。</div><div class="house-section">石膏ボード（壁片面）</div><div class="row2">'+field('boardW','原板 幅','mm',[910])+field('boardH','原板 長さ','mm',[1820,2420,2730])+'</div><div class="row2">'+field('boardT','厚さ','mm',[9.5,12.5,15])+field('boardGap','外周の隙間','mm',[0,3,5])+'</div>'+field('reserve','発注予備率','%',[0,5,10])+'<div class="house-section">天井木下地</div>'+field('ceilingDepth','全体の奥行 Y','mm',[1820,2730,3640],'壁の原点から奥側まで。壁奥面から端部材を配置。高さは壁上端に合わせる。')+'<div class="row2">'+field('joistW','野縁 幅','mm',[30,40])+field('joistH','野縁 高さ','mm',[30,40])+'</div><div class="row2">'+field('joistPitch','野縁 芯ピッチ','mm',[303,455])+field('ceilingRim','端部材の幅','mm',[30,45])+'</div><div class="note">壁1面＋天井1区画の非構造下地モデルです。構造、防火、耐火、固定方法、荷重、吊り木・野縁受け、設備貫通、現場公差は未検証。加工用確定図ではありません。</div><div class="house-section">表示</div>'+select('view','図面',[['3d','3D アイソメ'],['wall','壁立面 XZ'],['ceiling','天井伏図 XY']])+select('layer','表示する部材',[['all','全部材'],['frame','壁下地・天井'],['wall','壁下地のみ'],['board','石膏ボードのみ'],['ceiling','天井のみ']])+select('angle','3D視点',[['45','斜め 正面右'],['-45','斜め 正面左'],['135','斜め 背面右'],['-135','斜め 背面左']]);
}
const houseColors={'壁木下地':'#b78a58','石膏ボード':'#98bdb1','天井木下地':'#8099a8'};
function houseDrawing(r,s){
 const isBoard=q=>q.material==='石膏ボード',isCeil=q=>q.material==='天井木下地';
 const show=q=>s.layer==='all'||(s.layer==='frame'&&!isBoard(q))||(s.layer==='wall'&&!isBoard(q)&&!isCeil(q))||(s.layer==='board'&&isBoard(q))||(s.layer==='ceiling'&&isCeil(q));
 const parts=r.parts.filter(show);
 const asPoint=(x,y,z)=>[x,y,z], view=s.view, a=Number(s.angle)*Math.PI/180;
 const project=view==='wall'?([x,y,z])=>[x,-z]:view==='ceiling'?([x,y,z])=>[x,y]:([x,y,z])=>[x*Math.cos(a)-y*Math.sin(a),-.45*(x*Math.sin(a)+y*Math.cos(a))-z*.88];
 const cube=(o,d)=>[[0,0,0],[1,0,0],[1,1,0],[0,1,0],[0,0,1],[1,0,1],[1,1,1],[0,1,1]].map(v=>v.map((n,i)=>o[i]+n*d[i]));
 const all=cube([0,-Number(s.boardT),0],[r.L,r.CD+Number(s.boardT),r.H]).map(project);
 const minX=Math.min(...all.map(p=>p[0])),maxX=Math.max(...all.map(p=>p[0])),minY=Math.min(...all.map(p=>p[1])),maxY=Math.max(...all.map(p=>p[1]));
 const scale=Math.min(660/(maxX-minX||1),340/(maxY-minY||1)), ox=(740-(maxX-minX)*scale)/2,oy=(420-(maxY-minY)*scale)/2;
 const xy=p=>{const [x,y]=project(p);return [ox+(x-minX)*scale,oy+(y-minY)*scale]};
 const poly=(ps,fill,stroke,op=1)=>'<polygon points="'+ps.map(p=>xy(p).join(',')).join(' ')+'" fill="'+fill+'" stroke="'+stroke+'" stroke-width=".8" opacity="'+op+'"/>';
 let d='';
 if(view==='wall'){
   d+=poly([[0,0,0],[r.L,0,0],[r.L,0,r.H],[0,0,r.H]],'none','#82938c');
   if(r.opening){const o=r.opening;d+=poly([[o.x,0,o.z],[o.x+o.w,0,o.z],[o.x+o.w,0,o.z+o.h],[o.x,0,o.z+o.h]],'#fff','#bf5b30')}
   for(const q of parts.filter(q=>!isCeil(q)).sort((a,b)=>Number(isBoard(a))-Number(isBoard(b)))){const [x,y,z]=q.origin,[w,t,h]=q.size;d+=poly([[x,y,z],[x+w,y,z],[x+w,y,z+h],[x,y,z+h]],houseColors[q.material],'#64746a',isBoard(q)&&s.layer==='all'?.48:1)}
 }else if(view==='ceiling'){
   d+=poly([[0,0,0],[r.L,0,0],[r.L,r.CD,0],[0,r.CD,0]],'none','#82938c');
   for(const q of parts.filter(isCeil)){const [x,y,z]=q.origin,[w,t,h]=q.size;d+=poly([[x,y,z],[x+w,y,z],[x+w,y+t,z],[x,y+t,z]],houseColors[q.material],'#526a79')}
 }else{
   const faces=[[0,1,2,3],[4,5,6,7],[0,1,5,4],[1,2,6,5],[2,3,7,6],[3,0,4,7]];
   // Painter sort individual faces, far to near, using projection depth.
   const depth=([x,y,z])=>x*Math.sin(a)+y*Math.cos(a)-z*.45/.88;
   const fs=parts.flatMap(q=>faces.map((f,i)=>{const ps=f.map(n=>cube(q.origin,q.size)[n]);return {ps,q,i,sort:ps.reduce((v,p)=>v+depth(p),0)/4}})).sort((a,b)=>b.sort-a.sort);
   for(const f of fs)d+=poly(f.ps,houseColors[f.q.material],f.i===1?'#5b716b':'#786b5b',isBoard(f.q)&&s.layer==='all'?.25:.94);
 }
 if(view==='wall'){
  const A=xy([0,0,0]),B=xy([r.L,0,0]),T=xy([0,0,r.H]);
  d+=hdim(A[0],B[0],A[1]+27,fmt(r.L)+' mm')+vdim(A[0]-22,T[1],A[1],fmt(r.H)+' mm');
  if(r.opening){const o=r.opening,P=xy([o.x,0,o.z]),Q=xy([o.x+o.w,0,o.z+o.h]);if(Q[0]-P[0]>65&&P[1]-Q[1]>35)d+=txt((P[0]+Q[0])/2,(P[1]+Q[1])/2,fmt(o.w)+' × '+fmt(o.h),12,'middle','#8c4e2d');}
 }else if(view==='ceiling'){const A=xy([0,0,0]),B=xy([r.L,r.CD,0]);d+=hdim(A[0],B[0],A[1]-21,fmt(r.L)+' mm')+vdim(A[0]-22,A[1],B[1],fmt(r.CD)+' mm');}
 const point=xy([0,0,0]),xv=xy([Math.min(r.L,300),0,0]),yv=xy([0,Math.min(r.CD,300),0]),zv=xy([0,0,Math.min(r.H,300)]);
 d+=line(...point,...xv,'#b94732')+txt(xv[0]+9,xv[1]+4,'X',11,'start','#b94732');
 if(view!=='wall')d+=line(...point,...yv,'#398654')+txt(yv[0]-6,yv[1]+12,'Y',11,'end','#398654');
 if(view!=='ceiling')d+=line(...point,...zv,'#346baf')+txt(zv[0],zv[1]-8,'Z',11,'middle','#346baf');
 return svg(d,'0 0 740 420');
}
function houseView(s,r){
 const table=(heads,rows)=>'<div class="table-wrap"><table><thead><tr>'+heads.map(h=>'<th>'+h+'</th>').join('')+'</tr></thead><tbody>'+rows.map(row=>'<tr>'+row.map(v=>'<td>'+v+'</td>').join('')+'</tr>').join('')+'</tbody></table></div>';
 const dims=p=>p.map(fmt).join(' × '), rows=r.grouped.map(q=>[q.kind,dims(q.size),q.qty,esc(q.ids.join('、'))]);
 const sheetRows=r.sheets.flatMap(g=>g.fragments.map(id=>{const p=r.parts.find(q=>q.id===id);return [g.id,fmt(g.w)+' × '+fmt(g.h),id,fmt(p.cutOffset[0])+' / '+fmt(p.cutOffset[1]),fmt(p.size[0])+' × '+fmt(p.size[2])]}));
 const partRows=r.parts.map(q=>[q.id,q.kind,q.origin.map(fmt).join(' / '),dims(q.size),q.source||q.joints.map(j=>j.end+' '+fmt(j.embed)+'−'+fmt(j.clearance)).join(' / ')||'—']);
 const csv=['ID,部材,材種,X_mm,Y_mm,Z_mm,幅X_mm,奥行Y_mm,高さZ_mm,原板,接合（JSON）',...r.parts.map(q=>[q.id,q.kind,q.material,...q.origin,...q.size,q.source||'',JSON.stringify(q.joints)].map(v=>'"'+String(v).replaceAll('"','""')+'"').join(','))].join('\n');
 const o=r.opening;
 const warning='<div class="note winder-note"><strong>施工・加工未検証</strong><br>矩形壁1面＋天井1区画の非構造モデル／片面縦張り。構造強度、防耐火、ビス・釘、開口補強、吊り材、設備、目地支持、実測誤差は別途確認。飲み込みは幾何寸法のみ。'+(r.warnings.length?'<ul>'+r.warnings.map(w=>'<li>'+esc(w)+'</li>').join('')+'</ul>':'')+'</div>';
 const html='<section class="panel">'+header('住宅CAD｜部材配置','単位 mm')+'<div class="stats">'+stat('木下地部材',r.woodCount,'本')+stat('石膏ボード発注目安',r.order,'枚')+stat('ボード面積',r.boardArea,'m²')+'</div><div class="drawing"><div class="cad-toolbar"><button class="secondary '+(s.view==='3d'?'cad-active':'')+'" data-choice="view" data-value="3d" data-house-choice>3D</button><button class="secondary '+(s.view==='wall'?'cad-active':'')+'" data-choice="view" data-value="wall" data-house-choice>壁立面</button><button class="secondary '+(s.view==='ceiling'?'cad-active':'')+'" data-choice="view" data-value="ceiling" data-house-choice>天井伏図</button><button class="secondary" id="houseRotate">視点回転</button></div><div class="drawing-box">'+houseDrawing(r,s)+'</div>'+legend(Object.entries(houseColors).map(([k,v])=>[v,k]))+'<div class="hint">X='+fmt(r.L)+' / Y='+fmt(r.CD)+' / Z='+fmt(r.H)+' mm　'+(o?'開口内法 '+fmt(o.w)+' × '+fmt(o.h)+' mm（枠逃げ込み）':'開口なし')+'</div></div>'+warning+'</section><section class="panel">'+header('材料拾い出し','加工後のXYZ寸法')+'<div class="cut-summary">木下地合計長 '+fmt(r.woodLength)+' m（定尺・刃厚別途）／原板 '+r.boardCount+' 枚＋予備 '+(r.order-r.boardCount)+' 枚。片面のみ、余りの他箇所への転用なし。</div>'+table(['部材','X × Y × Z (mm)','数量','部材ID'],rows)+'</section><section class="panel">'+header('ボード原板別 切片寸法','原板の左下を基準')+table(['原板ID','原板使用範囲 W×H','切片ID','原板内 X/Z','切片 W×H'],sheetRows)+'<div class="table-note">同じ原板の使用範囲内で切片を配置。矩形分割の仮定、刃厚・目地支持未検証。</div></section><section class="panel">'+header('部材別 加工・墨付けリスト','原点：壁左下手前')+table(['ID','部材','始点 X/Y/Z','寸法 X×Y×Z','原板/飲み込み−逃げ'],partRows)+'<div class="table-note">原点は下地左下手前、Z上向き。ボードは壁の手前（Y負）。板の切片は同じ原板IDから切り出す想定です。目地や開口の詳細切断は現物確認。出力は加工検討用データです。</div>'+actions()+'<div class="actions"><button class="secondary" id="houseCsv">加工リスト CSV</button><button class="secondary" id="houseJson">部材データ JSON</button></div></section>';
 return {html,csv,json:JSON.stringify(r,null,2),text:'住宅CAD（検討用）\n'+partRows.map(a=>a.join(' / ')).join('\n')};
}
