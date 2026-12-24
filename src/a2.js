// ================= COST ENGINE =================
let _memo={};function recalc(){_memo={}}
function unitCost(k,id){return k==='m'?(mat(id)?.avg||0):recInfo(id).unit}
function recWeight(r){return r.inputs.reduce((s,x)=>{if(x.k==='m'){const m=mat(x.id);return s+(m&&m.base==='g'?x.q:0)}const rr=rec(x.id);return s+(rr&&rr.out==='g'?x.q:0)},0)}
function recInfo(id){if(_memo[id])return _memo[id];const r=rec(id);if(!r)return {unit:0,batch:0};_memo[id]={unit:0,batch:0};
 if(r.byproduct){const si=recInfo(r.src);return _memo[id]={unit:si.byUnit||0,batch:0,byproduct:true}}
 const batch=r.inputs.reduce((s,x)=>s+x.q*unitCost(x.k,x.id),0);let byVal=0,byUnit=0;if(r.by&&r.by.q){const w=recWeight(r);byUnit=w?batch/w:0;byVal=byUnit*r.by.q}
 return _memo[id]={unit:r.yield?(batch-byVal)/r.yield:0,batch,byVal,byUnit}}
const ohMonthly=()=>+S.settings.ohMonthly||0, ohUnits=()=>+S.settings.ohUnits||1500, ohPerUnit=()=>ohMonthly()/Math.max(1,ohUnits());
let _ohBusy=false;
let _ohC=null,_ohSig='';
function ohAuto(){const sig=[S.orders&&S.orders.length,S.expenses&&S.expenses.length,S.purchases&&S.purchases.length,S.staff&&S.staff.length,Object.keys(S.counts||{}).length,today()].join('|');if(_ohC&&_ohSig===sig)return _ohC;if(_ohBusy)return {pct:0,k:null};_ohBusy=true;try{const r=_ohCalc();if(r.k){_ohC=r;_ohSig=sig}return r}finally{_ohBusy=false}}
function _ohCalc(){{const cur=today().slice(0,7);let ref=null;
 for(let i=1;i<=6&&!ref;i++){const k=_mAdd(cur,-i);const m=monthPL(k);if(m.sales>0)ref={k,m}}if(!ref){const m=monthPL(cur);if(m.sales>0)ref={k:cur,m}}
 if(!ref)return {pct:0,k:null};const m=ref.m,sl=m.sales;const ch=m.charity||0;
 return {k:ref.k,pct:(m.exp+ch)/sl,labor:m.payroll/sl,other:(m.exp-m.payroll)/sl,charity:ch/sl,food:m.cogs/sl,byCat:m.byCat,exp:m.exp,sales:sl,payroll:m.payroll}}}
const pOH=p=>p.price*ohAuto().pct, pFull=p=>pcost(p).mat+pOH(p);
function pcost(p){const k='p:'+p.id;if(_memo[k])return _memo[k];return _memo[k]=pcost0(p)}
function pcost0(p){const ing=p.comps.reduce((s,x)=>s+x.q*unitCost(x.k,x.id),0);const pack=p.pack.reduce((s,x)=>s+(x.perCarton?x.q*unitCost('m',x.id)/(p.ppc||1):x.q*unitCost('m',x.id)),0);const m=ing+pack,oh=ohPerUnit()*(p.w||1);return {ing,pack,mat:m,oh,full:m+oh,missing:!p.comps.length}}
function withLastPrices(fn){const keep=S.materials.map(m=>m.avg);S.materials.forEach(m=>{if(m.last&&m.last.p)m.avg=m.last.p/m.size});recalc();let r;try{r=fn()}finally{S.materials.forEach((m,i)=>m.avg=keep[i]);recalc()}return r}
const purTotal=p=>p.lines.reduce((s,l)=>s+l.q*l.p,0);
function supLedger(sid){const rows=[];const s=sup(sid);if(s.opening)rows.push({d:'0000',t:'رصيد أول المدة',cr:s.opening,dr:0,due:'0000'});
 S.purchases.filter(p=>p.s===sid).forEach(p=>{rows.push({d:p.d,t:'فاتورة شراء #'+p.no,cr:purTotal(p),dr:0,due:daysAddISO(p.d,s.days),pid:p.id});if(p.paid)rows.push({d:p.d,t:'مدفوع مع الفاتورة — '+tName(p.t),cr:0,dr:p.paid})});
 S.supPay.filter(p=>p.s===sid).forEach(p=>rows.push({d:p.d,t:'سداد — '+tName(p.t),cr:0,dr:p.amt}));
 rows.sort((a,b)=>a.d<b.d?-1:1);let bal=0;rows.forEach(r=>{bal+=r.cr-r.dr;r.bal=bal});let paid=rows.reduce((s,r)=>s+r.dr,0);let overdue=0,soon=0;
 rows.filter(r=>r.cr).forEach(r=>{const u=Math.min(paid,r.cr);paid-=u;const open=r.cr-u;if(open>0.5){if(r.due<today())overdue+=open;else if(daysBetween(today(),r.due)<=3)soon+=open}});
 const inv=rows.filter(r=>r.cr).map(r=>({d:r.d,t:r.t,amt:r.cr,open:r.cr,pays:[],pid:r.pid}));const pq=rows.filter(r=>r.dr).map(r=>({d:r.d,t:r.t,left:r.dr}));let ii=0;
 pq.forEach(p=>{while(p.left>0.005&&ii<inv.length){const x=inv[ii];const u=Math.min(p.left,x.open);if(u>0){x.open-=u;p.left-=u;x.pays.push({d:p.d,t:p.t,amt:u})}if(x.open<=0.005)ii++}});
 const cm=today().slice(0,7);const prevOpen=inv.filter(x=>x.d.slice(0,7)<cm).reduce((s,x)=>s+x.open,0),curOpen=inv.filter(x=>x.d.slice(0,7)>=cm).reduce((s,x)=>s+x.open,0);
 return {rows,bal,overdue,soon,inv,prevOpen,curOpen,advance:pq.reduce((s,p)=>s+p.left,0)}}
function stockValue(){let m=0,r=0,p=0;S.materials.forEach(x=>m+=x.stock*x.avg);S.recipes.forEach(x=>r+=x.stock*recInfo(x.id).unit);S.products.forEach(x=>p+=x.stock*pcost(x).mat);return {m,r,p,all:m+r+p}}
function itemName(k,id){return (k==='m'?mat(id)?.name:rec(id)?.name)||'(محذوف)'}
function itemUnit(k,id){return k==='m'?unitLbl(mat(id)?.base):unitLbl(rec(id)?.out)}
const myTre=()=>(S.treasuries.find(t=>t.holder===me().name)||S.treasuries[0]||{}).id;
function emptyState(t,btn){return `<div class="card"><div class="empty">${t}${btn?`<div style="margin-top:12px">${btn}</div>`:''}</div></div>`}

// ================= HOME (batch 1) =================
const V={};
V.home=()=>{const sv=stockValue();const pay=S.suppliers.reduce((s,x)=>s+supLedger(x.id).bal,0);const cash=S.treasuries.reduce((s,t)=>s+t.bal,0);
 const alerts=[];S.priceAlerts.filter(a=>!a.res).forEach(a=>alerts.push(['warn',`${sup(a.s)?.name||'مورد'} زوّد سعر ${mat(a.mid)?.name||''}`,`من ${fmt(a.old)} لـ ${fmt(a.nw)} (+${fmt(a.pct,1)}%)`,'suppliers','alerts']));
 S.suppliers.forEach(s=>{const L=supLedger(s.id);if(L.overdue>0)alerts.push(['bad',`مستحق لـ ${s.name} عدّى ميعاده`,money(L.overdue),'suppliers','list']);else if(L.soon>0)alerts.push(['info',`مستحق لـ ${s.name} خلال 3 أيام`,money(L.soon),'suppliers','list'])});
 S.products.filter(p=>!p.comps.length).forEach(p=>alerts.push(['info',`${p.name} من غير مكونات`,'تكلفته مش محسوبة','products']));
 S.materials.filter(m=>m.min&&m.stock<m.min).forEach(m=>alerts.push(['warn',`${m.name} قرّب يخلص`,`الرصيد ${fmt(m.stock/m.size,1)} ${m.pu}`,'materials']));
 const steps=[[S.settings.cr||S.settings.phones,'بيانات المصنع والفاتورة','prefs'],[S.treasuries.some(t=>t.opening)||(S.settings.opening&&S.settings.opening.date),'أرصدة الخزن يوم بداية السيستم','prefs'],[S.suppliers.length,'الموردين','suppliers'],[S.materials.length,'الخامات وأسعارها','materials'],[S.recipes.length,'المكونات النص مصنعة','recipes'],[S.products.length,'المنتجات','products'],[S.users.length>1,'المستخدمين (حمزة وغيره)','users']];
 const done=steps.filter(s=>s[0]).length;
 return head('لوحة التحكم','الأوردرات والتحصيل والمخزن والفود كوست في مكان واحد')+`
 ${done<steps.length&&me().owner?`<div class="card" style="margin-bottom:14px"><div class="between"><h2>ابدأ تجهيز السيستم</h2><span class="pill acc">${done} من ${steps.length}</span></div><div class="bar" style="margin:10px 0"><i style="width:${done/steps.length*100}%"></i></div><div class="list">${steps.map(s=>`<div class="li click" data-a="go" data-v="${s[2]}"><div class="main"><div class="t">${s[0]?'✓ ':'○ '}${s[1]}</div></div><span class="pill ${s[0]?'ok':''}">${s[0]?'تمام':'سجّل'}</span></div>`).join('')}</div></div>`:''}
 <div class="grid4">
  ${kpi('قيمة المخزون',can('cost')?mv(sv.all):hidden(),'خامات '+fmt(sv.m)+' · نص مصنع '+fmt(sv.r)+' · تام '+fmt(sv.p),{go:'materials',hl:1,tip:'رصيد الخامات بالمتوسط المرجّح، والنص مصنع والتام بتكلفة الوصفة'})}
  ${kpi('علينا للموردين',canSee('suppliers')?mv(pay):hidden(),S.suppliers.filter(s=>supLedger(s.id).bal>0).length+' موردين ليهم فلوس',{go:'suppliers',tab:'list',cls:'down',tip:'الفواتير الآجل والجزئي اللي لسه ما اتسددتش + أرصدة أول المدة'})}
  ${kpi('الفلوس في الخزن',S.treasuries.length?mv(cash):hidden(),S.treasuries.length?`مختار ${fmt(S.treasuries.filter(t=>t.holder==='مختار').reduce((s,t)=>s+t.bal,0))} · حمزة ${fmt(S.treasuries.filter(t=>t.holder==='حمزة').reduce((s,t)=>s+t.bal,0))}`:'',{go:'prefs',tip:'مجموع الست خزن. التحصيل والتحويلات في الدفعة 2'})}
  ${kpi('الأصناف',`${S.products.length}`,S.recipes.length+' مكون نص مصنع · '+S.materials.length+' خامة',{go:'costing',tip:'المنتجات المسجلة في البراندين'})}
 </div>
 <div class="card" style="margin-top:14px"><div class="between"><h2>محتاج انتباهك</h2><span class="pill ${alerts.length?'warn':'ok'}">${alerts.length}</span></div><div class="stack" style="margin-top:12px;gap:8px">
 ${alerts.length?alerts.slice(0,10).map(a=>`<div class="alert ${a[0]}" data-a="go" data-v="${a[3]}"${a[4]?` data-tab="${a[4]}"`:''} style="cursor:pointer"><span class="dot"></span><div><b>${esc(a[1])}</b><div class="small muted">${esc(a[2])}</div></div></div>`).join(''):'<div class="empty">كله تمام</div>'}</div></div>`};

// ================= MATERIALS =================
V.materials=()=>{const tb=tabs([['raw','خامات'],['pack','تغليف']],'raw');const list=S.materials.filter(m=>m.cat===tb.cur);
 return head('الخامات','السعر في الوصفات = المتوسط المرجّح، وبيتحدّث مع كل فاتورة شراء. جنبه آخر سعر وسعر كل مورد',canSee('materials')?'<button class="btn" data-a="editMat" data-v="">+ خامة</button>':'')+tb.html+
 (list.length?`<div class="card"><div class="field" style="max-width:360px;margin-bottom:8px"><label for="m-q">بحث</label><input id="m-q" type="text" data-live="matFilter" placeholder="اسم الخامة..."></div><div class="list" id="m-list">${list.map(m=>{const ps=m.prices.map(p=>p.p);const spread=ps.length>1?(Math.max(...ps)-Math.min(...ps))/Math.min(...ps):0;
  return `<div class="li click" data-a="matDetail" data-v="${m.id}" data-q="${esc(m.name)}"><div class="main"><div class="t">${esc(m.name)} ${m.prices.length>1?`<span class="tag-mini">${m.prices.length} موردين</span>`:''}</div><div class="s">${esc(m.pu)} · رصيد ${fmt(m.stock/m.size,2)} ${esc(m.pu)}${m.min&&m.stock<m.min?' · <span class="down">قرّب يخلص</span>':''}${spread>0.03?` · <span class="down">فرق أسعار ${pct(spread)}</span>`:''}</div></div>
  <div class="e">${can('cost')?`<div class="b">${money(m.avg*m.size,2)}</div><div class="small muted">${fmt(m.avg*(m.base==='g'?1000:1),2)} ج/${m.base==='g'?'كيلو':unitLbl(m.base)}</div>`:hidden()}</div></div>`}).join('')}</div></div>`:emptyState('لسه مفيش '+(tb.cur==='raw'?'خامات':'مواد تغليف')+'. ضيف أول واحدة باسمها ووحدة الشراء وسعرها.','<button class="btn" data-a="editMat" data-v="">+ خامة</button>'))};
A.matFilter=el=>{const q=el.value.trim();document.querySelectorAll('#m-list .li').forEach(x=>x.hidden=q&&!x.dataset.q.includes(q))};
A.matDetail=el=>{const m=mat(el.dataset.v);const used=[...S.recipes.filter(r=>r.inputs.some(x=>x.k==='m'&&x.id===m.id)).map(r=>r.name),...S.products.filter(p=>p.comps.concat(p.pack).some(x=>x.k==='m'&&x.id===m.id)).map(p=>p.name)];
 sheet(`<div class="between"><h2>${esc(m.name)}</h2>${canSee('materials')?`<button class="btn sec sm" data-a="editMat" data-v="${m.id}">تعديل</button>`:''}</div><p class="sub">وحدة الشراء ${esc(m.pu)} = ${fmt(m.size)} ${unitLbl(m.base)} · الرصيد ${fmt(m.stock)} ${unitLbl(m.base)}</p>
 ${can('cost')?`<div class="grid3">${kpi('المتوسط المرجّح',money(m.avg*m.size,2),'لوحدة الشراء')}${kpi('آخر شراء',m.last?money(m.last.p,2):'—',m.last?esc(sup(m.last.s)?.name||'')+' '+dShort(m.last.d):'')}${kpi('قيمة الرصيد',money(m.stock*m.avg))}</div>
 ${m.prices.length?`<h3 style="margin-top:12px">مقارنة الموردين</h3><div class="tbl-wrap"><table><tr><th>المورد</th><th>الجودة/الماركة</th><th class="n">السعر</th><th class="n">الفرق عن الأرخص</th></tr>${(()=>{const mn=Math.min(...m.prices.map(p=>p.p));return m.prices.map(p=>`<tr><td>${esc(sup(p.s)?.name||'')}</td><td>${esc(p.b||'—')}</td><td class="n">${fmt(p.p,2)}</td><td class="n ${p.p>mn?'down':''}">${p.p>mn?'+'+pct((p.p-mn)/mn):'الأرخص'}</td></tr>`).join('')})()}</table></div>`:''}
 ${m.hist.length>1?`<h3 style="margin-top:12px">تاريخ الأسعار</h3>${priceSpark(m)}`:''}`:hidden('الأسعار مخفية')}
 <p class="small muted" style="margin-top:10px">بتدخل في: ${used.map(esc).join('، ')||'مفيش'}</p>`)};
function priceSpark(m){const h=m.hist.slice(-10);const W=320,H=90;const ps=h.map(x=>x.p);const mn=Math.min(...ps)*0.97,mx=Math.max(...ps)*1.02;const x=i=>14+i*(W-28)/Math.max(1,h.length-1),y=v=>H-18-(v-mn)/(mx-mn||1)*(H-34);
 return `<svg class="chart" viewBox="0 0 ${W} ${H}"><polyline fill="none" stroke="var(--accent)" stroke-width="2" points="${h.map((p,i)=>x(i)+','+y(p.p)).join(' ')}"/>${h.map((p,i)=>`<circle cx="${x(i)}" cy="${y(p.p)}" r="3.5" fill="var(--accent)"/><text x="${x(i)}" y="${y(p.p)-7}" text-anchor="middle" style="fill:var(--fg)">${fmt(p.p)}</text><text x="${x(i)}" y="${H-3}" text-anchor="middle">${dShort(p.d)}</text>`).join('')}</svg>`}
let EM=null;
A.editMat=el=>{const m=el.dataset.v?mat(el.dataset.v):null;EM=m?JSON.parse(JSON.stringify(m)):{id:'',name:'',cat:TAB.materials==='pack'?'pack':'raw',base:'g',pu:'كيلو',size:1000,stock:0,min:0,prices:[],avg:0};if(!EM.prices.length&&S.suppliers.length)EM.prices=[{s:S.suppliers[0].id,b:'',p:0}];matSheet()};
function matRead(){const L0=looseInfo(EM.base);EM.name=val('em-n');EM.cat=val('em-c');EM.pu=val('em-pu');EM.size=(num('em-s')||1)*L0.f;EM.stock=num('em-st')*EM.size+num('em-stl')*L0.f;EM.stockPU=EM.stock/EM.size;EM.min=num('em-min')*EM.size;if(document.getElementById('em-pw'))EM.pw=num('em-pw');EM.base=val('em-b');EM.units=(EM.units||[]).map((u,i)=>({n:val('eu-n-'+i).trim(),s:num('eu-s-'+i)*L0.f}));EM.prices=EM.prices.map((p,i)=>({id:p.id,s:val('em-ps-'+i),b:val('em-pb-'+i),p:num('em-pp-'+i)}))}
function matSheet(){const m=EM;const L=looseInfo(m.base);const sz=m.size||L.f;const stN=Math.floor((m.stock||0)/sz+1e-9),stL=((m.stock||0)-stN*sz)/L.f;sheet(`<h2>${m.id?'تعديل خامة':'خامة جديدة'}</h2><div class="fgrid"><div class="field full"><label for="em-n">الاسم</label><input id="em-n" type="text" value="${esc(m.name)}"></div>
 <div class="field"><label for="em-c">النوع</label><select id="em-c"><option value="raw" ${m.cat==='raw'?'selected':''}>خامة</option><option value="pack" ${m.cat==='pack'?'selected':''}>تغليف</option></select></div>
 <div class="field"><label for="em-b">بتتقاس بـ ${ti('وزن: بالكيلو (والوصفات بالجرام). سايل: باللتر (والوصفات بالمل). عدد: بالقطعة. أو بالمتر')}</label><select id="em-b" data-chg="emBase">${[['g','وزن (كيلو / جرام)'],['ml','سايل (لتر / مل)'],['pc','عدد (قطعة)'],['m','طول (متر)']].map(([u,t])=>`<option value="${u}" ${m.base===u?'selected':''}>${t}</option>`).join('')}</select></div>
 ${m.base==='pc'?`<div class="field"><label for="em-pw">وزن القطعة بالجرام (اختياري) ${ti('زي البيضة 50 جرام. لو كتبته، تقدر تكتب الصنف في الوصفة بالعدد أو بالجرام')}</label><input id="em-pw" type="number" step="any" value="${m.pw||''}" placeholder="مثلاً 50"></div>`:m.base==='ml'?`<div class="field"><label for="em-pw">وزن اللتر بالكيلو (اختياري) ${ti('زي الزيت 0.92 والمياه 1. لو كتبته، تقدر تكتب الصنف في الوصفة بالمللي أو بالجرام زي ما بتوزن')}</label><input id="em-pw" type="number" step="any" value="${m.pw||''}" placeholder="مثلاً 0.92"></div>`:''}
 <div class="field"><label for="em-pu">العبوة الأساسية</label><input id="em-pu" type="text" value="${esc(m.pu)}" placeholder="شوال، جالون، طبق، كرتونة، لفة..."></div><div class="field"><label for="em-s">العبوة فيها كام ${L.l}</label><input id="em-s" type="number" step="any" value="${+(sz/L.f).toFixed(4)}"></div>
 <div class="field"><label>الرصيد الحالي</label><div class="row" style="flex-wrap:nowrap;gap:6px"><input id="em-st" type="number" step="any" value="${stN||''}" style="width:80px" aria-label="عدد العبوات"><span class="small">عبوة +</span><input id="em-stl" type="number" step="any" value="${stL?+stL.toFixed(3):''}" style="width:80px" aria-label="فكة"><span class="small">${L.l}</span></div></div><div class="field"><label for="em-min">نبهني لو الرصيد أقل من (عبوة)</label><input id="em-min" type="number" step="any" value="${m.min?+(m.min/sz).toFixed(3):''}"></div></div>${unitsEditor(m)}
 ${can('cost')?`<h3 style="margin-top:12px">الموردين وأسعارهم (لوحدة الشراء)</h3>${S.suppliers.length?m.prices.map((p,i)=>`<div class="row" style="flex-wrap:nowrap;margin-bottom:6px"><select id="em-ps-${i}" style="flex:1.3">${S.suppliers.map(s=>`<option value="${s.id}" ${s.id===p.s?'selected':''}>${esc(s.name)}</option>`).join('')}</select><input id="em-pb-${i}" type="text" value="${esc(p.b)}" placeholder="الجودة/الماركة" style="flex:1"><input id="em-pp-${i}" type="number" value="${p.p||''}" placeholder="السعر" style="width:90px"><button class="icon-btn" data-a="emDelSup" data-i="${i}" aria-label="حذف">×</button></div>`).join('')+'<button class="btn sec sm" data-a="emAddSup">+ مورد لنفس الخامة</button>':'<div class="alert info"><span class="dot"></span><div>ضيف الموردين الأول من «الموردين والمشتريات».</div></div>'}
 <p class="small muted" style="margin-top:6px">${m.id?'تكلفة الخامة بتتغير بفاتورة الشراء أو من «أسعار الخامات» في الفود كوست.':'السعر الأول هيتحسب تكلفة الخامة لحد أول فاتورة شراء.'}</p>`:''}
 <div class="row" style="margin-top:12px"><button class="btn" data-a="saveMat">حفظ</button>${m.id?`<button class="btn ghost" data-a="delMat">حذف الخامة</button>`:''}</div>`)}
A.emAddSup=()=>{matRead();EM.prices.push({s:S.suppliers[0].id,b:'',p:0});matSheet()};
A.emDelSup=el=>{matRead();EM.prices.splice(+el.dataset.i,1);matSheet()};
A.saveMat=async()=>{matRead();const m=EM;if(!m.name.trim()){toast('اكتب اسم الخامة');return}const id=m.id||uuid();
 await dbx(sb.from('materials').upsert({id,name:m.name.trim(),cat:m.cat,base:m.base,pu:m.pu,size:m.size,pw:(m.base==='pc'||m.base==='ml')?(+m.pw||0):0,units:(m.units||[]).filter(u=>u.n&&u.s>0),stock:+(m.stock||0).toFixed(4),min_stock:m.min||0}));
 if(can('cost')){const old=m.id?mat(m.id).prices:[];const keep=m.prices.filter(p=>p.s&&p.p>0);
  const dels=old.filter(o=>!keep.some(k=>k.id===o.id));for(const d of dels)await dbx(sb.from('material_prices').delete().eq('id',d.id));
  for(const p of keep)await dbx(sb.from('material_prices').upsert({material_id:id,supplier_id:p.s,quality:p.b||'',price:p.p,updated_at:new Date().toISOString()},{onConflict:'material_id,supplier_id,quality'}));
  if(!m.id&&keep.length)await rpc('set_material_prices',{p:[{material_id:id,price:keep[0].p,supplier_id:keep[0].s,quality:keep[0].b||''}]})}
 closeSheet();await refresh();toast('اتحفظت الخامة')};
A.delMat=async()=>{const m=EM;const used=S.recipes.some(r=>r.inputs.some(x=>x.k==='m'&&x.id===m.id))||S.products.some(p=>p.comps.concat(p.pack).some(x=>x.id===m.id));if(used){toast('الخامة داخلة في وصفات أو منتجات، شيلها منهم الأول');return}
 if(S.purchases.some(p=>p.lines.some(l=>l.mid===m.id))){await dbx(sb.from('materials').update({active:false}).eq('id',m.id));}else await dbx(sb.from('materials').delete().eq('id',m.id));closeSheet();await refresh();toast('اتحذفت')};

// ================= RECIPES =================
V.recipes=()=>head('الوصفات (نص مصنع)','الكيك والجناش والموس والصوصات: بالوجبة، وبتطلع عدد قطع أو جرامات. الهدر بيتحول لمكون تاني',canSee('recipes')?'<button class="btn" data-a="editRec" data-v="">+ وصفة</button>':'')+
 (S.recipes.length?`<div class="card"><div class="list">${S.recipes.map(r=>{const ri=recInfo(r.id);return `<div class="li click" data-a="recDetail" data-v="${r.id}"><div class="main"><div class="t">${esc(r.name)} ${r.byproduct?'<span class="pill acc">هدر محوّل</span>':''}</div><div class="s">${r.byproduct?'بيطلع من '+esc(rec(r.src)?.name||''):'الوجبة بتطلع '+fmt(r.yield)+' '+unitLbl(r.out)}${r.by?' + هدر '+fmt(r.by.q)+' جم':''}</div></div><div class="e">${can('cost')?`<div class="b">${fmt(ri.unit,r.out==='g'?4:2)} ج</div><div class="small muted">لل${r.out==='g'?'جرام':'قطعة'}</div>`:''}</div></div>`}).join('')}</div></div>`:emptyState('لسه مفيش وصفات. ابدأ بالكيك والجناش والموس، كل وصفة بخاماتها وبتطلع كام.',S.materials.length?'<button class="btn" data-a="editRec" data-v="">+ وصفة</button>':'<button class="btn" data-a="go" data-v="materials">سجّل الخامات الأول</button>'));
A.recDetail=el=>{const r=rec(el.dataset.v);const ri=recInfo(r.id);
 sheet(`<div class="between"><h2>${esc(r.name)}</h2>${r.byproduct||!canSee('recipes')?'':`<button class="btn sec sm" data-a="editRec" data-v="${r.id}">تعديل</button>`}</div>
 ${r.byproduct?`<p class="sub">هدر بيطلع من «${esc(rec(r.src)?.name||'')}». تكلفة الجرام = تكلفة الوجبة الأصلية ÷ وزن مكوناتها، وقيمته بتتخصم من تكلفة الصنف الأصلي.</p>${can('cost')?kpi('تكلفة الجرام',fmt(ri.unit,4)+' ج'):''}`:`
 <p class="sub">الوجبة بتطلع ${fmt(r.yield)} ${unitLbl(r.out)}</p><div class="tbl-wrap"><table><tr><th>المكون</th><th class="n">الكمية</th>${can('cost')?'<th class="n">سعر الوحدة</th><th class="n">التكلفة</th>':''}</tr>
 ${r.inputs.map(x=>`<tr><td>${esc(itemName(x.k,x.id))} ${x.k==='r'?'<span class="tag-mini">نص مصنع</span>':''}</td><td class="n">${fmt(x.q)} ${itemUnit(x.k,x.id)}</td>${can('cost')?`<td class="n">${fmt(unitCost(x.k,x.id),4)}</td><td class="n">${fmt(x.q*unitCost(x.k,x.id),2)}</td>`:''}</tr>`).join('')}
 ${can('cost')?`<tr class="tot"><td colspan="3">تكلفة الوجبة</td><td class="n">${fmt(ri.batch,2)}</td></tr>${r.by?`<tr><td colspan="3">ناقص قيمة الهدر (${fmt(r.by.q)} جم ← ${esc(rec(r.by.id)?.name||'')})</td><td class="n">-${fmt(ri.byVal,2)}</td></tr>`:''}<tr class="tot"><td colspan="3">تكلفة ال${r.out==='g'?'جرام':'قطعة'}</td><td class="n">${fmt(ri.unit,r.out==='g'?4:2)}</td></tr>`:''}</table></div>`}`)};
let ER=null;
function compRows(list,prefix){return list.map((x,i)=>`<div class="row" style="flex-wrap:nowrap;margin-bottom:6px"><select id="${prefix}-i-${i}" style="flex:1">${S.recipes.filter(r=>!ER||r.id!==ER.id).map(r=>`<option value="r:${r.id}" ${x.k==='r'&&x.id===r.id?'selected':''}>◆ ${esc(r.name)}</option>`).join('')}${S.materials.filter(m=>prefix!=='epk'||m.cat==='pack').map(m=>`<option value="m:${m.id}" ${x.k==='m'&&x.id===m.id?'selected':''}>${esc(m.name)} (${unitLbl(m.base)})</option>`).join('')}</select><input id="${prefix}-q-${i}" type="number" step="any" value="${compShowQ(x)}" style="width:86px" aria-label="الكمية">${compUnitSel(x,prefix,i)}<button class="icon-btn" data-a="compDel" data-p="${prefix}" data-i="${i}" aria-label="حذف">×</button></div>${prefix==='epk'?`<label class="small" style="display:block;margin:-2px 0 8px"><input type="checkbox" id="${prefix}-c-${i}" ${x.perCarton?'checked':''}> بيتقسم على عدد القطع في الكرتونة</label>`:''}`).join('')}
function readComps(list,prefix){return list.map((x,i)=>{const v=val(prefix+'-i-'+i);if(!v)return null;const [k,id]=v.split(':');const c=document.getElementById(prefix+'-c-'+i);const us=document.getElementById(prefix+'-u-'+i);const u=us?us.value:'';const m=k==='m'?mat(id):null;const g=u==='g'&&m&&(m.base==='pc'||m.base==='ml')&&m.pw>0;return {k,id,q:g?num(prefix+'-q-'+i)/m.pw:num(prefix+'-q-'+i),u:g?'g':'',perCarton:c?c.checked:x.perCarton}}).filter(Boolean)}
A.editRec=el=>{ER=el.dataset.v?JSON.parse(JSON.stringify(rec(el.dataset.v))):{id:'',name:'',out:'pc',yield:10,inputs:[],stock:0};if(!ER.inputs.length&&S.materials[0])ER.inputs=[{k:'m',id:S.materials[0].id,q:0}];recSheet()};
function recMeta(){if(!document.getElementById('er-n'))return;ER.name=val('er-n');ER.out=val('er-o');ER.yield=num('er-y');ER.inputs=readComps(ER.inputs,'er');ER._bq=num('er-bq');ER._bt=val('er-bt')}
function recSheet(){const r=ER;sheet(`<h2>${r.id?'تعديل وصفة':'وصفة جديدة'}</h2><div class="fgrid"><div class="field full"><label for="er-n">الاسم</label><input id="er-n" type="text" value="${esc(r.name)}"></div>
 <div class="field"><label for="er-o">بتطلع</label><select id="er-o"><option value="pc" ${r.out==='pc'?'selected':''}>قطع</option><option value="g" ${r.out==='g'?'selected':''}>جرامات</option></select></div>
 <div class="field"><label for="er-y">الوجبة بتطلع كام</label><input id="er-y" type="number" value="${r.yield}"></div></div>
 <h3 style="margin-top:12px">المكونات (بوحدة الوصفة: جم / قطعة)</h3><p class="small muted">◆ = مكون نص مصنع (وصفة جوه وصفة)</p>${compRows(r.inputs,'er')}<button class="btn sec sm" data-a="compAdd" data-p="er">+ مكون</button>
 <h3 style="margin-top:12px">الهدر اللي بيتحول لمكون تاني (اختياري)</h3><div class="fgrid"><div class="field"><label for="er-bq">كمية الهدر في الوجبة (جم)</label><input id="er-bq" type="number" value="${r._bq??(r.by?r.by.q:0)}"></div><div class="field"><label for="er-bt">بيتحول لـ</label><select id="er-bt">${S.recipes.filter(x=>x.byproduct).map(x=>`<option value="${x.id}" ${r.by&&r.by.id===x.id?'selected':''}>${esc(x.name)}</option>`).join('')}<option value="new">+ مكون هدر جديد</option></select></div></div>
 <div class="row" style="margin-top:12px"><button class="btn" data-a="saveRec">حفظ</button>${r.id?'<button class="btn ghost" data-a="delRec">حذف</button>':''}</div>`)}
A.compAdd=el=>{const p=el.dataset.p;if(p==='er'){recMeta();ER.inputs.push({k:'m',id:S.materials[0]?.id,q:0});recSheet()}else{prodMeta();EP.comps=readComps(EP.comps,'ep');EP.pack=readComps(EP.pack,'epk');const pk=S.materials.find(m=>m.cat==='pack');(p==='ep'?EP.comps:EP.pack).push(p==='ep'?{k:(S.recipes[0]?'r':'m'),id:(S.recipes[0]||S.materials[0]||{}).id,q:1}:{k:'m',id:pk?.id,q:1,perCarton:false});prodSheet()}};
A.compDel=el=>{const p=el.dataset.p,i=+el.dataset.i;if(p==='er'){recMeta();ER.inputs.splice(i,1);recSheet()}else{prodMeta();EP.comps=readComps(EP.comps,'ep');EP.pack=readComps(EP.pack,'epk');(p==='ep'?EP.comps:EP.pack).splice(i,1);prodSheet()}};
async function saveRecipeRow(r){await dbx(sb.from('recipes').upsert({id:r.id,name:r.name,out_unit:r.out,yield:r.yield,byproduct:!!r.byproduct,src_recipe:r.src||null,by_recipe:r.by?r.by.id:null,by_qty:r.by?r.by.q:0}));
 await dbx(sb.from('recipe_inputs').delete().eq('recipe_id',r.id));if(r.inputs.length)await dbx(sb.from('recipe_inputs').insert(r.inputs.map((x,i)=>({recipe_id:r.id,kind:x.k,item_id:x.id,qty:x.q,unit:x.u||'',ord:i}))))}
A.saveRec=async()=>{recMeta();const r=ER;if(!r.name.trim()){toast('اكتب اسم الوصفة');return}if(!(r.yield>0)){toast('اكتب الوجبة بتطلع كام');return}r.id=r.id||uuid();r.inputs=r.inputs.filter(x=>x.q>0&&x.id);
 if(r._bq>0){let bt=r._bt;if(!bt||bt==='new'){bt=uuid();await dbx(sb.from('recipes').insert({id:bt,name:'هدر '+r.name,out_unit:'g',yield:0,byproduct:true,src_recipe:r.id}))}r.by={id:bt,q:r._bq}}else r.by=null;
 await saveRecipeRow(r);closeSheet();await refresh();toast('اتحفظت الوصفة واتحدّثت كل التكاليف')};
A.delRec=async()=>{const r=ER;if(S.recipes.some(x=>x.inputs.some(i=>i.k==='r'&&i.id===r.id))||S.products.some(p=>p.comps.some(i=>i.k==='r'&&i.id===r.id))){toast('الوصفة داخلة في وصفات أو منتجات تانية');return}await dbx(sb.from('recipes').delete().eq('id',r.id));closeSheet();await refresh();toast('اتحذفت')};

// ================= PRODUCTS =================
const catLbl=(b,c)=>b==='melt'?(c==='cake'?'تورت 24 سم':'ميني كيك'):(c==='cake'?'تورت المناسبات':'بوكسات وبوفيه');
V.products=()=>{const b=TAB.prodBrand||'melt';const list=S.products.filter(p=>p.brand===b);
 return head('المنتجات','كل منتج = مكونات نص مصنع + خامات فينش + تغليف (قاعدة، فاكيوم، كرتونة بعدد القطع، ستريتش)',canSee('products')?'<button class="btn" data-a="editProd" data-v="">+ منتج</button>':'')+
 `<div class="tabs">${S.brands.map(x=>`<button class="tab ${b===x.id?'on':''}" data-a="prodBrand" data-v="${x.id}">${esc(x.name)}</button>`).join('')}</div>`+
 (list.length?['mini','cake'].map(cat=>{const l=list.filter(p=>p.cat===cat);return l.length?`<div class="card" style="margin-bottom:12px"><h2>${catLbl(b,cat)}</h2><div class="list">${l.map(p=>{const c=pcost(p);return `<div class="li click" data-a="prodDetail" data-v="${p.id}"><div class="main"><div class="t">${esc(p.name)} <span class="muted small">${esc(p.en)}</span></div><div class="s">${p.cat==='cake'?(p.slices?'بتتقطع '+p.slices+' قطعة':'تورتة'):'الكرتونة '+p.ppc+' قطع'}${p.finish?' · فينش: '+esc(p.finish):''}</div></div><div class="e"><div class="b">${money(p.price)}</div>${c.missing?'<span class="pill bad">المكونات ناقصة</span>':can('cost')?`<div class="small muted">تكلفة ${fmt(c.mat,1)} · ${pct(c.mat/(p.price||1))}</div>`:''}</div></div>`}).join('')}</div></div>`:''}).join(''):emptyState('لسه مفيش منتجات لـ '+esc(brand(b).name)+'.',canSee('products')?'<button class="btn" data-a="editProd" data-v="">+ منتج</button>':''))};
A.prodBrand=el=>{TAB.prodBrand=el.dataset.v;render()};
A.prodDetail=el=>{const p=prod(el.dataset.v);const c=pcost(p);
 sheet(`<div class="between"><h2>${esc(p.name)}</h2>${canSee('products')?`<button class="btn sec sm" data-a="editProd" data-v="${p.id}">تعديل</button>`:''}</div><p class="sub">${esc(brand(p.brand).name)} · ${p.cat==='cake'?'تورتة'+(p.slices?' بتتقطع '+p.slices:''):'الكرتونة '+p.ppc+' قطع'} · وزن توزيع المصاريف ${p.w}</p>
 ${c.missing?'<div class="alert bad"><span class="dot"></span><div>المنتج ده من غير مكونات، فتكلفته مش محسوبة.</div></div>':''}
 ${can('cost')?`<div class="tbl-wrap"><table><tr><th>المكون</th><th class="n">الكمية</th><th class="n">التكلفة</th></tr>
 ${p.comps.map(x=>`<tr><td>${esc(itemName(x.k,x.id))}</td><td class="n">${fmt(x.q)} ${itemUnit(x.k,x.id)}</td><td class="n">${fmt(x.q*unitCost(x.k,x.id),2)}</td></tr>`).join('')}<tr class="tot"><td colspan="2">المكونات</td><td class="n">${fmt(c.ing,2)}</td></tr>
 ${p.pack.map(x=>`<tr><td>${esc(itemName('m',x.id))} ${x.perCarton?'<span class="tag-mini">÷ '+p.ppc+' قطع</span>':''}</td><td class="n">${fmt(x.q)} ${itemUnit('m',x.id)}</td><td class="n">${fmt((x.perCarton?x.q/p.ppc:x.q)*unitCost('m',x.id),2)}</td></tr>`).join('')}<tr class="tot"><td colspan="2">التغليف</td><td class="n">${fmt(c.pack,2)}</td></tr>
 <tr class="tot"><td colspan="2">تكلفة الخامات والتغليف</td><td class="n">${fmt(c.mat,2)}</td></tr><tr><td colspan="2">نصيبه من العمالة والإيجار والكهربا وباقي المصاريف (${pct(ohAuto().pct)} من سعره، من أرقام ${ohAuto().k?mName(ohAuto().k):'—'})</td><td class="n">${fmt(pOH(p),2)}</td></tr><tr class="tot"><td colspan="2">التكلفة الكاملة</td><td class="n">${fmt(pFull(p),2)}</td></tr></table></div>
 ${p.cat==='cake'&&p.slices?`<p class="small">الشريحة (÷${p.slices}): ${fmt(c.mat/p.slices,2)} خامات · سعر الشريحة ${fmt(p.price/p.slices,2)}</p>`:''}`:hidden('التكلفة مخفية')}`)};
let EP=null;
A.editProd=el=>{const b=TAB.menuBrand&&VIEW==='menu'?TAB.menuBrand:(TAB.prodBrand||'melt');EP=el.dataset.v?JSON.parse(JSON.stringify(prod(el.dataset.v))):{id:'',name:'',en:'',brand:b,cat:'mini',price:0,ppc:9,w:1,slices:10,finish:'',comps:[],pack:[],menu:{}};prodSheet()};
function prodMeta(){if(!document.getElementById('ep-n'))return;Object.assign(EP,{name:val('ep-n'),en:val('ep-en'),brand:val('ep-br'),cat:val('ep-c'),ppc:+val('ep-ppc'),slices:+val('ep-s'),w:num('ep-w')||1,finish:val('ep-f')});if(document.getElementById('ep-p'))EP._price=num('ep-p')}
function prodSheet(){const p=EP;ER=null;const c=p.comps.length&&can('cost')?withLastPrices(()=>pcost0(p)):null;
 sheet(`<h2>${p.id?'تعديل منتج':'منتج جديد'}</h2><div class="fgrid"><div class="field"><label for="ep-n">الاسم</label><input id="ep-n" type="text" value="${esc(p.name)}"></div><div class="field"><label for="ep-en">الاسم بالإنجليزي (للفاتورة والمنيو)</label><input id="ep-en" type="text" value="${esc(p.en)}"></div>
 <div class="field"><label for="ep-br">البراند</label><select id="ep-br">${S.brands.map(b=>`<option value="${b.id}" ${p.brand===b.id?'selected':''}>${esc(b.name)}</option>`).join('')}</select></div>
 <div class="field"><label for="ep-c">النوع</label><select id="ep-c"><option value="mini" ${p.cat==='mini'?'selected':''}>بالقطعة / بوكس</option><option value="cake" ${p.cat==='cake'?'selected':''}>تورتة</option></select></div>
 ${!p.id||can('editPrices')?`<div class="field"><label for="ep-p">سعر البيع</label><input id="ep-p" type="number" value="${p._price??p.price}"></div>`:`<div class="field"><label>سعر البيع</label><div class="b num">${fmt(p.price)} ج 🔒</div></div>`}
 <div class="field"><label for="ep-ppc">قطع في الكرتونة</label><select id="ep-ppc">${[1,6,9,10,12,20,24].map(n=>`<option ${p.ppc===n?'selected':''}>${n}</option>`).join('')}</select></div>
 <div class="field"><label for="ep-s">التورتة بتتقطع</label><select id="ep-s">${[0,8,10,12,16,20,24,30,40,60].map(n=>`<option value="${n}" ${+p.slices===n?'selected':''}>${n||'—'}</option>`).join('')}</select></div>
 <div class="field"><label for="ep-w">وزن توزيع المصاريف ${ti('القطعة الميني = 1، والتورتة مثلاً = 8')}</label><input id="ep-w" type="number" step="0.1" value="${p.w}"></div><div class="field full"><label for="ep-f">الفينش (وصف)</label><input id="ep-f" type="text" value="${esc(p.finish||'')}"></div></div>
 ${c?`<div class="alert info" style="margin-top:10px"><span class="dot"></span><div>التكلفة بآخر سعر شراء: <b class="num">${fmt(c.mat,2)} ج</b> · سعر بتكلفة 50%: ${fmt(c.mat/0.5)} · 60%: ${fmt(c.mat/0.6)} · 70%: ${fmt(c.mat/0.7)} · 80%: ${fmt(c.mat/0.8)}<div class="small muted">بتتحدّث لوحدها مع كل فاتورة شراء.</div></div></div>`:''}
 <h3 style="margin-top:12px">المكونات والفينش</h3><p class="small muted">الكيك بالقطعة، والجناش والموس والصوص بالجرام. ◆ = نص مصنع</p>${compRows(p.comps,'ep')}<button class="btn sec sm" data-a="compAdd" data-p="ep">+ مكون</button>
 <h3 style="margin-top:12px">التغليف</h3>${compRows(p.pack,'epk')}<button class="btn sec sm" data-a="compAdd" data-p="epk">+ تغليف</button>
 <div class="row" style="margin-top:12px"><button class="btn" data-a="saveProd">حفظ</button>${p.id?'<button class="btn ghost" data-a="delProd">حذف</button>':''}</div>`)}
async function saveProductRow(p){const row={id:p.id,name:p.name,en:p.en||'',brand:p.brand,cat:p.cat,ppc:p.cat==='cake'?1:(p.ppc||1),weight:p.w||1,slices:p.slices||null,finish:p.finish||'',menu:p.menu||{}};
 if(p._price!=null&&(!p.price&&!prod(p.id)||can('editPrices')))row.price=p._price;
 await dbx(sb.from('products').upsert(row));await dbx(sb.from('product_comps').delete().eq('product_id',p.id));
 const rows=p.comps.map((x,i)=>({product_id:p.id,kind:x.k,item_id:x.id,qty:x.q,unit:x.u||'',is_pack:false,per_carton:false,ord:i})).concat(p.pack.map((x,i)=>({product_id:p.id,kind:'m',item_id:x.id,qty:x.q,is_pack:true,per_carton:!!x.perCarton,ord:100+i})));
 if(rows.length)await dbx(sb.from('product_comps').insert(rows))}
A.saveProd=async()=>{prodMeta();const p=EP;if(!p.name.trim()){toast('اكتب اسم المنتج');return}p.comps=readComps(p.comps,'ep').filter(x=>x.q>0&&x.id);p.pack=readComps(p.pack,'epk').filter(x=>x.q>0&&x.id);const isNew=!p.id;p.id=p.id||uuid();
 if(!isNew&&p._price!=null&&p._price!==prod(p.id).price&&can('editPrices')){const nw=p._price;delete p._price;await saveProductRow(p);await rpc('set_product_price',{p_id:p.id,p_price:nw,p_how:'تعديل من شاشة المنتج'})}else await saveProductRow(p);
 closeSheet();await refresh();toast('اتحفظ المنتج')};
A.delProd=async()=>{await dbx(sb.from('products').delete().eq('id',EP.id));closeSheet();await refresh();toast('اتحذف المنتج')};

// ---------- PERIOD PICKER (شهر / 3 / 6 / سنة / فترة) ----------
function _mEnd(k){const [y,m]=k.split('-').map(Number);return k+'-'+String(new Date(y,m,0).getDate()).padStart(2,'0')}
function _mAdd(k,n){let [y,m]=k.split('-').map(Number);m+=n;while(m>12){m-=12;y++}while(m<1){m+=12;y--}return y+'-'+String(m).padStart(2,'0')}
const _MN=k=>{const [y,m]=k.split('-').map(Number);return MONTHS[m-1]+' '+y};
function period(key){const cur=today().slice(0,7);const P=TAB[key+'P']||'m';const mk=TAB[key+'M']||cur;let from,to,lbl;
 if(P==='m'){from=mk+'-01';to=_mEnd(mk);lbl=_MN(mk)}
 else if(P==='3'||P==='6'||P==='12'){const n=+P;from=_mAdd(cur,-(n-1))+'-01';to=_mEnd(cur);lbl='آخر '+(n===12?'سنة':n+' شهور')}
 else if(P==='c'){from=TAB[key+'F']||cur+'-01';to=TAB[key+'T']||today();lbl=dShort(from)+' ← '+dShort(to)}
 else{from='0000';to='9999';lbl='كل الفترات'}
 const months=[];for(let i=0;i<12;i++)months.push(_mAdd(cur,-i));
 const html=`<div class="card flat" style="margin-bottom:10px;padding:10px"><div class="row" style="gap:8px;flex-wrap:wrap;align-items:center">
  <select data-chg="perM" data-k="${key}" style="width:auto">${months.map(m=>`<option value="${m}" ${P==='m'&&m===mk?'selected':''}>${_MN(m)}${m===cur?' (الشهر ده)':''}</option>`).join('')}</select>
  <div class="seg" style="flex:1;min-width:260px">${[['m','شهر'],['3','3 شهور'],['6','6 شهور'],['12','سنة'],['c','فترة'],['all','الكل']].map(([v,t])=>`<button class="${P===v?'on':''}" data-a="perP" data-k="${key}" data-v="${v}">${t}</button>`).join('')}</div></div>
  ${P==='c'?`<div class="row" style="margin-top:8px;gap:8px"><input type="date" id="pf-${key}" value="${from}" data-chg="perC" data-k="${key}"><input type="date" id="pt-${key}" value="${to}" data-chg="perC" data-k="${key}"></div>`:''}</div>`;
 return {from,to,lbl,html,in:d=>{d=(d||'').slice(0,10);return d>=from&&d<=to}}}
A.perP=el=>{TAB[el.dataset.k+'P']=el.dataset.v;render()};A.perM=el=>{TAB[el.dataset.k+'P']='m';TAB[el.dataset.k+'M']=el.value;render()};
A.perC=el=>{const k=el.dataset.k;TAB[k+'F']=val('pf-'+k);TAB[k+'T']=val('pt-'+k);render()};
