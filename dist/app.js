const icons={
house:'<path d="M2 10 12 2 22 10v12H2zM7 22V11h10v11M2 15h20"/>',
wall:'<path d="M3 3h18v18H3zM8 3v18M16 3v18M3 6h18M3 18h18"/>',
winder:'<path d="M3 3h18v18H3zM3 3l18 10M3 3l10 18M3 3l18 18M3 3h3v3H3z"/>',
stairs:'<path d="M3 21v-5h6v-6h6V4h6v17zM3 21 21 4" />',
board:'<path d="M3 3h18v18H3zM12 3v18M3 12h18"/>',
cut:'<path d="M3 8h18v8H3zM6 8v4M10 8v3M14 8v4M18 8v3"/>'
};
const tools=[
{id:'house',nav:'住宅CAD',title:'住宅プレカットCAD',desc:'壁・間柱・開口部・ボード・天井下地を一つの座標系で計算します。',defaults:HouseCAD.defaults},
{id:'wall',nav:'間柱・下地',title:'間柱・下地の割り付け',desc:'壁の寸法から部材の本数と墨付け位置を求めます。',defaults:{length:3640,height:2400,width:30,pitch:455,ends:'both'}},
{id:'stairs',nav:'階段',title:'直階段の寸法計算',desc:'階高・水平距離から蹴上げと踏面、勾配を計算します。',defaults:{height:2800,run:3300,steps:15}},
{id:'winder',nav:'回り階段',title:'90° 回り階段の加工寸法',desc:'等角度の回り段と親柱への飲み込みを計算します。',defaults:{width:800,height:2840,risers:15,turnSteps:'3',direction:'right',post:105,depth:15,thickness:36,start:1,sideDepth:0,nose:0,allowance:0,errorX:0,errorY:0}},
{id:'board',nav:'ボード・合板',title:'ボード・合板の拾い出し',desc:'壁・天井・床などの矩形面から必要枚数と切り出し寸法を求めます。',defaults:{width:3640,height:2400,boardWidth:910,boardHeight:1820,orientation:'portrait',reserve:10}},
{id:'cut',nav:'材料カット',title:'木材のカット割り付け',desc:'定尺材から必要寸法を切り出し、刃厚と端材を含めて割り付けます。',defaults:{stock:4000,kerf:3,parts:[{length:1800,qty:4},{length:910,qty:3}]}}
];
const clone=x=>JSON.parse(JSON.stringify(x)), $=id=>document.getElementById(id);
const fmt=n=>Number(n.toFixed(2)).toLocaleString('ja-JP',{maximumFractionDigits:2});
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
let active='house', states=Object.fromEntries(tools.map(t=>[t.id,clone(t.defaults)])), saved=[], recent=null,storeOK=true;
try{const data=JSON.parse(localStorage.getItem('jun-precut-work-v1')||'{}');if(Array.isArray(data.saved))saved=data.saved.filter(x=>tools.some(t=>t.id===x.tool)).slice(0,100);if(data.states)for(const t of tools)if(data.states[t.id])states[t.id]={...t.defaults,...data.states[t.id]};}catch(e){}
function persist(){try{localStorage.setItem('jun-precut-work-v1',JSON.stringify({saved,states}));return true}catch(e){storeOK=false;return false}}
let toastTimeout;function toast(msg){$('toast').textContent=msg;$('toast').classList.add('show');clearTimeout(toastTimeout);toastTimeout=setTimeout(()=>$('toast').classList.remove('show'),2500)}
const icon=id=>'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round" stroke-linecap="round" aria-hidden="true">'+icons[id]+'</svg>';
$('nav').innerHTML=tools.map(t=>'<button class="nav-btn" data-tool="'+t.id+'"><span class="nav-symbol">'+icon(t.id)+'</span>'+t.nav+'</button>').join('');
$('nav').addEventListener('click',e=>{const b=e.target.closest('[data-tool]');if(b)open(b.dataset.tool)});
$('savedNav').onclick=()=>open('saved');$('reset').onclick=()=>{states[active]=clone(tools.find(t=>t.id===active).defaults);persist();renderForm();calculate();toast('初期値に戻しました')};
function open(id){active=id;const t=tools.find(t=>t.id===id);document.querySelectorAll('.nav-btn').forEach(b=>{b.classList.toggle('active',b.dataset.tool===id);b.setAttribute('aria-current',b.dataset.tool===id?'page':'false')});$('savedNav').classList.toggle('active',id==='saved');$('savedCount').textContent=saved.length;$('reset').hidden=!t;
 $('crumb').textContent=t?t.nav:'保存した計算';$('heading').textContent=t?t.title:'保存した計算';$('subheading').textContent=t?t.desc:'現場で保存した条件を開いて、再計算できます。';
 if(!t){renderSaved();return}
 $('workspace').innerHTML='<div class="workgrid"><section class="panel"><div class="panel-head"><h2>入力寸法</h2><small>mm</small></div><div id="fields" class="fields"></div></section><div id="output" class="results" aria-live="polite"></div></div>';renderForm();calculate()
}
function field(key,label,unit='mm',chips=[],hint=''){const val=states[active][key];return '<div class="field"><label for="f-'+key+'">'+label+'</label><div class="input-wrap"><input id="f-'+key+'" data-key="'+key+'" type="number" inputmode="decimal" step="any" value="'+esc(val)+'"><span>'+unit+'</span></div>'+(chips.length?'<div class="presets">'+chips.map(x=>'<button class="chip '+(Number(val)===x?'active':'')+'" data-choice="'+key+'" data-value="'+x+'">'+x+'</button>').join('')+'</div>':'')+(hint?'<div class="hint">'+hint+'</div>':'')+'</div>'}
function select(key,label,values){return '<div class="field"><label for="f-'+key+'">'+label+'</label><select id="f-'+key+'" data-key="'+key+'">'+values.map(([v,l])=>'<option value="'+v+'" '+(String(states[active][key])===String(v)?'selected':'')+'>'+l+'</option>').join('')+'</select></div>'}
function renderForm(){const s=states[active];let html='';
 if(active==='house')html=houseForm();
 if(active==='wall')html=field('length','壁の全長','mm',[1820,2730,3640,4550])+field('height','部材のカット長','mm',[2400,2700], '上下枠などを引いた、実際の部材長を入力。')+'<div class="row2">'+field('width','部材の幅','mm',[30,45,105])+field('pitch','芯ピッチ','mm',[303,455,606])+'</div>'+select('ends','両端の部材',[['both','両端に部材を入れる'],['none','両端の部材は拾わない']])+'<div class="note">左端を 0 としてピッチで割り付けます。両端ありの場合、部材の重なりを避けて端部を優先します。開口部は未対応。</div>';
 if(active==='stairs')html=field('height','階高（仕上床〜仕上床）','mm',[2700,2800,2900])+field('run','水平有効距離','mm',[2730,3000,3300,3640])+field('steps','蹴上げの段数','段',[13,14,15,16],'上階床を最後の踏み位置とし、踏面数は蹴上げ数 − 1。')+'<div class="note">直階段の幾何計算のみ。段鼻・側板の溝、飲み込み、床厚、頭上高さ、法令適合は含みません。</div>';
 if(active==='winder')html=select('turnSteps','回り段数',[['3','3段回り（30°）'],['4','4段回り（22.5°）'],['6','6段回り（15°）']])+select('direction','登り方向',[['right','右回り'],['left','左回り']])+field('width','回り区画の外寸（柱芯〜外周）','mm',[800,910,1000],'柱芯から外周までの正方形寸法。柱面からの有効幅ではありません。')+'<div class="row2">'+field('height','階高','mm',[2800,2840])+field('risers','全蹴上げ数','段',[14,15,16])+'</div>'+field('start','回り開始段（下から）','段',[1,2,3,4],'回り部分の最初の踏板の段番号。下階仕上床を高さ0とします。')+'<div class="row2">'+field('post','親柱の角寸法','mm',[90,105,120])+field('depth','飲み込み','mm',[10,15,20])+'</div>'+field('thickness','踏板厚','mm',[30,36,40])+'<div class="row2">'+field('sideDepth','側板への飲み込み','mm',[0,10,15])+field('nose','段鼻の出','mm',[0,15,20])+'</div>'+'<div class="house-section">現場調整</div>'+field('allowance','外周だけの加工余長（0〜30）','mm',[0,10,20,30],'側板の飲み込みとは別。親柱側・段鼻の基準線は変えません。')+'<div class="row2">'+field('errorX','X側 実測差','mm',[-5,0,5,10])+field('errorY','Y側 実測差','mm',[-5,0,5,10])+'</div><div class="hint">柱芯〜外周の実測値 − 設計値。広い場合は＋、狭い場合は−。左回りのX側も柱芯から外側への距離で指定。</div>'+'<div class="note"><strong>加工前の検討用モデル</strong><br>柱芯を中心とする90°等角度割り・設計外周は正方形・正方形柱。実測面は独立したX・Y方向の平行移動として扱います。段鼻は登り始め側の境界線を手前へ平行移動、側板の飲み込みは正方形外周を外へ延長する仮定。0は加算なし。蹴込板・工具R・逃げ・組み立て・強度・法令・全体納まりは未検証です。現場寸法と設計者・加工担当の確認なしに切断・溝加工しないでください。</div>';
 if(active==='board')html='<div class="row2">'+field('width','面の幅','mm',[2730,3640])+field('height','面の高さ','mm',[2400,2700])+'</div><div class="row2">'+field('boardWidth','板の幅','mm',[910,1000])+field('boardHeight','板の長さ','mm',[1820,2420,2730])+'</div>'+select('orientation','張り方向',[['portrait','縦張り'],['landscape','横張り']])+field('reserve','発注用の予備率','%',[0,5,10,15])+'<div class="note">端材を別のマスへ再利用しない安全側の概算。開口・目地幅・下地位置・千鳥張りは未反映。</div>';
 if(active==='cut')html=field('stock','定尺材の長さ','mm',[3000,4000,6000])+field('kerf','丸鋸の刃厚','mm',[1.5,2,3])+'<div class="field"><div class="label">必要部材（仕上がり寸法）</div><div class="cut-list">'+s.parts.map((r,i)=>'<div class="cut-row"><div class="field"><label for="part-l-'+i+'">長さ mm</label><div class="input-wrap"><input id="part-l-'+i+'" data-index="'+i+'" data-part="length" type="number" inputmode="decimal" value="'+esc(r.length)+'"></div></div><div class="field"><label for="part-q-'+i+'">本数</label><div class="input-wrap"><input id="part-q-'+i+'" data-index="'+i+'" data-part="qty" type="number" inputmode="numeric" value="'+esc(r.qty)+'"></div></div><button class="remove" data-remove="'+i+'" aria-label="部材を削除">×</button></div>').join('')+'</div></div><button class="secondary" id="addPart">＋ 部材を追加</button><div class="note">長い部材から順番に詰める近似計算です。切断ごとに刃厚を消費（残尺ちょうどの加工は刃厚なし）。端部の切り落としは別途見込んでください。</div>';
 $('fields').innerHTML=html;
}
$('workspace').addEventListener('input',e=>{const el=e.target;if(el.dataset.key){states[active][el.dataset.key]=el.value;if(el.type==='number')document.querySelectorAll('[data-choice="'+el.dataset.key+'"]').forEach(b=>b.classList.toggle('active',Number(el.value)===Number(b.dataset.value)))}else if(el.dataset.part){states[active].parts[Number(el.dataset.index)][el.dataset.part]=el.value}else return;persist();calculate()});
$('workspace').addEventListener('click',e=>{
 const b=e.target.closest('button');if(!b)return;
 if(b.id==='houseRotate'){const angles=['45','135','-135','-45'];states.house.angle=angles[(angles.indexOf(String(states.house.angle))+1)%4];states.house.view='3d';persist();renderForm();calculate();}
 else if(b.id==='houseCsv'||b.id==='houseJson'){if(!recent)return;const json=b.id==='houseJson',a=document.createElement('a'),url=URL.createObjectURL(new Blob([json?recent.json:'\uFEFF'+recent.csv],{type:json?'application/json':'text/csv;charset=utf-8'}));a.href=url;a.download=json?'house-parts.json':'house-cutlist.csv';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000)}
 else if(b.dataset.choice){states[active][b.dataset.choice]=b.hasAttribute('data-house-choice')?b.dataset.value:Number(b.dataset.value);persist();renderForm();calculate();}
 else if(b.id==='addPart'){if(states.cut.parts.length>=30){toast('最大30種類まで');return}states.cut.parts.push({length:1000,qty:1});persist();renderForm();calculate()}
 else if(b.dataset.remove!==undefined){states.cut.parts.splice(Number(b.dataset.remove),1);persist();renderForm();calculate()}
 else if(b.id==='winderCsv'||b.id==='winderStockCsv'){if(!recent||!recent.csv)return;const stock=b.id==='winderStockCsv';const a=document.createElement('a');const url=URL.createObjectURL(new Blob(['\uFEFF'+(stock?recent.stockCsv:recent.csv)],{type:'text/csv;charset=utf-8'}));a.href=url;a.download=stock?'winder-stock-cutlist.csv':'winder-dimensions.csv';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000)}
 else if(b.id==='copyResult'){copyResult()}
 else if(b.id==='saveResult'){if(!recent)return;const t=tools.find(t=>t.id===active);const name=prompt('保存名を入力してください',t.nav+' '+new Date().toLocaleDateString('ja-JP'));if(name===null)return;const item={id:Date.now()+Math.random(),tool:active,name:name.trim().slice(0,100)||t.nav,data:clone(states[active]),date:Date.now()};saved.unshift(item);saved=saved.slice(0,100);if(!persist()){saved.shift();toast('端末に保存できませんでした');return}$('savedCount').textContent=saved.length;toast('計算を保存しました')}
 else if(b.id==='printResult'){window.print()}
 else if(b.dataset.load){const item=saved.find(x=>String(x.id)===b.dataset.load);if(!item)return;states[item.tool]={...clone(tools.find(t=>t.id===item.tool).defaults),...clone(item.data)};persist();open(item.tool);toast('保存した計算を開きました')}
 else if(b.dataset.delete){const item=saved.find(x=>String(x.id)===b.dataset.delete);if(item&&confirm('「'+item.name+'」を削除しますか？')){saved=saved.filter(x=>x!==item);persist();$('savedCount').textContent=saved.length;renderSaved()}}
});
function renderSaved(){$('workspace').innerHTML='<div class="saved-list">'+(saved.length?saved.map(item=>'<article class="panel saved-item"><div><strong>'+esc(item.name)+'</strong><small>'+esc(tools.find(t=>t.id===item.tool).nav)+' ・ '+esc(new Date(item.date).toLocaleString('ja-JP'))+'</small></div><button class="secondary" data-load="'+item.id+'">開く</button><button class="secondary" data-delete="'+item.id+'">削除</button></article>').join(''):'<div class="panel empty">まだ保存した計算はありません。<br>各ツールの「保存」から計算条件を残せます。</div>')+'</div>'}
function stat(label,value,unit){return '<div class="stat"><label>'+label+'</label><strong>'+fmt(value)+'<small>'+unit+'</small></strong></div>'}
const header=(title,meta='')=>'<div class="panel-head"><h2>'+title+'</h2>'+ (meta?'<small>'+meta+'</small>':'')+'</div>';
function results(stats,drawing,legend,tableTitle,heads,rows,note){return '<section class="panel">'+header('計算結果','リアルタイム')+'<div class="stats">'+stats+'</div><div class="drawing"><div class="drawing-box">'+drawing+'</div>'+legend+'</div></section><section class="panel">'+header(tableTitle)+'<div class="table-wrap"><table><thead><tr>'+heads.map(h=>'<th>'+h+'</th>').join('')+'</tr></thead><tbody>'+rows.map(row=>'<tr>'+row.map(v=>'<td>'+v+'</td>').join('')+'</tr>').join('')+'</tbody></table></div><div class="table-note">'+note+'</div>'+actions()+'</section>'}
function actions(){return '<div class="actions"><button class="primary" id="saveResult">保存</button><button class="secondary" id="copyResult">寸法をコピー</button><button class="secondary" id="printResult">印刷</button></div>'}
const svg=(content,v='0 0 600 320')=>'<svg xmlns="http://www.w3.org/2000/svg" role="img" aria-label="寸法計算図" viewBox="'+v+'">'+content+'</svg>';
const line=(x1,y1,x2,y2,color='#638278',dash='')=>'<line x1="'+x1+'" y1="'+y1+'" x2="'+x2+'" y2="'+y2+'" stroke="'+color+'" stroke-width="1.2" '+(dash?'stroke-dasharray="'+dash+'"':'')+'/>';
const txt=(x,y,t,size=13,anchor='middle',color='#31594e')=>'<text x="'+x+'" y="'+y+'" fill="'+color+'" text-anchor="'+anchor+'" font-family="system-ui,sans-serif" font-size="'+size+'" font-weight="600">'+t+'</text>';
const rect=(x,y,w,h,fill='#d3aa75',stroke='#9c7545')=>'<rect x="'+x+'" y="'+y+'" width="'+Math.max(0,w)+'" height="'+Math.max(0,h)+'" fill="'+fill+'" stroke="'+stroke+'" stroke-width="1"/>';
function hdim(x1,x2,y,label){return line(x1,y-7,x1,y+7)+line(x2,y-7,x2,y+7)+line(x1,y,x2,y)+txt((x1+x2)/2,y-7,label)}
function vdim(x,y1,y2,label){return line(x-6,y1,x+6,y1)+line(x-6,y2,x+6,y2)+line(x,y1,x,y2)+'<text x="'+(x-8)+'" y="'+((y1+y2)/2)+'" fill="#31594e" font-size="13" text-anchor="middle" transform="rotate(-90 '+(x-8)+' '+((y1+y2)/2)+')">'+label+'</text>'}
const legend=(items)=>'<div class="legend">'+items.map(([c,l])=>'<span class="key"><i style="background:'+c+'"></i>'+l+'</span>').join('')+'</div>';
function wallView(r){const {L,H,w,p,c}=r, x=63,y=62,ww=500,hh=182,sc=ww/L;
 let dr=hdim(x,x+ww,35,fmt(L)+' mm')+vdim(39,y,y+hh,fmt(H)+' mm')+rect(x,y,ww,hh,'#ffffff88','#9eb4a8');
 c.forEach((a,i)=>{dr+=rect(x+(a-w/2)*sc,y,w*sc,hh,'#c9a06c','#97713f');if(c.length<=16)dr+=txt(x+a*sc,y+hh+19,i+1,11);});
 dr+=line(x,y-12,x,y+hh+26,'#bc6740','4 4')+txt(x,285,'0',12)+txt(x+ww,285,fmt(L),12);
 const rows=c.map((a,i)=>[i+1,fmt(a-w/2),fmt(a),fmt(a+w/2),fmt(H)]);
 return {html:results(stat('必要本数',c.length,'本')+stat('カット長',H,'mm')+stat('合計長',r.total/1000,'m'),svg(dr),legend([['#c9a06c','部材'],['#bc6740','左端基準']]),'墨付けリスト（左端 0 mm）',['No.','左端','芯','右端','長さ'],rows,'全て左端基準の寸法。上下枠などは本数から除外。図は模式図です。'),text:'間柱・下地\n必要本数 '+c.length+'本\n'+rows.map(a=>a.join(' / ')+' mm').join('\n')};
}
function stairView(r){const {H,L,n,r:rise,t,angle,slope}=r,scale=Math.min(492/L,202/H),lx=65,by=248,X=i=>lx+i*t*scale,Y=i=>by-i*rise*scale;
 let path='M'+lx+' '+by;
 for(let i=1;i<=n;i++){path+=' V'+Y(i);if(i<n)path+=' H'+X(i)}
 let dr='<path d="'+path+' H'+(X(n-1)+24)+'" fill="none" stroke="#a07948" stroke-width="5" stroke-linejoin="round"/>'+line(X(0),Y(1),X(n-1),Y(n),'#bd663b','6 4')+hdim(lx,X(n-1),by+38,fmt(L)+' mm')+vdim(36,Y(n),by,fmt(H)+' mm')+line(lx-14,by,lx+20,by,'#456a5c')+txt(lx+4,by-9,'下階',12,'end')+txt(X(n-1)+19,Y(n)-12,'上階',12,'end');
 if(n<=20){for(let i=1;i<n;i++)dr+=txt(X(i-1)+t*scale/2,Y(i)-8,i,10)}
 const rows=Array.from({length:n},(_,i)=>[i===n-1?'上階床':(i+1)+' 段目',fmt(i*t),fmt((i+1)*rise)]);
 return {html:results(stat('蹴上げ',rise,'mm')+stat('踏面',t,'mm')+stat('勾配',angle,'°'),svg(dr),legend([['#a07948','仕上がり段形状'],['#bd663b','段鼻間の勾配線']]),'段ごとの基準寸法',['位置','水平位置 (mm)','高さ (mm)'],rows,'踏面 '+(n-1)+'枚・蹴上げ '+n+'段。最初〜最後の段鼻間長：'+fmt(slope)+' mm。2R＋T：'+fmt(r.comfort)+' mm。施工寸法の確定や法令適合の判定には使えません。'),text:'直階段\n蹴上げ '+fmt(rise)+' mm / 踏面 '+fmt(t)+' mm / 勾配 '+fmt(angle)+'°\n水平位置 / 高さ\n'+rows.map(a=>a.join(' / ')).join('\n')};
}
function boardView(r){const {W,H,bw,bh,cells,count,order,grouped}=r,scale=Math.min(492/W,200/H),x=64,y=60,ww=W*scale,hh=H*scale;
 let dr=hdim(x,x+ww,34,fmt(W)+' mm')+vdim(37,y,y+hh,fmt(H)+' mm');
 cells.forEach((c,i)=>{const full=c.w===bw&&c.h===bh;dr+=rect(x+c.x*scale,y+c.y*scale,c.w*scale,c.h*scale,full?'#d1e2d3':'#e8c28d',full?'#7ca08b':'#a77b43');if(c.w*scale>48&&c.h*scale>30&&cells.length<100)dr+=txt(x+(c.x+c.w/2)*scale,y+(c.y+c.h/2)*scale+4,i+1,12)});
 const rows=Object.entries(grouped).map(([k,n])=>[k,n,k===bw+'×'+bh?'定尺':'カット']);
 return {html:results(stat('基本枚数',count,'枚')+stat('予備込み',order,'枚')+stat('施工面積',r.area,'m²'),svg(dr),legend([['#d1e2d3','定尺'],['#e8c28d','カット']]),'配置ごとの拾い出し',['幅 × 高さ (mm)','枚数','加工'],rows,'材料利用率（端材再利用なし・予備除く） '+fmt(r.usage)+'%。端材の再利用・開口部は考慮していません。'),text:'ボード・合板\n発注目安 '+order+'枚（基本 '+count+'枚）\n'+rows.map(a=>a.join(' / ')).join('\n')};
}
function cutView(r){let bars=r.bins.map((bin,i)=>'<div class="cut-bar"><div class="cut-label"><strong>定尺材 '+(i+1)+'</strong><span>端材 '+fmt(bin.remaining)+' mm</span></div><div class="bar">'+bin.parts.map((p,j)=>'<div style="width:'+p.length/r.length*100+'%;background:'+['#d7b280','#9fc6b5','#e4ca9e'][j%3]+'" title="'+fmt(p.length)+' mm">'+(p.length/r.length>.11?fmt(p.length):'')+'</div>'+(p.kerf?'<div class="kerf" title="刃厚 '+p.kerf+' mm" style="width:'+p.kerf/r.length*100+'%"></div>':'')).join('')+'</div><div class="hint">'+bin.parts.map(p=>fmt(p.length)).join(' + ')+' mm / 刃厚消費 '+fmt(bin.kerf)+' mm</div></div>').join('');
 return {html:'<section class="panel">'+header('計算結果','リアルタイム')+'<div class="stats">'+stat('必要な定尺材',r.bins.length,'本')+stat('材料利用率',r.usage,'%')+stat('端材合計',r.offcut/1000,'m')+'</div><div class="cut-summary">必要部材 '+r.pieces.length+' 本・総延長 '+fmt(r.useful/1000)+' m・刃厚による損失 '+fmt(r.kerfLoss)+' mm</div></section><section class="panel">'+header('カット割り付け図',fmt(r.length)+' mm / 本')+bars+'<div class="table-note">近似解（長い順・先に入る定尺へ配置）。必ずしも最少本数ではありません。</div>'+actions()+'</section>',text:'材料カット\n定尺 '+r.length+' mm / '+r.bins.length+'本\n'+r.bins.map((b,i)=>(i+1)+': '+b.parts.map(p=>fmt(p.length)).join(' + ')+' / 端材 '+fmt(b.remaining)+' mm').join('\n')};
}
function winderView(r){
 const {W,h,b,sign,boards}=r, colors=['#d9b887','#aec9b6','#e9cf9f','#c0d8c5','#e0b083','#b4cabe'];
 const label=i=>String.fromCharCode(65+i);
 const poly=(pts,X,Y,fill,stroke='#8f6b41',width=1.4)=>'<polygon points="'+pts.map(([x,y])=>X(x)+','+Y(y)).join(' ')+'" fill="'+fill+'" stroke="'+stroke+'" stroke-width="'+width+'" stroke-linejoin="round"/>';
 const table=(heads,rows)=>'<div class="table-wrap"><table><thead><tr>'+heads.map(h=>'<th>'+h+'</th>').join('')+'</tr></thead><tbody>'+rows.map(row=>'<tr>'+row.map(v=>'<td>'+v+'</td>').join('')+'</tr>').join('')+'</tbody></table></div>';
 const scale=Math.min(300/(W+r.side+Math.max(r.allowance,r.errorX,r.errorY,0)),38/h),ox=sign===1?128:428,oy=70,X=x=>ox+x*scale,Y=y=>oy+y*scale;
 let dr=hdim(Math.min(X(0),X(sign*W)),Math.max(X(0),X(sign*W)),38,fmt(W)+' mm')+vdim(sign===1?80:480,oy,oy+W*scale,fmt(W)+' mm');
 dr+=rect(ox-h*scale,oy-h*scale,2*h*scale,2*h*scale,'#cbd4cd','#536b61');
 boards.forEach((p,i)=>{dr+=poly(p.ship,X,Y,'#f5c17d','#bd751e');dr+=poly(p.pts,X,Y,'#a0c7e3','#256495');dr+=poly(p.visible,X,Y,'#edf2ef','#3b5449');if(r.errorX||r.errorY)dr+='<polygon points="'+p.target.map(q=>X(q[0])+','+Y(q[1])).join(' ')+'" fill="none" stroke="#aa283d" stroke-width="1.7" stroke-dasharray="5 3"/>';const a=(p.lo+p.hi)/2*Math.PI/180,rad=W*.70/Math.max(Math.cos(a),Math.sin(a));dr+=txt(X(sign*rad*Math.cos(a)),Y(rad*Math.sin(a))+5,p.step+'段',14)});
 dr+='<rect x="'+(ox-h*scale)+'" y="'+(oy-h*scale)+'" width="'+2*h*scale+'" height="'+2*h*scale+'" fill="none" stroke="#314f47" stroke-dasharray="4 3" stroke-width="1.6"/>';
 dr+=line(ox-9,oy,ox+9,oy,'#98472e')+line(ox,oy-9,ox,oy+9,'#98472e')+txt(ox,oy-23,'柱芯 (0,0)',11);
 dr+=txt(X(sign*W*.72),oy-9,'登り始め',12)+txt(X(sign*W*.08),oy+W*scale+25,'登り終わり',12);
 const overview=svg(dr,'0 0 550 405');
 const stockLegend=legend([['#edf2ef','仕上がり（設計）'],['#a0c7e3','飲み込み込み（設計）'],['#f5c17d','出荷輪郭（余長込み）'],...((r.errorX||r.errorY)?[['#aa283d','現場目標（破線）']]:[])]);
 const signed=v=>(v>0?'+':'')+fmt(v);
 const fitRows=r.adjustments.map(a=>[a.axis+'側',signed(a.error),fmt(a.face),fmt(a.shipped),fmt(a.target),a.ok?fmt(a.trim):'<strong class="cut-short">不足 '+fmt(a.shortage)+'</strong>',fmt(a.engagement)+(a.gap?' / 隙間 '+fmt(a.gap):'')]);
 const shortage=r.adjustments.filter(a=>!a.ok);
 const fitStatus=shortage.length?'<div class="fit-status bad"><strong>飲み込み不足・加工保留</strong><span>'+shortage.map(a=>a.axis+'側：目標に対して '+fmt(a.shortage)+' mm 不足、確保できる理論飲み込み '+fmt(a.engagement)+' mm'+(a.gap?'、隙間 '+fmt(a.gap)+' mm':'')).join(' ／ ')+'。無理に加工せず、材料・納まりを再確認してください。</span></div>':'<div class="fit-status ok"><strong>設定した余長内で調整可能（幾何上）</strong><span>各面で必要な飲み込みを維持した切断量を算出しています。</span></div>';
 const stockRows=boards.map(p=>[p.step+'段',fmt(p.blankW)+' × '+fmt(p.blankH),fmt(p.shipW)+' × '+fmt(p.shipH),fmt(r.t),fmt(p.shipW*p.shipH/1e6),'1']);
 const fitPanel='<section class="panel">'+header('現場調整・飲み込み確認','柱芯からの距離 / mm')+fitStatus+table(['外周面','実測差','実測面','出荷端','目標端','切り落とし / 不足','残る飲み込み'],fitRows)+'<div class="table-note">切り落とし＝加工余長−実測差（負なら不足）。0未満の実測差はその分を追加切断。飲み込みは指定深さを上限に算出します。実測は面が平行で親柱位置・角度が変わらない場合のみ。直角の狂い、溝の開き、段鼻形状、工具・組立干渉は未検証。出荷輪郭は実測差を変えても変わりません。</div></section>';
 const stockPanel='<section class="panel">'+header('踏板材料拾い出し','矩形素材の外接寸法')+'<div class="stats">'+stat('必要踏板',r.steps,'枚')+stat('出荷輪郭面積',r.shipArea/1e6,'m²')+stat('矩形素材面積合計',r.stockArea/1e6,'m²')+'</div>'+table(['段','飲込込み X×Y','出荷素材 X×Y','厚','素材 m²','枚数'],stockRows)+'<div class="table-note">各踏板を1枚の矩形素材から加工する概算です。材料取りの最適化・木目・刃厚・素材の追加加工代は含みません。加工前に実測で確認。</div></section>';
 const rows=boards.flatMap(p=>p.faces.map(f=>[p.step+'段',f.face,fmt(f.from)+' – '+fmt(f.to),fmt(p.bottom)+' – '+fmt(p.level),fmt(r.d)]));
 let detail='';
 for(let i=0;i<boards.length;i++){
  const p=boards[i],pts=p.pts;
  const d=WinderDrawing.full(p,r,colors[i]),z=WinderDrawing.inner(p,r,colors[i]),stock=WinderDrawing.stock(p,r);
  const shipCoords=p.ship.map(([x,y],j)=>['S'+(j+1),fmt(x),fmt(y),fmt(p.shipEdge[j].length),fmt(p.shipEdge[j].angle)+'°']);
  const targetCoords=p.target.map(([x,y],j)=>['T'+(j+1),fmt(x),fmt(y),fmt(p.targetEdge[j].length),fmt(p.targetEdge[j].angle)+'°']);
  const faceText=p.fit.map(a=>a.axis+'側 '+(a.ok?'切断 '+fmt(a.trim):'不足 '+fmt(a.shortage))+' mm').join(' ／ ');
  const localWarning=p.cornerChanged?'<div class="note">外周角が段の境界をまたぐ形に変化しています。目標の頂点・切断位置を再確認してください。</div>':'';
  const localFit='<div class="adjustment-caption">'+faceText+' ・ 出荷素材 '+fmt(p.shipW)+' × '+fmt(p.shipH)+' mm</div>'+localWarning;
  const coords=pts.map(([x,y],j)=>[label(j),fmt(x),fmt(y),label(j)+'–'+label((j+1)%pts.length)+'：'+fmt(p.edge[j].length),fmt(p.edge[j].angle)+'°']);
  detail+='<section class="panel winder-details" id="tread-'+p.step+'"><div class="part-head"><h3>'+p.step+'段目｜踏板形状</h3><span>厚 '+fmt(r.t)+' mm</span></div><div class="drawing"><h4 class="drawing-label">出荷輪郭・現場目標</h4><div class="drawing-box">'+svg(stock,'0 0 680 420')+'</div>'+stockLegend+localFit+'<h4 class="drawing-label">設計加工図（余長を除く）</h4><div class="drawing-box">'+svg(d,'0 0 680 420')+'</div><div class="legend"><span>外周寸法・辺長・頂点角度（mm / °）。短い親柱側の辺は拡大図に表示。外接寸法は余裕なし。</span></div><div class="drawing-box" style="margin-top:10px">'+svg(z,'0 0 680 350')+'</div><div class="legend"><span>親柱部分拡大：茶色＝理論飲み込み、破線＝柱面。短辺ごとの長さと角度を表示。</span></div></div><details class="cut-details"><summary>出荷輪郭の座標・切断寸法（S1から順に）</summary>'+table(['頂点','X (mm)','Y (mm)','次辺 mm','内角'],shipCoords)+'</details>'+((r.errorX||r.errorY)?'<details class="cut-details"><summary>現場目標の座標（材料不足時は加工保留）</summary>'+table(['頂点','X (mm)','Y (mm)','次辺 mm','内角'],targetCoords)+'</details>':'')+table(['頂点','X (mm)','Y (mm)','次辺 (mm)','内角'],coords)+'<div class="winder-caption">踏板面積 '+fmt(p.area/1e6)+' m² ・ 仕上げ高さ '+fmt(p.level)+' mm ・ 溝下端 '+fmt(p.bottom)+' mm。座標は全段共通の柱芯原点（X右、Y下）。内角は踏板の輪郭内角で、丸鋸の設定角ではありません。</div></section>';
 }
 const csv=['段,頂点,X_mm,Y_mm,次辺長_mm,内角_deg,踏板上端_mm,踏板下端_mm,厚_mm,親柱飲込_mm,側板飲込_mm,段鼻_mm',...boards.flatMap(p=>p.pts.map((q,i)=>[p.step,label(i),q[0].toFixed(3),q[1].toFixed(3),p.edge[i].length.toFixed(3),p.edge[i].angle.toFixed(3),p.level.toFixed(3),p.bottom.toFixed(3),r.t,r.d,r.side,r.nose].join(',')))].join('\n');
 const stockCsv=['段,輪郭,頂点,X_mm,Y_mm,厚_mm,余長_mm,実測差X_mm,実測差Y_mm,出荷素材X_mm,出荷素材Y_mm,切断保留',...boards.flatMap(p=>[['仕上がり',p.visible],['飲込込み',p.pts],['出荷',p.ship],['現場目標',p.target]].flatMap(([kind,pts])=>pts.map((q,i)=>[p.step,kind,i+1,q[0].toFixed(3),q[1].toFixed(3),r.t,r.allowance,r.errorX,r.errorY,p.shipW.toFixed(3),p.shipH.toFixed(3),shortage.length?'要確認':'幾何検討のみ'].join(','))))].join('\n');
 const text='90°回り階段（幾何検討用）\n'+(sign===1?'右':'左')+'回り / '+r.steps+'段 / 柱芯〜外周 '+W+'mm / 親柱 '+r.a+'角 / 飲み込み '+r.d+'mm / 側板飲み込み '+r.side+'mm / 段鼻 '+r.nose+'mm / 余長 '+r.allowance+'mm / 実測差X '+signed(r.errorX)+'mm / Y '+signed(r.errorY)+'mm / 厚 '+r.t+'mm\n'+r.adjustments.map(a=>a.axis+'側 '+(a.ok?'切り落とし '+fmt(a.trim):'不足 '+fmt(a.shortage))+'mm / 飲み込み '+fmt(a.engagement)+'mm').join('\n')+'\n蹴上げ '+fmt(r.rise)+'mm\n'+boards.map(p=>p.step+'段 上端 '+fmt(p.level)+' 下端 '+fmt(p.bottom)+'mm\n'+p.pts.map((q,i)=>label(i)+': X '+fmt(q[0])+' Y '+fmt(q[1])+' / 次辺 '+fmt(p.edge[i].length)+'mm / 内角 '+fmt(p.edge[i].angle)+'°').join('\n')+'\n溝: '+p.faces.map(f=>f.face+' '+fmt(f.from)+'〜'+fmt(f.to)+'mm').join(' / ')).join('\n\n');
 return {html:'<section class="panel">'+header('回り階段平面図','検討用')+'<div class="stats">'+stat('蹴上げ',r.rise,'mm')+stat('1段の角度',r.da,'°')+stat('柱面〜外周',W-h,'mm')+'</div><div class="drawing"><div class="drawing-box">'+overview+'</div>'+stockLegend+'</div><div class="actions tread-links">'+boards.map(p=>'<a class="secondary" href="#tread-'+p.step+'">'+p.step+'段目 加工図</a>').join('')+'</div><div class="note winder-note">柱芯原点、Xは右・Yは下。'+(sign===1?'右回り':'左回り（左右反転）')+'。等角度の仮定。段鼻 '+fmt(r.nose)+' mm、側板への飲み込み '+fmt(r.side)+' mm の仮定を反映。余長 '+fmt(r.allowance)+' mmは外周にのみ加算。工具刃厚・施工逃げは未加算。構造強度・法令・全体納まりは未検証のため、この図だけで加工を確定しないでください。</div></section>'+fitPanel+stockPanel+'<section class="panel">'+header('親柱の溝位置','mm')+table(['段','柱面','面上の位置','高さ 下端–上端','深さ'],rows)+'<div class="table-note">面上位置は各柱面中心を0とした符号付き距離（X面は＋Y方向、Y面は回り区画側X方向）。深さは柱面から内側へ垂直。高さは下階仕上床から。溝底の柱芯距離 '+fmt(b)+' mm。角をまたぐ段は両面に表示。実際の溝形状・強度・刃物Rは未検証。</div>'+actions()+'<div class="actions"><button class="secondary" id="winderCsv">設計踏板 CSV</button><button class="secondary" id="winderStockCsv">4輪郭・出荷素材 CSV</button></div></section>'+detail,text,csv,stockCsv};
}
function calculate(){const out=$('output');if(!out)return;try{const r=active==='house'?HouseCAD.compute(states[active]):Calc[active](states[active]);recent=({house:r=>houseView(states.house,r),wall:wallView,stairs:stairView,winder:winderView,board:boardView,cut:cutView})[active](r);out.innerHTML=recent.html}catch(e){recent=null;out.innerHTML='<div class="error"><strong>入力寸法を確認してください</strong><br>'+esc(e.message)+'</div>'}}
async function copyResult(){if(!recent)return;try{await navigator.clipboard.writeText(recent.text);toast('寸法をコピーしました')}catch(e){const a=document.createElement('textarea');a.value=recent.text;document.body.appendChild(a);a.select();const ok=document.execCommand('copy');a.remove();toast(ok?'寸法をコピーしました':'コピーできませんでした')}}
open('house');
