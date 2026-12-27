// ================= PACKAGES, BACKDATING, OLD INVOICES, OPENING BALANCE =================
// ---- backdate helpers ----
function canBD(){const u=me();return !!(u&&(u.owner||(u.perms||{}).backdate))}
function bdField(id,label){if(!canBD())return '';return `<div class="field"><label for="${id}">${label||'التاريخ'} ${ti('سيبه النهارده للعمليات العادية. التاريخ القديم بيتقبل بس في شهر مش مقفول')}</label><input id="${id}" type="date" value="${today()}" max="${today()}"></div>`}
function bdVal(id){const v=val(id);return v&&v!==today()?v:''}

// ---- packages ----
function pkgs(m){if(!m)return [];return [{n:m.pu||unitLbl(m.base),s:m.size||1}].concat(m.units||[])}
function looseInfo(base){return base==='g'?{l:'كيلو',f:1000}:base==='ml'?{l:'لتر',f:1000}:{l:unitLbl(base),f:1}}
function pkgFmt(m,q){if(!m)return '';q=+q||0;const L=looseInfo(m.base);if(m.size<=1||q<=0)return fmt(q/L.f,2)+' '+L.l;const n=Math.floor(q/m.size+1e-9);const r=q-n*m.size;
 return [n?n+' '+m.pu:'',r>0.0001?fmt(r/L.f,2)+' '+L.l:''].filter(Boolean).join(' + ')||'0'}
function puF(m,u){const p=pkgs(m)[u||0];return p&&m?p.s/(m.size||1):1}
function puUnitName(m,u){const p=pkgs(m)[u||0];return p?p.n:''}
function puUnitSel(m,l,i){const ps=pkgs(m);if(ps.length<2)return '';return `<select id="pl-u-${i}" data-chg="puCheck" style="width:110px" aria-label="العبوة">${ps.map((p,j)=>`<option value="${j}" ${(l.u||0)===j?'selected':''}>${esc(p.n)}</option>`).join('')}</select>`}
function puQ(m,l){if(!m)return +l.q||0;const p=pkgs(m)[l.u||0]||{s:m.size||1};return (+l.q||0)+(+l.l||0)*looseInfo(m.base).f/p.s}
function puConv(m,l){if(!m||!puQ(m,l))return '';const L=looseInfo(m.base);const tot=puQ(m,l)*pkgs(m)[l.u||0].s;return ` = ${fmt(tot/L.f,2)} ${L.l}`}
function compShowQ(x){if(x.k==='m'&&x.u==='g'){const m=mat(x.id);if(m&&m.pw>0)return +(x.q*m.pw).toFixed(3)}return x.q}
function compUnitSel(x,prefix,i){const m=x.k==='m'?mat(x.id):null;if(!(m&&(m.base==='pc'||m.base==='ml')&&m.pw>0))return '';return `<select id="${prefix}-u-${i}" style="width:74px" aria-label="الوحدة"><option value="">${m.base==='ml'?'مللي':'قطعة'}</option><option value="g" ${x.u==='g'?'selected':''}>جرام</option></select>`}
A.emBase=()=>{EM.base=val('em-b');matRead();matSheet()};
function unitsEditor(m){const L=looseInfo(m.base);return `<h3 style="margin-top:12px">عبوات تانية للخامة دي ${ti('لو الخامة بتيجي بأكتر من عبوة: جالون وكرتونة، أو شوال 25 وشوال 50. كل عبوة بكميتها بوحدة الوصفة. وقت الشرا والجرد هتختار العبوة، والسيستم يحوّل لوحده')}</h3>
 <p class="small muted">العبوة الأساسية: <b>${esc(m.pu||'')}</b> = ${fmt((m.size||0)/L.f,3)} ${L.l} (أسعار الموردين محسوبة عليها)</p>
 ${(m.units||[]).map((u,i)=>`<div class="row" style="flex-wrap:nowrap;margin-bottom:6px"><input type="text" id="eu-n-${i}" value="${esc(u.n)}" placeholder="اسم العبوة (كرتونة، شوال 50...)" style="flex:1"><input type="number" step="any" id="eu-s-${i}" value="${u.s?+(u.s/L.f).toFixed(4):''}" placeholder="فيها كام ${L.l}" style="width:120px"><button class="icon-btn" data-a="euDel" data-i="${i}" aria-label="حذف">×</button></div>`).join('')}
 <button class="btn sec sm" data-a="euAdd">+ عبوة</button><p class="small muted" style="margin-top:4px">مثال: ${m.base==='ml'?'كرتونة فيها 4 جوالين 4 لتر = 16':m.base==='g'?'شوال 50 = 50':m.base==='pc'?'كرتونة فيها 12 طبق بيض = 360':'لفة = 100'} ${L.l}</p>`}
A.euAdd=()=>{matRead();EM.units=(EM.units||[]).concat([{n:'',s:0}]);matSheet()};
A.euDel=el=>{matRead();EM.units.splice(+el.dataset.i,1);matSheet()};
// package-count inputs (count & opening). pk = {u0:n,u1:n,...,loose:x}
function pkQty(m,pk){if(!pk)return null;const L=looseInfo(m.base);let q=0,any=false;pkgs(m).forEach((p,j)=>{const v=pk['u'+j];if(v!==''&&v!=null){q+=(+v)*p.s;any=true}});if(pk.loose!==''&&pk.loose!=null){q+=(+pk.loose)*L.f;any=true}return any?q:null}
function pkgInputs(pre,m,pk,act,cur){if(!m)return '';pk=pk||{};const L=looseInfo(m.base);const q=pkQty(m,pk);
 return `<div class="row" style="flex-wrap:wrap;gap:4px;justify-content:flex-end">${pkgs(m).map((p,j)=>`<label class="small" style="display:flex;align-items:center;gap:3px"><input type="number" class="inp-sm" style="width:58px" id="${pre}-${m.id}-u${j}" value="${pk['u'+j]??''}" min="0" step="any" data-chg="${act}" data-live="${act}" data-v="${m.id}">${esc(p.n)}</label>`).join('')}
 ${pkgs(m).length===1&&m.size===L.f?'':`<label class="small" style="display:flex;align-items:center;gap:3px">+<input type="number" class="inp-sm" style="width:64px" id="${pre}-${m.id}-l" value="${pk.loose??''}" min="0" step="0.01" data-chg="${act}" data-live="${act}" data-v="${m.id}">${L.l} فكة</label>`}
 <span class="small muted" id="${pre}-${m.id}-t" style="min-width:90px">${q!=null?'= '+fmt(q/L.f,2)+' '+L.l:(cur!=null&&cur!==''?'= '+fmt(cur/L.f,2)+' '+L.l:'')}</span></div>`}
function pkRead(pre,m){const pk={};pkgs(m).forEach((p,j)=>{const v=val(pre+'-'+m.id+'-u'+j);if(v!=='')pk['u'+j]=+v});const l=val(pre+'-'+m.id+'-l');if(l!=='')pk.loose=+l;return pk}
A.cntPk=el=>{const m=mat(el.dataset.v);const k=today().slice(0,7);const c=S.counts[k]=S.counts[k]||{status:'draft',items:{}};const pk=pkRead('cp',m);const q=pkQty(m,pk);
 if(q==null){delete c.items['m:'+m.id];delete c.items['mb:'+m.id]}else{c.items['m:'+m.id]=+q.toFixed(4);c.items['mb:'+m.id]=pk}
 const L=looseInfo(m.base);const t=document.getElementById('cp-'+m.id+'-t');if(t)t.textContent=q!=null?'= '+fmt(q/L.f,2)+' '+L.l:'';cntRefreshCell('m:'+m.id);
 clearTimeout(_cntT);_cntT=setTimeout(async()=>{await dbx(sb.from('stock_counts').upsert({month:k,status:c.status==='approved'?'approved':'draft',items:c.items,updated_at:new Date().toISOString()},{onConflict:'month'}))},800)};

// ---- opening balance ----
function openingTab(){const op=S.settings.opening||{};const it=op.items||{};const sc=can('cost');const own=me().owner;const L=m=>looseInfo(m.base);
 const val0=Object.values(it).reduce((s,v)=>s+(v.qty||0)*(v.cost||0),0);
 return `<div class="card"><div class="between"><h2>رصيد أول المدة</h2>${op.at?`<span class="pill ok">متسجل · ${esc(op.by||'')} · ${dShort(op.date)}</span>`:'<span class="pill warn">لسه</span>'}</div>
 <p class="sub">اكتب الموجود يوم بداية السيستم. لو عدّلت بعد كده، الفرق بس هو اللي بيتظبط في الرصيد (المشتريات والفواتير اللي اتسجلت ما بتتأثرش). قيمته بتبقى مخزون أول المدة لأول إقفال.</p>
 ${!own?'<div class="lock">🔒 رصيد أول المدة للمالك بس</div>':`<div class="row" style="align-items:flex-end;gap:10px"><div class="field" style="max-width:200px"><label for="op-d">تاريخ رصيد أول المدة</label><input id="op-d" type="date" value="${op.date||curMonth()+'-01'}" max="${today()}"></div><div class="field" style="flex:1;min-width:180px"><label for="op-q">بحث</label><input id="op-q" type="text" data-live="opFilter" placeholder="اكتب اسم الصنف..."></div><button class="btn" data-a="opNew">+ صنف جديد</button></div>
 <h3 style="margin-top:12px">خامات وتغليف</h3><div class="tbl-wrap"><table><tr><th>الخامة</th><th class="n">الموجود (عبوات + فكة)</th>${sc?'<th class="n">تكلفة العبوة الأساسية</th>':''}</tr>
 ${S.materials.map(m=>{const x=it['m:'+m.id];return `<tr class="op-row" data-q="${esc(m.name)}"><td>${esc(m.name)}<div class="small muted">${esc(m.pu)} = ${fmt(m.size/L(m).f,2)} ${L(m).l}</div></td><td class="n">${pkgInputs('op',m,x&&x.pk,'opPk',x&&x.qty)}</td>${sc?`<td class="n"><input type="number" class="inp-sm" id="opc-m-${m.id}" value="${x&&x.cost?+(x.cost*m.size).toFixed(2):(m.avg?+(m.avg*m.size).toFixed(2):'')}" style="width:90px"></td>`:''}</tr>`}).join('')||'<tr><td colspan="3" class="empty">ضيف الخامات الأول</td></tr>'}</table></div>
 <h3 style="margin-top:12px">نص مصنع</h3><div class="tbl-wrap"><table><tr><th>المكون</th><th class="n">الموجود</th>${sc?'<th class="n">التكلفة (من الوصفة)</th>':''}</tr>
 ${S.recipes.map(r=>{const x=it['r:'+r.id];const lf=r.out==='g'?{l:'كيلو',f:1000}:{l:unitLbl(r.out),f:1};return `<tr class="op-row" data-q="${esc(r.name)}"><td>${esc(r.name)}</td><td class="n"><input type="number" class="inp-sm" id="opq-r-${r.id}" value="${x?+(x.qty/lf.f).toFixed(3):''}" step="0.01" style="width:90px"> ${lf.l}${(r.units||[]).map((u,i)=>`<div style="margin-top:4px">+ <input type="number" class="inp-sm" id="opa-r-${r.id}-${i}" step="any" style="width:70px" placeholder="0"> ${esc(u.n)} <span class="small muted">(= ${fmt(u.s)} ${lf.l})</span></div>`).join('')}</td>${sc?`<td class="n small">${money(recInfo(r.id).unit*lf.f,2)} / ${lf.l}</td>`:''}</tr>`}).join('')||'<tr><td colspan="3" class="empty">مفيش</td></tr>'}</table></div>
 <h3 style="margin-top:12px">منتج تام</h3><div class="tbl-wrap"><table><tr><th>المنتج</th><th class="n">عدد القطع</th>${sc?'<th class="n">تكلفة القطعة</th>':''}</tr>
 ${S.products.map(p=>{const x=it['p:'+p.id];return `<tr class="op-row" data-q="${esc(p.name)}"><td>${esc(p.name)}</td><td class="n"><input type="number" class="inp-sm" id="opq-p-${p.id}" value="${x?x.qty:''}" style="width:80px"></td>${sc?`<td class="n small">${money(pcost(p).mat,2)}</td>`:''}</tr>`}).join('')||'<tr><td colspan="3" class="empty">مفيش</td></tr>'}</table></div>
 ${sc&&op.at?`<div class="kpi" style="margin-top:12px"><div class="l">قيمة رصيد أول المدة المتسجل</div><div class="v">${money(val0)}</div></div>`:''}
 <button class="btn block" style="margin-top:12px" data-a="openingSave">حفظ رصيد أول المدة</button>`}</div>`}
A.opPk=el=>{const m=mat(el.dataset.v);const q=pkQty(m,pkRead('op',m));const L=looseInfo(m.base);const t=document.getElementById('op-'+m.id+'-t');if(t)t.textContent=q!=null?'= '+fmt(q/L.f,2)+' '+L.l:''};
A.openingSave=async()=>{if(_busy)return;const old=(S.settings.opening||{}).items||{};const items=[];
 S.materials.forEach(m=>{let pk=pkRead('op',m);let q=pkQty(m,pk);const k='m:'+m.id;if(q==null){if(!old[k])return;q=old[k].qty;pk=old[k].pk||null}const cp=num('opc-m-'+m.id);items.push({kind:'m',id:m.id,qty:+(q||0).toFixed(4),unit_cost:cp?+(cp/m.size).toFixed(6):(old[k]?old[k].cost:m.avg||0),pk})});
 S.recipes.forEach(r=>{const v=val('opq-r-'+r.id);const k='r:'+r.id;const ex=(r.units||[]).reduce((t,u,i)=>t+(num('opa-r-'+r.id+'-'+i)||0)*u.s,0);if(v===''&&!ex&&!old[k])return;const f=r.out==='g'?1000:1;items.push({kind:'r',id:r.id,qty:+((+v||0)*f+ex).toFixed(4),unit_cost:+recInfo(r.id).unit.toFixed(6)})});
 S.products.forEach(p=>{const v=val('opq-p-'+p.id);const k='p:'+p.id;if(v===''&&!old[k])return;items.push({kind:'p',id:p.id,qty:+v||0,unit_cost:+pcost(p).mat.toFixed(4)})});
 if(!items.length){toast('اكتب الكميات الأول');return}if(!confirm('حفظ رصيد أول المدة وظبط الأرصدة؟'))return;
 _busy=true;try{await rpc('set_opening',{p:{date:val('op-d'),items}});await refresh();toast('اتسجل رصيد أول المدة واتظبطت الأرصدة')}finally{_busy=false}};

// ---- old invoice (one step, delivered at its date) ----
let OI=null;
A.oldInv=()=>{if(!S.customers.length){toast('ضيف عميل الأول');go('customers');return}const cu=S.customers.find(c=>c.active)||S.customers[0];const p=S.products.find(x=>x.brand===cu.brand);if(!p){toast('مفيش منتجات للبراند ده');return}
 OI={brand:cu.brand,cu:cu.id,d:daysAddISO(today(),-1),lines:[{pid:p.id,q:p.ppc>1?p.ppc:1}],courier:'',fee:0,feeOn:'us',discType:'amt',discVal:0,extras:[],paid:0,dest:'t:'+myTre(),notes:''};oiSheet()};
function oiRead(){if(!document.getElementById('oi-cu'))return;OI.cu=val('oi-cu');OI.brand=cust(OI.cu).brand;OI.d=val('oi-d');OI.lines=OI.lines.map((l,i)=>({pid:val('oil-p-'+i),q:Math.max(1,num('oil-q-'+i))}));OI.courier=val('oi-co');OI.fee=num('oi-fee');OI.discVal=num('oi-dv');OI.paid=num('oi-paid');OI.dest=val('oi-t');OI.notes=val('oi-n')}
function oiSheet(){const c=cust(OI.cu);OI.lines=OI.lines.filter(l=>prod(l.pid)&&prod(l.pid).brand===c.brand);if(!OI.lines.length){const p=S.products.find(x=>x.brand===c.brand);if(p)OI.lines=[{pid:p.id,q:1}]}const t=previewTotals(OI);const prods=S.products.filter(p=>p.brand===c.brand);
 sheet(`<h2>فاتورة قديمة</h2><p class="sub">بتتسجل «اتسلّمت» بتاريخها وبتخصم من المخزن. الرقم بيكمل الترقيم العادي.</p>
 <div class="fgrid"><div class="field"><label for="oi-d">تاريخ الفاتورة</label><input id="oi-d" type="date" value="${OI.d}" max="${today()}" data-chg="oiRe"></div><div class="field"><label for="oi-cu">العميل</label><select id="oi-cu" data-chg="oiRe">${S.customers.filter(x=>x.active).map(x=>`<option value="${x.id}" ${x.id===OI.cu?'selected':''}>${esc(x.name)} · ${esc(brand(x.brand).name)}</option>`).join('')}</select></div></div>
 ${isClosed((OI.d||'').slice(0,7))?'<div class="alert bad" style="margin-top:8px"><span class="dot"></span><div>الشهر ده مقفول. افتحه الأول من الإقفال.</div></div>':''}
 <h3 style="margin-top:12px">الأصناف</h3>${OI.lines.map((l,ix)=>`<div class="row" style="margin-bottom:8px;flex-wrap:nowrap"><select id="oil-p-${ix}" data-chg="oiRe" style="flex:1">${prods.map(x=>`<option value="${x.id}" ${x.id===l.pid?'selected':''}>${esc(x.name)}</option>`).join('')}</select><input id="oil-q-${ix}" type="number" min="1" value="${l.q}" data-chg="oiRe" style="width:76px" aria-label="الكمية"><button class="icon-btn" data-a="oiDel" data-i="${ix}" aria-label="حذف">×</button></div>`).join('')}<button class="btn sec sm" data-a="oiAdd">+ صنف</button>
 <div class="fgrid" style="margin-top:12px"><div class="field"><label for="oi-co">المندوب</label><select id="oi-co"><option value="">— استلام من المصنع —</option>${S.couriers.map(d=>`<option value="${d.id}" ${OI.courier===d.id?'selected':''}>${esc(d.name)} (${d.kind==='main'?'أساسي':'خارجي'})</option>`).join('')}</select></div>
 <div class="field"><label for="oi-fee">توصيل على العميل</label><input id="oi-fee" type="number" value="${OI.feeOn==='cust'?OI.fee:0}" data-chg="oiFee"></div>
 <div class="field"><label for="oi-dv">خصم على الفاتورة (مبلغ)</label><input id="oi-dv" type="number" value="${OI.discVal||0}" data-chg="oiRe"></div><div class="field"><label for="oi-n">ملاحظات</label><input id="oi-n" type="text" value="${esc(OI.notes)}"></div></div>
 <div class="card flat" style="margin-top:12px"><div class="between"><span>الإجمالي</span><b class="num">${money(t.total)}</b></div></div>
 <div class="fgrid" style="margin-top:10px"><div class="field"><label for="oi-paid">اتدفع منها</label><input id="oi-paid" type="number" value="${OI.paid}"></div><div class="field"><label for="oi-t">الفلوس راحت فين</label><select id="oi-t">${S.treasuries.map(x=>`<option value="t:${x.id}" ${OI.dest==='t:'+x.id?'selected':''}>${x.holder} — ${x.method}</option>`).join('')}${S.couriers.map(x=>`<option value="co:${x.id}" ${OI.dest==='co:'+x.id?'selected':''}>مع المندوب ${esc(x.name)} (عهدة)</option>`).join('')}</select></div></div>
 <p class="small muted">سيب المدفوع 0 لو الفاتورة آجل.</p><button class="btn block" style="margin-top:12px" data-a="oiSave">تسجيل الفاتورة</button>`)}
A.oiRe=()=>{oiRead();oiSheet()};A.oiFee=()=>{oiRead();OI.feeOn=OI.fee>0?'cust':'us';oiSheet()};
A.oiAdd=()=>{oiRead();const p=S.products.find(x=>x.brand===OI.brand&&!OI.lines.some(l=>l.pid===x.id))||S.products.find(x=>x.brand===OI.brand);OI.lines.push({pid:p.id,q:1});oiSheet()};
A.oiDel=el=>{oiRead();OI.lines.splice(+el.dataset.i,1);if(!OI.lines.length)A.oiAdd();else oiSheet()};
A.oiSave=async()=>{if(_busy)return;oiRead();if(!OI.d||OI.d>today()){toast('اختار تاريخ صح');return}if(isClosed(OI.d.slice(0,7))){toast('الشهر ده مقفول');return}const t=previewTotals(OI);if(OI.paid>t.total+0.01){toast('المدفوع أكبر من الإجمالي');return}
 const [k,id]=OI.dest.split(':');_busy=true;
 try{const oid=await rpc('create_old_invoice',{p:{cu:OI.cu,d:OI.d===today()?'':OI.d,fee:OI.feeOn==='cust'?OI.fee:0,fee_on:OI.feeOn,disc_type:'amt',disc_val:OI.discVal,extras:[],notes:OI.notes,courier_id:OI.courier,paid:OI.paid,treasury_id:k==='t'?id:'',pay_courier_id:k==='co'?id:'',
  lines:OI.lines.map(l=>({product_id:l.pid,qty:l.q,cost:+pcost(prod(l.pid)).mat.toFixed(4)}))}});closeSheet();await refresh();const o=ordr(oid);toast('اتسجلت '+(o?o.inv:'الفاتورة')+' بتاريخ '+dShort(OI.d));
  if(confirm('تسجل فاتورة قديمة تانية؟')){const keep={d:OI.d,dest:OI.dest};A.oldInv();Object.assign(OI,keep);oiSheet()}}finally{_busy=false}};

// ---- staff: create attendance login in one step ----
function translit(s){const M={'ا':'a','أ':'a','إ':'e','آ':'a','ب':'b','ت':'t','ث':'th','ج':'g','ح':'h','خ':'kh','د':'d','ذ':'z','ر':'r','ز':'z','س':'s','ش':'sh','ص':'s','ض':'d','ط':'t','ظ':'z','ع':'a','غ':'gh','ف':'f','ق':'k','ك':'k','ل':'l','م':'m','ن':'n','ه':'h','ة':'a','و':'o','ي':'y','ى':'a','ئ':'e','ؤ':'o','ء':''};
 return String(s||'').trim().split(/\s+/).slice(0,2).map(w=>[...w].map(ch=>M[ch]!=null?M[ch]:/[a-z0-9]/i.test(ch)?ch.toLowerCase():'').join('')).filter(Boolean).join('.')||'emp'}
function suggestEmail(name){const base=translit(name);const used=new Set(S.users.map(u=>(u.email||'').toLowerCase()));let e=base+'@melt.app',i=2;while(used.has(e)){e=base+i+'@melt.app';i++}return e}
function genPass(){const c='abcdefghjkmnpqrstuvwxyz23456789';let p='';for(let i=0;i<8;i++)p+=c[Math.floor(Math.random()*c.length)];return p}
A.staffLogin=el=>{const w=staffOf(el.dataset.v);sheet(`<h2>حساب بصمة لـ ${esc(w.name)}</h2><p class="sub">هيدخل بيه من موبايله ويشوف «حضوري ومرتبي» بس.</p><div class="fgrid">
 <div class="field full"><label for="sl-e">الإيميل ${ti('مش لازم يكون إيميل حقيقي. ده اسم الدخول بتاعه')}</label><input id="sl-e" type="text" style="direction:ltr" value="${esc(suggestEmail(w.name))}"></div>
 <div class="field full"><label for="sl-p">كلمة السر (8 حروف على الأقل)</label><input id="sl-p" type="text" style="direction:ltr" value="${genPass()}"></div></div>
 <button class="btn block" style="margin-top:12px" data-a="staffLoginSave" data-v="${w.id}">اعمل الحساب واربطه</button>`)};
A.staffLoginSave=async el=>{if(_busy)return;const w=staffOf(el.dataset.v);const email=val('sl-e').trim().toLowerCase(),password=val('sl-p').trim();
 if(!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)){toast('الإيميل مش مظبوط');return}if(password.length<8){toast('كلمة السر 8 حروف على الأقل');return}
 _busy=true;try{const {data,error}=await sb.functions.invoke('admin-users',{body:{action:'create',name:w.name,role:w.job||'موظف',email,password,perms:{screens:[]}}});
  if(error||data?.error){toast('مقدرتش أعمل الحساب: '+(data?.error||error.message));return}
  await dbx(sb.from('staff').update({user_id:data.id}).eq('id',w.id));await refresh();
  const link=location.origin+location.pathname;const msg=`السلام عليكم ${w.name}\nده حسابك لتسجيل الحضور في MELT:\nاللينك: ${link}\nالإيميل: ${email}\nكلمة السر: ${password}\nافتح اللينك من موبايلك وادخل، وبعدين اعمل رمز سري. سجّل «حضرت» و«مشيت» وإنت جوه المصنع.`;
  sheet(`<h2>اتعمل الحساب ✓</h2><p class="sub">ابعت البيانات دي لـ ${esc(w.name)}</p><div class="card flat" style="direction:rtl;white-space:pre-wrap;font-size:14px;line-height:1.9" id="sl-msg">${esc(msg)}</div>
  <div class="row" style="margin-top:12px"><button class="btn" data-a="copy" data-t="${esc(msg)}">نسخ الرسالة</button>${w.phone?`<a class="btn sec" href="https://wa.me/${esc(String(w.phone).replace(/\D/g,'').replace(/^0/,'20'))}?text=${encodeURIComponent(msg)}" target="_blank" rel="noopener">إرسال واتساب</a>`:''}<button class="btn ghost" data-a="close">تم</button></div>`)}finally{_busy=false}};
const _staffDetailBase=A.staffDetail;
A.staffDetail=el=>{_staffDetailBase(el);const w=staffOf(el.dataset.v);if(!me().owner)return;const box=document.querySelector('.sheet .between');if(!box)return;
 const u=w.userId?S.users.find(x=>x.id===w.userId):null;
 box.insertAdjacentHTML('afterend',w.userId?`<p class="small" style="margin:4px 0 0">📱 بيسجل من موبايله: <span style="direction:ltr;unicode-bidi:embed">${esc(u?.email||'')}</span> <button class="btn ghost sm" data-a="userPwd" data-v="${w.userId}">كلمة سر جديدة</button></p>`:`<div style="margin-top:6px"><button class="btn sm" data-a="staffLogin" data-v="${w.id}">📱 اعمل له حساب بصمة</button></div>`)};

// ---- offline: read-only from last loaded data ----
const IDB={db:null,open(){return new Promise((res,rej)=>{if(this.db)return res(this.db);const r=indexedDB.open('melt-cache',1);r.onupgradeneeded=()=>r.result.createObjectStore('kv');r.onsuccess=()=>{this.db=r.result;res(this.db)};r.onerror=()=>rej(r.error)})},
 async get(k){try{const db=await this.open();return await new Promise(res=>{const t=db.transaction('kv').objectStore('kv').get(k);t.onsuccess=()=>res(t.result||null);t.onerror=()=>res(null)})}catch(e){return null}},
 async set(k,v){try{const db=await this.open();db.transaction('kv','readwrite').objectStore('kv').put(v,k)}catch(e){}},
 async del(k){try{const db=await this.open();db.transaction('kv','readwrite').objectStore('kv').delete(k)}catch(e){}}};
const cacheKey=()=>'S:'+(SESSION&&SESSION.user&&SESSION.user.id||'');
function setOffline(on,at){S.offline=!!on;let b=document.getElementById('offline-bar');if(!on){if(b)b.remove();document.body.style.paddingTop='';return}
 if(!b){b=document.createElement('div');b.id='offline-bar';b.setAttribute('role','status');b.style.cssText='position:fixed;top:0;inset-inline:0;z-index:9999;background:#8a3b12;color:#fff;font-size:13px;text-align:center;padding:6px 12px;line-height:1.5';document.body.appendChild(b)}
 b.textContent='⚠️ مفيش نت. دي آخر بيانات اتحملت'+(at?' ('+new Date(at).toLocaleString('ar-EG',{weekday:'short',hour:'2-digit',minute:'2-digit'})+')':'')+'. التسجيل متوقف لحد ما النت يرجع.';document.body.style.paddingTop=b.offsetHeight+'px'}
async function netOk(){if(!navigator.onLine)return false;try{const {error}=await sb.from('settings').select('id').limit(1);return !(error&&/fetch|network|timeout|load failed/i.test(error.message))}catch(e){return false}}
async function useCache(){const c=await IDB.get(cacheKey());if(!c){if(!S.ready){document.getElementById('app').innerHTML=`<div class="auth"><div class="card" style="max-width:420px;margin:60px auto;text-align:center"><h2>مفيش نت</h2><p class="muted">ومفيش بيانات محفوظة على الجهاز ده لسه. أول ما النت يرجع افتح السيستم مرة، وبعد كده هيعرض آخر بيانات لو النت فصل.</p><button class="btn" onclick="location.reload()">جرّب تاني</button></div></div>`;throw new Error('offline-nocache')}setOffline(true,S.offlineAt);return}
 S=c.S;S.ready=true;S.offlineAt=c.at;recalc();setOffline(true,c.at)}
const _loadAllNet=loadAll;
loadAll=async function(){if(!(await netOk())){if(S.ready){setOffline(true,S.offlineAt||S.loadedAt);return}return useCache()}
 _netErr=false;await _loadAllNet();if(_netErr){return useCache()}
 S.loadedAt=new Date().toISOString();S.offlineAt=null;setOffline(false);try{localStorage.setItem('melt-last-uid',SESSION.user.id)}catch(e){}
 try{IDB.set(cacheKey(),{at:S.loadedAt,S:JSON.parse(JSON.stringify(S))})}catch(e){}};
async function offlineSession(){if(navigator.onLine)return null;let uid=null;try{uid=localStorage.getItem('melt-last-uid')}catch(e){}if(!uid)return null;const c=await IDB.get('S:'+uid);return c?{user:{id:uid},offline:true}:null}
window.addEventListener('offline',()=>{if(S.ready)setOffline(true,S.loadedAt)});
window.addEventListener('online',()=>{setTimeout(async()=>{try{const {data}=await sb.auth.getSession();if(data.session)SESSION=data.session;if(S.ready&&!LOCKED){await refresh();if(!S.offline)toast('النت رجع واتحدّثت البيانات')}}catch(e){}},1500)});
const _logoutBase=A_AUTH.logout;A_AUTH.logout=A.logout=async()=>{try{await IDB.del(cacheKey());localStorage.removeItem('melt-last-uid')}catch(e){}await _logoutBase()};

// ---- backup status (owner) ----
const _loadAllBk=loadAll;loadAll=async function(){await _loadAllBk();if(S.offline)return;if(me()&&me().owner){const r=await q('backup_log','*',{order:'at',asc:false,limit:1});S.lastBackup=r[0]||null}};
const _homeBk=V.home;V.home=()=>{let html=_homeBk();if(!me().owner||!S.ready)return html;const lb=S.lastBackup;const hrs=lb?(Date.now()-new Date(lb.at))/36e5:null;
 if(hrs!=null&&hrs<36)return html;const msg=lb?'آخر نسخة احتياطية من '+Math.floor(hrs/24)+' يوم':'لسه مفيش نسخة احتياطية اتعملت على Google Drive';
 return `<div class="alert ${lb?'bad':'warn'}" style="margin-bottom:12px"><span class="dot"></span><div><b>النسخة الاحتياطية</b><div class="small">${msg}. اتأكد إن سكريبت جوجل شغال.</div></div></div>`+html};
const _prefsBk=V.prefs;V.prefs=()=>{const h=_prefsBk();if(!me().owner)return h;const lb=S.lastBackup;
 return h+`<div class="card" style="margin-top:12px"><h2>النسخة الاحتياطية</h2><p class="sub">${lb?'آخر نسخة: '+new Date(lb.at).toLocaleString('ar-EG')+' · '+fmt(lb.bytes/1024,0)+' KB':'لسه مفيش نسخة اتعملت'}</p><p class="small muted">بتتعمل كل يوم الساعة 6 الصبح على Google Drive وبتوصلك على Gmail.</p></div>`};

// ---- count: live difference ----
function cntRow(kind,id){if(kind==='m'){const m=mat(id);if(!m)return null;const L=looseInfo(m.base);return {q:m.stock,uc:m.avg||0,f:q=>fmt(q/L.f,2)+' '+L.l}}
 if(kind==='r'){const r=rec(id);if(!r)return null;const lf=r.out==='g'?{l:'كيلو',f:1000}:{l:unitLbl(r.out),f:1};return {q:r.stock,uc:recInfo(id).unit,f:q=>fmt(q/lf.f,2)+' '+lf.l}}
 const p=prod(id);if(!p)return null;return {q:p.stock,uc:pcost(p).mat,f:q=>fmt(q)+' قطعة'}}
function cntDiffHTML(kind,id,a){if(a==null||a==='')return '<span class="muted">—</span>';const r=cntRow(kind,id);if(!r)return '';const d=a-r.q;
 if(Math.abs(d)<1e-6)return '<span class="up">✓ مطابق</span>';const cls=d<0?'down':'up';
 return `<span class="${cls} b">${d<0?'عجز ':'زيادة '}${r.f(Math.abs(d))}</span>${can('cost')?`<div class="small ${cls}">${d<0?'−':'+'}${fmt(Math.abs(d*r.uc))} ج</div>`:''}`}
function cntTotalsHTML(){const k=today().slice(0,7);const c=S.counts[k]||{items:{}};let loss=0,gain=0,n=0,dif=0;
 Object.entries(c.items||{}).forEach(([key,v])=>{if(!/^[mrp]:/.test(key)||v===''||v==null)return;const [kind,id]=key.split(':');const r=cntRow(kind,id);if(!r)return;n++;const dq=v-r.q;if(Math.abs(dq)>1e-6)dif++;const dv=dq*r.uc;if(dv<0)loss-=dv;else gain+=dv});
 const total=S.materials.length+S.recipes.length+S.products.length;
 return `<div class="grid4">${kpi('اتجرد',n+' من '+total)}${kpi('فيهم فرق',`${dif}`,'',{cls:dif?'down':'up'})}${can('cost')?kpi('إجمالي العجز',`<span class="down">${money(loss)}</span>`)+kpi('إجمالي الزيادة',`<span class="up">${money(gain)}</span>`):''}</div>`}
function cntRefreshCell(key){const [kind,id]=key.split(':');const c=S.counts[today().slice(0,7)]||{items:{}};const td=document.getElementById('cd-'+kind+'-'+id);if(td)td.innerHTML=cntDiffHTML(kind,id,c.items[key]);const t=document.getElementById('cnt-tot');if(t)t.innerHTML=cntTotalsHTML()}

// ---- opening: search + new item ----
A.opFilter=el=>{const q=el.value.trim().toLowerCase();document.querySelectorAll('.op-row').forEach(tr=>tr.hidden=!!q&&!tr.dataset.q.toLowerCase().includes(q))};
A.opNew=()=>sheet(`<h2>صنف جديد برصيد أول المدة</h2><p class="sub">بيتضاف للخامات ورصيده بيتسجل في نفس اللحظة. المنتجات والنص مصنع بتتضاف من شاشاتها علشان محتاجة وصفة.</p>
 <div class="fgrid"><div class="field full"><label for="on-n">الاسم</label><input id="on-n" type="text"></div>
 <div class="field"><label for="on-c">النوع</label><select id="on-c"><option value="raw">خامة</option><option value="pack">تغليف</option></select></div>
 <div class="field"><label for="on-b">وحدة الوصفة</label><select id="on-b" data-chg="onBase">${['g','ml','pc','m'].map(u=>`<option value="${u}">${unitLbl(u)}</option>`).join('')}</select></div>
 <div class="field"><label for="on-pu">العبوة</label><input id="on-pu" type="text" placeholder="شوال 25ك، جالون، كرتونة 100..."></div>
 <div class="field"><label for="on-s"><span id="on-s-l">العبوة فيها كام كيلو</span></label><input id="on-s" type="number" step="any"></div>
 <div class="field"><label for="on-q">الموجود (عدد العبوات)</label><input id="on-q" type="number" step="any"></div>
 <div class="field"><label for="on-l"><span id="on-l-l">+ فكة (كيلو)</span></label><input id="on-l" type="number" step="any"></div>
 ${can('cost')?`<div class="field full"><label for="on-cost">تكلفة العبوة</label><input id="on-cost" type="number" step="any"></div>`:''}</div>
 <button class="btn block" style="margin-top:12px" data-a="opNewSave">إضافة وتسجيل الرصيد</button>`);
A.onBase=el=>{const L=looseInfo(el.value);document.getElementById('on-s-l').textContent='العبوة فيها كام '+L.l;document.getElementById('on-l-l').textContent='+ فكة ('+L.l+')'};
A.opNewSave=async()=>{if(_busy)return;const n=val('on-n').trim(),base=val('on-b'),L=looseInfo(base),pu=val('on-pu').trim()||L.l,sz=num('on-s');
 if(!n){toast('اكتب الاسم');return}if(sz<=0){toast('اكتب العبوة فيها كام '+L.l);return}if(S.materials.some(m=>m.name.trim()===n)){toast('فيه صنف بنفس الاسم، دوّر عليه في القايمة');return}
 const size=sz*L.f,q=num('on-q')*size+num('on-l')*L.f,cost=num('on-cost');const id=uuid();
 _busy=true;try{await dbx(sb.from('materials').insert({id,name:n,cat:val('on-c'),base,pu,size,units:[],stock:0,min_stock:0}));
  if(q>0||cost>0)await rpc('set_opening',{p:{date:(S.settings.opening||{}).date||val('op-d')||today(),items:[{kind:'m',id,qty:+q.toFixed(4),unit_cost:cost?+(cost/size).toFixed(6):0,pk:{u0:num('on-q')||'',loose:num('on-l')||''}}]}});
  closeSheet();await refresh();toast('اتضاف '+n+(q>0?' برصيد '+fmt(q/L.f,2)+' '+L.l:''))}finally{_busy=false}};

// ---- keyboard for PIN pad (computer) ----
document.addEventListener('keydown',e=>{const pad=document.querySelector('.pad');if(!pad||e.ctrlKey||e.metaKey||e.altKey)return;const t=e.target;if(t&&/INPUT|TEXTAREA|SELECT/.test(t.tagName))return;
 const cm=(e.code||'').match(/^(?:Digit|Numpad)([0-9])$/);const k=cm?cm[1]:(e.code==='NumpadEnter'?'Enter':e.key.replace(/[٠-٩]/g,d=>'٠١٢٣٤٥٦٧٨٩'.indexOf(d)));let btn=null;
 if(/^[0-9]$/.test(k))btn=pad.querySelector(`[data-a="pinKey"][data-v="${k}"]`);else if(k==='Backspace'||k==='Delete')btn=pad.querySelector('[data-a="pinKey"][data-v="del"]');else if(k==='Enter')btn=pad.querySelector('[data-a="pinKey"][data-v="ok"]');
 if(btn){e.preventDefault();btn.click();btn.classList.add('kb');setTimeout(()=>btn.classList.remove('kb'),120)}});

// ---- change my own password ----
A.myPwd=()=>sheet(`<h2>تغيير كلمة السر</h2><p class="sub">${esc(SESSION.user.email||'')}</p><div class="fgrid">
 <div class="field full"><label for="mp-o">كلمة السر الحالية</label><input id="mp-o" type="password" autocomplete="current-password" style="direction:ltr"></div>
 <div class="field full"><label for="mp-n">كلمة السر الجديدة (8 حروف على الأقل)</label><input id="mp-n" type="password" autocomplete="new-password" style="direction:ltr"></div>
 <div class="field full"><label for="mp-c">اكتبها تاني</label><input id="mp-c" type="password" autocomplete="new-password" style="direction:ltr"></div>
 <div class="field full"><label class="small"><input type="checkbox" data-chg="mpShow"> إظهار كلمات السر</label></div></div>
 <button class="btn block" style="margin-top:12px" data-a="myPwdSave">حفظ كلمة السر الجديدة</button>`);
A.mpShow=el=>{['mp-o','mp-n','mp-c'].forEach(id=>{const i=document.getElementById(id);if(i)i.type=el.checked?'text':'password'})};
A.myPwdSave=async()=>{if(_busy)return;const o=val('mp-o'),n=val('mp-n'),c=val('mp-c');
 if(!o){toast('اكتب كلمة السر الحالية');return}if(n.length<8){toast('الجديدة 8 حروف على الأقل');return}if(n!==c){toast('كلمتين السر الجديدة مش زي بعض');return}if(n===o){toast('الجديدة زي القديمة');return}
 _busy=true;try{const em=SESSION.user.email;const r1=await sb.auth.signInWithPassword({email:em,password:o});if(r1.error){toast('كلمة السر الحالية غلط');return}if(r1.data&&r1.data.session)SESSION=r1.data.session;
  const r2=await sb.auth.updateUser({password:n});if(r2.error){toast('مقدرتش أغيّرها: '+r2.error.message);return}closeSheet();toast('اتغيرت كلمة السر ✓ استخدم الجديدة من أي جهاز')}finally{_busy=false}};

// ---- count: recipes with extra units (e.g. torte layer = 9 slices) ----
function cntRecInputs(r,cnt){const a=cnt.items['r:'+r.id];const hasX=(r.units||[]).some((u,i)=>cnt.items['rx:'+r.id+':'+i]!=null);const main=hasX?cnt.items['rs:'+r.id]:a;
 return `<input type="number" class="inp-sm" id="cnt-r-${r.id}" value="${main??''}" placeholder="${fmt(r.stock)}" data-chg="cntInR" data-live="cntInR" data-v="${r.id}"> ${unitLbl(r.out)}`+(r.units||[]).map((u,i)=>`<div style="margin-top:4px">+ <input type="number" class="inp-sm" id="cnt-rx-${r.id}-${i}" value="${cnt.items['rx:'+r.id+':'+i]??''}" placeholder="0" data-chg="cntInR" data-live="cntInR" data-v="${r.id}" style="width:64px"> ${esc(u.n)}</div>`).join('')}
A.cntInR=el=>{const r=rec(el.dataset.v);if(!r)return;const k=today().slice(0,7);const c=S.counts[k]=S.counts[k]||{status:'draft',items:{}};const mv=val('cnt-r-'+r.id);let any=mv!=='',tot=+mv||0;
 (r.units||[]).forEach((u,i)=>{const x=val('cnt-rx-'+r.id+'-'+i);if(x===''){delete c.items['rx:'+r.id+':'+i];return}any=true;c.items['rx:'+r.id+':'+i]=+x;tot+=(+x)*u.s});
 if(mv==='')delete c.items['rs:'+r.id];else c.items['rs:'+r.id]=+mv;
 const fake={value:any?String(+tot.toFixed(4)):'',dataset:{k:'r:'+r.id}};A.cntIn(fake)}

// ---- fixed expenses due reminder (e.g. rent day 10) ----
const _homeFx=V.home;V.home=()=>{let html=_homeFx();if(!S.ready||!can('cost'))return html;const plan=S.settings.fixedPlan||{};const k=today().slice(0,7);const day=+today().slice(8,10);
 const due=Object.entries(plan).filter(([cat,v])=>v&&v.amt>0&&day>=(v.day||1)&&!S.expenses.some(e=>inMonth(e.d,k)&&e.cat===cat));
 if(!due.length)return html;return due.map(([cat,v])=>`<div class="alert warn" style="margin-bottom:12px"><span class="dot"></span><div><b>${esc(cat)} ${fmt(v.amt)} ج</b><div class="small">ميعاده يوم ${v.day} ولسه ما اتسجلش مصروف للشهر ده</div></div></div>`).join('')+html};

const _homeHc=V.home;V.home=()=>{let html=_homeHc();if(!S.ready)return html;const t0=new Date(today()+'T00:00:00');
 const soon=S.staff.filter(w=>w.active&&w.hcExp).map(w=>({w,d:Math.round((new Date(w.hcExp+'T00:00:00')-t0)/864e5)})).filter(x=>x.d<=15).sort((a,b)=>a.d-b.d);
 if(!soon.length)return html;return soon.map(({w,d})=>`<div class="alert ${d<0?'bad':'warn'}" style="margin-bottom:12px"><span class="dot"></span><div><b>الشهادة الصحية: ${esc(w.name)}</b><div class="small">${d<0?`انتهت من ${-d} يوم`:d===0?'بتنتهي النهارده':`فاضل ${d} يوم (بتنتهي ${w.hcExp})`}، جدّدها</div></div></div>`).join('')+html};

// ---------- THEORETICAL USAGE (من البيع) vs ACTUAL (من الجرد) ----------
function explodeInto(acc,kind,id,q,depth){if(!q||(depth||0)>8)return;depth=(depth||0)+1;
 if(kind==='m'){acc[id]=(acc[id]||0)+q;return}
 if(kind==='r'){const r=rec(id);if(!r||r.byproduct||!(r.yield>0))return;const per=q/r.yield;r.inputs.forEach(x=>explodeInto(acc,x.k==='r'?'r':'m',x.id,x.q*per,depth));return}
 const p=prod(id);if(!p)return;p.comps.forEach(c=>explodeInto(acc,c.k==='r'?'r':'m',c.id,c.q*q,depth));p.pack.forEach(c=>explodeInto(acc,'m',c.id,(c.perCarton?c.q/(p.ppc||1):c.q)*q,depth))}
const saleDate=o=>o.outAt?cairoDate(o.outAt):o.date;
function soldIn(from,to){const q={};S.orders.filter(o=>billable(o)).forEach(o=>{const d=saleDate(o);if(d<from||d>to)return;o.lines.forEach(l=>q[l.pid]=(q[l.pid]||0)+l.q)});return q}
function fmtU(q,base){const a=Math.abs(q),sg=q<0?'-':'';if(base==='g')return sg+(a>=1000?fmt(a/1000,2)+' كجم':fmt(a,0)+' جم');if(base==='ml')return sg+(a>=1000?fmt(a/1000,2)+' لتر':fmt(a,0)+' مل');return sg+fmt(a,a%1?1:0)+' '+unitLbl(base)}
const weekStartOf=d=>{const x=new Date(d+'T12:00');const back=(x.getDay()+1)%7;return daysAddISO(d,-back)};
function usePeriod(){const t=today();const P=TAB.useP||'week';if(P==='week')return {from:weekStartOf(t),to:t,l:'الأسبوع ده (من السبت)'};
 if(P==='lastweek'){const s=daysAddISO(weekStartOf(t),-7);return {from:s,to:daysAddISO(s,6),l:'الأسبوع اللي فات'}}
 if(P==='month')return {from:t.slice(0,8)+'01',to:t,l:'الشهر ده لحد النهارده'};
 return {from:TAB.useF||t.slice(0,8)+'01',to:TAB.useT||t,l:'فترة مخصوصة'}}
function countMap(k){const out={m:{},r:{},p:{}};const c=S.counts[k];
 if(c&&c.status==='approved'){(Array.isArray(c.items)?c.items:[]).forEach(x=>{if(out[x.kind])out[x.kind][x.id]=+x.actual||0});return out}
 const op=S.settings.opening||{};if(op.date&&op.date.slice(0,7)===addMonth(k,1)){Object.entries(op.items||{}).forEach(([key,v])=>{const [kd,id]=key.split(':');if(out[kd])out[kd][id]=+(v&&v.qty)||0})}
 return out}
function monthUse(k){const c=S.counts[k];if(!c||c.status!=='approved')return null;const open=countMap(addMonth(k,-1)),close=countMap(k);
 const purch={};S.purchases.filter(p=>inMonth(p.d,k)).forEach(p=>p.lines.forEach(l=>{const m=mat(l.mid);if(m)purch[l.mid]=(purch[l.mid]||0)+l.q*(m.size||1)}));
 const th={};const sold=soldIn(k+'-01',monthEnd(k));Object.entries(sold).forEach(([pid,q])=>explodeInto(th,'p',pid,q));
 ['r','p'].forEach(kd=>{const ids=new Set(Object.keys(open[kd]).concat(Object.keys(close[kd])));ids.forEach(id=>{const d=(close[kd][id]||0)-(open[kd][id]||0);if(d)explodeInto(th,kd,id,d)})});
 const rows=S.materials.map(m=>{const o=open.m[m.id]||0,pu=purch[m.id]||0,cl=close.m[m.id]||0;const act=o+pu-cl,t=th[m.id]||0,v=act-t;return {m,o,pu,cl,act,t,v,val:v*(m.avg||0),r:t>0?v/t:null}}).filter(r=>r.act||r.t);
 return {rows,sold}}
function useCause(r){const big=r.r!=null&&Math.abs(r.r)>0.1;if(!big&&Math.abs(r.val)<200)return 'في الحدود الطبيعية';
 if(r.t<=0&&r.act>0)return 'مفيش صنف اتباع بيستخدمها على الوصفات: يا إما مش متسجلة في وصفة، يا إما اتسحبت لحاجة تانية (تجربة، عينة، ضيافة)';
 if(r.v>0)return ['هدر أو بواقي في التصنيع (وزن زيادة عن الوصفة، تقطيع، فشل وجبة)','الوصفة متسجلة بكمية أقل من اللي بيتحط فعلًا','تالف أو منتهي ما اتسجلش هالك','فاتورة شراء متسجلة بكمية أكبر من اللي استلمته'].join(' · ');
 return ['الوصفة متسجلة بكمية أكبر من اللي بيتحط فعلًا','فاتورة شراء ما اتسجلتش','غلط في العد في الجرد (أول أو آخر المدة)'].join(' · ')}
function useView(){const P=usePeriod();const sc=can('cost');const sold=soldIn(P.from,P.to);const th={};Object.entries(sold).forEach(([pid,q])=>explodeInto(th,'p',pid,q));
 const rows=Object.entries(th).map(([id,q])=>({m:mat(id),q})).filter(x=>x.m&&x.q>0.0001).map(x=>Object.assign(x,{v:x.q*(x.m.avg||0)})).sort((a,b)=>b.v-a.v);const tot=rows.reduce((s,x)=>s+x.v,0);
 const sales=S.orders.filter(o=>billable(o)&&saleDate(o)>=P.from&&saleDate(o)<=P.to).reduce((s,o)=>s+o.total,0);
 const missing=Object.keys(sold).filter(pid=>{const p=prod(pid);return !p||!p.comps.length});
 const k=TAB.useM||addMonth(today().slice(0,7),-1);const MU=monthUse(k);
 return `<div class="seg" style="margin-bottom:10px;max-width:640px">${[['week','الأسبوع ده'],['lastweek','الأسبوع اللي فات'],['month','الشهر ده'],['custom','فترة']].map(([v,t])=>`<button class="${(TAB.useP||'week')===v?'on':''}" data-a="useP" data-v="${v}">${t}</button>`).join('')}</div>
 ${(TAB.useP==='custom')?`<div class="row" style="margin-bottom:10px"><input type="date" id="use-f" value="${P.from}" data-chg="useRange"><input type="date" id="use-t" value="${P.to}" data-chg="useRange"></div>`:''}
 <div class="grid3">${kpi('المبيعات ('+P.l+')',mv(sales),dShort(P.from)+' ← '+dShort(P.to))}${sc?kpi('الخامات المفروض اتصرفت',mv(tot),pct(tot/(sales||1))+' من المبيعات',{hl:1}):''}${kpi('قطع اتباعت',fmt(Object.values(sold).reduce((s,q)=>s+q,0)),Object.keys(sold).length+' صنف')}</div>
 ${missing.length?`<div class="alert warn" style="margin-top:10px"><span class="dot"></span><div>أصناف اتباعت ومالهاش وصفة، فخاماتها مش محسوبة: ${missing.map(id=>esc(prod(id)?.name||'')).join('، ')}</div></div>`:''}
 <div class="card" style="margin-top:12px"><h2>المفروض اتصرف من كل خامة ${ti('محسوب من الكميات اللي اتباعت × الوصفات، من غير ما تسجل إنتاج')}</h2><div class="tbl-wrap" style="margin-top:6px"><table><tr><th>الخامة</th><th class="n">الكمية</th>${sc?'<th class="n">القيمة</th>':''}<th class="n">في المخزن دلوقتي</th></tr>
 ${rows.map(x=>`<tr><td>${esc(x.m.name)}</td><td class="n b">${fmtU(x.q,x.m.base)}</td>${sc?`<td class="n">${fmt(x.v)}</td>`:''}<td class="n small muted">${fmtU(x.m.stock,x.m.base)}</td></tr>`).join('')||`<tr><td colspan="4" class="empty">مفيش مبيعات في الفترة دي</td></tr>`}</table></div></div>
 <div class="card" style="margin-top:12px"><div class="between"><h2>المقارنة بالجرد</h2><select data-chg="useMonth">${recentMonths(6).map(x=>`<option value="${x}" ${x===k?'selected':''}>${mName(x)}${S.counts[x]&&S.counts[x].status==='approved'?' ✓':''}</option>`).join('')}</select></div>
 ${!MU?`<p class="small muted" style="margin-top:8px">جرد ${mName(k)} لسه ما اتعتمدش. المقارنة بتطلع بعد اعتماد الجرد.</p>`:(()=>{const rs=MU.rows.slice().sort((a,b)=>Math.abs(b.val)-Math.abs(a.val));const loss=rs.filter(r=>r.val>0).reduce((s,r)=>s+r.val,0),gain=rs.filter(r=>r.val<0).reduce((s,r)=>s-r.val,0);
  return `<p class="small muted" style="margin-top:6px">الفعلي = أول المدة + المشتريات − الجرد آخر المدة. المفروض = اللي اتباع × الوصفات + فرق النص مصنع والمنتج التام بين الجردين.</p>
  ${sc?`<div class="grid2" style="margin-top:8px">${kpi('صرف زيادة عن المفروض (عجز/هدر)',`<span class="down">${money(loss)}</span>`)}${kpi('صرف أقل من المفروض',`<span class="up">${money(gain)}</span>`)}</div>`:''}
  <div class="tbl-wrap" style="margin-top:8px"><table><tr><th>الخامة</th><th class="n">المفروض</th><th class="n">الفعلي</th><th class="n">الفرق</th>${sc?'<th class="n">القيمة</th>':''}<th>الحالة والسبب المحتمل</th></tr>
  ${rs.map(r=>{const st=r.r!=null&&Math.abs(r.r)<=0.1||Math.abs(r.val)<200?['ok','مظبوط']:r.v>0?['bad','عجز / هدر']:['warn','موفّر / أقل'];return `<tr><td>${esc(r.m.name)}</td><td class="n">${fmtU(r.t,r.m.base)}</td><td class="n">${fmtU(r.act,r.m.base)}</td><td class="n ${r.v>0?'down':'up'}">${fmtU(r.v,r.m.base)}${r.r!=null?` <span class="small">(${pct(r.r)})</span>`:''}</td>${sc?`<td class="n">${fmt(r.val)}</td>`:''}<td class="small"><span class="pill ${st[0]}">${st[1]}</span> ${esc(useCause(r))}</td></tr>`}).join('')}</table></div>`})()}</div>`}
A.useP=el=>{TAB.useP=el.dataset.v;render()};A.useRange=()=>{TAB.useF=val('use-f');TAB.useT=val('use-t');render()};A.useMonth=el=>{TAB.useM=el.value;render()};

// ---------- الفلوس المتاحة فعلًا قبل التوزيع ----------
function cashCheck(k){const cur=curMonth();const end=!k||k>=cur?'9999':monthEnd(k);const after=d=>(d||'')>end;
 const tbal=t=>t.bal-S.cashLog.filter(c=>c.t===t.id&&after(c.d)).reduce((s,c)=>s+c.amt,0);
 const cash=S.treasuries.reduce((s,t)=>s+tbal(t),0);const cust=S.custody.filter(x=>!after(x.d)).reduce((s,x)=>s+x.amt,0);
 const sup_=S.suppliers.reduce((s,x)=>{const sv=x;let b=+sv.opening||0;S.purchases.filter(p=>p.s===x.id&&!after(p.d)).forEach(p=>{b+=purTotal(p)-p.paid});S.supPay.filter(p=>p.s===x.id&&!after(p.d)).forEach(p=>b-=p.amt);return s+Math.max(0,b)},0);
 const OLD='2026-01';const acc=S.accruals.filter(a=>(!k||a.m<=k)&&a.m>=OLD).reduce((s,a)=>s+Math.max(0,a.amt-(a.paid||0)),0);const oldDebt=S.accruals.filter(a=>a.m<OLD).reduce((s,a)=>s+Math.max(0,a.amt-(a.paid||0)),0);
 const mains=S.partners.filter(p=>p.kind==='main').map(p=>p.name);const held=S.partners.filter(p=>!p.exited&&p.kind!=='main'&&!mains.some(n=>p.name.startsWith(n))).reduce((s,p)=>s+Math.max(0,p.acct.filter(e=>!after(e.d)).reduce((a,e)=>a+e.amt,0)),0);
 const recv=S.orders.filter(o=>billable(o)&&!after(saleDate(o))).reduce((s,o)=>s+Math.max(0,o.total-S.payments.filter(p=>p.order===o.id&&!after(p.d)).reduce((a,p)=>a+p.amt,0)),0);
 let char=0;if(k){const m=monthPL(k);const paidCh=charityPaid(k);char=Math.max(0,(m.charity||0)-paidCh)}
 const adv=S.orders.filter(o=>o.status!=='cancelled'&&!(billable(o)&&!after(saleDate(o)))).reduce((a,o)=>a+S.payments.filter(p=>p.order===o.id&&!after(p.d)).reduce((x,p)=>x+p.amt,0),0);
 return {cash,cust,sup:sup_,acc,held,recv,char,adv,oldDebt,free:cash+cust-sup_-acc-held-char-adv,end,tbal}}
const _closingCash=V.closing;V.closing=()=>{let html=_closingCash();if(!can('profit')||(TAB.closing&&TAB.closing!=='month'))return html;const k=TAB.closeMonth||firstOpenMonth();const m=monthPL(k);const C=cashCheck(k);
 const card=`<div class="card" style="margin-top:12px"><h2>قبل ما توزع: الفلوس المتاحة فعلًا ${C.end!=='9999'?'يوم '+dShort(C.end):''} ${ti('الربح بيتحسب على الفواتير حتى لو لسه ما اتدفعتش. هنا بنشوف الكاش اللي في إيدك بعد ما تسدد كل اللي عليك')}</h2><div class="tbl-wrap" style="margin-top:8px"><table>
  <tr><td>الفلوس في الخزن</td><td class="n">${fmt(C.cash)}</td></tr>${C.cust?`<tr><td>عهدة مع المناديب</td><td class="n">${fmt(C.cust)}</td></tr>`:''}
  <tr><td>− علينا للموردين</td><td class="n down">${fmt(C.sup)}</td></tr>${C.acc?`<tr><td>− مصروفات مستحقة لسه ما اتدفعتش</td><td class="n down">${fmt(C.acc)}</td></tr>`:''}${C.held?`<tr><td>− محتجز للشركاء (حصص لسه ما اتصرفتش)</td><td class="n down">${fmt(C.held)}</td></tr>`:''}${C.char?`<tr><td>− لله / جمعية خيرية (لسه ما اتصرفتش)</td><td class="n down">${fmt(C.char)}</td></tr>`:''}${C.adv?`<tr><td>− فلوس عملاء دفعوا مقدم ولسه ما استلموش</td><td class="n down">${fmt(C.adv)}</td></tr>`:''}
  <tr class="tot"><td>المتاح تسحبه من غير ما تقع في مديونية</td><td class="n ${C.free>=0?'up':'down'}">${fmt(C.free)}</td></tr>
  ${C.recv?`<tr><td class="muted">ليك عند العملاء (لسه ما اتحصلش، مش محسوب فوق)</td><td class="n muted">${fmt(C.recv)}</td></tr>`:''}${C.oldDebt?`<tr><td class="muted">ديون قديمة من قبل السيستم (زي متأخرات التأمينات) — مش محسوبة فوق</td><td class="n muted">${fmt(C.oldDebt)}</td></tr>`:''}</table></div>
  ${m.net>C.free?`<div class="alert warn" style="margin-top:8px"><span class="dot"></span><div>صافي ربح ${mName(k)} ${money(m.net)} أكبر من المتاح ${money(Math.max(0,C.free))}. يعني جزء من الربح لسه بضاعة أو فلوس عند العملاء أو مستني تسدد بيه الموردين. اسحب في حدود المتاح بس.</div></div>`:''}</div>`;
 const at=html.lastIndexOf('<div class="card" style="margin-top:12px"><h2>توزيع الأرباح');return at>0?html.slice(0,at)+card+html.slice(at):html+card};

// ================= REPORTS (تقارير شاملة) =================
function repMonths(P){const first=[...S.orders.map(o=>saleDate(o)),...S.purchases.map(p=>p.d),...S.expenses.map(e=>e.d)].filter(Boolean).sort()[0]||today();
 let a=(P.from==='0000'?first:P.from).slice(0,7),b=(P.to==='9999'?today():P.to).slice(0,7);if(b>today().slice(0,7))b=today().slice(0,7);const out=[];let k=a;let g=0;while(k<=b&&g<36){out.push(k);k=addMonth(k,1);g++}return out}
function repData(P){const inP=d=>P.in(d);const os=S.orders.filter(o=>billable(o)&&inP(saleDate(o)));
 const byP={},byC={};os.forEach(o=>{const t=oTotals(o);const c=byC[o.cu]=byC[o.cu]||{n:0,v:0,rem:0,q:0};c.n++;c.v+=o.total;c.rem+=t.rem;
  o.lines.forEach(l=>{const r=byP[l.pid]=byP[l.pid]||{q:0,v:0,cost:0,inv:new Set()};r.q+=l.q;r.v+=l.q*l.price;r.cost+=l.q*(l.cost||0);r.inv.add(o.id);c.q+=l.q})});
 const ps=S.purchases.filter(p=>inP(p.d));const bySup={},byMat={};ps.forEach(p=>{const s=bySup[p.s]=bySup[p.s]||{n:0,v:0,paid:0};s.n++;s.v+=purTotal(p);s.paid+=Math.min(p.paid,purTotal(p));
  p.lines.forEach(l=>{const m=mat(l.mid);const r=byMat[l.mid]=byMat[l.mid]||{q:0,v:0};r.q+=l.q*((m&&m.size)||1);r.v+=l.q*l.p})});
 const ex=S.expenses.filter(e=>inP(e.d)&&!e.acc);const byCat={};ex.forEach(e=>byCat[e.cat]=(byCat[e.cat]||0)+e.amt);
 const months=repMonths(P).map(k=>{const m=monthPL(k);return {k,m}});
 return {os,byP,byC,ps,bySup,byMat,ex,byCat,months,sales:os.reduce((s,o)=>s+o.total,0)}}
V.reports=()=>{const P=period('rep');const R=repData(P);const sc=can('cost'),sp=can('profit')||me().owner;const tb=tabs([['sum','الملخص والمقارنة'],['prod','الأصناف'],['cust','العملاء'],['inv','الفواتير'],['pur','المشتريات'],['exp','المصروفات']],'sum');
 const sales=R.sales,purch=R.ps.reduce((s,p)=>s+purTotal(p),0),expo=R.ex.reduce((s,e)=>s+e.amt,0);
 const T=R.months.reduce((a,{m})=>{a.sales+=m.sales;a.cogs+=m.cogs;a.pay+=m.payroll;a.oth+=m.exp-m.payroll;a.ch+=m.charity||0;a.net+=m.net;a.purch+=m.purch;return a},{sales:0,cogs:0,pay:0,oth:0,ch:0,net:0,purch:0});
 const P_=(v,b)=>`<span class="small muted">${pct(v/(b||1))}</span>`;
 const bar=(v,mx,c)=>`<div style="height:8px;border-radius:4px;background:${c};width:${Math.max(2,Math.round(100*v/(mx||1)))}%"></div>`;
 let body='';
 if(tb.cur==='sum'){const mx=Math.max(1,...R.months.map(x=>x.m.sales));
  body=`<div class="grid4">${kpi('المبيعات',mv(sales),R.os.length+' فاتورة',{hl:1})}${kpi('متوسط الفاتورة',mv(R.os.length?sales/R.os.length:0))}${kpi('المشتريات',mv(purch),pct(purch/(sales||1))+' من المبيعات')}${sp?kpi('صافي الربح',`<span class="${T.net>=0?'up':'down'}">${fmt(T.net)}</span><small>ج.م</small>`,pct(T.net/(T.sales||1))+' من المبيعات'):kpi('المصروفات',mv(expo))}</div>
  <div class="card" style="margin-top:12px"><h2>المقارنة شهر بشهر ${ti('كل شهر بأرقامه ونسبة كل بند من مبيعاته، والسهم بيقارن المبيعات بالشهر اللي قبله')}</h2><div class="tbl-wrap" style="margin-top:8px"><table>
  <tr><th>الشهر</th><th class="n">المبيعات</th><th class="n">التغيّر</th><th class="n">المشتريات</th>${sc?'<th class="n">تكلفة الخامات</th>':''}<th class="n">العمالة</th><th class="n">مصروفات تانية</th>${sp?'<th class="n">صافي الربح</th>':''}<th style="width:110px"></th></tr>
  ${R.months.map(({k,m},i)=>{const pv=i?R.months[i-1].m.sales:null;const ch=pv?(m.sales-pv)/pv:null;return `<tr><td><b>${mName(k)}</b>${m.closed?' <span class="pill ok">مقفول</span>':m.open?' <span class="pill warn">جاري</span>':''}</td><td class="n b">${fmt(m.sales)}</td><td class="n ${ch==null?'':ch>=0?'up':'down'}">${ch==null?'—':(ch>=0?'▲ ':'▼ ')+pct(Math.abs(ch))}</td><td class="n">${fmt(m.purch)} ${P_(m.purch,m.sales)}</td>${sc?`<td class="n">${fmt(m.cogs)} ${P_(m.cogs,m.sales)}</td>`:''}<td class="n">${fmt(m.payroll)} ${P_(m.payroll,m.sales)}</td><td class="n">${fmt(m.exp-m.payroll)} ${P_(m.exp-m.payroll,m.sales)}</td>${sp?`<td class="n ${m.net>=0?'up':'down'}">${fmt(m.net)} ${P_(m.net,m.sales)}</td>`:''}<td>${bar(m.sales,mx,'var(--acc,#c9a46a)')}${sp?bar(Math.max(0,m.net),mx,'#5a9e6f'):''}</td></tr>`}).join('')}
  ${R.months.length>1?`<tr class="tot"><td>الإجمالي</td><td class="n">${fmt(T.sales)}</td><td></td><td class="n">${fmt(T.purch)} ${P_(T.purch,T.sales)}</td>${sc?`<td class="n">${fmt(T.cogs)} ${P_(T.cogs,T.sales)}</td>`:''}<td class="n">${fmt(T.pay)} ${P_(T.pay,T.sales)}</td><td class="n">${fmt(T.oth)} ${P_(T.oth,T.sales)}</td>${sp?`<td class="n">${fmt(T.net)} ${P_(T.net,T.sales)}</td>`:''}<td></td></tr>`:''}</table></div>
  <p class="small muted" style="margin-top:6px">الشهر الجاري أرقامه لحد النهارده، وتكلفة الخامات فيه من الوصفات لحد ما الجرد يتعمل.</p></div>
  <div class="grid2" style="margin-top:12px"><div class="card"><h2>أكتر ٥ أصناف</h2><div class="list">${Object.entries(R.byP).sort((a,b)=>b[1].v-a[1].v).slice(0,5).map(([id,r])=>`<div class="li"><div class="main"><div class="t">${esc(prod(id)?.name||'')}</div><div class="s">${fmt(r.q)} قطعة/تورتة</div></div><div class="e"><b>${fmt(r.v)}</b> ${P_(r.v,sales)}</div></div>`).join('')||'<div class="empty">—</div>'}</div></div>
  <div class="card"><h2>أكبر ٥ عملاء</h2><div class="list">${Object.entries(R.byC).sort((a,b)=>b[1].v-a[1].v).slice(0,5).map(([id,r])=>`<div class="li"><div class="main"><div class="t">${esc(cust(id)?.name||'')}</div><div class="s">${r.n} فاتورة</div></div><div class="e"><b>${fmt(r.v)}</b> ${P_(r.v,sales)}</div></div>`).join('')||'<div class="empty">—</div>'}</div></div></div>`}
 if(tb.cur==='prod'){const rows=Object.entries(R.byP).sort((a,b)=>b[1].v-a[1].v);
  body=`<div class="card"><h2>المبيعات بالأصناف · ${P.lbl}</h2><div class="tbl-wrap" style="margin-top:8px"><table><tr><th>الصنف</th><th class="n">الكمية</th><th class="n">كراتين</th><th class="n">في كام فاتورة</th><th class="n">قيمة البيع</th><th class="n">% من المبيعات</th><th class="n">متوسط السعر</th>${sc?'<th class="n">تكلفة الخامات</th><th class="n">نسبة التكلفة</th>':''}</tr>
  ${rows.map(([id,r])=>{const p=prod(id);return `<tr><td>${esc(p?.name||'')}</td><td class="n b">${fmt(r.q)}</td><td class="n">${p&&p.cat!=='cake'&&p.ppc>1?fmt(r.q/p.ppc,1):'—'}</td><td class="n">${r.inv.size}</td><td class="n">${fmt(r.v)}</td><td class="n">${pct(r.v/(sales||1))}</td><td class="n">${fmt(r.q?r.v/r.q:0,1)}</td>${sc?`<td class="n">${fmt(r.cost)}</td><td class="n">${pct(r.cost/(r.v||1))}</td>`:''}</tr>`}).join('')||'<tr><td colspan="9" class="empty">مفيش مبيعات في الفترة دي</td></tr>'}
  ${rows.length?`<tr class="tot"><td>الإجمالي</td><td class="n">${fmt(rows.reduce((s,[,r])=>s+r.q,0))}</td><td></td><td></td><td class="n">${fmt(rows.reduce((s,[,r])=>s+r.v,0))}</td><td></td><td></td>${sc?`<td class="n">${fmt(rows.reduce((s,[,r])=>s+r.cost,0))}</td><td></td>`:''}</tr>`:''}</table></div><p class="small muted" style="margin-top:6px">قيمة البيع هنا قبل خصم الفاتورة، عشان كده ممكن تختلف شوية عن إجمالي الفواتير.</p></div>`}
 if(tb.cur==='cust'){const rows=Object.entries(R.byC).sort((a,b)=>b[1].v-a[1].v);
  body=`<div class="card"><h2>المبيعات بالعملاء · ${P.lbl}</h2><div class="tbl-wrap" style="margin-top:8px"><table><tr><th>العميل</th><th class="n">الفواتير</th><th class="n">القطع</th><th class="n">المبيعات</th><th class="n">% من المبيعات</th><th class="n">متوسط الفاتورة</th><th class="n">لسه عليه</th></tr>
  ${rows.map(([id,r])=>`<tr class="click" data-a="go" data-v="customers"><td>${esc(cust(id)?.name||'')}</td><td class="n">${r.n}</td><td class="n">${fmt(r.q)}</td><td class="n b">${fmt(r.v)}</td><td class="n">${pct(r.v/(sales||1))}</td><td class="n">${fmt(r.v/r.n)}</td><td class="n ${r.rem>0.5?'down':''}">${fmt(r.rem)}</td></tr>`).join('')||'<tr><td colspan="7" class="empty">—</td></tr>'}</table></div></div>`}
 if(tb.cur==='inv'){const os=R.os.slice().sort((a,b)=>saleDate(b).localeCompare(saleDate(a)));
  body=`<div class="card"><h2>الفواتير · ${P.lbl} (${os.length})</h2><div class="tbl-wrap" style="margin-top:8px"><table><tr><th>رقم</th><th>التاريخ</th><th>العميل</th><th class="n">القطع</th><th class="n">الإجمالي</th><th class="n">المدفوع</th><th class="n">الباقي</th><th>التحصيل</th></tr>
  ${os.map(o=>{const t=oTotals(o);return `<tr class="click" data-a="openOrder" data-v="${o.id}"><td>${esc(o.inv)}</td><td>${dShort(saleDate(o))}</td><td>${esc(cust(o.cu)?.name||'')}</td><td class="n">${fmt(o.lines.reduce((s,l)=>s+l.q,0))}</td><td class="n b">${fmt(t.total)}</td><td class="n">${fmt(t.paid)}</td><td class="n ${t.rem>0.5?'down':''}">${fmt(t.rem)}</td><td class="small">${t.rem>0.5?(o.collectBy?'آجل عند '+esc(o.collectBy):'لسه'):'تم'}</td></tr>`}).join('')||'<tr><td colspan="8" class="empty">—</td></tr>'}</table></div></div>`}
 if(tb.cur==='pur'){const ss=Object.entries(R.bySup).sort((a,b)=>b[1].v-a[1].v),ms=Object.entries(R.byMat).sort((a,b)=>b[1].v-a[1].v);
  body=`<div class="card"><h2>المشتريات بالموردين · ${P.lbl}</h2><div class="tbl-wrap" style="margin-top:8px"><table><tr><th>المورد</th><th class="n">الفواتير</th><th class="n">الإجمالي</th><th class="n">% من المشتريات</th><th class="n">اتدفع</th><th class="n">رصيده الحالي (علينا)</th></tr>
  ${ss.map(([id,r])=>`<tr><td>${esc(sup(id)?.name||'')}</td><td class="n">${r.n}</td><td class="n b">${fmt(r.v)}</td><td class="n">${pct(r.v/(purch||1))}</td><td class="n">${fmt(r.paid)}</td><td class="n ${supLedger(id).bal>0?'down':''}">${fmt(supLedger(id).bal)}</td></tr>`).join('')||'<tr><td colspan="6" class="empty">—</td></tr>'}</table></div></div>
  <div class="card" style="margin-top:12px"><h2>المشتريات بالخامات</h2><div class="tbl-wrap" style="margin-top:8px"><table><tr><th>الخامة</th><th class="n">الكمية</th><th class="n">القيمة</th><th class="n">متوسط السعر</th><th class="n">% من المشتريات</th></tr>
  ${ms.map(([id,r])=>{const m=mat(id);return `<tr><td>${esc(m?.name||'')}</td><td class="n">${m?fmtU(r.q,m.base):fmt(r.q)}</td><td class="n b">${fmt(r.v)}</td><td class="n">${m&&r.q?fmt(r.v/r.q*(m.size||1),1)+' / '+esc(m.pu||''):'—'}</td><td class="n">${pct(r.v/(purch||1))}</td></tr>`}).join('')||'<tr><td colspan="5" class="empty">—</td></tr>'}</table></div></div>`}
 if(tb.cur==='exp'){const rows=Object.entries(R.byCat).sort((a,b)=>b[1]-a[1]);const pay=R.months.reduce((s,{m})=>s+m.payroll,0);
  body=`<div class="card"><h2>المصروفات بالبنود · ${P.lbl}</h2><div class="tbl-wrap" style="margin-top:8px"><table><tr><th>البند</th><th class="n">المبلغ</th><th class="n">% من المبيعات</th><th class="n">% من المصروفات</th></tr>
  <tr><td>العمالة (المرتبات واليوميات)</td><td class="n b">${fmt(pay)}</td><td class="n">${pct(pay/(sales||1))}</td><td class="n">${pct(pay/((expo+pay)||1))}</td></tr>
  ${rows.map(([c,v])=>`<tr><td>${esc(c)}</td><td class="n b">${fmt(v)}</td><td class="n">${pct(v/(sales||1))}</td><td class="n">${pct(v/((expo+pay)||1))}</td></tr>`).join('')}
  <tr class="tot"><td>الإجمالي</td><td class="n">${fmt(expo+pay)}</td><td class="n">${pct((expo+pay)/(sales||1))}</td><td></td></tr></table></div></div>`}
 return head('التقارير','كل حاجة في فترة واحدة: شهر، 3 شهور، 6 شهور، سنة، أو من تاريخ لتاريخ، مع المقارنة بين الشهور','<button class="btn sec" data-a="repXlsx">تصدير Excel</button>')+P.html+tb.html+body};
A.repXlsx=async()=>{const X=await loadXLSX();const P=period('rep');const R=repData(P);const wb=X.utils.book_new();const add=(n,rows)=>X.utils.book_append_sheet(wb,X.utils.aoa_to_sheet(rows),n);
 add('مقارنة الشهور',[['الشهر','المبيعات','المشتريات','تكلفة الخامات','العمالة','مصروفات تانية','لله','صافي الربح']].concat(R.months.map(({k,m})=>[mName(k),Math.round(m.sales),Math.round(m.purch),Math.round(m.cogs),Math.round(m.payroll),Math.round(m.exp-m.payroll),Math.round(m.charity||0),Math.round(m.net)])));
 add('الأصناف',[['الصنف','الكمية','قيمة البيع','تكلفة الخامات']].concat(Object.entries(R.byP).map(([id,r])=>[prod(id)?.name||'',r.q,Math.round(r.v),Math.round(r.cost)])));
 add('العملاء',[['العميل','الفواتير','القطع','المبيعات','الباقي']].concat(Object.entries(R.byC).map(([id,r])=>[cust(id)?.name||'',r.n,r.q,Math.round(r.v),Math.round(r.rem)])));
 add('الفواتير',[['رقم','التاريخ','العميل','الإجمالي','المدفوع','الباقي']].concat(R.os.map(o=>{const t=oTotals(o);return [o.inv,saleDate(o),cust(o.cu)?.name||'',Math.round(t.total),Math.round(t.paid),Math.round(t.rem)]})));
 add('المشتريات',[['رقم','التاريخ','المورد','الإجمالي','المدفوع']].concat(R.ps.map(p=>[p.no,p.d,sup(p.s)?.name||'',Math.round(purTotal(p)),Math.round(p.paid)])));
 add('المصروفات',[['التاريخ','البند','المبلغ','ملاحظة']].concat(R.ex.map(e=>[e.d,e.cat,e.amt,e.note])));
 X.writeFile(wb,'تقرير MELT - '+P.lbl.replace(/[\\/:*?"<>|]/g,'-')+'.xlsx')};

// ---------- تصفية الخزن وقت الإقفال + الخزنة الرئيسية ----------
const MAIN_T='t7';
const _closingSweep=V.closing;V.closing=()=>{let html=_closingSweep();if(!me().owner||(TAB.closing&&TAB.closing!=='month'))return html;const k=TAB.closeMonth||firstOpenMonth();const main=tre(MAIN_T);if(!main)return html;
 const C=cashCheck(k);const mb=C.tbal(main);const ts=S.treasuries.filter(t=>t.id!==MAIN_T&&Math.abs(C.tbal(t))>0.5).map(t=>Object.assign({},t,{bal:C.tbal(t)}));const swD=C.end==='9999'?today():C.end;
 const dues=C.sup+C.acc+C.held+C.char;
 const card=`<div class="card" style="margin-top:12px"><h2>تصفية خزن ${mName(k)} ${ti('بتنقل رصيد كل خزنة يوم آخر الشهر للخزنة الرئيسية، والتحويل بيتسجل بتاريخ آخر الشهر. حركات الشهر اللي بعده مش بتتلمس')}</h2><p class="small muted" style="margin-top:4px">الأرصدة دي يوم ${dShort(swD)} بس، وأي حركات بعد اليوم ده مش داخلة.</p>
  ${ts.length?`<div class="tbl-wrap" style="margin-top:8px"><table><tr><th>الخزنة</th><th class="n">الرصيد</th><th class="n">هتستلم منها</th><th class="n">هيترحل فيها</th></tr>
  ${ts.map(t=>`<tr><td>${esc(t.holder)} — ${esc(t.method)}</td><td class="n ${t.bal<0?'down':''}">${fmt(t.bal)}</td><td class="n">${t.bal>0?`<input class="inp-sm" type="number" id="sw-${t.id}" value="${Math.round(t.bal)}" data-chg="swUpd" data-v="${t.id}" max="${t.bal}">`:'<span class="small down">بالسالب</span>'}</td><td class="n" id="swl-${t.id}">${t.bal>0?'0':fmt(t.bal)}</td></tr>`).join('')}</table></div>
  ${ts.some(t=>t.bal<0)?`<p class="small muted" style="margin-top:6px">الخزنة اللي بالسالب معناها اتصرف منها أكتر من اللي دخلها. ده غالبًا لأن الفلوس اتحصّلت على خزنة تانية لنفس الشخص (إنستا أو فودافون). اعمل «تحويل بين الخزن» من خزنته التانية يغطي السالب قبل التصفية.</p>`:''}
  <button class="btn block" style="margin-top:10px" data-a="sweepGo" data-k="${k}" data-d="${swD}">انقل للخزنة الرئيسية</button>`:`<p class="small muted" style="margin-top:6px">✓ خزن ${mName(k)} اتصفّت، مفيش حاجة تتنقل.</p>`}</div>
  <div class="card" style="margin-top:12px"><h2>الخزنة الرئيسية (عندك) ${ti('الفلوس اللي اتجمعت عندك من الخزن. بتسدد منها الموردين واللي عليك، والباقي هو أرباحك')}</h2><div class="tbl-wrap" style="margin-top:8px"><table>
  <tr><td>رصيد الخزنة الرئيسية${C.end!=='9999'?' يوم '+dShort(C.end):''}</td><td class="n b">${fmt(mb)}</td></tr>
  <tr><td>− علينا للموردين</td><td class="n down">${fmt(C.sup)}</td></tr>${C.acc?`<tr><td>− مصروفات مستحقة</td><td class="n down">${fmt(C.acc)}</td></tr>`:''}${C.held?`<tr><td>− محتجز للشركاء (حمزة وغيره)</td><td class="n down">${fmt(C.held)}</td></tr>`:''}${C.char?`<tr><td>− لله / جمعية خيرية (لسه ما اتصرفتش)</td><td class="n down">${fmt(C.char)}</td></tr>`:''}
  <tr class="tot"><td>المفروض يفضلك (أرباحك بعد ما تسدد كل اللي عليك)</td><td class="n ${mb-dues>=0?'up':'down'}">${fmt(mb-dues)}</td></tr></table></div>
  ${mb-dues<0?`<p class="small down" style="margin-top:6px">الخزنة الرئيسية لوحدها مش مكفية اللي عليك. الباقي لسه في الخزن التانية أو عند العملاء.</p>`:''}</div>`;
 const at=html.lastIndexOf('<div class="card" style="margin-top:12px"><h2>توزيع الأرباح');return at>0?html.slice(0,at)+card+html.slice(at):html+card};
A.swUpd=el=>{const k=TAB.closeMonth||firstOpenMonth();const C=cashCheck(k);const t0=tre(el.dataset.v);const t={id:t0.id,bal:C.tbal(t0)};let v=+el.value||0;if(v>t.bal){v=Math.round(t.bal);el.value=v}if(v<0){v=0;el.value=0}const c=document.getElementById('swl-'+t.id);if(c)c.textContent=fmt(t.bal-v)};
A.sweepGo=async el=>{if(_busy)return;const k=el.dataset.k,d=el.dataset.d;const C=cashCheck(k);const ts=S.treasuries.filter(t=>t.id!==MAIN_T&&C.tbal(t)>0.5).map(t=>({t,v:Math.min(C.tbal(t),num('sw-'+t.id))})).filter(x=>x.v>0);if(!ts.length){toast('مفيش مبالغ');return}
 const tot=ts.reduce((s,x)=>s+x.v,0);if(!confirm(`هيتنقل ${fmt(tot)} ج للخزنة الرئيسية من ${ts.length} خزنة. تمام؟`))return;_busy=true;
 try{for(const x of ts)await rpc('transfer_cash_d',{p_from:x.t.id,p_to:MAIN_T,p_amount:+x.v.toFixed(2),p_note:'تصفية '+mName(k)+' '+tName(x.t.id)+' ← الخزنة الرئيسية',p_d:d});await refresh();toast('اتنقل '+money(tot)+' للخزنة الرئيسية')}finally{_busy=false}};

// ---------- ليه الفلوس غير الربح؟ ----------
const _closingBridge=V.closing;V.closing=()=>{let html=_closingBridge();if(!can('profit')||(TAB.closing&&TAB.closing!=='month'))return html;const k=TAB.closeMonth||firstOpenMonth();const m=monthPL(k);
 const A_=cashCheck(k),B_=cashCheck(addMonth(k,-1));const pv=monthPL(addMonth(k,-1));
 const dCash=(A_.cash+A_.cust)-(B_.cash+B_.cust);const dSup=A_.sup-B_.sup;const dInv=m.closeInv-m.openInv;const dRecv=A_.recv-B_.recv;const unpaidCost=A_.char+Math.max(0,A_.acc-B_.acc);
 const other=dCash-(m.net+dSup-dInv+unpaidCost-dRecv);
 const R=(l,v,s)=>`<tr><td>${l}</td><td class="n ${v>=0?'':'down'}">${v>=0?'+':'−'} ${fmt(Math.abs(v))}</td>${s?`<td class="small muted">${s}</td>`:'<td></td>'}</tr>`;
 const card=`<div class="card" style="margin-top:12px"><h2>ليه الفلوس اللي في الخزن غير صافي الربح؟ ${ti('الربح بيتحسب على الفواتير، والفلوس بتتحسب على اللي اتقبض واتدفع فعلًا. ده الفرق بينهم بالتفصيل')}</h2><div class="tbl-wrap" style="margin-top:8px"><table>
  <tr class="tot"><td>صافي ربح ${mName(k)}</td><td class="n">${fmt(m.net)}</td><td></td></tr>
  ${Math.abs(dSup)>0.5?R('فواتير موردين لسه ما اتدفعتش',dSup,'الفلوس لسه معاك، بس هتدفعها'):''}
  ${Math.abs(dInv)>0.5?R(dInv>0?'المخزون زاد':'المخزون قل',-dInv,dInv>0?'جزء من الربح بقى بضاعة في المخزن مش كاش':'اتباع من مخزون الشهر اللي فات'):''}
  ${unpaidCost>0.5?R('تكاليف اتحسبت ولسه ما اتدفعتش',unpaidCost,'لله والمصروفات المستحقة'):''}
  ${Math.abs(dRecv)>0.5?R(dRecv>0?'فلوس لسه عند العملاء':'تحصيل فلوس شهور قبل كده',-dRecv,''):''}
  ${Math.abs(other)>0.5?R('فروقات تانية',other,'مرتبات اتصرفت بفرق بسيط عن المحسوب، وتقريب'):''}
  <tr class="tot"><td>الفلوس اللي زادت في الخزن خلال الشهر</td><td class="n">${fmt(dCash)}</td><td></td></tr></table></div>
  <p class="small muted" style="margin-top:6px">يعني ${fmt(m.net)} ربح الشهر، لكن اللي تقدر تسحبه فعلًا هو «المتاح تسحبه» تحت، بعد ما تشيل اللي عليك.</p></div>`;
 const at=html.indexOf('<div class="card" style="margin-top:12px"><h2>قبل ما توزع');return at>0?html.slice(0,at)+card+html.slice(at):html+card};

// ---------- لله: تذكير بعد الإقفال وتسجيل الإخراج ----------
const charityPaid=k=>S.expenses.filter(e=>e.cat==='لله'&&(e.note||'').includes(k)).reduce((s,e)=>s+e.amt,0);
const charityDue=k=>{const m=monthPL(k);return Math.max(0,(m.charity||0)-charityPaid(k))};
const _homeCh=V.home;V.home=()=>{let html=_homeCh();if(!S.ready||!me().owner||!(+S.settings.charityPct))return html;const cur=curMonth();let out='';
 for(let i=1;i<=3;i++){const k=addMonth(cur,-i);if(!isClosed(k))continue;const d=charityDue(k);if(d>0.5)out+=`<div class="alert info" style="margin-bottom:12px"><span class="dot"></span><div style="flex:1"><b>لله عن ${mName(k)}: ${money(d)}</b><div class="small">${fmt(S.settings.charityPct,1)}% من مبيعات الشهر. لما تخرجها دوس «تم الإخراج»</div></div><button class="btn sm" data-a="charityPay" data-v="${k}" data-amt="${d.toFixed(2)}">تم الإخراج</button></div>`}
 return out+html};
A.charityPay=el=>{const k=el.dataset.v,amt=+el.dataset.amt;sheet(`<h2>لله عن ${mName(k)}</h2><div class="fgrid"><div class="field"><label for="ch-a">المبلغ</label><input id="ch-a" type="number" value="${Math.round(amt*100)/100}"></div><div class="field"><label for="ch-t">طلعت من أنهي خزنة</label><select id="ch-t">${S.treasuries.map(t=>`<option value="${t.id}" ${t.id==='t7'?'selected':''}>${esc(t.holder)} — ${esc(t.method)}</option>`).join('')}</select></div></div>
 <p class="small muted" style="margin-top:6px">مش هتتحسب مصروف تاني، لأنها محسوبة خلاص في قائمة دخل ${mName(k)}.</p><button class="btn block" style="margin-top:12px" data-a="charityPaySave" data-v="${k}">تم الإخراج</button>`)};
A.charityPaySave=async el=>{if(_busy)return;const k=el.dataset.v;const v=num('ch-a');if(v<=0)return;_busy=true;try{await rpc('add_expense',{p:{cat:'لله',amount:v,treasury_id:val('ch-t'),note:'عن '+k}});closeSheet();await refresh();toast('اتسجل إخراج '+money(v))}finally{_busy=false}};

const _homeTax=V.home;V.home=()=>{let html=_homeTax();if(!S.ready||!me().owner)return html;const m=today().slice(5,7);if(m!=='03')return html;const y=today().slice(0,4);
 const paid=S.expenses.some(e=>/ضرايب|ضرائب/.test(e.cat)&&e.d.startsWith(y));if(paid)return html;
 return `<div class="alert warn" style="margin-bottom:12px"><span class="dot"></span><div><b>الإقفال الضريبي السنوي</b><div class="small">ضرايب السنة حوالي 2,000 ج بتتدفع في مارس. سجّلها من المصروفات بند «ضرايب» لما تدفعها.</div></div></div>`+html};

// ================= كشف الخزنة الرئيسية + سجل أرباح الشركاء بالشهر =================
function partnerMonths(p){const pr={};p.acct.filter(e=>e.type==='profit').forEach(e=>{const k=e.m||(e.d||'').slice(0,7);pr[k]=(pr[k]||0)+e.amt});
 let out=-p.acct.filter(e=>e.type==='paid'||e.type==='draw').reduce((s,e)=>s+e.amt,0);
 return Object.keys(pr).sort().map(k=>{const v=pr[k];const take=Math.max(0,Math.min(v,out));out-=take;return {k,profit:v,paid:take,rem:v-take}})}
function pOwed(p){return Math.max(0,pBal(p))}
const _treMovesSafe=A.treMoves;A.treMoves=el=>{if(el.dataset.v===MAIN_T&&me().owner&&!el.dataset.raw)return safeSheet();return _treMovesSafe(el)};
function safeSheet(){const C=cashCheck(null);const main=tre(MAIN_T);const mb=main.bal;const oth=S.treasuries.filter(t=>t.id!==MAIN_T).reduce((s,t)=>s+t.bal,0);
 const ps=S.partners.filter(p=>!p.exited).map(p=>({p,bal:pBal(p),ms:partnerMonths(p).filter(r=>r.rem>0.5)})).filter(x=>x.bal>0.5);
 const sups=S.suppliers.map(s=>({s,bal:supLedger(s.id).bal})).filter(x=>x.bal>0.5).sort((a,b)=>b.bal-a.bal);
 const OLD='2026-01';const acs=S.accruals.filter(a=>a.m>=OLD&&a.amt-(a.paid||0)>0.5);const old=S.accruals.filter(a=>a.m<OLD&&a.amt-(a.paid||0)>0.5);
 const chs=(S.closedM||[]).map(k=>({k,v:charityDue(k)})).filter(x=>x.v>0.5);
 const advT=C.adv||0;const pT=ps.reduce((s,x)=>s+x.bal,0),sT=sups.reduce((s,x)=>s+x.bal,0),aT=acs.reduce((s,a)=>s+a.amt-(a.paid||0),0),cT=chs.reduce((s,x)=>s+x.v,0);
 const all=mb+oth+C.cust;const rest=all-pT-sT-aT-cT-advT;const cm=monthPL(curMonth());
 const btn=(a,attrs,t)=>`<button class="btn sm" data-a="${a}" ${attrs}>${t}</button>`;
 sheet(`<h2>الخزنة الرئيسية — الفلوس دي بتاعة مين؟</h2><p class="sub">رصيدها النهارده <b>${money(mb)}</b>. تحت هتلاقي كل اللي ليه حق في الفلوس، وزرار «تسوية» قدام كل بند: لما تدوسه البند بيتقفل والمبلغ بيخرج من الخزنة.</p>
 <div class="card" style="margin-top:10px"><h3>١. فلوس للشركاء (أرباح لسه ما اتصرفتش أو فلوس دفعوها عن المكان) ${ti('دي أرباح شهور اتقفلت. لما الشريك ياخد فلوسه دوس «استلم ربحه»: المبلغ بيخرج من الخزنة وبيتسجل صرف أرباح، مش مصروف على المصنع')}</h3>
 ${ps.length?`<div class="list" style="margin-top:6px">${ps.map(x=>`<div class="li"><div class="main"><div class="t">${esc(x.p.name)}</div><div class="s">${pWhy(x.p)}</div></div><div class="e"><div class="b">${money(x.bal)}</div><div class="row" style="gap:4px;justify-content:flex-end"><button class="btn ghost sm" data-a="pDetail" data-v="${x.p.id}">ℹ︎ تفاصيل</button>${btn('payProfit',`data-v="${x.p.id}"`,'✓ تسوية')}</div></div></div>`).join('')}</div>`:'<p class="small muted">مفيش أرباح متعلقة. كل الشركاء استلموا.</p>'}</div>
 <div class="card" style="margin-top:10px"><h3>٢. مديونيات على المصنع</h3><div class="list" style="margin-top:6px">
 ${sups.map(x=>`<div class="li"><div class="main"><div class="t">${esc(x.s.name)}</div><div class="s">مورد · آجل</div></div><div class="e"><div class="b">${money(x.bal)}</div><div class="row" style="gap:4px;justify-content:flex-end"><button class="btn ghost sm" data-a="supDetail" data-v="${x.s.id}">ℹ︎ تفاصيل</button>${btn('safeSupPay',`data-v="${x.s.id}"`,'✓ سداد')}</div></div></div>`).join('')}
 ${acs.map(a=>`<div class="li"><div class="main"><div class="t">${esc(a.cat)} (مستحق ${mName(a.m)})</div><div class="s">${esc(a.note||'')}</div></div><div class="e"><div class="b">${money(a.amt-(a.paid||0))}</div>${btn('payAccr',`data-v="${a.id}"`,'✓ سداد')}</div></div>`).join('')}
 ${chs.map(x=>`<div class="li"><div class="main"><div class="t">لله عن ${mName(x.k)}</div></div><div class="e"><div class="b">${money(x.v)}</div>${btn('charityPay',`data-v="${x.k}" data-amt="${x.v}"`,'✓ تم الإخراج')}</div></div>`).join('')}
 ${sups.length+acs.length+chs.length?'':'<div class="empty">مفيش مديونيات</div>'}</div>
 ${old.length?`<p class="small muted" style="margin-top:6px">ديون قديمة من قبل السيستم (مش محسوبة تحت): ${old.map(a=>esc(a.cat)+' '+fmt(a.amt-(a.paid||0))).join(' · ')}</p>`:''}</div>
 <div class="card" style="margin-top:10px"><h3>٣. الحسبة</h3><div class="tbl-wrap" style="margin-top:6px"><table>
 <tr><td>الخزنة الرئيسية</td><td class="n">${fmt(mb)}</td></tr><tr><td>+ باقي الخزن (شغل ${mName(curMonth())})</td><td class="n">${fmt(oth)}</td></tr>${C.cust?`<tr><td>+ عهدة مع المناديب</td><td class="n">${fmt(C.cust)}</td></tr>`:''}
 <tr class="tot"><td>كل الكاش</td><td class="n">${fmt(all)}</td></tr>
 <tr><td>− أرباح شركاء لسه ما اتصرفتش</td><td class="n down">${fmt(pT)}</td></tr><tr><td>− للموردين</td><td class="n down">${fmt(sT)}</td></tr>${aT?`<tr><td>− مصروفات مستحقة</td><td class="n down">${fmt(aT)}</td></tr>`:''}${cT?`<tr><td>− لله</td><td class="n down">${fmt(cT)}</td></tr>`:''}${advT?`<tr><td>− عملاء دفعوا مقدم ولسه ما استلموش</td><td class="n down">${fmt(advT)}</td></tr>`:''}
 <tr class="tot"><td>${rest>=0?'فاضل بعد ما كل واحد ياخد حقه':'ناقص (الكاش أقل من اللي عليك)'}</td><td class="n ${rest>=0?'up':'down'}">${fmt(rest)}</td></tr></table></div>
 <p class="small muted" style="margin-top:6px">${rest>=0?`الفاضل ده بيتكوّن من شغل ${mName(curMonth())} اللي لسه ما اتقفلش، وبيتوزع لما تقفل الشهر.`:`معناه إن جزء من الأرباح المتعلقة لسه مش كاش: بضاعة في المخزن، أو فلوس عند العملاء (${money(C.recv)})، أو اتصرف على شغل ${mName(curMonth())}. ما تسحبش أرباح أكتر من الكاش اللي فاضل بعد المديونيات.`} ربح ${mName(curMonth())} التقديري لحد النهارده ${money(cm.net)}.</p></div>
 <div class="row" style="margin-top:10px"><button class="btn sec" data-a="treMoves" data-v="${MAIN_T}" data-raw="1">حركات الخزنة</button><button class="btn ghost" data-a="go" data-v="partners">سجل أرباح الشهور</button></div>`)}
A.payProfit=el=>{const p=byId(S.partners,el.dataset.v);const bal=pBal(p);const C=cashCheck(null);const debts=S.suppliers.reduce((s,x)=>s+Math.max(0,supLedger(x.id).bal),0)+C.acc+C.char;const free=Math.max(0,S.treasuries.reduce((s,t)=>s+t.bal,0)+C.cust-debts);const ms=partnerMonths(p).filter(r=>r.rem>0.5);
 sheet(`<h2>${esc(p.name)} استلم ربحه</h2><p class="sub">له ${money(bal)}${ms.length?' ('+ms.map(r=>mName(r.k)+' '+fmt(r.rem)).join(' · ')+')':''}. المبلغ هيخرج من الخزنة ويتسجل «صرف أرباح»، مش مصروف.</p>
 <div class="fgrid"><div class="field"><label for="pp-v">المبلغ</label><input id="pp-v" type="number" value="${Math.round(bal*100)/100}" data-live="ppChk" data-max="${free}"></div><div class="field"><label>بيتصرف من</label><div class="small" style="padding:8px 0">الخزنة الرئيسية — فيها ${money(tre(MAIN_T).bal)}</div><input type="hidden" id="pp-t" value="${MAIN_T}"></div><div class="field full"><label for="pp-n">البيان</label><input id="pp-n" type="text" value="أرباح ${ms.map(r=>mName(r.k)).join(' و')}"></div></div>
 <div id="pp-w">${bal>free+0.5?`<div class="alert warn" style="margin-top:8px"><span class="dot"></span><div>الكاش اللي فاضل بعد ما تسدد المديونيات ${money(free)} بس. لو سحبت أكتر من كده هتقع في مديونية للموردين.</div></div>`:''}</div>
 <button class="btn block" style="margin-top:12px" data-a="payProfitGo" data-v="${p.id}">تأكيد — ${esc(p.name)} استلم</button>`)};
A.ppChk=el=>{const v=+el.value||0,mx=+el.dataset.max;document.getElementById('pp-w').innerHTML=v>mx+0.5?`<div class="alert warn" style="margin-top:8px"><span class="dot"></span><div>المبلغ أكبر من الكاش اللي فاضل بعد المديونيات (${money(mx)}).</div></div>`:''};
A.payProfitGo=async el=>{if(_busy)return;const v=num('pp-v');if(v<=0){toast('اكتب المبلغ');return}if(v>tre(MAIN_T).bal+0.01){toast('الخزنة الرئيسية فيها '+money(tre(MAIN_T).bal)+' بس. صفّي الخزن على الرئيسية الأول من الإقفال');return}const p=byId(S.partners,el.dataset.v);if(v>pBal(p)+0.5&&!confirm('المبلغ أكبر من رصيده ('+fmt(pBal(p))+'). الزيادة هتبقى مسحوبات عليه. تكمل؟'))return;
 _busy=true;try{await rpc('partner_entry',{p:{partner_id:p.id,type:'paid',amount:v,treasury_id:val('pp-t'),note:val('pp-n')}});closeSheet();await refresh();toast('اتسجل: '+p.name+' استلم '+money(v));safeSheet()}finally{_busy=false}};
A.safeSupPay=el=>{const s=sup(el.dataset.v);const bal=supLedger(s.id).bal;sheet(`<h2>سداد ${esc(s.name)}</h2><p class="sub">عليك له ${money(bal)} · بيتسدد من أقدم فواتير الأول</p><div class="fgrid"><div class="field"><label for="sp-v">المبلغ</label><input id="sp-v" type="number" value="${Math.round(bal*100)/100}"></div><div class="field"><label for="sp-t">من خزنة</label><select id="sp-t">${trOpts(MAIN_T)}</select></div>${bdField('sp-d')}<div class="field full"><label for="sp-n">ملاحظات</label><input id="sp-n" type="text"></div><input type="hidden" id="sp-s" value="${s.id}"></div><button class="btn block" style="margin-top:12px" data-a="supPaySave">سداد</button>`)};
// سجل أرباح كل شهر في شاشة الشركاء
const _partnersHist=V.partners;V.partners=()=>{let html=_partnersHist();if(!(can('profit')||me().owner))return html;const ks=Object.keys(S.closings).filter(k=>S.closings[k].status==='closed').sort().reverse();if(!ks.length)return html;
 const pm={};S.partners.forEach(p=>{pm[p.id]={};partnerMonths(p).forEach(r=>pm[p.id][r.k]=r)});
 const card=`<div class="card" style="margin-bottom:12px"><h2>سجل الأرباح شهر بشهر ${ti('كل شهر اتقفل: صافي الربح، ونصيب كل شريك، واتصرف منه كام، وفاضل كام. الصرف بيتخصم من أقدم شهر الأول')}</h2>${ks.map(k=>{const c=S.closings[k];const m=monthPL(k);return `<details style="margin-top:8px" ${k===ks[0]?'open':''}><summary class="between"><b>${mName(k)}</b><span class="num">صافي ${money(m.net)} · مبيعات ${money(m.sales)}</span></summary><div class="tbl-wrap" style="margin-top:6px"><table><tr><th>الشريك</th><th class="n">نصيبه</th><th class="n">اتصرف</th><th class="n">فاضل له</th></tr>${(c.dist||[]).map(d=>{const r=(pm[d.partner_id]||{})[k]||{profit:d.amount,paid:0,rem:d.amount};const p=byId(S.partners,d.partner_id);return `<tr><td>${esc(p?p.name:d.name)}<div class="small muted">${esc(d.how||'')}</div></td><td class="n">${fmt(r.profit)}</td><td class="n">${fmt(r.paid)}</td><td class="n ${r.rem>0.5?'up':''}">${r.rem>0.5?fmt(r.rem):'✓'}</td></tr>`}).join('')}</table></div><div class="small muted">مبيعات ${fmt(m.sales)} · خامات ${fmt(m.cogs)} · مصروفات ${fmt(m.exp)}${m.charity?' · لله '+fmt(m.charity):''}</div></details>`}).join('')}</div>`;
 const at=html.indexOf('<div class="card" style="margin-bottom:10px">');return at>0?html.slice(0,at)+card+html.slice(at):html+card};

// تفاصيل حساب الشريك: الرصيد ده جه منين واستلم إيه
function pParts(p){const ms=partnerMonths(p).filter(r=>r.rem>0.5).map(r=>({t:'ربح '+mName(r.k),v:r.rem,d:r.k}));
 const loans=p.acct.filter(e=>e.type==='loan');let back=-p.acct.filter(e=>e.type==='loanpay').reduce((s,e)=>s+e.amt,0);
 const extraPaid=-p.acct.filter(e=>e.type==='paid'||e.type==='draw').reduce((s,e)=>s+e.amt,0)-partnerMonths(p).reduce((s,r)=>s+r.paid,0);let ex=Math.max(0,extraPaid);
 const ls=loans.map(e=>{let r=e.amt;const a=Math.min(r,back);back-=a;r-=a;const b=Math.min(r,ex);ex-=b;r-=b;return {t:(e.note||'فلوس دفعها عن المكان'),v:r,d:e.d}}).filter(x=>x.v>0.5);return ms.concat(ls)}
function pWhy(p){const ps=pParts(p);return ps.map(x=>esc(x.t)+' '+fmt(x.v)).join(' · ')||'رصيد حساب جاري'}
A.pDetail=el=>{const p=byId(S.partners,el.dataset.v);const bal=pBal(p);const parts=pParts(p);let run=0;const rows=p.acct.slice().sort((a,b)=>(a.d||'')<(b.d||'')?-1:(a.d||'')>(b.d||'')?1:0).map(e=>{run+=e.amt;return {e,run}}).filter(x=>Math.abs(x.e.amt)>0.005||x.e.type==='capital');
 sheet(`<h2>حساب ${esc(p.name)}</h2><p class="sub">${bal>=0?'ليه عند المكان':'عليه للمكان'} <b>${money(Math.abs(bal))}</b></p>
 <div class="card"><h3>الرقم ده عبارة عن</h3><div class="list" style="margin-top:6px">${parts.map(x=>`<div class="li"><div class="main"><div class="t">${esc(x.t)}</div><div class="s">${x.d&&x.d.length>7?dShort(x.d):''}</div></div><div class="e b">${money(x.v)}</div></div>`).join('')||'<div class="empty">مفيش حاجة متعلقة</div>'}</div></div>
 ${partnerMonths(p).length?`<div class="card" style="margin-top:10px"><h3>الأرباح شهر بشهر</h3><div class="tbl-wrap" style="margin-top:6px"><table><tr><th>الشهر</th><th class="n">نصيبه</th><th class="n">استلم</th><th class="n">فاضل</th></tr>${partnerMonths(p).map(r=>`<tr><td>${mName(r.k)}</td><td class="n">${fmt(r.profit)}</td><td class="n">${fmt(r.paid)}</td><td class="n ${r.rem>0.5?'up':''}">${r.rem>0.5?fmt(r.rem):'✓'}</td></tr>`).join('')}</table></div></div>`:''}
 <div class="card" style="margin-top:10px"><h3>كل الحركات</h3><div class="tbl-wrap" style="margin-top:6px"><table><tr><th>التاريخ</th><th>البيان</th><th class="n">ليه</th><th class="n">استلم</th><th class="n">الرصيد</th></tr>${rows.map(x=>`<tr><td>${dShort(x.e.d)}</td><td>${ACCT[x.e.type]||x.e.type}${x.e.note?'<div class="small muted">'+esc(x.e.note)+'</div>':''}${x.e.t?'<div class="small muted">'+esc(tName(x.e.t))+'</div>':''}</td><td class="n">${x.e.amt>0?fmt(x.e.amt):''}</td><td class="n">${x.e.amt<0?fmt(-x.e.amt):''}</td><td class="n b">${fmt(x.run)}</td></tr>`).join('')}</table></div></div>
 ${me().owner&&bal>0.5?`<button class="btn block" style="margin-top:10px" data-a="payProfit" data-v="${p.id}">✓ تسوية (استلم كله أو جزء)</button>`:''}<button class="btn ghost block" style="margin-top:6px" data-a="safeBack">↩︎ رجوع للخزنة الرئيسية</button>`)};
A.safeBack=()=>safeSheet();

// تسوية محفظة واحدة أو كل محافظ الشخص للخزنة الرئيسية (أو خزنة تختارها)
function settleTo(sel){return `<div class="field"><label for="st-to">تتحول على</label><select id="st-to">${S.treasuries.filter(t=>!sel.includes(t.id)).map(t=>`<option value="${t.id}" ${t.id===MAIN_T?'selected':''}>${esc(t.holder)} — ${esc(t.method)}</option>`).join('')}</select></div>`}
A.settleOne=el=>{const t=tre(el.dataset.v);sheet(`<h2>تسوية ${esc(t.holder)} — ${esc(t.method)}</h2><p class="sub">الرصيد ${money(t.bal)}</p>${t.bal<=0.5?'<div class="alert warn"><span class="dot"></span><div>الخزنة دي مفيهاش رصيد موجب تتحول.</div></div>':`<div class="fgrid"><div class="field"><label for="st-v">المبلغ</label><input id="st-v" type="number" value="${Math.round(t.bal*100)/100}"></div>${settleTo([t.id])}</div><button class="btn block" style="margin-top:12px" data-a="settleOneGo" data-v="${t.id}">تحويل</button>`}`)};
A.settleOneGo=async el=>{if(_busy)return;const t=tre(el.dataset.v);const v=num('st-v'),to=val('st-to');if(v<=0||v>t.bal+0.01){toast('المبلغ غلط');return}_busy=true;try{await rpc('transfer_cash',{p_from:t.id,p_to:to,p_amount:+v.toFixed(2),p_note:'تسوية '+tName(t.id)+' ← '+tName(to)});closeSheet();await refresh();toast('اتحوّل '+money(v)+' لـ'+tName(to))}finally{_busy=false}};
A.settleAll=el=>{const h=el.dataset.v;const ts=S.treasuries.filter(t=>t.holder===h&&t.id!==MAIN_T);const pos=ts.filter(t=>t.bal>0.5),neg=ts.filter(t=>t.bal<-0.5);const net=ts.reduce((s,t)=>s+t.bal,0);
 sheet(`<h2>تسوية كل خزن ${esc(h)}</h2><div class="tbl-wrap"><table><tr><th>الخزنة</th><th class="n">الرصيد</th></tr>${ts.map(t=>`<tr><td>${esc(t.method)}</td><td class="n ${t.bal<0?'down':''}">${fmt(t.bal)}</td></tr>`).join('')}<tr class="tot"><td>الصافي اللي هيتحول</td><td class="n">${fmt(Math.max(0,net))}</td></tr></table></div>
 ${neg.length?`<p class="small muted" style="margin-top:6px">الخزنة اللي بالسالب هتتغطى الأول من خزنه التانية، وبعدين الباقي يتحول. كل خزنه هتبقى صفر.</p>`:''}
 ${net<=0.5?`<div class="alert warn" style="margin-top:8px"><span class="dot"></span><div>مفيش صافي موجب يتحول${net<-0.5?' — عليه '+money(-net)+' (صرف أكتر من اللي معاه)':''}.</div></div>`:`<div class="fgrid" style="margin-top:8px">${settleTo(ts.map(t=>t.id))}</div><button class="btn block" style="margin-top:12px" data-a="settleAllGo" data-v="${esc(h)}">تحويل ${money(net)}</button>`}`)};
A.settleAllGo=async el=>{if(_busy)return;const h=el.dataset.v;const to=val('st-to');const ts=S.treasuries.filter(t=>t.holder===h&&t.id!==MAIN_T);const pos=ts.filter(t=>t.bal>0.5).map(t=>({id:t.id,b:t.bal})),neg=ts.filter(t=>t.bal<-0.5).map(t=>({id:t.id,b:t.bal}));
 const ops=[];for(const n of neg){let need=-n.b;for(const p of pos){if(need<=0.005)break;const a=Math.min(p.b,need);if(a>0.005){ops.push([p.id,n.id,a]);p.b-=a;need-=a}}}
 pos.forEach(p=>{if(p.b>0.005)ops.push([p.id,to,p.b])});if(!ops.length){toast('مفيش حاجة تتحول');return}
 if(!confirm('هيتعمل '+ops.length+' تحويل، والصافي '+money(ops.filter(o=>o[1]===to).reduce((s,o)=>s+o[2],0))+' هيروح لـ'+tName(to)+'. تمام؟'))return;
 _busy=true;try{for(const [a,b,v] of ops)await rpc('transfer_cash',{p_from:a,p_to:b,p_amount:+v.toFixed(2),p_note:'تسوية عامة '+h+': '+tName(a)+' ← '+tName(b)});closeSheet();await refresh();toast('خلصت تسوية '+h)}finally{_busy=false}};

// ================= البحث =================
const normAr=x=>String(x||'').toLowerCase().replace(/[أإآ]/g,'ا').replace(/ة/g,'ه').replace(/ى/g,'ي').replace(/[ًٌٍَُِّْـ]/g,'').replace(/\s+/g,' ').trim();
let PF_Q={};
function pageFilter(el){const items=el.querySelectorAll('.li, table tr');const rows=[...items].filter(x=>!x.querySelector('th')&&!x.classList.contains('tot'));if(rows.length<6)return;
 const h=el.querySelector('.page-head, h1')||el.firstElementChild;const box=document.createElement('div');box.className='field pfilter';box.style.cssText='margin:0 0 10px;max-width:420px';
 box.innerHTML=`<input type="search" id="pf-q" placeholder="🔍 دوّر في الصفحة دي (اسم، رقم فاتورة، مبلغ...)" aria-label="بحث في الصفحة" value="${esc(PF_Q[VIEW]||'')}">`;
 if(h&&h.parentNode===el)h.after(box);else el.prepend(box);const inp=box.querySelector('input');const run=()=>{const q=normAr(inp.value);PF_Q[VIEW]=inp.value;rows.forEach(r=>{r.style.display=!q||normAr(r.textContent).includes(q)?'':'none'})};inp.addEventListener('input',run);if(inp.value)run()}
A.gSearch=()=>{sheet(`<h2>بحث في كل السيستم</h2><div class="field"><input id="gs-q" type="search" placeholder="رقم فاتورة، اسم عميل أو مورد، صنف، خامة، مصروف..." data-live="gsRun" autofocus></div><div id="gs-r" style="margin-top:8px"><p class="small muted">اكتب حرفين على الأقل</p></div>`);setTimeout(()=>{const i=document.getElementById('gs-q');if(i)i.focus()},50)};
A.gsRun=el=>{const q=normAr(el.value);const box=document.getElementById('gs-r');if(q.length<2){box.innerHTML='<p class="small muted">اكتب حرفين على الأقل</p>';return}
 const has=x=>normAr(x).includes(q);const G=[];const li=(a,v,t,s,e)=>`<div class="li click" data-a="${a}" data-v="${v}"><div class="main"><div class="t">${t}</div><div class="s">${s||''}</div></div>${e?`<div class="e b">${e}</div>`:''}</div>`;
 if(canSee('orders')){const r=S.orders.filter(o=>has(o.inv)||has((cust(o.cu)||{}).name)||has(o.notes)||has(String(Math.round(o.total)))).sort((a,b)=>b.no-a.no).slice(0,30);if(r.length)G.push(['فواتير البيع',r.map(o=>li('openOrder',o.id,esc(o.inv)+' · '+esc((cust(o.cu)||{}).name||''),dShort(o.date)+' · '+(ST[o.status]||{t:o.status}).t,money(o.total))).join('')])}
 if(canSee('customers')){const r=S.customers.filter(c=>has(c.name)||has(c.phone)||has(c.invName)).slice(0,20);if(r.length)G.push(['العملاء',r.map(c=>li('custDetail',c.id,esc(c.name),esc(c.phone||''),money(custLedger(c.id).bal))).join('')])}
 if(canSee('suppliers')){const r=S.suppliers.filter(x=>has(x.name)||has(x.phone)).slice(0,20);if(r.length)G.push(['الموردين',r.map(x=>li('supDetail',x.id,esc(x.name),esc(x.phone||''),money(supLedger(x.id).bal))).join('')]);
  const pr=S.purchases.filter(p=>has('#'+p.no)||has(String(p.no))||has((sup(p.s)||{}).name)||p.lines.some(l=>has((mat(l.mid)||{}).name))||has(p.notes)).sort((a,b)=>b.no-a.no).slice(0,30);if(pr.length)G.push(['فواتير الشراء',pr.map(p=>li('purDetail',p.id,'#'+p.no+' · '+esc((sup(p.s)||{}).name||''),dShort(p.d)+' · '+esc(p.lines.map(l=>(mat(l.mid)||{}).name).filter(Boolean).slice(0,3).join('، ')),money(purTotal(p)))).join('')])}
 if(canSee('products')){const r=S.products.filter(p=>has(p.name)||has(p.en)).slice(0,20);if(r.length)G.push(['المنتجات',r.map(p=>li('prodDetail',p.id,esc(p.name),esc(p.en||''),money(p.price))).join('')])}
 if(canSee('materials')){const r=S.materials.filter(m=>has(m.name)).slice(0,20);if(r.length)G.push(['الخامات',r.map(m=>li('matDetail',m.id,esc(m.name),'في المخزن '+fmt(m.stock/(m.size||1),2)+' '+esc(m.pu||''),'')).join('')])}
 if(canSee('expenses')){const r=(S.expenses||[]).filter(e=>has(e.cat)||has(e.note)||has(String(Math.round(e.amt)))).sort((a,b)=>a.d<b.d?1:-1).slice(0,30);if(r.length)G.push(['المصروفات',r.map(e=>`<div class="li"><div class="main"><div class="t">${esc(e.cat)}${e.note?' — '+esc(e.note):''}</div><div class="s">${dShort(e.d)} · ${esc(tName(e.t))}</div></div><div class="e b">${money(e.amt)}</div></div>`).join('')])}
 box.innerHTML=G.length?G.map(([t,h])=>`<h3 style="margin-top:10px">${t}</h3><div class="list">${h}</div>`).join(''):'<div class="empty">مفيش نتايج</div>'};

// ================= نقل حركة لمحفظة تانية =================
const WALLET_KINDS={payment:'تحصيل',expense:'مصروف',supplier_payment:'سداد مورد',purchase:'دفع مع فاتورة شراء',advance:'سلفة',payroll:'قبض'};
A.chWallet=el=>{const d=el.dataset;sheet(`<h2>نقل لمحفظة تانية</h2><p class="sub">${esc(d.n||WALLET_KINDS[d.k])} · ${money(Math.abs(+d.amt))}<br>متسجلة دلوقتي على <b>${esc(tName(d.f))}</b></p><div class="field"><label for="cw-t">المحفظة الصح</label><select id="cw-t">${S.treasuries.filter(t=>t.id!==d.f).map(t=>`<option value="${t.id}">${esc(t.holder)} — ${esc(t.method)}</option>`).join('')}</select></div><p class="small muted">المبلغ هيتشال من ${esc(tName(d.f))} ويتحط في المحفظة اللي تختارها، والحركة نفسها مش هتتكرر.</p><button class="btn block" style="margin-top:10px" data-a="chWalletGo" data-k="${d.k}" data-r="${d.r}" data-f="${d.f}" data-o="${d.o||''}">نقل</button>`)};
A.chWalletGo=async el=>{if(_busy)return;const d=el.dataset;const to=val('cw-t');_busy=true;try{await rpc('change_wallet',{p_kind:d.k,p_ref:d.r,p_from:d.f,p_to:to});closeSheet();await refresh();toast('اتنقلت لـ'+tName(to));if(d.o)A.openOrder({dataset:{v:d.o}})}finally{_busy=false}};

// ================= سجل كل عميل / مورد / موظف =================
function histPick(title,items,act){sheet(`<h2>${title}</h2><div class="field"><input type="search" id="hp-q" placeholder="🔍 اكتب الاسم" data-live="hpFilter"></div><div class="list" id="hp-l">${items.map(x=>`<div class="li click" data-a="${act}" data-v="${x.id}" data-nm="${esc(normAr(x.name))}"><div class="main"><div class="t">${esc(x.name)}</div><div class="s">${x.s||''}</div></div>${x.e?`<div class="e b">${x.e}</div>`:''}</div>`).join('')||'<div class="empty">مفيش</div>'}</div>`);setTimeout(()=>{const i=document.getElementById('hp-q');if(i)i.focus()},50)}
A.hpFilter=el=>{const q=normAr(el.value);document.querySelectorAll('#hp-l .li').forEach(r=>{r.style.display=!q||r.dataset.nm.includes(q)?'':'none'})};
A.custHist=()=>histPick('المطاعم والعملاء',S.customers.filter(c=>c.active!==false).map(c=>{const os=S.orders.filter(o=>o.cu===c.id&&o.status!=='cancelled');return {id:c.id,name:c.name,s:os.length+' فاتورة'+(os.length?' · آخر واحدة '+dShort(os[os.length-1].date):''),e:money(custLedger(c.id).bal),n:os.length}}).sort((a,b)=>b.n-a.n),'custHistOne');
A.custHistOne=el=>{const c=cust(el.dataset.v);const os=S.orders.filter(o=>o.cu===c.id).slice().reverse();const bl=os.filter(o=>o.status!=='cancelled');const tot=bl.reduce((a,o)=>a+oTotals(o).total,0);
 sheet(`<button class="btn ghost sm" data-a="custHist">↩︎ كل العملاء</button><h2>${esc(c.name)}</h2><div class="grid3" style="margin:8px 0">${kpi('عدد الفواتير',String(bl.length))}${kpi('إجمالي اللي اتباع له',money(tot))}${kpi('عليه دلوقتي',money(custLedger(c.id).bal),'',{cls:custLedger(c.id).bal>0.5?'down':''})}</div>
 <div class="list">${os.map(o=>{const t=oTotals(o);const ps=S.payments.filter(p=>p.order===o.id);return `<div class="li click" data-a="openOrder" data-v="${o.id}"><div class="main"><div class="t">${esc(o.inv)} · ${dShort(o.date)}</div><div class="s">${(ST[o.status]||{t:o.status}).t}${ps.length?' · اتحصلت: '+ps.map(p=>fmt(p.amt)+' '+(p.courier?'مع المندوب':esc(tName(p.t)))+' يوم '+dShort(p.d)).join('، '):''}</div></div><div class="e"><div class="b">${money(t.total)}</div>${o.status==='cancelled'?'<span class="pill">ملغية</span>':t.rem>0.5?`<span class="pill bad">باقي ${fmt(t.rem)}</span>`:'<span class="pill ok">✓ مدفوعة</span>'}</div></div>`}).join('')||'<div class="empty">مفيش فواتير</div>'}</div>`)};
A.supHist=()=>histPick('الموردين',S.suppliers.map(s=>{const ps=S.purchases.filter(p=>p.s===s.id);return {id:s.id,name:s.name,s:ps.length+' فاتورة',e:money(supLedger(s.id).bal),n:ps.length}}).sort((a,b)=>b.n-a.n),'supHistOne');
A.supHistOne=el=>{const s=sup(el.dataset.v);const L=supLedger(s.id);const ps=S.purchases.filter(p=>p.s===s.id).slice().sort((a,b)=>a.d<b.d?1:a.d>b.d?-1:b.no-a.no);const pays=S.supPay.filter(p=>p.s===s.id);const tot=ps.reduce((a,p)=>a+purTotal(p),0);
 const items=ps.map(p=>({d:p.d,h:`<div class="li click" data-a="purDetail" data-v="${p.id}"><div class="main"><div class="t">فاتورة #${p.no} · ${dShort(p.d)}</div><div class="s">${esc(p.lines.map(l=>(mat(l.mid)||{}).name).filter(Boolean).join('، '))}${p.paid?' · اتدفع معاها '+fmt(p.paid):''}</div></div><div class="e b">${money(purTotal(p))}</div></div>`})).concat(pays.map(p=>({d:p.d,h:`<div class="li"><div class="main"><div class="t">سداد · ${dShort(p.d)}</div><div class="s">${esc(tName(p.t))}${p.note?' · '+esc(p.note):''}</div></div><div class="e b up">− ${fmt(p.amt)}</div></div>`}))).sort((a,b)=>a.d<b.d?1:a.d>b.d?-1:0);
 sheet(`<button class="btn ghost sm" data-a="supHist">↩︎ كل الموردين</button><h2>${esc(s.name)}</h2><div class="grid3" style="margin:8px 0">${kpi('عدد الفواتير',String(ps.length))}${kpi('إجمالي المشتريات',money(tot))}${kpi('علينا له',money(L.bal),'',{cls:L.bal>0.5?'down':''})}</div><div class="list">${items.map(x=>x.h).join('')||'<div class="empty">مفيش</div>'}</div><button class="btn sec block" style="margin-top:10px" data-a="supDetail" data-v="${s.id}">كشف الحساب بالتفصيل</button>`)};
A.staffHist=()=>histPick('العمال',S.staff.map(w=>({id:w.id,name:w.name,s:esc(w.job||''),e:''})),'staffHistOne');
A.staffHistOne=el=>{const w=S.staff.find(x=>x.id===el.dataset.v);const it=[].concat(S.payroll.filter(x=>x.w===w.id).map(x=>({d:x.d,t:'قبض '+(x.m?mName(x.m):''),s:'إجمالي '+fmt(x.gross)+(x.adv?' · اتخصم سلف '+fmt(x.adv):'')+' · '+esc(tName(x.t)),v:x.net,c:'down'})),
 S.advances.filter(x=>x.w===w.id).map(x=>({d:x.d,t:'سلفة',s:esc(tName(x.t))+(x.note?' · '+esc(x.note):'')+(x.repaid?' · اترد '+fmt(x.repaid):''),v:x.amt,c:'down'})),
 S.adjust.filter(x=>x.w===w.id).map(x=>({d:(x.m||'')+'-28',t:(x.kind==='bonus'?'مكافأة':x.kind==='ded'?'خصم':'تعديل')+' '+(x.m?mName(x.m):''),s:esc(x.note),v:x.amt,c:''})),
 S.att.filter(x=>x.w===w.id&&x.status==='absent').map(x=>({d:x.d,t:'غياب',s:'',v:null,c:''}))).sort((a,b)=>a.d<b.d?1:-1);
 sheet(`<button class="btn ghost sm" data-a="staffHist">↩︎ كل العمال</button><h2>${esc(w.name)}</h2><p class="sub">${esc(w.job||'')}${w.salary&&canSee('staff')?' · المرتب '+money(w.salary):''}</p><div class="list">${it.map(x=>`<div class="li"><div class="main"><div class="t">${x.t} · ${dShort(x.d.slice(0,10))}</div><div class="s">${x.s}</div></div>${x.v!=null?`<div class="e b">${fmt(x.v)}</div>`:''}</div>`).join('')||'<div class="empty">مفيش حركات</div>'}</div>`)};

// ================= سعر الموزع (للمالك بس) =================
function DS(){return TAB.dist||(TAB.dist={c:20,d:15,e:5,plus:5,sell:'plus',pick:'c'})}
function distCalc(p){const D=DS();const full=pFull(p),my=p.price;const r=x=>Math.round(x);
 const ms={c:{n:'تكلفتي + '+D.c+'%',price:r(full*(1+D.c/100))},d:{n:'خصم '+D.d+'% من سعري',price:r(my*(1-D.d/100))},e:{n:'أقل من سعري بـ '+D.e+' ج',price:r(my-D.e)}};
 const sellAt=D.sell==='plus'?my+(+D.plus||0):my;
 Object.values(ms).forEach(m=>{m.disc=my?(1-m.price/my):0;m.mine=m.price-full;m.minePct=m.price?m.mine/m.price:0;m.his=sellAt-m.price;m.hisPct=sellAt?m.his/sellAt:0});
 return {p,full,my,sellAt,ms}}
function distView(){const D=DS();const pr=S.products.filter(p=>p.active!==false&&p.price>0&&!pcost(p).missing);const miss=S.products.filter(p=>p.active!==false&&p.price>0&&pcost(p).missing);
 const inp=(k,lbl,suf)=>`<div class="field"><label for="ds-${k}">${lbl}</label><div class="row" style="flex-wrap:nowrap;gap:6px;align-items:center"><input id="ds-${k}" type="number" value="${D[k]}" data-chg="distSet" data-k="${k}" style="max-width:90px"><span class="small muted">${suf}</span></div></div>`;
 const pc=x=>`<span class="${x<0?'down':''}">${(x*100).toFixed(0)}%</span>`;const dc=x=>x<-0.005?`<span class="down">أغلى من سعرك ${(-x*100).toFixed(0)}%</span>`:`${(x*100).toFixed(0)}%`;const mn=(v,p)=>v<0?`<span class="down">خسارة ${fmt(-v,1)}</span>`:`${fmt(v,1)} <span class="small muted">(${pc(p)})</span>`;
 return `<div class="alert warn" style="margin-bottom:10px"><span class="dot"></span><div>الصفحة دي بتظهر لك إنت بس. التكلفة الكاملة = الخامات والتغليف + نصيب القطعة من العمالة والإيجار والكهربا وباقي المصاريف (${pct(ohAuto().pct)} من أرقام ${ohAuto().k?mName(ohAuto().k):'—'}).</div></div>
 <div class="card"><h3>الإعدادات — غيّر أي رقم والجدول يتحسب لوحده</h3><div class="fgrid" style="margin-top:6px">${inp('c','① تكلفتي + نسبة ربح ليا','%')}${inp('d','② خصم من سعري','%')}${inp('e','③ أقل من سعري بمبلغ ثابت','ج في القطعة')}
 <div class="field"><label for="ds-sell">الموزع هيبيع بـ</label><select id="ds-sell" data-chg="distSet" data-k="sell"><option value="mine" ${D.sell==='mine'?'selected':''}>نفس سعري</option><option value="plus" ${D.sell==='plus'?'selected':''}>سعري + مبلغ</option></select></div>${D.sell==='plus'?inp('plus','الزيادة على سعري','ج في القطعة'):''}</div></div>
 <div class="alert" style="margin-top:10px"><span class="dot"></span><div><b>إزاي تقرا الجدول:</b> «كأنه خصم» = الموزع بياخد القطعة أرخص من سعرك بالنسبة دي. لو مكتوب «أغلى من سعرك» يبقى الطريقة دي بتطلّع سعره فوق سعرك، فمش هيكسب. «خسارة» في ربحك يعني السعر ده أقل من تكلفتك الكاملة. التكلفة الكاملة فيها نصيب الإيجار والعمالة، ودول مصاريف بتدفعها كده كده حتى من غير الموزع، فالبيع للموزع بسعر فوق تكلفة الخامات بس بيزود مكسبك الفعلي حتى لو العمود ده طالع بخسارة صغيرة.</div></div><div class="card" style="margin-top:10px"><div class="tbl-wrap"><table><tr><th>الصنف</th><th>الطريقة</th><th class="n">يستلم بـ</th><th class="n">كأنه خصم</th><th class="n">ربحي في القطعة</th><th class="n">ربحه في القطعة</th></tr>
 ${pr.map(p=>{const R=distCalc(p);return ['c','d','e'].map((k,i)=>{const m=R.ms[k];return `<tr${i===2?' style="border-bottom:2px solid var(--line)"':''}>${i===0?`<td rowspan="3"><b>${esc(p.name)}</b><div class="small muted">خامات ${fmt(pcost(p).mat,1)} · تكلفة كاملة ${fmt(R.full,1)} · سعري ${fmt(R.my)} · هو يبيع بـ ${fmt(R.sellAt)}</div></td>`:''}<td class="small">${['①','②','③'][i]} ${m.n}</td><td class="n b">${fmt(m.price)}</td><td class="n">${dc(m.disc)}</td><td class="n">${mn(m.mine,m.minePct)}</td><td class="n">${mn(m.his,m.hisPct)}</td></tr>`}).join('')}).join('')}</table></div>
 ${miss.length?`<p class="small muted" style="margin-top:6px">أصناف مالهاش مكونات لسه فمش محسوبة: ${miss.map(p=>esc(p.name)).join('، ')}</p>`:''}</div>
 <div class="card" style="margin-top:10px"><h3>ملف للموزع</h3><p class="small muted">الملف ده فيه بس الصنف، وسعر استلامه، والسعر اللي يبيع بيه، وربحه. مفيهوش تكلفتك ولا ربحك.</p><div class="row" style="margin-top:6px"><select id="ds-pick" data-chg="distSet" data-k="pick"><option value="c" ${D.pick==='c'?'selected':''}>① تكلفتي + ${D.c}%</option><option value="d" ${D.pick==='d'?'selected':''}>② خصم ${D.d}%</option><option value="e" ${D.pick==='e'?'selected':''}>③ أقل بـ ${D.e} ج</option></select><button class="btn" data-a="distPdf">📄 PDF للموزع</button><button class="btn sec" data-a="distXlsx">Excel للموزع</button><button class="btn sec" data-a="distXlsxMe">Excel ليا بكل الأرقام</button></div></div>
 <div class="card" style="margin-top:10px"><h3>طبّق الأسعار على موزع ${ti('الأسعار بتتحط للموزع كأسعار خاصة. حمزة يعمل له أوردر عادي والسعر يطلع لوحده، ومش هيشوف النسبة ولا طريقة الحساب')}</h3>
 ${S.customers.filter(isDist).map(c=>{const X=c.info.dist;return `<div class="li"><div class="main"><div class="t">${esc(c.name)}</div><div class="s">${({c:'تكلفتي + '+X.v+'%',d:'خصم '+X.v+'%',e:'أقل بـ '+X.v+' ج'})[X.m]} · يبيع بـ ${X.sell==='plus'?'سعري + '+X.plus+' ج':'نفس سعري'} · اتطبّق ${dShort(X.at||'')}</div></div><div class="row" style="gap:4px"><button class="btn ghost sm" data-a="distPdfCust" data-v="${c.id}">📄 PDF</button><button class="btn sm" data-a="distApply" data-v="${c.id}">حدّث بالإعدادات الحالية</button></div></div>`}).join('')}
 <div class="fgrid" style="margin-top:8px"><div class="field"><label for="ds-cu">العميل (الموزع)</label><select id="ds-cu"><option value="">+ موزع جديد</option>${S.customers.filter(c=>c.active!==false).map(c=>`<option value="${c.id}">${esc(c.name)}${isDist(c)?' (موزع)':''}</option>`).join('')}</select></div><div class="field"><label for="ds-nn">اسم الموزع الجديد</label><input id="ds-nn" type="text" placeholder="لو موزع جديد"></div></div>
 <button class="btn block" style="margin-top:8px" data-a="distApply">طبّق الطريقة المختارة فوق (${({c:'①',d:'②',e:'③'})[D.pick]})</button></div>`}
A.distSet=el=>{const D=DS();const k=el.dataset.k;D[k]=k==='sell'||k==='pick'?el.value:(+el.value||0);render()};
A.distXlsx=async()=>{if(!me().owner)return;const X=await loadXLSX();const D=DS();const pr=S.products.filter(p=>p.active!==false&&p.price>0&&!pcost(p).missing);const rows=[['الصنف','سعر الاستلام (للقطعة)','سعر البيع المقترح','ربحك في القطعة','نسبة ربحك']].concat(pr.map(p=>{const R=distCalc(p);const m=R.ms[D.pick];return [p.name,m.price,Math.round(R.sellAt),Math.round(m.his*10)/10,Math.round(m.hisPct*1000)/10+'%']}));
 const wb=X.utils.book_new();const ws=X.utils.aoa_to_sheet(rows);ws['!cols']=[{wch:28},{wch:18},{wch:18},{wch:16},{wch:12}];ws['!views']=[{RTL:true}];X.utils.book_append_sheet(wb,ws,'أسعار الموزع');X.writeFile(wb,'أسعار '+(S.settings.name||'MELT')+' للموزعين.xlsx')};
A.distXlsxMe=async()=>{if(!me().owner)return;const X=await loadXLSX();const pr=S.products.filter(p=>p.active!==false&&p.price>0&&!pcost(p).missing);const rows=[['الصنف','تكلفتي الكاملة','سعري','الطريقة','يستلم بـ','كأنه خصم %','ربحي في القطعة','ربحي %','هيبيع بـ','ربحه في القطعة','ربحه %']];
 pr.forEach(p=>{const R=distCalc(p);['c','d','e'].forEach(k=>{const m=R.ms[k];rows.push([p.name,Math.round(R.full*10)/10,R.my,m.n,m.price,Math.round(m.disc*1000)/10,Math.round(m.mine*10)/10,Math.round(m.minePct*1000)/10,Math.round(R.sellAt),Math.round(m.his*10)/10,Math.round(m.hisPct*1000)/10])})});
 const wb=X.utils.book_new();const ws=X.utils.aoa_to_sheet(rows);ws['!views']=[{RTL:true}];X.utils.book_append_sheet(wb,ws,'مقارنة طرق التسعير');X.writeFile(wb,'تسعير الموزع — مقارنة.xlsx')};

A.distApply=async el=>{if(!me().owner||_busy)return;const D=DS();let c=el.dataset.v?cust(el.dataset.v):(val('ds-cu')?cust(val('ds-cu')):null);
 const X=c&&el.dataset.v&&c.info.dist?{m:D.pick,v:D[D.pick],sell:D.sell,plus:D.plus}:{m:D.pick,v:D[D.pick],sell:D.sell,plus:D.plus};
 const special={};S.products.filter(p=>p.price>0&&p.active!==false).forEach(p=>{if(X.m==='c'&&pcost(p).missing)return;const R=distCalc(p);special[p.id]=R.ms[X.m].price});
 if(!c){const n=val('ds-nn').trim();if(!n){toast('اكتب اسم الموزع أو اختار عميل');return}}
 if(!confirm((c?c.name:val('ds-nn'))+': هيتحط له '+Object.keys(special).length+' سعر خاص بالطريقة المختارة. تمام؟'))return;
 _busy=true;try{const info=Object.assign({},c?c.info:{},{dist:Object.assign(X,{at:today()})});
  if(c)await dbx(sb.from('customers').update({special,info,type:'موزع'}).eq('id',c.id));else await dbx(sb.from('customers').insert({name:val('ds-nn').trim(),kind:'b2b',type:'موزع',pay:'cash',phone:'',special,info}));
  await refresh();toast('اتطبّقت الأسعار')}finally{_busy=false}};

// ===== قايمة أسعار الموزع PDF (مش بتتعدل) =====
async function distPdfMake(rows,toName){const brand=(S.brands&&S.brands[0]&&S.brands[0].name)||'MELT Patisserie';const per=22;const pages=[];for(let i=0;i<rows.length;i+=per)pages.push(rows.slice(i,i+per));if(!pages.length){toast('مفيش أصناف');return}
 const host=document.createElement('div');host.style.cssText='position:fixed;left:-10000px;top:0';document.body.appendChild(host);
 const nodes=pages.map((pg,pi)=>{const d=document.createElement('div');d.dir='rtl';d.style.cssText='width:794px;min-height:1123px;padding:48px 54px;background:#fff;color:#2b1d14;font-family:Cairo,Tahoma,sans-serif;box-sizing:border-box';
  d.innerHTML=`<div style="display:flex;justify-content:space-between;align-items:flex-end;border-bottom:3px solid #8a5a3b;padding-bottom:12px"><div><div style="font-family:'El Messiri',serif;font-size:30px;color:#8a5a3b">${esc(brand)}</div><div style="font-size:15px;margin-top:4px">قايمة أسعار الموزعين${toName?' — '+esc(toName):''}</div></div><div style="font-size:13px;text-align:left">${dShort(today())}${pages.length>1?'<br>صفحة '+(pi+1)+' من '+pages.length:''}</div></div>
  <table style="width:100%;border-collapse:collapse;margin-top:18px;font-size:15px"><tr style="background:#8a5a3b;color:#fff"><th style="padding:10px;text-align:right">الصنف</th><th style="padding:10px">سعر الاستلام</th><th style="padding:10px">سعر البيع المقترح</th><th style="padding:10px">ربحك في القطعة</th></tr>
  ${pg.map((r,i)=>`<tr style="background:${i%2?'#faf5f0':'#fff'}"><td style="padding:9px 10px;border-bottom:1px solid #eadfd4">${esc(r.n)}${r.u?`<div style="font-size:11px;color:#8b7b6e">${esc(r.u)}</div>`:''}</td><td style="padding:9px;text-align:center;border-bottom:1px solid #eadfd4;font-weight:700">${fmt(r.buy)} ج</td><td style="padding:9px;text-align:center;border-bottom:1px solid #eadfd4">${fmt(r.sell)} ج</td><td style="padding:9px;text-align:center;border-bottom:1px solid #eadfd4;color:#2e7d4f;font-weight:700">${fmt(r.sell-r.buy,1)} ج</td></tr>`).join('')}</table>
  ${pi===pages.length-1?`<p style="font-size:12px;color:#8b7b6e;margin-top:18px">الأسعار للقطعة وسارية من تاريخ القايمة لحد إشعار تاني.</p>`:''}`;host.appendChild(d);return d});
 try{await nodesToPdf(nodes,'أسعار الموزع'+(toName?' — '+toName:'')+'.pdf')}finally{host.remove()}}
function distRowsFrom(pick){return S.products.filter(p=>p.active!==false&&p.price>0&&!(pick==='c'&&pcost(p).missing)).map(p=>{const R=distCalc(p);return {n:p.name,u:(p.menu&&p.menu.unit)||'',buy:R.ms[pick].price,sell:Math.round(R.sellAt)}})}
A.distPdf=()=>{if(!me().owner)return;distPdfMake(distRowsFrom(DS().pick),'')};
A.distPdfCust=el=>{const c=cust(el.dataset.v);if(!c||!isDist(c))return;const rows=S.products.filter(p=>c.special[p.id]).map(p=>({n:p.name,u:(p.menu&&p.menu.unit)||'',buy:+c.special[p.id],sell:distSellPrice(c,p.id)}));distPdfMake(rows,c.name)};

// ================= تعديل أسعار المنيو =================
function ME(){return TAB.me||(TAB.me={t:25,np:{}})}
function meSug(p,t){const O=ohAuto();const c=pcost(p);if(c.missing)return null;const d=1-O.pct-t/100;return d>0.02?c.mat/d:null}
function meNet(p,P){const O=ohAuto();const c=pcost(p);if(c.missing||!P)return null;return (P-c.mat-P*O.pct)/P}
function menuEditView(){const M=ME();const O=ohAuto();const pr=S.products.filter(p=>p.active!==false).sort((a,b)=>a.brand===b.brand?(a.cat<b.cat?1:a.cat>b.cat?-1:a.name.localeCompare(b.name,'ar')):a.brand<b.brand?-1:1);
 const np=x=>M.np[x.id]!=null&&M.np[x.id]!==''?+M.np[x.id]:null;const chg=pr.filter(p=>np(p)!=null&&np(p)!==p.price);
 const nc=v=>v==null?'—':`<span class="${v<0?'down':v<0.1?'':'up'}">${(v*100).toFixed(0)}%</span>`;
 return `<div class="card"><h3>تيست: لو عايز ربح صافي كام % بعد كل حاجة؟ ${ti('الربح الصافي بعد الخامات والتغليف والعمالة والإيجار والكهربا وباقي المصاريف. المصاريف محسوبة '+pct(O.pct)+' من سعر البيع من أرقام '+(O.k?mName(O.k):'آخر شهر'))}</h3>
 <div class="row" style="gap:8px;align-items:center;margin-top:6px"><input id="me-t" type="number" value="${M.t}" data-chg="meSet" style="max-width:90px"><span>%</span><button class="btn sec sm" data-a="meAll">حط السعر المقترح لكل الأصناف</button><button class="btn ghost sm" data-a="meClear">امسح اللي كتبته</button></div>
 <p class="small muted" style="margin-top:6px">السعر المقترح بيتغير مع النسبة. السعر الجديد إنت اللي بتكتبه (أو تدوس «خده» جنب الصنف). المنيو مش هيتغير غير لما تدوس «تأكيد» تحت.</p></div>
 <div class="card" style="margin-top:10px"><div class="tbl-wrap"><table><tr><th>الصنف</th><th class="n">السعر دلوقتي</th><th class="n">التكلفة الكاملة</th><th class="n">صافي دلوقتي</th><th class="n">المقترح لـ ${M.t}%</th><th class="n">السعر الجديد</th><th class="n">صافي بالجديد</th></tr>
 ${pr.map(p=>{const sg=meSug(p,M.t);const n=np(p);const full=pcost(p).missing?null:pFull(p);return `<tr${n!=null&&n!==p.price?' style="background:var(--surface2)"':''}><td>${esc(p.name)}${pcost(p).missing?'<div class="small muted">مالوش مكونات</div>':''}</td><td class="n">${fmt(p.price)}</td><td class="n">${full==null?'—':fmt(full,1)}</td><td class="n">${nc(meNet(p,p.price))}</td><td class="n">${sg==null?'—':`${fmt(Math.ceil(sg))} <button class="linkbtn" data-a="meTake" data-v="${p.id}" data-p="${Math.ceil(sg)}">خده</button>`}</td><td class="n"><input type="number" inputmode="decimal" style="width:80px" id="me-${p.id}" data-chg="mePrice" data-v="${p.id}" value="${n!=null?n:''}" placeholder="${fmt(p.price)}"></td><td class="n">${n!=null?nc(meNet(p,n)):''}</td></tr>`}).join('')}</table></div></div>
 <div class="card" style="margin-top:10px"><div class="between"><span>${chg.length?`هيتغير سعر <b>${chg.length}</b> صنف`:'لسه ما غيرتش أي سعر'}</span><button class="btn" data-a="meSave" ${chg.length?'':'disabled'}>✓ تأكيد — عدّل أسعار المنيو</button></div></div>`}
A.meSet=el=>{ME().t=+el.value||0;render()};
A.mePrice=el=>{const M=ME();M.np[el.dataset.v]=el.value===''?null:+el.value;render()};
A.meTake=el=>{ME().np[el.dataset.v]=+el.dataset.p;render()};
A.meAll=()=>{const M=ME();S.products.filter(p=>p.active!==false).forEach(p=>{const sg=meSug(p,M.t);if(sg!=null)M.np[p.id]=Math.ceil(sg)});render()};
A.meClear=()=>{ME().np={};render()};
A.meSave=async()=>{if(_busy)return;const M=ME();const ch=S.products.filter(p=>M.np[p.id]!=null&&M.np[p.id]!==''&&+M.np[p.id]>0&&+M.np[p.id]!==p.price);if(!ch.length)return;
 if(!confirm('هيتغير سعر '+ch.length+' صنف في المنيو:\n'+ch.slice(0,15).map(p=>p.name+': '+fmt(p.price)+' ← '+fmt(+M.np[p.id])).join('\n')+(ch.length>15?'\n...':'')+'\n\nالأوردرات القديمة مش هتتأثر. تمام؟'))return;
 _busy=true;try{for(const p of ch)await dbx(sb.from('products').update({price:+M.np[p.id]}).eq('id',p.id));M.np={};await refresh();toast('اتعدلت أسعار '+ch.length+' صنف')}finally{_busy=false}};
