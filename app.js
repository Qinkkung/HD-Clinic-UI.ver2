/* HD Clinic ชุดใหม่: หน้าและขั้นตอนตามโปรแกรมเดิม HD 2.6.0
   ทะเบียน · บันทึก HD (การรักษา HD ปัจจุบัน / บันทึกรวม / การรับส่งข้อมูล) · สต็อก
   ข้อมูลเก็บใน localStorage key "hd2" (ไม่ยุ่งกับข้อมูลของหน้าชุดเดิม) */
(()=>{
'use strict';
const D=window.HD2_DATA;
const $=(s,r=document)=>r.querySelector(s), $$=(s,r=document)=>[...r.querySelectorAll(s)];
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const pad=n=>String(n).padStart(2,'0');
const iso=d=>d.getFullYear()+'-'+pad(d.getMonth()+1)+'-'+pad(d.getDate());
const ser2iso=n=>{const d=new Date(Date.UTC(1899,11,30)+n*864e5);return d.toISOString().slice(0,10)};
const th=s=>{if(!s)return '/ /';const [y,m,d]=s.split('-');return d+'/'+m+'/'+(+y+543)};
const thS=s=>{if(!s)return '';const [,m,d]=s.split('-');return d+'/'+m};
const nowT=()=>{const d=new Date();return pad(d.getHours())+':'+pad(d.getMinutes())};
const mins=t=>{if(!t||!/^\d{1,2}:\d{2}$/.test(t))return null;const [h,m]=t.split(':').map(Number);return h*60+m};
const money=v=>v==null?'ยังไม่ตั้ง':Number(v).toLocaleString('th-TH',{minimumFractionDigits:2,maximumFractionDigits:2});
const num=v=>{if(v===''||v==null)return null;const n=parseFloat(String(v).replace(/[๐-๙]/g,c=>'๐๑๒๓๔๕๖๗๘๙'.indexOf(c)));return isNaN(n)?null:n};
const TODAY=iso(new Date());
const DEV=()=>innerWidth<768?'มือถือ':'คอม';

/* สิทธิ์: รหัสในโปรแกรมเดิม C S U X */
const RT={COCD:'C',SOCD:'S',UC:'U',CASH:'X'};
const RTN={C:'ข้าราชการ',S:'ประกันสังคม',U:'สปสช.',X:'เงินสด / อื่นๆ'};
const RTS={C:'ข.ร.ก.',S:'ป.ก.ส.',U:'สปสช.',X:'อื่นๆ'};
const ACC={O:'OPD',I:'IPD'};
/* ชื่อสีเขียว: สิทธิ์ข้าราชการที่อ่านบัตรแล้วในวันนั้น (ยังไม่อ่าน = ขาว) รายการเก่าจากไฟล์ Backup ถือว่าอ่านแล้ว */
const green=(right,hn,date,rec)=>right==='C'&&(rec?(rec.card??/^r\d/.test(rec.id))||!!S.card[hn+'|'+rec.date]:!!S.card[hn+'|'+(date||TODAY)]);
const rcOf=r=>({C:'var(--rC)',S:'var(--rS)',U:'var(--rU)',X:'var(--rX)'})[r];
/* อัตราเบิกที่ผู้ใช้ให้มา: ค่าฟอกต่อครั้ง และค่ายาต่อการฉีด 1 ครั้ง (X ยังไม่ตั้ง) */
const FEE={C:{fee:2000,drug:380},S:{fee:1500,drug:560},U:{fee:0,drug:180},X:{fee:null,drug:null}};
const DRUGS=['Hemax 4000 ui'];
/* สต็อกแยกเป็น 3 ส่วน: item.grp */
const GRP={free:'ยาฟรี',hosp:'ยาโรงพยาบาล',sup:'วัสดุและอุปกรณ์'};
/* ยาที่เลือกได้ในปุ่ม บวกยา = รายการสต็อกที่ตั้งเป็นยา EPO (kind esa) เก็บใน rec.drugs = {d:ชื่อ, it:รหัสรายการ, q} ตัดสต็อกจากรายการที่เลือก */
const epo=()=>S.stock.items.filter(i=>i.kind==='esa'&&!i.off);
const drugIt=d=>d.it||S.stock.items.find(i=>i.kind==='esa'&&i.nm===d.d)?.id||'esa';
const drug0=()=>{const L=epo(),i=L.find(x=>qOf(x)>0)||L[0];return i?{d:i.nm,it:i.id}:{d:DRUGS[0]}};
const drugOpts=d=>{const id=drugIt(d),L=epo(),c=S.stock.items.find(i=>i.id===id);if(c&&!L.includes(c))L.unshift(c);
  return L.length?L.map(i=>`<option value="${i.id}" ${i.id===id?'selected':''}>${esc(i.nm)}${L.length>1?' ('+GRP[i.grp]+')':''}</option>`).join(''):`<option value="">${esc(d.d)}</option>`};
const drugPick=s=>{const i=S.stock.items.find(x=>x.id===s.value);return i?{d:i.nm,it:i.id}:{d:s.selectedOptions[0]?.textContent||DRUGS[0]}};

/* รายชื่อบุคลากรตั้งต้น (ชื่อกลางๆ แต่ละหน่วยเพิ่มชื่อจริงเองจาก dropdown) */
const STAFF0=['พยาบาล A','พยาบาล B','พยาบาล C','ผู้ช่วยพยาบาล A','ผู้ช่วยพยาบาล B','เจ้าหน้าที่ระบบน้ำ A'];
/* ---------- state ---------- */
/* QR ของหน่วย: ลิงก์เว็บ + ?hcode=รหัส 5 หลัก (&name=ชื่อหน่วย) สแกนแล้วใส่ใน HCode และใช้ข้อมูลหน่วยของรหัสนั้น (แก้ได้ใน config)
   ข้อมูลอื่นไม่เปลี่ยน เมื่อต่อฐานข้อมูลจริง ให้แนบ S.hcode ไปกับทุกบันทึก ข้อมูลจึงเป็นของหน่วยนั้น */
const QRH=(()=>{const q=new URLSearchParams(location.search);const h=(q.get('hcode')||'').replace(/\D/g,'');
  const n=(q.get('name')||'').trim().slice(0,60);
  if(q.has('hcode')||q.has('name')){const u=new URL(location.href);u.searchParams.delete('hcode');u.searchParams.delete('name');history.replaceState(null,'',u.pathname+u.search+u.hash)}
  return /^\d{5}$/.test(h)?{h,n}:null})();
/* ข้อมูลแยกตามหน่วย: หน่วยละชุดใน localStorage "hd2:<HCode>" (hd2Unit = หน่วยที่ใช้งานล่าสุด)
   ยังไม่มี HCode ใช้ "hd2" ชั่วคราว ข้อมูลชุดเดิมก่อนแยกหน่วยย้ายไปเป็นของ HCode ที่ใช้อยู่ */
const unitKey=h=>h?'hd2:'+h:'hd2';
const PREV=(()=>{let o=null;try{o=JSON.parse(localStorage.getItem('hd2'))}catch(e){}
  const h=o&&/^\d{5}$/.test(o.hcode||'')?o.hcode:'';
  if(h&&!localStorage.getItem(unitKey(h))){if(o.base===undefined)o.base=true;o.shared=true;localStorage.setItem(unitKey(h),JSON.stringify(o));
    const mv=(a,b)=>{const v=localStorage.getItem(a);if(v!=null){localStorage.setItem(b,v);localStorage.removeItem(a)}};
    mv('hd2By','hd2By:'+h);
    localStorage.removeItem('hd2');if(!localStorage.getItem('hd2Unit'))localStorage.setItem('hd2Unit',h)}
  return localStorage.getItem('hd2Unit')||''})();
let KEY=unitKey(QRH?QRH.h:PREV);
let S;
/* เริ่มต้นว่าง: ไม่มีรายการฟอก รอบส่ง Hct สต็อก หรือบันทึกระบบน้ำ มีแค่ทะเบียนผู้ป่วยของหน่วย (data.js) และชื่อรายการสต็อก */
function seed(){
  return {v:2,base:false,hcode:'',nBeds:20,beds:Array(20).fill(null),recs:[],hct:{},pts:{},defSend:'Y',seq:1,
    pkgs:[],log:[],sks:'',water:{},card:{},staff:STAFF0.slice(),
    stock:{items:[
      {id:'esa',nm:'Hemax 4000 ui',unit:'เข็ม',min:20,lots:[]},
      {id:'dzA',nm:'ตัวกรอง A',unit:'ชิ้น',min:15,lots:[]},
      {id:'dzB',nm:'ตัวกรอง B',unit:'ชิ้น',min:15,lots:[]},
      {id:'flA',nm:'น้ำยา A',unit:'แกลลอน',min:40,lots:[]},
      {id:'bl',nm:'ชุดสายส่งเลือด',unit:'ชุด',min:30,lots:[]},
      {id:'nd',nm:'เข็มฟอกเลือด',unit:'คู่',min:30,lots:[]}
    ],log:[]}};
}
/* รายการวัสดุตามใบนับสต็อกของหน่วย [ชื่อ, หน่วย] เรียงตามอันดับในใบ (ใส่ให้ครั้งเดียวต่อหน่วย ยอดเริ่มที่ 0) */
const CNT0=[
  ["GWM A.V.Fistula Needle Sets No. 15 (50 เส้นต่อกล่อง)","กล่อง"],
  ["GWM A.V.Fistula Needle Sets No. 16 (50 เส้นต่อกล่อง)","กล่อง"],
  ["GWM A.V.Fistula Needle Sets No.17 (50 เส้นต่อกล่อง)","กล่อง"],
  ["GWM Bloodline 053 (24 เซ็ท / ลัง)","ชิ้น"],
  ["GWM Citric Acid 30%","ชิ้น"],
  ["GWM Citric Acid 50%","ชิ้น"],
  ["GWM Dialyzer Vital DIA 19 H (Re-Use)","ชิ้น"],
  ["GWM Dialyzer Vital DIA 21 H (Re-Use)","ชิ้น"],
  ["GWM NSS 1000 ml.","ชิ้น"],
  ["GWM Peroxy - D (น้ำยาอบตัวกรอง)","ถัง"],
  ["GWM Sodium Hypochlorite 5%","ถัง"],
  ["GWM น้ำยา A ขนาด 6 ลิตร K2 CA2.5","ถัง"],
  ["GWM น้ำยา A ขนาด 6 ลิตร K2 CA3.5","ถัง"],
  ["GWM น้ำยา A ขนาด 6 ลิตร K3 CA2.5","ถัง"],
  ["GWM น้ำยา A ขนาด 6 ลิตร K3 CA3.5","ถัง"],
  ["GWM น้ำยา B ขนาด 6 ลิตร","ถัง"],
  ["KSG Plast 1 นิ้วx 10 หลา กล่อง 12 ม้วน","กล่อง"],
  ["KSG พลาสเตอร์","ม้วน"],
  ["LeoPovidone (Tigerplast) ไทเกอร์พล๊าส โพวิโดน-ไอโอดีน","ขวด"],
  ["Nipro 20G x 1\" (100 ชิ้น)","กล่อง"],
  ["Nipro 18G x 1\" (100 ชิ้น)","กล่อง"],
  ["Nipro Needle 27G 1/2”","กล่อง"],
  ["Nipro syringe 10 ml","กล่อง"],
  ["Nipro syringe 20 ml","กล่อง"],
  ["Nipro syringe 3 ml","กล่อง"],
  ["Nipro syringe 5 ml","กล่อง"],
  ["Nipro Syringe 50 ML DISPOSE / Green Save","กล่อง"],
  ["Q - BAC 2A 300 ml. หัวปั๊ม [POSE]","ขวด"],
  ["Set แขน (MedHealth) AVF","ห่อ"],
  ["Set คอ (MedHealth) DLC","ห่อ"],
  ["SOFTIP สำลีก้าน L 100 ก้าน (Longmed)","ห่อ"],
  ["ผ้าก๊อซ 2x2 inch 100 pcs/ห่อ (Longmed)","ห่อ"],
  ["ผ้าก๊อซ 3x3 inch 100 pcs/ห่อ (Longmed)","ห่อ"],
  ["สำลีก้อน","ห่อ"],
  ["คลีนมาสก์ KLEAN MASK หน้ากาก เขียว**ขาย (Longmed)","กล่อง"],
  ["ถุงมือยาง ขนาด S","กล่อง"],
  ["ถุงมือยาง ขนาด M","กล่อง"],
  ["ถุงมือยาง ขนาด L","กล่อง"],
  ["ถุงมือศรีตรัง (S)สเตอไรท์ ม่วง/ icare","ชิ้น"],
  ["ทิชชู่ acco 320แผ่น ต่อแพ็ค","ห่อ"],
  ["Lion fix 10 นิว x 10 หลา","กล่อง"],
  ["ลองเมดหมวกคลุมผม CAP 100s เขียว GREEN (Longmed)","ห่อ"],
  ["แอลกอฮอล์ 70% ศิริบัญชา 450 มล","ขวด"],
  ["Heparin","ขวด"],
  ["เกลือ","ถุง"],
  ["แผ่นรองแขน","ห่อ"],
  ["Bactyl Blue","ห่อ"]];
/* รายการตั้งต้นเดิม 5 ชื่อที่ยังไม่เคยใช้เลย เอาออกเมื่อใส่รายการจริงแล้ว */
const GEN0={dzA:'ตัวกรอง A',dzB:'ตัวกรอง B',flA:'น้ำยา A',bl:'ชุดสายส่งเลือด',nd:'เข็มฟอกเลือด'};
const addCnt0=v=>{const k=v.stock;if(!k||!k.items||k.l47)return;k.l47=1;const log=k.log||[],used=i=>i.lots.length||(i.imgs||[]).length||log.some(l=>l.lines.some(x=>x.id===i.id))||[...(v.recs||[]),...(v.beds||[])].some(r=>r&&r.dzItem===i.id);
  k.items=k.items.filter(i=>GEN0[i.id]!==i.nm||used(i));
  CNT0.forEach(([nm,unit],j)=>{if(!k.items.some(i=>!i.off&&i.nm===nm))k.items.push({id:'c'+pad(j+1),nm,unit,min:0,lots:[],kind:/Dialyzer/.test(nm)?'dz':'',use:/Bloodline/.test(nm)&&!k.items.some(i=>i.id==='bl')?1:0})})};
/* รูปตั้งต้นของรายการสต็อก: ไฟล์ stock/<เลข>.jpg (ใหญ่) และ stock/<เลข>t.jpg (เล็ก) เลขแรก = อันดับในใบนับ ทุกเครื่องเห็นเหมือนกัน
   ใส่ให้ครั้งเดียวต่อรูป เฉพาะรายการที่ยังไม่มีรูป ลบหรือเปลี่ยนรูปแล้วไม่ใส่กลับ เพิ่มรูป: วางไฟล์แล้วเติมที่นี่ เช่น 12:['12','12-2'] */
const PIC0={20:['20']},PICV=2; /* เปลี่ยนไฟล์รูปเดิม ให้เพิ่มเลข PICV */
const addPic0=v=>{const k=v.stock;if(!k||!k.items)return;k.pic0=k.pic0||{};Object.entries(PIC0).forEach(([n,L])=>{if(k.pic0[n])return;const i=k.items.find(x=>!x.off&&x.nm===CNT0[n-1][0]);if(!i)return;k.pic0[n]=1;if(!i.imgs.length)i.imgs=L.map(x=>'stk:'+x)})};
/* ใช้ต่อการฟอก 1 ครั้ง: ชุดสายส่งเลือด เข็มฟอก ตัดทุกครั้ง, ตัวกรองตัดเมื่อ new dialyzer = Y ตามที่เลือก, น้ำยาให้แต่ละหน่วยตั้งเอง */
const USE0={bl:1,nd:1};
const fixStock=v=>{addCnt0(v);(v.stock?.items||[]).forEach(i=>{if(i.use===undefined)i.use=USE0[i.id]??0;if(i.kind===undefined)i.kind=i.id==='esa'?'esa':/^dz/.test(i.id)?'dz':'';
  if(!i.grp)i.grp=i.kind==='esa'?'hosp':'sup';if(!i.imgs)i.imgs=[]});
  /* ใบนับค้างรุ่นก่อนที่มีรายการใหม่จากไฟล์: ย้ายเข้ารายการหลักให้ ตัวเลขที่กรอกไว้ไม่หาย */
  const c=v.stock?.cnt;if(c){(c.n||[]).forEach(i=>{delete i.isNew;if(!v.stock.items.some(x=>x.id===i.id))v.stock.items.push(i)});delete c.n;c.b=c.b||{}}
  /* ใบนับรอตรวจรุ่นก่อน (มีผู้ตรวจ): กลับมาเป็นใบที่กำลังนับ ตัวเลขอยู่ครบ กดบันทึกผลนับได้เลย */
  const pd=v.stock?.pend;if(pd){if(!v.stock.cnt)v.stock.cnt={v:Object.fromEntries(pd.lines.map(x=>[x.id,String(x.c)])),b:Object.fromEntries(pd.lines.map(x=>[x.id,x.s])),d:pd.day||TODAY};delete v.stock.pend}
  addPic0(v)};
function load(){let old=null;try{old=JSON.parse(localStorage.getItem(KEY))}catch(e){}
  if(old&&old.v===2){fixStock(old);old.water=old.water||{};old.card=old.card||{};old.staff=old.staff||STAFF0.slice();if(old.base===undefined)old.base=true;return old}
  /* ข้อมูลรุ่นก่อน (v1) มีรายการฟอกตั้งต้น: เริ่มใหม่ว่าง เก็บไว้แค่ HCode และรายชื่อบุคลากร */
  const n=seed();fixStock(n);if(old){n.base=true;n.hcode=old.hcode||'';if(old.staff)n.staff=old.staff}return n}
function save(){localStorage.setItem(KEY,JSON.stringify(S))}
S=load();save();
/* ผู้ป่วยใหม่ที่เพิ่มเอง (ไม่อยู่ในทะเบียนจาก Backup) ต่อท้ายรายชื่อ ลำดับเดิมไม่ขยับ */
/* ทะเบียนจาก Backup (data.js) ใช้เฉพาะชุดข้อมูลเดิมที่มีมาก่อนแยกหน่วย (S.base) หน่วยใหม่เริ่มจากทะเบียนว่าง */
const P0=D.P.slice();
/* data.js ที่ตั้ง base:1 ใส่ทะเบียนให้ทุกหน่วย: ต่อท้ายคนที่เพิ่มเอง ลำดับเดิมจึงไม่ขยับ (ทำครั้งเดียวต่อหน่วย) */
const addNewP=()=>{if(D.base&&!S.base&&!S.reg){const L=S.newP=S.newP||[];P0.forEach(p=>{if(!L.some(q=>q[0]===p[0]))L.push(p)});S.reg=1}
  D.P.length=0;if(S.base)D.P.push(...P0);(S.newP||[]).forEach(p=>{if(!D.P.some(q=>q[0]===p[0]))D.P.push(p)})};addNewP();
/* เปิดโปรแกรมใหม่: หน้าหลักว่าง ยังไม่มีผู้ป่วย (แบบโปรแกรมเดิม) */
if(!sessionStorage.hd2open){sessionStorage.hd2open=1;S.cur=null;save()}

const pt=i=>{const p=D.P[i];const o=S.pts[p[0]]||{};return {...o,i,hn:p[0],name:o.name||p[1],right:o.right||RT[p[2]]||'X',status:o.status||p[3]}};
const lastSess=i=>{let m='';S.recs.forEach(r=>{if(r.pi===i&&r.date>m)m=r.date});return m};
const fee=r=>FEE[r]||FEE.X;
/* ข้อมูลหน่วย แพทย์ และอัตราเบิก เก็บแยกตาม HCode: S.units[hcode]={name,unit,docs,fee} สแกน QR ของหน่วยไหน ใช้ชุดของหน่วยนั้น */
const S0=()=>{const k=S.hcode||'-';S.units=S.units||{};return S.units[k]=S.units[k]||{name:S.hcodeName||'',unit:{},docs:[]}};
const FEE0=JSON.parse(JSON.stringify(FEE));
const applyFee=()=>Object.keys(FEE0).forEach(k=>Object.assign(FEE[k],FEE0[k],(S0().fee||{})[k]||{}));
/* ข้อมูลที่กรอกไว้ก่อนใส่รหัส ย้ายมาเป็นของหน่วย h ให้ครบ */
const ownBy=h=>{
  if(S.units&&S.units['-']){S.units[h]=S.units[h]||S.units['-'];delete S.units['-']}
  S.recs.forEach(r=>{if(!r.hcode)r.hcode=h});Object.values(S.water||{}).forEach(r=>{if(r&&!r.hcode)r.hcode=h});
  const by=localStorage.getItem('hd2By:');if(by!=null){localStorage.setItem('hd2By:'+h,by);localStorage.removeItem('hd2By:')}};
/* สลับไปใช้ข้อมูลของหน่วย h (ยังไม่เคยใช้ในเครื่องนี้ = เริ่มว่าง) */
const useUnit=(h,nm)=>{
  if(S.hcode!==h){save();
    /* "hd2" = ข้อมูลในเครื่องที่ยังไม่มีเจ้าของ: เป็นของ HCode แรกที่กรอกเอง (ไม่ใช่จาก QR) และใช้ฐานข้อมูลน้ำกลาง (shared) */
    if(!localStorage.getItem(unitKey(h))&&h!==(QRH&&QRH.h)&&localStorage.getItem('hd2')){KEY='hd2';S=load();localStorage.removeItem('hd2');S.shared=true;
      ownBy(h)}
    else{KEY=unitKey(h);S=load()}
    S.cur=null;KEY=unitKey(h);S.hcode=h;addNewP()}
  localStorage.setItem('hd2Unit',h);
  const u=S0();if(nm&&!u.name)u.name=nm;S.hcodeName=u.name||'';applyFee();save()};
if(S.unit||S.docs||S.fee){const u=S0();if(S.unit)u.unit=S.unit;if(S.docs)u.docs=S.docs;if(S.fee)u.fee=S.fee;delete S.unit;delete S.docs;delete S.fee}
delete S.hcodeQR;if(QRH)useUnit(QRH.h,QRH.n);else if(S.hcode)useUnit(S.hcode);else{S.shared=true;applyFee()}save(); /* ไม่มี HCode ก็ใช้งานได้ ใส่ทีหลังใน config */
function claimOf(x){
  const f=fee(x.right);let hd=x.claim?(f.fee??0):0,esa=0,lab=0;
  (x.drugs||[]).forEach(d=>esa+=(f.drug??0)*(num(d.q)||0));
  (x.labs||[]).forEach(l=>lab+=num(l.amt)||0);
  return {hd,esa,lab,total:hd+esa+lab,unset:f.fee==null};
}
const STN={draft:'ยังไม่ส่ง',ready:'รอส่ง',packed:'จัดเก็บแล้ว รอส่ง',wait:'ส่งแล้ว รอตอบ',fix:'ต้องแก้ไข',resend:'แก้แล้ว รอส่ง',pass:'ผ่าน'};
const stTag=s=>`<span class="st ${s}">${STN[s]||s}</span>`;
const rtTag=r=>`<span class="rt ${r}" title="${RTN[r]}">${r}</span>`;

/* ---------- กล่องกลางจอ ---------- */
function ask({title,body,buttons,cls='',topal=false,onOpen}){
  return new Promise(res=>{
    const ov=document.createElement('div');ov.className='ov'+(topal?' topal':'');
    ov.innerHTML=`<div class="dlg ${cls}" role="dialog" aria-modal="true"><div class="dh">${esc(title)}</div><div class="bd">${body}</div>
      <div class="ft">${(buttons||[{label:'ตกลง',cls:'pri',value:true}]).map((b,i)=>`<button type="button" class="btn ${b.cls||''}" data-i="${i}">${esc(b.label)}</button>`).join('')}</div></div>`;
    document.body.appendChild(ov);document.body.classList.add('lock');
    const done=v=>{ov.remove();if(!$('.ov'))document.body.classList.remove('lock');res(v)};
    ov.addEventListener('click',e=>{const b=e.target.closest('.ft .btn');if(!b)return;const bt=buttons[+b.dataset.i];
      if(bt.check&&!bt.check(ov))return;done(bt.value===undefined?true:(typeof bt.value==='function'?bt.value(ov):bt.value))});
    ov.addEventListener('keydown',e=>{if(e.key==='Escape'){const c=buttons.find(b=>b.cancel);if(c)done(c.value??null)}});
    onOpen&&onOpen(ov,done);
    setTimeout(()=>{const f=$('[autofocus]',ov)||$('.ft .btn.pri',ov)||$('.ft .btn',ov);f&&f.focus()},30);
  });
}
const info=(title,html)=>ask({title,body:html,buttons:[{label:'ตกลง',cls:'pri',value:true,cancel:true}]});
const confirmBox=(title,html,ok='ยืนยัน',danger=false)=>ask({title,body:html,buttons:[{label:'ยกเลิก',value:false,cancel:true},{label:ok,cls:danger?'red':'pri',value:true}]});
/* Enter = ไปช่องถัดไป (แบบโปรแกรมเดิม) */
/* ช่องวันที่แบบ พ.ศ.: ทุก input[type=date|month] ได้ช่องพิมพ์ วว/ดด/ปปปป (พ.ศ.) + ปุ่มปฏิทิน
   ค่าจริงยังอยู่ใน input เดิม (ISO) โค้ดส่วนอื่นอ่าน/ตั้ง .value ได้เหมือนเดิม */
const NV=Object.getOwnPropertyDescriptor(HTMLInputElement.prototype,'value');
const MTH=['มกราคม','กุมภาพันธ์','มีนาคม','เมษายน','พฤษภาคม','มิถุนายน','กรกฎาคม','สิงหาคม','กันยายน','ตุลาคม','พฤศจิกายน','ธันวาคม'];
function beDate(inp){
  if(inp.dataset.be)return;inp.dataset.be='1';const month=inp.getAttribute('type')==='month';
  /* เบราว์เซอร์ที่ไม่มีปฏิทินเลือกเดือน (เช่น Safari บนคอม) ให้พิมพ์ ดด/ปปปป เอง */
  const noPick=month?inp.type!=='month':inp.type!=='date';
  const w=document.createElement('span');w.className='bedate'+(month&&!noPick?' bemon':'');w.style.cssText=inp.style.cssText;inp.style.cssText='';
  const t=document.createElement('input');t.type='text';t.className=inp.className;t.autocomplete='off';
  t.setAttribute('aria-label',inp.getAttribute('aria-label')||(month?'เดือน':'วันที่'));
  if(month&&!noPick){t.readOnly=true;t.tabIndex=-1;t.placeholder='เลือกเดือน'}
  else{t.inputMode='numeric';t.placeholder=month?'ดด/ปปปป':'วว/ดด/ปปปป';t.maxLength=month?7:10}
  const b=document.createElement('span');b.className='bedbtn';b.setAttribute('aria-hidden','true');
  inp.before(w);w.append(t,b,inp);inp.classList.add('bednat');if(noPick)inp.hidden=true;
  inp.setAttribute('aria-label',month?'เลือกเดือนจากปฏิทิน':'เลือกวันที่จากปฏิทิน');if(!month)inp.tabIndex=-1;t.disabled=inp.disabled;
  const show=()=>{const v=NV.get.call(inp);t.classList.remove('bad');
    t.value=!v?'':month?(noPick?v.slice(5,7)+'/'+(+v.slice(0,4)+543):MTH[+v.slice(5,7)-1]+' '+(+v.slice(0,4)+543)):v.slice(8,10)+'/'+v.slice(5,7)+'/'+(+v.slice(0,4)+543)};
  Object.defineProperty(inp,'value',{configurable:true,get(){return NV.get.call(inp)},set(v){NV.set.call(inp,v);show()}});
  const commit=v=>{NV.set.call(inp,v);inp.dispatchEvent(new Event('input',{bubbles:true}));inp.dispatchEvent(new Event('change',{bubbles:true}))};
  /* ช่องปฏิทินจริงวางทับไอคอน (เดือน: ทับทั้งช่อง) แตะแล้วเบราว์เซอร์เปิดปฏิทินเอง ไม่ต้องพึ่ง showPicker */
  inp.addEventListener('click',()=>{if(typeof inp.showPicker==='function'&&!/iPhone|iPad|Android/.test(navigator.userAgent)){try{inp.showPicker()}catch(e){}}});
  inp.addEventListener('change',show);inp.addEventListener('input',show);inp.addEventListener('beshow',show);
  if(month&&!noPick){show();return}
  t.addEventListener('input',e=>{const del=(e.inputType||'').startsWith('delete');let d=t.value.replace(/\D/g,'').slice(0,month?6:8);
    if(month){if(!del&&d.length===1&&+d>1)d='0'+d;t.value=d.length>2||(d.length===2&&!del)?d.slice(0,2)+'/'+d.slice(2):d;
      if(d.length<6){t.classList.remove('bad');return}
      let y=+d.slice(2);if(y>2400)y-=543;const v=y+'-'+d.slice(0,2);const ok=+d.slice(0,2)>=1&&+d.slice(0,2)<=12;
      t.classList.toggle('bad',!ok);if(ok)commit(v);return}
    if(!del&&d.length===1&&+d>3)d='0'+d;if(!del&&d.length===3&&+d[2]>1)d=d.slice(0,2)+'0'+d[2];
    t.value=d.length>4?d.slice(0,2)+'/'+d.slice(2,4)+'/'+d.slice(4):d.length>2?d.slice(0,2)+'/'+d.slice(2):(d.length===2&&!del?d+'/':d);
    if(d.length===4&&!del)t.value+='/';
    if(d.length<8){t.classList.remove('bad');return}
    let y=+d.slice(4);if(y>2400)y-=543;const iso=y+'-'+d.slice(2,4)+'-'+d.slice(0,2);const dt=new Date(iso+'T00:00');
    const ok=!isNaN(dt)&&dt.getDate()===+d.slice(0,2)&&(!inp.max||iso<=inp.max)&&(!inp.min||iso>=inp.min);
    t.classList.toggle('bad',!ok);t.title=ok?'':inp.max&&iso>inp.max?'วันที่เกินกำหนด':'วันที่ไม่ถูกต้อง';if(ok)commit(iso)});
  t.addEventListener('blur',()=>{if(!t.value.trim()){if(NV.get.call(inp))commit('');t.classList.remove('bad')}else if(t.classList.contains('bad')||t.value.length<t.maxLength)show()});
  show();
}
/* iPhone/iPad: เปิดวงล้อวันที่แล้วเบราว์เซอร์ใส่ค่าวันนี้และส่ง change ทันที (และทุกครั้งที่หมุน)
   หน้าเลยเปลี่ยนไปก่อนเลือกเสร็จ ปฏิทินจึงปิดเอง: กักไว้ แสดงค่าในช่อง แล้วส่งต่อตอนกด เสร็จ (ช่องหลุดโฟกัส) */
const IOS=/iPhone|iPad|iPod/.test(navigator.userAgent)||(/Macintosh/.test(navigator.userAgent)&&navigator.maxTouchPoints>1);
if(IOS){
  const hold=e=>{const n=e.target;if(!e.isTrusted||!n.classList||!n.classList.contains('bednat'))return;
    e.stopImmediatePropagation();n._bePend=true;n.dispatchEvent(new CustomEvent('beshow'))};
  addEventListener('input',hold,true);addEventListener('change',hold,true);
  addEventListener('blur',e=>{const n=e.target;if(!n.classList||!n.classList.contains('bednat')||!n._bePend)return;n._bePend=false;
    n.dispatchEvent(new Event('input',{bubbles:true}));n.dispatchEvent(new Event('change',{bubbles:true}))},true);
}
new MutationObserver(ms=>ms.forEach(m=>m.addedNodes.forEach(n=>{if(n.nodeType!==1)return;
  if(n.matches('input[type=date],input[type=month]'))beDate(n);n.querySelectorAll('input[type=date],input[type=month]').forEach(beDate)}))).observe(document.body,{childList:true,subtree:true});
function enterNext(root){root.addEventListener('keydown',e=>{
  if(e.key!=='Enter'||e.target.tagName==='TEXTAREA'||e.target.tagName==='BUTTON')return;
  if(!e.target.matches('input,select'))return;e.preventDefault();
  const f=$$('input:not([type=hidden]):not([disabled]):not([readonly]):not(.bednat),select:not([disabled])',root).filter(x=>x.offsetParent);
  const i=f.indexOf(e.target);if(f[i+1])f[i+1].focus();else e.target.blur();
})}

/* ---------- รูป (รายการสต็อก · ผู้ป่วย) ----------
   ไฟล์รูปอยู่ใน IndexedDB "hd2img" ของเบราว์เซอร์ (localStorage เล็กเกินไป) ใน S เก็บแค่รหัสรูป: item.imgs=[รหัส] รูปแรก = รูปหลัก, S.pts[hn].img=รหัส
   ย่อก่อนเก็บ: f = รูปใหญ่ ไม่เกิน 1000px, t = รูปเล็ก 160px */
const IMG_MAX=6,imgMem={};
let imgDb=null;
const imgOpen=()=>imgDb||(imgDb=new Promise((ok,no)=>{const r=indexedDB.open('hd2img',1);r.onupgradeneeded=()=>r.result.createObjectStore('img');r.onsuccess=()=>ok(r.result);r.onerror=()=>{imgDb=null;no(r.error)}}));
const imgTx=async(mode,fn)=>{const db=await imgOpen();return new Promise((ok,no)=>{const t=db.transaction('img',mode),q=fn(t.objectStore('img'));t.oncomplete=()=>ok(q&&q.result);t.onerror=t.onabort=()=>no(t.error)})};
const imgStk=id=>/^stk:/.test(id);
const imgGet=async id=>imgStk(id)?{f:`stock/${id.slice(4)}.jpg?v=${PICV}`,t:`stock/${id.slice(4)}t.jpg?v=${PICV}`}:imgMem[id]||(imgMem[id]=await imgTx('readonly',o=>o.get(id)).catch(()=>null)||undefined);
const imgPut=async(id,v)=>{await imgTx('readwrite',o=>o.put(v,id));imgMem[id]=v};
const imgDel=async id=>{delete imgMem[id];await imgTx('readwrite',o=>o.delete(id)).catch(()=>{})};
const imgRefs=d=>[...(d.stock?.items||[]).flatMap(i=>i.imgs||[]),...Object.values(d.pts||{}).map(p=>p.img).filter(Boolean)].filter(id=>!imgStk(id));
/* ลบรูปที่ไม่มีหน่วยไหนในเครื่องนี้ใช้แล้ว (หลังกู้คืนข้อมูลทับของเดิม) */
async function imgClean(){const all=Object.keys(localStorage).filter(k=>/^hd2(:|$)/.test(k)).map(k=>localStorage.getItem(k)).join();
  const ks=await imgTx('readonly',o=>o.getAllKeys()).catch(()=>[]);for(const k of ks)if(!all.includes(k))await imgDel(k)}
function imgRead(file){return new Promise(res=>{const u=URL.createObjectURL(file),im=new Image();
  im.onerror=()=>{URL.revokeObjectURL(u);res(null)};
  im.onload=()=>{const w=im.naturalWidth,h=im.naturalHeight;if(!w||!h){res(null);return}
    const cv=(W,H,sx,sy,sw,sh)=>{const c=document.createElement('canvas');c.width=W;c.height=H;const x=c.getContext('2d');x.fillStyle='#fff';x.fillRect(0,0,W,H);x.drawImage(im,sx,sy,sw,sh,0,0,W,H);return c.toDataURL('image/jpeg',.82)};
    const k=Math.min(1,1000/Math.max(w,h)),q=Math.min(w,h);
    try{res({f:cv(Math.round(w*k),Math.round(h*k),0,0,w,h),t:cv(160,160,(w-q)/2,(h-q)/2,q,q)})}catch(e){res(null)}URL.revokeObjectURL(u)};
  im.src=u})}
/* ใส่รูปให้ทุก <img data-img="รหัส"> ใน root (data-full = รูปใหญ่) */
const imgFill=root=>$$('img[data-img]',root).forEach(async n=>{const v=await imgGet(n.dataset.img);if(v)n.src=n.dataset.full!=null?v.f:v.t;else n.classList.add('noimg')});
/* กล่องจัดการรูปในหน้าต่าง: รูปแรก = รูปหลัก เก็บจริงตอนเรียก save() เท่านั้น กดยกเลิกจึงไม่มีอะไรเปลี่ยน */
function imgBox(el,ids,max){
  const L=(ids||[]).map(id=>({id})),old=L.map(x=>x.id);let busy=false;
  const draw=(msg='')=>{el.innerHTML=`<div class="imgs ${max>1?'':'one'}">${L.map((x,i)=>`<div class="imt"><img ${x.v?`src="${max>1?x.v.t:x.v.f}"`:`data-img="${x.id}" ${max>1?'':'data-full'}`} alt="รูปที่ ${i+1}">${max>1?(i?`<button type="button" class="lnk" data-im="${i}">ตั้งเป็นรูปหลัก</button>`:'<b>รูปหลัก</b>'):''}<button type="button" class="lnk del" data-ix="${i}" aria-label="เอารูปที่ ${i+1} ออก">เอาออก</button></div>`).join('')}
      ${L.length<max?`<label class="ima"><input type="file" accept="image/*" ${max>1?'multiple':''}><span aria-hidden="true">+</span>${max>1?'เพิ่มรูป':'ใส่รูป'}</label>`:''}</div>
      ${max>1?`<div class="muted">${L.length} จาก ${max} รูป</div>`:''}${msg?`<div class="bad mt2">${msg}</div>`:''}`;
    imgFill(el);
    $$('[data-im]',el).forEach(b=>b.onclick=()=>{L.unshift(...L.splice(+b.dataset.im,1));draw()});
    $$('[data-ix]',el).forEach(b=>b.onclick=()=>{L.splice(+b.dataset.ix,1);draw()});
    const f=$('input[type=file]',el);if(f)f.onchange=async()=>{if(busy)return;busy=true;const fs=[...f.files];let bad=0;const over=Math.max(0,fs.length-(max-L.length));
      for(const x of fs.slice(0,max-L.length)){const v=await imgRead(x);if(v)L.push({id:'im'+Date.now().toString(36)+Math.random().toString(36).slice(2,8),v});else bad++}
      busy=false;draw([bad&&`เปิดไม่ได้ ${bad} รูป ใช้ไฟล์ JPG หรือ PNG`,over&&`ใส่ได้ไม่เกิน ${max} รูป ไม่ได้เพิ่มอีก ${over} รูป`].filter(Boolean).join(' · '))}};
  draw();
  /* เก็บรูปใหม่ก่อน แล้วคืนรหัส ผู้เรียกบันทึก S แล้วจึงเรียก done() เพื่อลบรูปที่เอาออก */
  return {save:async()=>{for(const x of L)if(x.v)await imgPut(x.id,x.v);return L.map(x=>x.id)},done:()=>old.filter(id=>!L.some(x=>x.id===id)).forEach(imgDel)}}
const imgFail=()=>info('บันทึกรูปไม่ได้','พื้นที่เก็บข้อมูลของเบราว์เซอร์ไม่พอ หรือเปิดแบบไม่ระบุตัวตนอยู่ ข้อมูลเดิมยังอยู่ครบ');
const noPic='<span class="nopic" aria-hidden="true"></span>';

/* ---------- หัวหน้าจอ ---------- */
function tick(){const d=new Date();$('#dNow').textContent=th(iso(d));$('#tNow').textContent=pad(d.getHours())+':'+pad(d.getMinutes())+':'+pad(d.getSeconds())}
setInterval(tick,1000);tick();
function head(){ let ub=$('#unitB');if(!ub){ub=document.createElement('span');ub.id='unitB';ub.className='unitb';$('.top .cfg').after(ub)}
  ub.hidden=!S.hcode;ub.innerHTML='HCode <b>'+esc(S.hcode||'')+'</b>'+(S.hcodeName?' · '+esc(S.hcodeName):'');
  $('#hcode').textContent=S.hcode||'-'; }
$('#cfgBtn').onclick=()=>go('set');

/* ---------- เส้นทาง ---------- */
let tabHD='cur', selDay=null, sumShowN=true;
function go(h){location.hash=h}
$('#prog').addEventListener('click',e=>{const b=e.target.closest('[data-go]');if(!b)return;if(b.dataset.go==='quit')return leaveSet().then(ok=>ok&&quit());leaveSet().then(ok=>ok&&go(b.dataset.go==='hd'?'hd/'+tabHD:b.dataset.go))});
/* เลิกงาน: สรุปงานค้างแล้วกลับหน้าหลัก */
async function quit(){
  const inBed=S.beds.filter(Boolean).length,toPack=S.recs.filter(r=>r.st==='ready'||r.st==='resend').length,out=S.pkgs.filter(p=>p.st==='out').length,fix=S.recs.filter(r=>r.st==='fix').length;
  const L=[[inBed,'คนไข้ยังอยู่ในตารางเตียง (ยังไม่จำหน่าย)'],[toPack,'รายการรอจัดเก็บ'],[out,'ชุดที่จัดเก็บแล้วแต่ยังไม่ส่ง'],[fix,'รายการต้องแก้ไข (สีเหลือง)']].filter(x=>x[0]);
  const ok=await ask({title:'เลิกงาน',body:L.length?`<div class="warn"><b>ยังมีงานค้าง</b><ul style="margin:6px 0 0;padding-left:20px">${L.map(([n,t])=>`<li>${t} <b class="num">${n}</b></li>`).join('')}</ul></div><p class="muted mt2">ข้อมูลบันทึกไว้แล้ว มาทำต่อได้</p>`:'<div class="ok">ไม่มีงานค้าง</div>',
    buttons:[{label:'กลับไปทำต่อ',value:false,cancel:true},{label:'เลิกงาน',cls:'red',value:true}]});
  if(ok){S.cur=null;save();if(location.hash==='#home')route();else go('home')}
}
$('#pickBtn').onclick=()=>pickPatient();
document.addEventListener('click',e=>{if(e.target.closest('[data-card]'))readCard()});
document.addEventListener('change',e=>{if(e.target.name==='nd'){const z=$('#dzItem');if(z)z.classList.toggle('hide',e.target.value!=='Y')}});
/* dropdown รายชื่อบุคลากร: เลือก "+ เพิ่มชื่อใหม่" แล้วพิมพ์ชื่อ เก็บไว้ใช้ครั้งต่อไป */
const staffSel=(id,v)=>{v=v||localStorage.getItem('hd2By:'+S.hcode)||'';const L=S.staff.includes(v)||!v?S.staff:[...S.staff,v];
  return `<select class="in" id="${id}" data-staff><option value="">— เลือกชื่อ —</option>${L.map(n=>`<option ${n===v?'selected':''}>${esc(n)}</option>`).join('')}<option value="__new">+ เพิ่มชื่อใหม่…</option></select>`};
/* แพทย์ / พยาบาลประจำตัวผู้ป่วย: แพทย์จาก config › แพทย์และยา, พยาบาลจากรายชื่อบุคลากร (ไม่ใส่ชื่อให้ล่วงหน้า) */
const whoSel=(id,kind,v='',auto='')=>{const B=kind==='doc'?(S0().docs||[]).filter(d=>d.on!==false).map(d=>d.n):S.staff;const L=!v||B.includes(v)?B:[...B,v];
  return `<select class="in" id="${id}" ${kind==='doc'?'data-docs':'data-staff'}><option value="">${auto?esc(auto)+' (จาก HD ล่าสุด)':'— เลือกชื่อ —'}</option>${L.map(n=>`<option ${n===v?'selected':''}>${esc(n)}</option>`).join('')}<option value="__new">+ เพิ่มชื่อใหม่…</option></select>`};
const pickBack=e=>e.dataset.p??([...e.options].find(o=>o.defaultSelected)?.value||'');
document.addEventListener('change',async e=>{const dl=e.target.closest('select[data-docs]');if(!dl)return;if(dl.value!=='__new'){dl.dataset.p=dl.value;return}
  const n=await ask({title:'เพิ่มชื่อแพทย์',body:'<label class="f">ชื่อ - สกุล<input class="in" id="nS" autofocus></label>',
    buttons:[{label:'ยกเลิก',value:null,cancel:true},{label:'เพิ่ม',cls:'pri',value:o=>$('#nS',o).value.trim(),check:o=>!!$('#nS',o).value.trim()}]});
  if(!n){dl.value=pickBack(dl);return}
  const D0=S0().docs=S0().docs||[],h=D0.find(d=>d.n===n);if(!h)D0.push({n,lic:'',on:true});else h.on=true;save();
  if(![...dl.options].some(o=>o.value===n)){const o=document.createElement('option');o.textContent=n;dl.insertBefore(o,dl.lastElementChild)}dl.value=dl.dataset.p=n;dl.dispatchEvent(new Event('input',{bubbles:true}))});
document.addEventListener('change',async e=>{const sl=e.target.closest('select[data-staff]');if(!sl)return;if(sl.value!=='__new'){sl.dataset.p=sl.value;return}
  const n=await ask({title:'เพิ่มชื่อบุคลากร',body:'<label class="f">ชื่อ - สกุล<input class="in" id="nS" autofocus></label>',
    buttons:[{label:'ยกเลิก',value:null,cancel:true},{label:'เพิ่ม',cls:'pri',value:o=>$('#nS',o).value.trim(),check:o=>!!$('#nS',o).value.trim()}]});
  if(n){if(!S.staff.includes(n)){S.staff.push(n);save()}sl.insertAdjacentHTML('beforeend','');const o=document.createElement('option');o.textContent=n;sl.insertBefore(o,sl.lastElementChild);sl.value=sl.dataset.p=n;sl.dispatchEvent(new Event('input',{bubbles:true}))}
  else sl.value=pickBack(sl)});
/* บันทึกการใช้บริการผ่านบัตรฯ (F10 หรือปุ่ม อ่านบัตร) ตามโปรแกรมเดิม
   F10 ครั้งที่ 1 = เข้า/เริ่ม · ครั้งที่ 2 = ออก/เสร็จ แล้วติดต่อเครื่อง EDC ต่อทันที ได้ Approve Code ชื่อเป็นสีเขียว
   ไม่มียอดเบิก (เลือกไม่เบิก และไม่มียา) = ไม่ติดต่อเครื่อง · สิทธิ์อื่น = แจ้งว่าไม่ใช่ข้าราชการ ไม่มี Approve Code
   เก็บที่ S.svc['HN|วันที่'] = {cid,in,out,amt,appr,edc}
   ต่อเครื่องอ่านบัตรจริง: window.HD_CARD_READER = async () => ({cid:'เลขบัตร 13 หลัก', name, ...}) หา HN จากเลขบัตรในทะเบียน
   ต่อเครื่อง EDC จริง: window.HD_EDC = async ({hcode,hn,cid,name,date,in,out,hd,epo,total}) => ({appr:'เลขที่เครื่องปริ้น'}) ไม่สำเร็จให้ throw
   ยังไม่ได้ต่อ EDC: ไม่ใส่เลขให้ บอกว่ายังไม่ได้ต่อ */
const svcOf=(hn,d)=>(S.svc=S.svc||{})[hn+'|'+d]||null;
/* ยอดตอนนี้ (c = claimOf) ต่างจากยอดที่ทำ F10 ไว้หรือไม่ ไม่ต่างคืน null */
const svcDiff=(hn,d,c)=>{const s=svcOf(hn,d),a=s?.edc&&s.amt;return a&&(a.hd!==c.hd||a.epo!==c.esa||(a.lab||0)!==c.lab)?{from:a,to:c,appr:s.appr||''}:null};
const svcDiffT=x=>(x.from.hd!==x.to.hd&&(!x.from.hd||!x.to.hd)?`ค่า HD <b>${x.from.hd?'เบิก':'ไม่เบิก'}</b> → <b>${x.to.hd?'เบิก':'ไม่เบิก'}</b><br>`:'')+`ยอดรวม <b class="num">${money(x.from.total)}</b> → <b class="num">${money(x.to.total)}</b> บาท`;
const svcDiffH=x=>x.appr?`<b>ยอดไม่ตรงกับที่ได้ Approve Code แล้ว</b><br>${svcDiffT(x)}<br>เลข <b class="num">${esc(x.appr)}</b> ยังเป็นของยอดเดิม`:`<b>แก้ไขยอดเบิกแล้ว</b><br>${svcDiffT(x)}<br>กด ${F10T()} อีกครั้งเพื่อใช้ยอดใหม่`;
const svcSrc=i=>{const u=S.beds.findIndex(b=>b&&b.pi===i);if(u>=0)return S.beds[u];return S.recs.filter(r=>r.pi===i&&r.date===TODAY).at(-1)||null};
const hms=(t,s)=>{const d=new Date(t);return pad(d.getHours())+':'+pad(d.getMinutes())+(s?':'+pad(d.getSeconds()):'')};
const F10T=()=>innerWidth<768?'<b>อ่านบัตร</b>':'<b>F10</b>';
const edcPic='<svg viewBox="0 0 48 72" width="44" height="66" aria-hidden="true"><rect x="7" y="2" width="34" height="58" rx="6" fill="#3E4854"/><rect x="12" y="8" width="24" height="14" rx="2" fill="#DCE8F3"/><g fill="#AEB9C5"><rect x="12" y="27" width="6" height="5" rx="1"/><rect x="21" y="27" width="6" height="5" rx="1"/><rect x="30" y="27" width="6" height="5" rx="1"/><rect x="12" y="35" width="6" height="5" rx="1"/><rect x="21" y="35" width="6" height="5" rx="1"/><rect x="30" y="35" width="6" height="5" rx="1"/></g><rect x="12" y="44" width="6" height="6" rx="1" fill="#C5483A"/><rect x="21" y="44" width="6" height="6" rx="1" fill="#E0B23C"/><rect x="30" y="44" width="6" height="6" rx="1" fill="#3E9A62"/><rect x="13" y="57" width="22" height="13" rx="1.500" fill="#F4F6F8" stroke="#AEB9C5"/></svg>';
let svcUI=null;const edcBusy=new Set();
async function readCard(){
  if(svcUI)return svcUI.next();if($('.ov'))return;
  const form=$('#topArea .form')&&fOpen;let i=form?S.cur:(S.cur!=null&&D.P[S.cur]&&svcSrc(S.cur)?S.cur:null),cid='';
  if(typeof window.HD_CARD_READER==='function'&&!(i!=null&&svcOf(pt(i).hn,svcSrc(i)?.date||TODAY)?.in)){
    const r=await ask({title:'อ่านบัตร',body:'<div class="cardw"><div class="spin"></div>กำลังอ่านบัตร…</div>',buttons:[],onOpen:(ov,done)=>{window.HD_CARD_READER().then(v=>done({v}),err=>done({err}))}});
    if(r.err||!r.v?.cid)return info('อ่านบัตรไม่สำเร็จ','ตรวจว่าเสียบบัตรถูกด้าน และเครื่องอ่านบัตรเชื่อมต่ออยู่ แล้วกดอีกครั้ง');
    cid=String(r.v.cid).replace(/\D/g,'');const k=byCid(cid);
    if(k<0)return info('ไม่พบในทะเบียน',`ไม่พบเลขบัตร ${esc(cid)} ในทะเบียนผู้ป่วย<br>ใส่เลขประจำตัวประชาชนในข้อมูลผู้ป่วยที่หน้าทะเบียนก่อน`);
    if(form&&k!==i)return info('บัตรไม่ตรงกับผู้ป่วย',`บัตรนี้เป็นของ <b>${esc(pt(k).name)}</b><br>แต่ฟอร์มที่เปิดอยู่คือ <b>${esc(pt(i).name)}</b>`);
    i=k;
  }
  const pick=async()=>{const L=S.beds.map((b,u)=>b&&{b,u,p:pt(b.pi)}).filter(Boolean);
    if(!L.length){await info('ยังไม่มีผู้ป่วยให้บันทึก','รับผู้ป่วยเข้าเตียงก่อน แล้วกด '+F10T());return null}
    const v=await ask({title:'เลือกผู้ป่วยที่ถือบัตร',body:`<label class="f">ผู้ป่วย<select class="in" id="cP">${L.map(({b,u,p})=>`<option value="${b.pi}">เตียง ${pad(u+1)} · ${p.hn} ${esc(p.name)} (${b.right||p.right})</option>`).join('')}</select></label>`,
      buttons:[{label:'ยกเลิก',value:null,cancel:true},{label:'เลือก',cls:'pri',value:o=>+$('#cP',o).value}]});
    if(v!=null){S.cur=v;save()}return v};
  if(i==null&&(i=await pick())==null)return;
  const src=svcSrc(i),p=pt(i);
  if(!src)return info('ยังไม่ได้รับเข้าเตียง',`<b>${esc(p.name)}</b> ยังไม่มีรายการฟอกวันนี้<br>รับเข้าเตียงก่อน แล้วกด ${F10T()}`);
  const rt=(form&&$('#topArea').dataset.right)||src.right||p.right;
  if(rt!=='C'){const other=!form&&!cid&&S.beds.filter(Boolean).length>1;
    const a=await ask({title:'สิทธิ์อื่น ไม่ใช่ข้าราชการ',body:`<b>${esc(p.name)}</b><div class="mt2">ใช้สิทธิ์ ${rtTag(rt)} ${RTN[rt]||''}</div><p class="mt2" style="margin-bottom:0">ไม่ต้องบันทึกผ่านบัตร ไม่ติดต่อเครื่อง EDC และไม่มี Approve Code</p>`,
      buttons:[...(other?[{label:'เลือกผู้ป่วยคนอื่น',value:'pick'}]:[]),{label:'ตกลง',cls:'pri',value:null,cancel:true}]});
    if(a!=='pick'||(await pick())==null)return;return readCard()}
  await svcDialog(i,src,cid,form);svcPaint(i,!!form);
}
function svcPaint(i,form){
  const p=pt(i);
  if(!form){if(!setDirty)route();return}
  $('#topArea [name=claim]:checked')?.onchange?.();
  const src=svcSrc(i);if($('#fNameBox')&&S.cur===i)$('#fNameBox').classList.toggle('gov',green($('#topArea').dataset.right||p.right,p.hn,src?.date));
  $$('.beds tbody tr').forEach(tr=>{const b=S.beds[+tr.dataset.u];if(b&&b.pi===i)$('td.nm',tr).classList.toggle('gov',green(b.right||p.right,p.hn,b.date))})}
function svcDialog(i,src,cid,form){
  const p=pt(i),date=src.date,key=p.hn+'|'+date;S.svc=S.svc||{};let view='',err='',lock=false,chg=null;
  const v=()=>S.svc[key]||{},put=o=>{S.svc[key]={...v(),...o};save()};if(cid)put({cid});
  const amt=live=>{if(!live&&v().appr&&v().amt)return v().amt;const f=form&&$('#topArea .form')?{...src,...readForm($('#topArea'))}:{...src,right:src.right||p.right},c=claimOf(f);
    return {hd:c.hd,epo:c.esa,lab:c.lab,total:c.total,claim:!!f.claim,drugs:(f.drugs||[]).filter(d=>num(d.q)>0).map(d=>({d:d.d,q:num(d.q)}))}};
  /* ขั้นตอนเมื่อเปิดด้วย F10 */
  const diff=()=>{const a=amt(true);return svcDiff(p.hn,date,{hd:a.hd,esa:a.epo,lab:a.lab,total:a.total})};
  const start=()=>{const s=v();return !s.in?'in':!s.out?'out':!s.edc||(!s.appr&&diff())?'edc':s.edc==='zero'?'zero':'done'};
  const bill=()=>{const a=amt();return `<div class="svb"><span>HD</span><b class="num">${money(a.hd)}</b><i>บ.${a.claim===false?' <small>เลือกไม่เบิก</small>':''}</i><span>EPO</span><b class="num">${money(a.epo)}</b><i>บ.</i>${(a.drugs||[]).map(d=>`<em>${esc(d.d)} × ${d.q}</em>`).join('')}${a.lab?`<span>LABS</span><b class="num">${money(a.lab)}</b><i>บ.</i>`:''}<span>รวม</span><b class="num tt">${money(a.total)}</b><i>บ.</i></div>`};
  const x=k=>`<button type="button" class="svx" data-x="${k}" aria-label="ลบเวลา${k==='in'?'เข้า':'ออก'}" title="ลบเวลา${k==='in'?'เข้า':'ออก'}">✕</button>`;
  return ask({title:'บันทึกการใช้บริการผ่านบัตรฯ',cls:'svcd',body:'<div id="svB"></div>',buttons:[{label:'ปิด/ไม่บันทึก',value:null,cancel:true}],
    onOpen:ov=>{const B=$('#svB',ov);
      const draw=()=>{if(!ov.isConnected)return;const s=v(),busy=edcBusy.has(key),dt=`<span class="num">${th(date)}</span>`;
        B.innerHTML=`<div class="svh"><label class="f">เลขบัตรฯ<input class="in num" readonly tabindex="-1" value="${esc(s.cid||p.cid||'')}" placeholder="ไม่มีในทะเบียน"></label><label class="f">ชื่อ<input class="in" readonly tabindex="-1" value="${esc(p.name)}"></label></div>
          <div class="svt">${view==='in'?`<button type="button" class="btn svgo" data-go="in">เข้า/เริ่ม</button><span class="svf">${dt}<b class="num" id="svN">00:00</b></span>`
            :view==='in2'?`<span class="svp">${dt}<b class="num">${hms(s.in)}</b>${x('in')}</span>`
            :view==='out'?`<button type="button" class="btn svgo" data-go="out">ออก/เสร็จ</button><span class="svp">${dt}<b class="num">${hms(s.in)}</b>${x('in')}</span><span class="svp">-<span class="svf"><b class="num" id="svN">00:00</b></span></span>`
            :`<span class="svl">รับบริการ</span><span class="svp">${dt}<b class="num">${hms(s.in)}</b></span><span class="svp">-<b class="num">${hms(s.out)}</b>${busy?'':x('out')}</span>`}</div>
          ${view.startsWith('in')?'':bill()}
          ${chg?`<div class="${chg.appr?'bad':'warn'} svch" role="status">${chg.appr?svcDiffH(chg):`<b>แก้ไขยอดเบิกแล้ว</b><br>${svcDiffT(chg)}`}</div>`:''}
          ${['edc','done','zero'].includes(view)?`<div class="sve">${edcPic}<div aria-live="polite">${s.appr?`<span>Approve Code</span><b class="num svc1">${esc(s.appr)}</b>`:busy?'<span>กำลังติดต่อเครื่อง EDC</span><b class="svc1 wt"></b><small>ดูที่เครื่อง EDC เลือก ใช้สิทธิจ่ายตรง สิทธิตนเองและครอบครัว แล้วสอดบัตรประชาชน</small>':view==='zero'?'<span>ไม่มียอดเบิก</span><small>ทำครบแล้ว ชื่อเป็นสีเขียว ไม่ต้องติดต่อเครื่อง EDC และไม่มี Approve Code ถ้าจะเบิก ให้เลือก <b>เบิก</b> ในฟอร์มก่อน แล้วกด '+F10T()+' อีกครั้ง</small>':err?`<span>เครื่อง EDC ไม่สำเร็จ</span><small class="badt">${esc(err)} กด ${F10T()} เพื่อติดต่ออีกครั้ง</small>`:'<span>Approve Code</span><small><b>ยังไม่ได้ต่อเครื่อง EDC</b> เลขจะขึ้นตรงนี้เมื่อเชื่อมต่อแล้ว</small>'}</div></div>`:''}
          ${view==='in2'?`<p class="muted svn">บันทึกเวลาเข้าแล้ว ฟอกเสร็จแล้วกด ${F10T()} อีกครั้ง</p>`:''}`;
        const g=$('.svgo',B);if(g){g.focus();g.onclick=()=>{if(lock)return;lock=true;const t=new Date(),k=g.dataset.go;put({[k]:t.toISOString()});if(k==='out'){lock=false;return edc()}$('#svN',B).textContent=hms(t,1);g.classList.add('on');setTimeout(()=>{lock=false;view='in2';draw()},900)}}
        else $('.ft .btn',ov).focus();
        $$('.svx',B).forEach(b=>b.onclick=async()=>{const k=b.dataset.x,s=v();
          if(!await confirmBox('ลบเวลา'+(k==='in'?'เข้า':'ออก'),`ลบเวลา <b class="num">${hms(s[k])}</b> ของ <b>${esc(p.name)}</b>?${s.appr?`<div class="bad mt2">Approve Code <b class="num">${esc(s.appr)}</b> จะหายจากระบบนี้ด้วย แต่ไม่ได้ยกเลิกรายการที่เครื่อง EDC</div>`:''}`,'ลบ',true))return draw();
          const n={...v()};delete n[k];if(k==='out'){['appr','edc','amt'].forEach(q=>delete n[q]);delete S.card[key];S.recs.forEach(r=>{if(r.pi===i&&r.date===date){delete r.appr;r.card=false}})}
          S.svc[key]=n;save();err='';chg=null;view=k;draw()})};
      const edc=async()=>{if(edcBusy.has(key))return;const a=amt();chg=diff()||chg;err='';
        const mark=o=>{put(o);S.card[key]={at:new Date().toISOString(),cid:v().cid||p.cid||'',from:DEV()};S.recs.forEach(r=>{if(r.pi===i&&r.date===date){r.card=true;if(o.appr)r.appr=o.appr}});save()};
        if(!(a.total>0)){mark({amt:a,edc:'zero'});view='zero';return draw()}
        edcBusy.add(key);view='edc';draw();const s=v();
        const ok=appr=>mark({amt:a,edc:appr?'ok':'none',...(appr?{appr}:{})});
        try{if(typeof window.HD_EDC==='function'){const r=await window.HD_EDC({hcode:S.hcode,hn:p.hn,cid:s.cid||p.cid||'',name:p.name,date,in:s.in,out:s.out,hd:a.hd,epo:a.epo,total:a.total});const n=String(r?.appr||'').trim();if(!n)throw Error('ไม่ได้รับ Approve Code');ok(n)}
          else{await new Promise(r=>setTimeout(r,1500));ok('')}}
        catch(e){err=e?.message||'ติดต่อเครื่องไม่ได้'}
        edcBusy.delete(key);if(!err)view='done';draw();if(!ov.isConnected)svcPaint(i,!!$('#topArea .form'))};
      svcUI={next(){if(lock||$$('.ov').at(-1)!==ov)return;if(view==='in2'){view='out';draw()}else if((view==='edc'&&err)||(view==='done'&&!v().appr&&typeof window.HD_EDC==='function'))edc()}};
      view=start();if(v().appr)chg=diff();if(view==='edc'){if(edcBusy.has(key))draw();else edc()}else if(view==='done'&&!v().appr&&typeof window.HD_EDC==='function')edc();else draw()}}).finally(()=>{svcUI=null})}
addEventListener('keydown',e=>{if(e.key!=='F10'||e.ctrlKey||e.altKey||e.metaKey||e.shiftKey||!/^#(hd|reg)/.test(location.hash))return;e.preventDefault();if(!e.repeat)readCard()});
/* ปุ่มย้อนกลับของเบราว์เซอร์ห้ามไว้ไม่ได้: ค่าที่กรอกค้างถูกเก็บไว้แล้ว แจ้งให้รู้ */
addEventListener('hashchange',()=>{const w=!$('.ov')&&fDirty()?fOpen.who:'';route();
  if(w)info('ยังไม่ได้บันทึก',`ข้อมูลของ <b>${w}</b> ยังไม่ได้กดบันทึก<br>เก็บค้างไว้ให้แล้ว กลับมาเปิดกรอกต่อได้ในเครื่องนี้`)});
/* แถบเตือน: วันนี้ยังไม่ได้ตรวจระบบน้ำ (ต้องตรวจทุกวัน) ขึ้นทุกหน้ายกเว้นหน้าระบบน้ำ */
let wGoToday=false;
function waterAlert(p){let wa=$('#wAlert');const need=p!=='water'&&!S.water[TODAY];
  if(!need){wa&&wa.remove();return}
  if(!wa){wa=document.createElement('div');wa.id='wAlert';wa.setAttribute('role','status');$('#main').before(wa)}
  wa.innerHTML='<span><b>วันนี้ยังไม่ได้ตรวจระบบน้ำ</b> ต้องตรวจทุกวัน</span>'+(p==='home'?'':'<button class="btn sm" type="button">ไปตรวจระบบน้ำ</button>');
  if(p==='home')return;
  $('button',wa).onclick=()=>{wGoToday=true;go('water')}}
function route(){
  let h=location.hash.slice(1);
  if(!h)h=innerWidth<768?'stock':'home';
  const [p,t]=h.split('/');
  $$('#prog [data-go]').forEach(b=>b.classList.toggle('on',b.dataset.go===p));
  $('#cfgBtn').classList.toggle('on',p==='set');setDirty=false;
  $('#pickBtn').classList.toggle('hide',p!=='hd');
  $('#cardBtn').classList.toggle('hide',!['hd','reg'].includes(p));
  head();
  if(p!=='hd')$('#main').classList.remove('fit');
  if(p==='home'){$('#pageTtl').textContent='หน่วยไตเทียม';renderHome()}
  else if(p==='reg'){$('#pageTtl').textContent='ทะเบียนผู้ป่วย';if(PT_EDIT&&t==='p'&&regPt!=null&&D.P[regPt])renderPt();else renderReg()}
  else if(p==='set'){$('#pageTtl').textContent='ตั้งค่า';renderSet(t)}
  else if(p==='stock'){$('#pageTtl').textContent='สต็อก';stkTab=['move','count','mon','loss','top','graph','items'].includes(t)?t:'list';renderStock()}
  else if(p==='water'){$('#pageTtl').textContent='ระบบน้ำ';wDay=wGoToday?TODAY:null;wGoToday=false;renderWater()}
  else{$('#pageTtl').textContent='หน่วยไตเทียม';tabHD=['cur','sum','xfer'].includes(t)?t:'cur';renderHD()}
  waterAlert(p);stkBadge();
  toTop();
}

/* ================= บันทึก HD ================= */
function renderHD(){
  $('#main').classList.toggle('fit',tabHD==='cur');
  const T=[['cur','การรักษา HD ปัจจุบัน'],['sum','บันทึกรวม'],['xfer','การรับส่งข้อมูล']];
  $('#main').innerHTML=`<div class="tabs" role="tablist">${T.map(([k,l,dis])=>`<button type="button" role="tab" data-t="${k}" class="${k===tabHD?'on':''}" ${dis?'disabled title="ยังไม่เปิดใช้"':''}>${l}</button>`).join('')}</div><div class="sheet" id="sheet"></div>`;
  $$('.tabs [data-t]').forEach(b=>b.onclick=()=>go('hd/'+b.dataset.t));
  ({cur:renderBeds,sum:renderSum,xfer:renderXfer})[tabHD]();
}

/* ----- ตารางเตียง ----- */
function renderBeds(){
  const firstEmpty=S.beds.findIndex(x=>!x);const rows=[];for(let u=0;u<S.nBeds;u++){
    const b=S.beds[u];const p=b?pt(b.pi):null;const rr=b?(b.right||p.right):'';const c=b?claimOf({...b,right:rr}):null;
    rows.push(`<tr data-u="${u}" class="${b?(b.pi===S.cur?'cur':''):'emp'}"><td class="go"><button type="button" title="เปิดฟอร์มเตียง ${pad(u+1)}" aria-label="เปิดฟอร์มเตียง ${pad(u+1)}">&gt;</button></td>
      <td class="u">${pad(u+1)}</td><td class="num">${b?p.hn:''}</td><td class="nm ${b&&green(rr,p.hn,b.date)?'gov':''}">${b?`<div class="ptn">${ppic(p)}<span>${esc(p.name)}${drTag(b,u)}</span></div>`:(u===firstEmpty?'<span class="empty">&gt; - - ว่าง - - &lt;</span>':'')}</td>
      <td class="t num">${b?.tS||(b?': :':'')}</td>
      <td class="gA n num">${b?.wPre??''}</td><td class="gA n num">${b?.sPre||''}</td><td class="gA n num">${b?.dPre||''}</td><td class="gA c">${b?.bed||''}</td>
      <td class="t num">${b?.tE||(b?': :':'')}</td>
      <td class="gD n num">${b?.wPost??''}</td><td class="gD n num">${b?.sPost||''}</td><td class="gD n num">${b?.dPost||''}</td><td class="gD"></td><td class="gD"></td>
      <td class="gH c">${b?.dzt||''}</td><td class="gH c">${b?.nd||''}</td><td class="gH n num">${b?.bfr||''}</td><td class="gH n num">${b?.uf||''}</td><td class="gH"></td><td class="gH"></td><td class="gH c num">${b&&b.drugs?.length?b.drugs.reduce((a,d)=>a+(num(d.q)||0),0):''}</td>
      <td>${b?esc(b.nurse||whoOf(p).nr):''}</td><td>${b?esc(b.doc||whoOf(p).dr):''}</td><td class="c">${b?rtTag(rr):''}</td></tr>`)}
  const inBeds=S.beds.filter(Boolean).length, done=S.recs.filter(r=>r.date===TODAY).length;
  $('#sheet').innerHTML=`<div id="topArea" class="toparea"></div>
  <div class="tw"><table class="g beds"><thead><tr><th></th><th class="c">U</th><th>hn</th><th>ชื่อ</th><th class="c">เริ่ม</th>
    <th class="gA">wt b</th><th class="gA" colspan="2">bp s/d</th><th class="gA">bed</th><th class="c">ถึง</th>
    <th class="gD">wt e</th><th class="gD" colspan="2">bp s/d</th><th class="gD">en</th><th class="gD">cmb</th>
    <th class="gH">fx</th><th class="gH">nd</th><th class="gH">bfr</th><th class="gH">uf</th><th class="gH">vt</th><th class="gH">vc</th><th class="gH">erp</th>
    <th>พยาบาล</th><th>แพทย์</th><th class="c">สิทธิ์</th></tr></thead><tbody>${rows.join('')}</tbody></table></div>
  <div class="bedfoot">
    <div><div class="muted">ใช้รหัสนี้ กับรายการใหม่</div><div class="rad"><label class="sY"><input type="radio" name="defS" value="Y" ${S.defSend==='Y'?'checked':''}>ส่งได้</label><label class="sN"><input type="radio" name="defS" value="N" ${S.defSend==='N'?'checked':''}>ยังไม่ส่ง</label></div></div>
    <div class="sumbox"><span>ผู้ป่วย ที่รับไว้<b class="num">${inBeds}</b> ราย</span><span>จำหน่ายแล้ววันนี้<b class="num">${done}</b> ราย</span><span>รวมบริการ<b class="num">${S.recs.length}</b> ราย</span></div>
  </div>
`;
  fitRows();imgFill($('#sheet'));
  $$('#sheet tbody tr').forEach(tr=>tr.onclick=()=>{const u=+tr.dataset.u;S.beds[u]?openForm({bed:u}):pickPatient(u)});
  $$('[name=defS]').forEach(r=>r.onchange=()=>{S.defSend=r.value;save()});
  if(pendPick){const t=pendPick;pendPick=null;pickPatient(t.toBed)}
}

/* ให้แถวเตียงยืดเต็มพื้นที่ที่เหลือของจอ (ไม่เตี้ยกว่า 26px ถ้าไม่พอจะเลื่อนในตาราง) */
/* มือถือเลื่อนทั้งหน้า คอมเลื่อนใน #main */
function toTop(){$('#main').scrollTop=0;window.scrollTo(0,0)}
function fitRows(){
  const tw=$('#main.fit .tw');if(!tw)return;
  if(innerWidth<768){tw.style.setProperty('--rowH','38px');return}
  const th=$('thead',tw).offsetHeight,n=S.nBeds;
  const h=Math.max(26,Math.min(40,Math.floor((tw.clientHeight-th-2)/n)));
  tw.style.setProperty('--rowH',h+'px');
}
addEventListener('resize',()=>requestAnimationFrame(fitRows));

/* ----- เลือกผู้ป่วย: ตารางรายชื่อแทรกขึ้นด้านบน เลือกแล้วยุบหาย (โปรแกรมเดิม) ----- */
let pendPick=null;
function pickPatient(toBed){
  if(location.hash!=='#hd/cur'){pendPick={toBed};go('hd/cur');return}
  const busy=new Set(S.beds.filter(Boolean).map(b=>b.pi));
  const doneToday=new Set(S.recs.filter(r=>r.date===TODAY).map(r=>r.pi));
  let sel=null;const box=$('#topArea');
  box.innerHTML=`<div class="fpanel pick">
    <div class="pkf">
      <label class="f" style="width:140px">สถานี<select class="in" id="pSt"><option>ทั้งหมด</option></select></label>
      <label class="f" style="width:170px">ประเภทสิทธิ์<select class="in" id="prt"><option value="">ทุกสิทธิ์</option>${Object.keys(RTN).map(k=>`<option value="${k}">${k} ${RTN[k]}</option>`).join('')}</select></label>
      <div class="pkg"><span class="muted">ผู้ป่วย</span><div class="rad"><label><input type="checkbox" id="pg1" checked>ของหน่วย</label><label><input type="checkbox" checked>รับส่งต่อ</label><label><input type="checkbox" checked>ส่งต่อประจำ</label><label><input type="checkbox" checked>ส่งต่อชั่วคราว</label></div></div>
      <div class="pkg"><span class="muted">ฟอกล่าสุด</span><div class="rad"><label><input type="radio" name="pls" value="" checked>ทั้งหมด</label><label><input type="radio" name="pls" value="12">&gt;1 ปี</label><label><input type="radio" name="pls" value="6">&gt;6 ด.</label><label><input type="radio" name="pls" value="1">&gt;1 ด.</label></div></div>
      <div class="pkn">จำนวนผู้ป่วย<b id="pcnt" class="num"></b>คน</div>
    </div>
    <div class="pkm">
      <div style="flex:1;min-width:0"><label class="f search">ค้นหาชื่อหรือ HN<input class="in" id="pq" autocomplete="off" placeholder="พิมพ์ชื่อหรือ HN แล้วกด Enter"></label>
        <div class="tw mt2" id="ptw"><table class="g"><thead><tr><th>hreg</th><th>hn</th><th>name</th><th>flag</th><th>T</th><th>last sess</th><th class="c">u</th><th class="c">sh</th><th class="n">BF</th><th class="c">PT</th><th>Date Eff</th><th>Date Exp</th></tr></thead><tbody id="plist"></tbody></table></div></div>
      <div class="pkb"><button class="btn pri" id="pOk" type="button" disabled>รับผู้ป่วย</button><button class="btn" id="pClose" type="button">ปิด</button></div>
    </div></div>`;
  const list=()=>{const q=$('#pq').value.trim().toLowerCase(),rt=$('#prt').value,ls=$('[name=pls]:checked').value;
    return D.P.map((_,i)=>pt(i)).filter(p=>$('#pg1').checked&&p.status==='active'&&!busy.has(p.i))
    .filter(p=>!q||p.hn.includes(q)||p.name.toLowerCase().includes(q)).filter(p=>!rt||p.right===rt)
    .filter(p=>{if(!ls)return true;const l=lastSess(p.i);if(!l)return true;const d=(new Date(TODAY)-new Date(l))/864e5;return ls==='1'?d>30:ls==='6'?d>182:d>365})
    .sort((a,b)=>(lastSess(b.i)||'').localeCompare(lastSess(a.i)||'')||a.hn.localeCompare(b.hn))};
  const take=async i=>{
    const old=S.recs.filter(r=>r.pi===i&&r.date===TODAY&&['draft','ready'].includes(r.st)).pop();
    if(old){const a=await ask({title:'วันนี้มีรายการของคนนี้แล้ว',body:`HN <b class="num">${esc(pt(i).hn)}</b> ${esc(pt(i).name)}<br>เวลา <b class="num">${old.tS||'-'} – ${old.tE||'-'}</b> สถานะ ${stTag(old.st)}<br>ข้อมูลที่กรอกไว้ยังอยู่ เปิดกรอกต่อได้`,
      buttons:[{label:'ยกเลิก',value:null,cancel:true},{label:'รับเป็นรายการใหม่',value:'n'},{label:'เปิดรายการเดิม',cls:'pri',value:'o'}]});
      if(!a)return;if(a==='o'){openRec(old.id);return}}
    let u=toBed!=null&&!S.beds[toBed]?toBed:S.beds.findIndex(b=>!b);
    if(u<0){S.nBeds++;S.beds.push(null);u=S.nBeds-1}
    const last=S.recs.filter(x=>x.pi===i).sort((a,b)=>b.date.localeCompare(a.date))[0]||{};
    S.beds[u]={pi:i,date:TODAY,shift:last.shift||1,tS:'',tE:'',wPre:null,wPost:null,sPre:'',dPre:'',sPost:'',dPost:'',
      mem:last.mem||'',dzt:last.dzt||'',dzItem:last.dzItem||'',bfr:last.bfr||'',uf:'',nd:'',mode:'C',spec:'',va:last.va||'',nurse:'',doc:'',note:'',claim:true,drugs:[],labs:[],send:S.defSend};
    S.cur=i;save();head();renderBeds()};
  const draw=()=>{const L=list();$('#pcnt').textContent=L.length;
    $('#plist').innerHTML=L.map(p=>{const l=lastSess(p.i);const r=S.recs.filter(x=>x.pi===p.i).sort((a,b)=>b.date.localeCompare(a.date))[0];const o=S.pts[p.hn]||{};
      return `<tr data-i="${p.i}" class="${sel===p.i?'pk':''}"><td>${esc(S.hcode||'-')}</td><td class="num">${p.hn}</td><td class="${green(p.right,p.hn)?'gov':''}">${esc(p.name)}${doneToday.has(p.i)?' <span class="st">ฟอกวันนี้แล้ว</span>':''}</td><td></td><td></td><td class="num">${l?th(l)+' '+(r?.tS||''):''}</td><td class="c num">${r?pad(r.u+1):''}</td><td class="c">${r?r.shift:''}</td><td class="n num">${r?.bfr||''}</td><td class="c">${rtTag(p.right)}</td><td class="num">${o.hs?th(o.hs):'/ /'}</td><td class="num">${o.he?th(o.he):'/ /'}</td></tr>`}).join('')||`<tr><td colspan="12" class="empty">${D.P.length?'ไม่พบชื่อที่ค้นหา':'หน่วยนี้ยังไม่มีผู้ป่วย เพิ่มได้ที่หน้าทะเบียน'}</td></tr>`;
    $$('#plist tr[data-i]').forEach(tr=>{tr.onclick=()=>{sel=+tr.dataset.i;$$('#plist tr').forEach(x=>x.classList.toggle('pk',x===tr));$('#pOk').disabled=false};tr.ondblclick=()=>take(+tr.dataset.i)})};
  $('#pq').oninput=draw;$('#prt').onchange=draw;$('#pg1').onchange=draw;$$('[name=pls]').forEach(r=>r.onchange=draw);
  $('#pq').onkeydown=e=>{if(e.key==='Enter'){const f=$('#plist tr[data-i]');if(f)f.click();$('#pOk').focus()}};
  $('#pOk').onclick=()=>{if(sel!=null)take(sel)};$('#pClose').onclick=()=>renderBeds();
  draw();fitRows();$('#pq').focus();
}

/* ----- ฟอร์มการฟอกต่อครั้ง ----- */
function weekEsa(pi,date,exceptId){const d=new Date(date);const day=(d.getDay()+6)%7;const a=new Date(d);a.setDate(d.getDate()-day);const b=new Date(a);b.setDate(a.getDate()+7);
  return S.recs.filter(r=>r.pi===pi&&r.id!==exceptId&&new Date(r.date)>=a&&new Date(r.date)<b&&(r.drugs||[]).length).length}

/* ข้อมูลที่กรอกค้าง (ยังไม่กดบันทึก): เก็บทุกครั้งที่พิมพ์ ใน localStorage hd2Dr:<HCode> แยกจากรายการจริง
   ออกจากหน้า ปิดเบราว์เซอร์ หรือเปิดคนอื่น แล้วกลับมาเปิดเตียง/รายการเดิม ค่ายังอยู่ */
const drK=()=>'hd2Dr:'+(S.hcode||'');
const drAll=()=>{try{return JSON.parse(localStorage.getItem(drK()))||{}}catch(e){return {}}};
const drPut=(k,v)=>{const o=drAll();if(v)o[k]=v;else if(!(k in o))return;else delete o[k];try{localStorage.setItem(drK(),JSON.stringify(o))}catch(e){}};
const drKey=(x,bed)=>bed!=null?'b'+bed+'|'+pt(x.pi).hn+'|'+x.date:'r'+x.id+'|'+pt(x.pi).hn;
const drTag=(x,bed)=>drAll()[drKey(x,bed)]?' <span class="st drt">กรอกค้าง</span>':'';
/* ออกจากฟอร์มโดยยังไม่กดบันทึก: ถามก่อนทุกทางที่ทำให้ฟอร์มปิด (เมนู แท็บ เตียงอื่น เลือกผู้ป่วย config รายการอื่น) */
let fOpen=null;
const fDirty=()=>!!(fOpen&&$('#fx')&&drAll()[fOpen.dk]);
async function leaveForm(){
  if(!fDirty())return true;const {dk,who}=fOpen;
  const a=await ask({title:'ยังไม่ได้บันทึก',body:`ข้อมูลของ <b>${who}</b> ยังไม่ได้กดบันทึก<p class="muted mt2" style="margin-bottom:0">เก็บไว้ก่อน = กลับมาเปิดกรอกต่อได้ในเครื่องนี้ ยังไม่นับเป็นรายการ</p>`,
    buttons:[{label:'กลับไปกรอกต่อ',value:null,cancel:true},{label:'ทิ้งที่กรอก',cls:'red',value:'x'},{label:'เก็บไว้ก่อน',cls:'pri',value:'k'}]});
  if(!a)return false;if(a==='x')drPut(dk);fOpen=null;return true;
}
const FOUT='#prog [data-go],#cfgBtn,#pickBtn,.tabs [data-t],.beds tbody tr,#wAlert button,.daysum tbody tr,#showN,[data-e],#pack,#bRecv,#bOut';
['click','dblclick'].forEach(ty=>document.addEventListener(ty,async e=>{
  if(!fDirty()||e.target.closest('.ov,.fpanel'))return;
  const t=e.target.closest(ty==='click'?FOUT:'#sheet tr[data-id]');if(!t)return;
  if(fOpen.bed!=null&&t.matches('.beds tbody tr')&&+t.dataset.u===fOpen.bed)return;
  e.preventDefault();e.stopImmediatePropagation();if($('.ov'))return;
  if(!await leaveForm())return;
  if(ty==='click')t.click();else t.dispatchEvent(new MouseEvent('dblclick',{bubbles:true}));
},true));
/* อ่านค่าทั้งหมดจากฟอร์มการฟอก ใช้ทั้งตอนบันทึกและตอนเก็บค้าง */
function readForm(ov){
  const v=id=>$('#'+id,ov).value.trim();const r=n=>($('[name='+n+']:checked',ov)||{}).value||'';
  const o={tS:v('tS'),tE:v('tE'),wPre:num(v('wPre')),wPost:num(v('wPost')),sPre:v('sPre'),dPre:v('dPre'),sPost:v('sPost'),dPost:v('dPost'),
    mem:r('mem'),dzt:r('dzt'),bfr:v('bfr'),uf:v('uf'),nd:r('nd'),mode:v('mode').toUpperCase(),spec:v('spec'),va:r('va'),note:v('note'),
    claim:r('claim')==='1',send:r('send')||'Y',right:ov.dataset.right,acc:ov.dataset.acc||'O'};
  o.drugs=$$('[data-dn]',ov).map((s,i)=>({...drugPick(s),q:$('[data-dq="'+i+'"]',ov).value}));
  o.labs=$$('[data-ln]',ov).map((s,i)=>({n:s.value,amt:$('[data-la="'+i+'"]',ov).value})).filter(l=>l.n||l.amt);
  const hb=$('#hctBox .big',ov);
  if(hb){const hd=($('#hctBox b',ov).innerHTML.split('<br>')[1]||'');const [dd,mm,yy]=hd.split('/');o.hct=num(hb.textContent);o.hctD=yy?(yy-543)+'-'+mm+'-'+dd:TODAY}
  o.dzItem=o.nd==='Y'?($('#dzItem',ov)?.value||''):'';
  return o;
}
function openForm({bed,recId}){
  const box=$('#topArea');if(!box)return;
  const src=bed!=null?S.beds[bed]:S.recs.find(r=>r.id===recId);if(!src)return;
  const dk=drKey(src,bed),dr=drAll()[dk];const x=JSON.parse(JSON.stringify({...src,...(dr||{})}));const p=pt(x.pi);x.right=x.right||p.right;x.acc=x.acc||'O';
  S.cur=x.pi;save();head();
  let hct=x.hct!=null?{v:x.hct,d:x.hctD||x.date}:S.hct[p.hn]||null;
  let f=fee(x.right);const rc=rcOf(x.right);
  const R=(n,opts,v)=>`<div class="rad" style="flex-direction:column;gap:0">${opts.map(([val,l])=>`<label><input type="radio" name="${n}" value="${val}" ${v===val?'checked':''}>${l}</label>`).join('')}</div>`;
  const wk=weekEsa(x.pi,x.date,x.id);
  const body=`${dr?'<div class="warn drn">ข้อมูลที่กรอกค้างไว้ ยังไม่ได้กดบันทึก กรอกต่อแล้วกด <b>บันทึก</b> ได้เลย</div>':''}<div class="sx" id="fx">
  <div>
    <div class="sxhead"><div class="bed">${pad((x.u??bed)+1)}</div>
      <div class="box">hcode<b>${esc(S.hcode||'-')}</b></div><div class="box">HN<b class="num">${p.hn}</b></div><div class="box ${green(x.right,p.hn,x.date)?'gov':''}" id="fNameBox" style="flex:1">ชื่อ<b>${esc(p.name)}</b></div></div>
    <div class="adm">
      <div class="vt">
        ${bed!=null?'<button type="button" class="btn sm redo" id="fDel">ลบรายการ</button>':'<span></span>'}<span class="lb">Date</span><span class="lb">Time</span><span class="lb">Wt. kg.</span><span class="lb x">BP s</span><span class="lb x">BP d</span>
        <button type="button" class="tag a" data-now="tS" title="กดเพื่อใส่เวลารับเป็นเวลาปัจจุบัน">รับ</button><input class="in num" value="${th(x.date)}" readonly tabindex="-1"><input class="in num" id="tS" value="${esc(x.tS)}" placeholder="00:00" inputmode="numeric" maxlength="5"><input class="in n num" id="wPre" value="${x.wPre??''}" inputmode="decimal" placeholder="0.0"><input class="in n num" id="sPre" value="${esc(x.sPre)}" inputmode="numeric" placeholder="0" aria-label="BP s ก่อนฟอก"><input class="in n num" id="dPre" value="${esc(x.dPre)}" inputmode="numeric" placeholder="0" aria-label="BP d ก่อนฟอก">
        <button type="button" class="tag d" data-now="tE" title="กรอกเวลาจำหน่ายตามเอกสาร">จำหน่าย</button><input class="in num" value="${x.tE?th(x.date):'/ /'}" readonly tabindex="-1" id="dE"><input class="in num" id="tE" value="${esc(x.tE)}" placeholder="00:00" inputmode="numeric" maxlength="5"><input class="in n num" id="wPost" value="${x.wPost??''}" inputmode="decimal" placeholder="0.0"><input class="in n num" id="sPost" value="${esc(x.sPost)}" inputmode="numeric" placeholder="0" aria-label="BP s หลังฟอก"><input class="in n num" id="dPost" value="${esc(x.dPost)}" inputmode="numeric" placeholder="0" aria-label="BP d หลังฟอก">
      </div>
      <div class="hct" id="hctBox"></div>
    </div>
    <div id="dur" class="mt2"></div>
    <div class="ftabs"><button type="button" class="tHD on" data-p="HD">HD</button><button type="button" class="tVA" data-p="VA">VA</button><button type="button" class="tOT" data-p="OT">Other</button></div>
    <div class="fpane tHD on" data-p="HD">
      <div class="hdg">
        <div class="grp"><div class="gh">membrane type</div><div class="gb">${R('mem',[['U','unsub cellul'],['S','sub cellul.'],['Y','synthetic']],x.mem)}</div></div>
        <div class="grp"><div class="gh">dialyzer type</div><div class="gb">${R('dzt',[['L','low flux'],['H','high flux'],['D','dbl hi flux']],x.dzt)}</div></div>
        <div class="side">
          <div class="grp redf"><div class="gh">Bld Flow Rate</div><div class="gb unit"><input class="in n num" id="bfr" value="${esc(x.bfr)}" inputmode="numeric" placeholder="0"><span>ml/min</span></div></div>
          <div class="grp bluf"><div class="gh">Ultrafiltration</div><div class="gb unit"><input class="in n num" id="uf" value="${esc(x.uf)}" inputmode="decimal" placeholder="0.0"><span>Kg.</span></div></div>
        </div>
        <div class="grp"><div class="gh">new dialyzer</div><div class="gb"><div class="rad"><label><input type="radio" name="nd" value="Y" ${x.nd==='Y'?'checked':''}>Y</label><label><input type="radio" name="nd" value="N" ${x.nd==='N'?'checked':''}>N</label></div>
          <select class="in mt2 ${x.nd==='Y'?'':'hide'}" id="dzItem" aria-label="ตัวกรองที่ใช้ (ตัดสต็อก)"><option value="">— ตัวกรองที่ใช้ —</option>${S.stock.items.filter(i=>i.kind==='dz'&&(!i.off||i.id===x.dzItem)).map(i=>`<option value="${i.id}" ${(x.dzItem||'')===i.id?'selected':''}>${esc(i.nm)} (มี ${qOf(i)})</option>`).join('')}</select></div></div>
        <div class="grp orf"><div class="gh">HD mode</div><div class="gb unit"><input class="in" id="mode" value="${esc(x.mode||'C')}" maxlength="1" style="width:52px;text-align:center;font-weight:700"><span id="modeT">${(x.mode||'C')==='C'?'Chronic':''}</span></div></div>
        <div class="grp" id="specG"><div class="gh">Spec Cond</div><div class="gb"><input class="in" id="spec" value="${esc(x.spec)}" maxlength="4" placeholder="รหัส" style="width:90px"></div></div>
      </div>
      <p class="muted mt2" style="font-size:13px">Ultrafiltration คิดให้เองจากน้ำหนักก่อน − หลังฟอก แก้เองได้</p>
    </div>
    <div class="fpane tVA" data-p="VA">
      <div class="grp"><div class="gh">vascular access</div><div class="gb">${R('va',[['shunt','AVF เส้นจริง (shunt)'],['graft','AVF หลอดเลือดเทียม (graft)'],['perm','perm cath เส้นกึ่งถาวร'],['temp','temp cath เส้นชั่วคราวที่คอ (DLC)']],x.va)}</div></div>
    </div>
    <div class="fpane tOT" data-p="OT">
      <label class="f">หมายเหตุ<textarea class="in" id="note">${esc(x.note||'')}</textarea></label>
    </div>
  </div>
  <div style="display:flex;flex-direction:column;gap:10px">
    <div class="right"><button type="button" class="rbar" id="rBtn" style="--rc:${rc}" title="กดเพื่อเปลี่ยนสิทธิ์">ใช้สิทธิ์ <span class="rbig" id="rCode">${x.right}</span> <span id="rTxt">${RTS[x.right]}</span><span class="chev">▾</span></button><button type="button" class="acc" id="aBtn" title="กดเพื่อเปลี่ยนบัญชี">บัญชี <span class="rt X" style="background:#555" id="aCode">${x.acc}</span> <span id="aTxt">${ACC[x.acc]||''}</span><span class="chev">▾</span></button></div>
    <div class="sendsel"><div class="rad"><label class="sY"><input type="radio" name="send" value="Y" ${x.send!=='N'?'checked':''}>ส่งได้</label><label class="sN"><input type="radio" name="send" value="N" ${x.send==='N'?'checked':''}>ยังไม่ส่ง</label></div><button type="button" class="btn" id="fCancel">ยกเลิก</button><button type="button" class="btn pri" id="fSave">บันทึก</button></div>
    ${x.reason&&(x.st==='fix')?`<div class="bad"><b>ไม่ผ่านจากผลตอบรับ:</b> ${esc(x.reason)}</div>`:''}
    <div class="money hd"><div class="mh">HD <span class="muted" style="font-weight:500" id="feeR">อัตรา ${f.fee==null?'ยังไม่ตั้ง':Number(f.fee).toLocaleString()}</span><span class="amt">รวม <span id="mHd" class="num"></span> บาท</span></div>
      <div class="mb"><div class="row"><div class="rad"><label><input type="radio" name="claim" value="1" ${x.claim?'checked':''}>เบิก</label><label><input type="radio" name="claim" value="0" ${!x.claim?'checked':''}>ไม่เบิก</label></div>
        <span style="margin-left:auto">ค่าฟอก <b class="claimv num" id="feeV">${f.fee==null?'ยังไม่ตั้ง':Number(f.fee).toLocaleString()}</b> บาท</span></div><div id="svNote" role="status"></div></div></div>
    <div class="money esa"><div class="mh">ESA / EPO<span class="amt">รวม <span id="mEsa" class="num"></span> บาท</span></div>
      <div class="mb"><div id="drugs"></div><div class="row"><button type="button" class="btn sm" id="addDrug">+ บวกยา</button><span class="muted" id="esaWk"></span></div></div></div>
    <div class="money lab"><div class="mh">LABS<span class="amt">ค่า LABS <span id="mLab" class="num"></span> บาท</span></div>
      <div class="mb"><div id="labs"></div><div><button type="button" class="btn sm" id="addLab">+ เพิ่ม LABS</button></div></div></div>
    <div class="total"><span>รวมเบิก</span><span><span id="mTot" class="num"></span> บาท</span></div>
  </div></div>`;
  let base0=null;const keep=()=>{if(base0==null||!ov.isConnected||!fp.isConnected)return;fOpen=me;const n=readForm(ov);drPut(dk,JSON.stringify(n)===base0?null:n)};
  box.innerHTML=`<div class="fpanel form">${body}</div>`;const fp=box.firstElementChild,me=fOpen={dk,bed,who:'HN '+esc(p.hn)+' '+esc(p.name)};const ov=box;enterNext(ov);ov.dataset.right=x.right;ov.dataset.acc=x.acc;ov.dataset.dis='';
      $$('.ftabs button',ov).forEach(b=>b.onclick=()=>{$$('.ftabs button,.fpane',ov).forEach(e=>e.classList.toggle('on',e.dataset.p===b.dataset.p))});
      const drawHct=()=>{const h=$('#hctBox',ov);
        if(hct){h.className='hct ok';h.innerHTML=`<b>✓ Hct ล่าสุด<br>${th(hct.d)}</b><span class="big num">${hct.v} %</span><button type="button" class="btn" id="hctNew">ทำใหม่</button>`}
        else{h.className='hct no';h.innerHTML=`<b>⚠ ไม่มีบันทึก<br>Hct เดิม</b><button type="button" class="btn" id="hctNew">ทำใหม่</button>`}
        $('#hctNew',ov).onclick=async()=>{const v=await ask({title:'บันทึก Hct',body:`<div class="row"><label class="f" style="flex:1">Hct (%)<input class="in num" id="hv" inputmode="decimal" autofocus value="${hct?.v??''}"></label><label class="f" style="flex:1">วันที่เจาะ<input class="in" type="date" id="hd" value="${TODAY}"></label></div><p class="muted mt2">เจาะเดือนละครั้งต้นเดือน ใช้คิดจำนวนเข็มยา</p>`,
          buttons:[{label:'ยกเลิก',value:null,cancel:true},{label:'บันทึก',cls:'pri',value:o=>({v:num($('#hv',o).value),d:$('#hd',o).value}),check:o=>{const n=num($('#hv',o).value);if(n==null||n<5||n>70){$('#hv',o).setCustomValidity('x');$('#hv',o).style.borderColor='var(--danger)';return false}return true}}]});
          if(v){hct=v;drawHct();keep()}}};
      drawHct();
      const drawDrugs=()=>{$('#drugs',ov).innerHTML=x.drugs.map((d,i)=>`<div class="drow"><select class="in" data-dn="${i}" aria-label="ยา">${drugOpts(d)}</select><input class="in n num" data-dq="${i}" value="${esc(d.q)}" inputmode="numeric" aria-label="โดส"><span class="num" style="text-align:right">${money((f.drug??0)*(num(d.q)||0))}</span><button type="button" class="btn sm redo" data-dx="${i}" aria-label="ลบยา">ลบ</button></div>`).join('')||'<span class="muted">ไม่ได้ฉีดยา</span>';
        $$('[data-dn]',ov).forEach(s=>s.onchange=()=>Object.assign(x.drugs[+s.dataset.dn],drugPick(s)));
        $$('[data-dq]',ov).forEach(s=>s.oninput=()=>{x.drugs[+s.dataset.dq].q=s.value;calc();s.nextElementSibling.textContent=money((f.drug??0)*(num(s.value)||0))});
        $$('[data-dx]',ov).forEach(b=>b.onclick=()=>{x.drugs.splice(+b.dataset.dx,1);drawDrugs();calc()});
        $('#esaWk',ov).innerHTML=wk>=2&&x.drugs.length?`<span style="color:var(--danger);font-weight:600">สัปดาห์นี้ฉีดแล้ว ${wk} ครั้ง (ให้ 2 ครั้ง/สัปดาห์)</span>`:`สัปดาห์นี้ฉีดแล้ว ${wk} ครั้ง`};
      const drawLabs=()=>{$('#labs',ov).innerHTML=x.labs.map((l,i)=>`<div class="lrow"><input class="in" data-ln="${i}" value="${esc(l.n)}" placeholder="รายการ"><input class="in n num" data-la="${i}" value="${esc(l.amt)}" inputmode="decimal" placeholder="0.00"><button type="button" class="btn sm redo" data-lx="${i}">ลบ</button></div>`).join('');
        $$('[data-ln]',ov).forEach(s=>s.oninput=()=>{x.labs[+s.dataset.ln].n=s.value});
        $$('[data-la]',ov).forEach(s=>s.oninput=()=>{x.labs[+s.dataset.la].amt=s.value;calc()});
        $$('[data-lx]',ov).forEach(b=>b.onclick=()=>{x.labs.splice(+b.dataset.lx,1);drawLabs();calc()})};
      $('#addDrug',ov).onclick=()=>{x.drugs.push({...drug0(),q:1});drawDrugs();calc()};
      $('#addLab',ov).onclick=()=>{x.labs.push({n:'',amt:''});drawLabs();$('#labs .lrow:last-child input',ov).focus()};
      drawDrugs();drawLabs();
      const calc=()=>{x.claim=$('[name=claim]:checked',ov).value==='1';const c=claimOf(x);
        $('#feeV',ov).classList.toggle('on',x.claim);$('#mHd',ov).textContent=money(c.hd);$('#mEsa',ov).textContent=money(c.esa);$('#mLab',ov).textContent=money(c.lab);$('#mTot',ov).textContent=money(c.total);
        {const q=svcDiff(pt(x.pi).hn,x.date,c);$('#svNote',ov).innerHTML=q?`<div class="${q.appr?'bad':'warn'} mt2">${svcDiffH(q)}</div>`:''}
        const a=mins($('#tS',ov).value),b=mins($('#tE',ov).value);const d=$('#dur',ov);
        $('#dE',ov).value=$('#tE',ov).value||ov.dataset.dis?th(x.date):'/ /';
        if(a!=null&&b!=null){const m=b-a;
          if(m<=0)d.innerHTML='<div class="bad">✕ เวลาจำหน่ายต้องหลังเวลารับ</div>';
          else if(m<240){d.innerHTML=`<div class="warn"><b>⚠ ฟอก ${m/60|0} ชม. ${m%60} นาที ไม่ครบ 4 ชม.</b> ถ้าส่งเบิกจะไม่ผ่าน ยกเว้นฟอกครั้งแรก หรือแพทย์สั่ง off HD ให้ใส่รหัสเหตุผลในช่อง Spec Cond</div>`;$('#specG',ov).classList.add('redf')}
          else{d.innerHTML=`<span class="durok">✓ ฟอก ${m/60|0} ชม. ${m%60?m%60+' นาที':''}</span>`;$('#specG',ov).classList.remove('redf')}}
        else{d.innerHTML='';$('#specG',ov).classList.remove('redf')}};
      $$('[name=claim]',ov).forEach(r=>r.onchange=calc);
      const NXT={tS:'wPre',tE:'wPost'};
      ['tS','tE'].forEach(id=>{const e=$('#'+id,ov);
        e.addEventListener('input',ev=>{const del=(ev.inputType||'').startsWith('delete');let d=e.value.replace(/\D/g,'').slice(0,4);
          if(!del&&d.length===1&&+d>2)d='0'+d;
          e.value=d.length>2?d.slice(0,2)+':'+d.slice(2):(d.length===2&&!del?d+':':d);
          calc();if(d.length===4&&mins(e.value)!=null)$('#'+NXT[id],ov).focus()});
        if(id==='tS')e.ondblclick=()=>{e.value=nowT();calc()}});
      /* รับ = ใส่เวลาปัจจุบัน, จำหน่าย = ขึ้นวันที่ แล้วไปที่ช่องเวลาให้กรอกเองตามเอกสาร */
      $$('[data-now]',ov).forEach(b=>b.onclick=()=>{const id=b.dataset.now,e=$('#'+id,ov);if(id==='tS'){e.value=nowT();calc();$('#'+NXT[id],ov).focus()}else{ov.dataset.dis='1';calc();e.focus();e.select()}});
      const pick=(title,opts,cur)=>ask({title,body:`<div class="pickl">${opts.map(([k,l])=>`<label><input type="radio" name="pk" value="${k}" ${k===cur?'checked':''}><b>${k}</b> ${l}</label>`).join('')}</div>`,
        buttons:[{label:'ยกเลิก',value:null,cancel:true},{label:'เลือก',cls:'pri',value:o=>($('[name=pk]:checked',o)||{}).value||null}]});
      $('#rBtn',ov).onclick=async()=>{const v=await pick('ใช้สิทธิ์',Object.keys(RTN).map(k=>[k,RTN[k]]),x.right);if(!v||v===x.right)return;
        x.right=v;ov.dataset.right=v;f=fee(v);$('#rBtn',ov).style.setProperty('--rc',rcOf(v));$('#rCode',ov).textContent=v;$('#rTxt',ov).textContent=RTS[v];
        const t=f.fee==null?'ยังไม่ตั้ง':Number(f.fee).toLocaleString();$('#feeR',ov).textContent='อัตรา '+t;$('#feeV',ov).textContent=t;drawDrugs();calc();keep()};
      $('#aBtn',ov).onclick=async()=>{const v=await pick('บัญชี',Object.keys(ACC).map(k=>[k,ACC[k]]),x.acc);if(!v)return;
        x.acc=v;ov.dataset.acc=v;$('#aCode',ov).textContent=v;$('#aTxt',ov).textContent=ACC[v];keep()};
      const ufc=()=>{const a=num($('#wPre',ov).value),b=num($('#wPost',ov).value);if(a!=null&&b!=null)$('#uf',ov).value=(a-b).toFixed(1)};
      $('#wPre',ov).addEventListener('input',ufc);$('#wPost',ov).addEventListener('input',ufc);
      $('#mode',ov).oninput=e=>{$('#modeT',ov).textContent=e.target.value.toUpperCase()==='C'?'Chronic':''};
      calc();
      /* เทียบกับค่าที่บันทึกแล้ว: เปิดดูเฉยๆ ไม่นับเป็นกรอกค้าง */
      base0=dr?'':JSON.stringify(readForm(ov));['input','change','click'].forEach(t=>fp.addEventListener(t,e=>{if(!e.target.closest('#fSave,#fCancel,#fDel'))keep()}));
      setTimeout(()=>{const t=$('#'+(x.tS?'tE':'tS'),ov);t&&t.focus()},40);
  $('#fCancel',ov).onclick=async()=>{if(await leaveForm())route()};
  $('#fSave',ov).onclick=()=>saveForm(ov,{bed,recId});
  if($('#fDel',ov))$('#fDel',ov).onclick=async()=>{if(await confirmBox('ลบรายการ',`ลบ <b>${esc(p.name)}</b> ออกจากเตียง ${pad(bed+1)}? ข้อมูลที่กรอกในฟอร์มนี้จะหายไป`,'ลบรายการ',true)){drPut(dk);S.beds[bed]=null;save();route()}};
  fitRows();toTop();
}
/* บันทึกฟอร์ม: ตรวจค่า เตือน 4 ชม. ถามยืนยัน แล้วเก็บ */
async function saveForm(ov,{bed,recId}){
  const v=id=>$('#'+id,ov).value.trim();const r=n=>($('[name='+n+']:checked',ov)||{}).value||'';
  const tS=v('tS'),tE=v('tE'),a=mins(tS),z=mins(tE);
  const errs=[];
  if(tS&&a==null)errs.push('เวลารับ ต้องเป็นแบบ 07:30');
  if(tE&&z==null)errs.push('เวลาจำหน่าย ต้องเป็นแบบ 11:30');
  if(tE&&!tS)errs.push('ยังไม่ได้กรอกเวลารับ');
  if(a!=null&&z!=null&&z<=a)errs.push('เวลาจำหน่ายต้องหลังเวลารับ');
  [['wPre','น้ำหนักก่อนฟอก'],['wPost','น้ำหนักหลังฟอก']].forEach(([k,l])=>{const n=num(v(k));if(v(k)&&(n==null||n<20||n>200))errs.push(l+' ควรอยู่ระหว่าง 20–200 kg')});
  if(errs.length){await info('ยังบันทึกไม่ได้','<ul style="margin:0;padding-left:20px">'+errs.map(x=>'<li>'+esc(x)+'</li>').join('')+'</ul>');return}
  const send=r('send')||'Y';
  if(a!=null&&z!=null&&z-a<240&&!v('spec')&&send==='Y'){
    const go=await ask({title:'ฟอกไม่ครบ 4 ชม.',body:`<p style="margin:0">ฟอก ${(z-a)/60|0} ชม. ${(z-a)%60} นาที ถ้าส่งแบบนี้ เคสนี้จะ<b>ไม่ผ่านเบิก</b></p><p class="muted">ฟอกครั้งแรก หรือแพทย์สั่ง off HD ให้ใส่รหัสเหตุผลในช่อง Spec Cond ก่อน</p>`,
      buttons:[{label:'บันทึกต่อ',value:true},{label:'กลับไปใส่ Spec Cond',cls:'pri',value:false,cancel:true}]});
    if(!go){$('.ftabs [data-p=HD]',ov).click();$('#spec',ov).focus();return}
  }
  const cur=bed!=null?S.beds[bed]:S.recs.find(q=>q.id===recId);
  /* ส่งได้ = ต้องครบ แล้วย้ายไปบันทึกรวม ขาดอะไรบอกให้รู้ */
  const miss=[[!tS,'เวลารับ','tS'],[!tE,'เวลาจำหน่าย','tE']].filter(q=>q[0]);
  if(send==='Y'&&miss.length){
    const a=await ask({title:'ยังส่งไม่ได้',body:`<p style="margin:0 0 6px"><b>${esc(pt(cur.pi).name)}</b> ยังขาด</p><ul class="missl">${miss.map(q=>`<li>${q[1]}</li>`).join('')}</ul><p class="muted mt2" style="margin-bottom:0">ถ้ายังฟอกไม่เสร็จ ให้เลือก บันทึกเป็นยังไม่ส่ง ชื่อจะอยู่ในตารางเตียงต่อ</p>`,
      buttons:[{label:'บันทึกเป็นยังไม่ส่ง',value:'N'},{label:'กลับไปกรอก',cls:'pri',value:null,cancel:true}]});
    if(a!=='N'){const e=$('#'+miss[0][2],ov);e.scrollIntoView({block:'center'});e.focus();return}
    const n=$('[name=send][value=N]',ov);n.checked=true;n.dispatchEvent(new Event('change',{bubbles:true}));return saveForm(ov,{bed,recId})}
  const nx={...cur,...readForm(ov)},nhn=pt(cur.pi).hn,nrt=nx.right||pt(cur.pi).right,q=svcDiff(nhn,cur.date,claimOf({...nx,right:nrt})),chk=[];
  if(q)chk.push(svcDiffH(q));
  else if(send==='Y'&&nrt==='C'&&!green('C',nhn,cur.date,cur))chk.push(`<b>ยังไม่ได้บันทึกผ่านบัตร</b> กด ${F10T()} ก่อนส่ง`);
  if(send==='Y'&&(nx.drugs||[]).length&&nx.hct==null)chk.push('<b>มียา ESA แต่ไม่มีค่า Hct</b> ส่งแล้วอาจไม่ผ่าน');
  const tot=$('#mTot',ov).textContent;
  const ok=await ask({title:'บันทึกการฟอก',body:`<table class="g" style="margin-bottom:10px"><tr><th>เวลา</th><td class="num">${tS||'-'} – ${tE||'ยังไม่จำหน่าย'}</td></tr><tr><th>รวมเบิก</th><td class="num">${tot} บาท</td></tr><tr><th>ส่ง</th><td>${send==='Y'?'<b class="sYt">ส่งได้</b>':'<b class="sNt">ยังไม่ส่ง</b>'}</td></tr></table>${chk.map(c=>`<div class="bad chkb">${c}</div>`).join('')}
    <div class="warn">ค่า HD และ EPO จะเบิกได้ตามที่เรียกเก็บ แต่ไม่เกินอัตราที่กำหนด ค่ารักษาจะถูกปรับตามเกณฑ์โดยไม่มีการแจ้งเตือน ถ้าต้องการแก้ไขหลังส่ง ให้ใช้ระบบอุทธรณ์</div>
    ${tE?'<p class="muted mt2">มีเวลาจำหน่ายแล้ว ชื่อจะย้ายจากตารางเตียงไปที่ <b>บันทึกรวม</b>'+(send==='N'?' ยังไม่ส่งเบิก เปิดกรอกต่อได้โดยกด <b>E</b> ที่นั่น':'')+'</p>':'<p class="muted mt2">ยังไม่มีเวลาจำหน่าย ชื่อจะอยู่ในตารางเตียงต่อ</p>'}`,
    buttons:[{label:'กลับไปแก้ไข',value:false,cancel:true},{label:'บันทึก',cls:'pri',value:true}]});
  if(!ok)return;
  /* เก็บค่า */
  const isBed=bed!=null,u=bed;
  const base=isBed?S.beds[u]:S.recs.find(x=>x.id===recId);
  const x=base;
  const dk=drKey(x,bed),hn=pt(x.pi).hn;
  /* แก้ยอดหลังทำ F10 และยังไม่มี Approve Code: ชื่อกลับเป็นสีขาวจนกว่าจะกด F10 ใหม่ */
  if(q&&!q.appr)delete S.card[hn+'|'+x.date];
  Object.assign(x,readForm(ov),{form:true,card:!!S.card[hn+'|'+x.date]});
  if(x.hct!=null&&$('#hctBox .big',ov)&&(!S.hct[hn]||S.hct[hn].d<=x.hctD))S.hct[hn]={v:x.hct,d:x.hctD};
  drPut(dk);const sv=svcOf(hn,x.date);if(sv?.appr)x.appr=sv.appr;
  if(isBed&&tE){
    const rec={...x,hcode:S.hcode,id:'n'+(++S.seq),u,right:x.right||pt(x.pi).right,st:send==='Y'?'ready':'draft',recNo:'',reason:''};
    S.recs.push(rec);S.beds[u]=null;stockUse(rec,'ตัดจากการฟอก');
  }else if(!isBed){
    if(x.st==='fix'||x.st==='resend')x.st=send==='Y'?'resend':'fix';
    else if(['draft','ready'].includes(x.st))x.st=send==='Y'?'ready':'draft';
  }
  save();route();
}
function openRec(id){openForm({recId:id})}

function stockUse(rec,why){
  const need={};const add=(id,q)=>{if(q>0)need[id]=(need[id]||0)+q};
  (rec.drugs||[]).forEach(d=>add(drugIt(d),num(d.q)||0));
  if(rec.nd==='Y'&&rec.dzItem)add(rec.dzItem,1);
  S.stock.items.forEach(i=>{if(!i.off&&i.kind!=='esa'&&i.kind!=='dz')add(i.id,num(i.use)||0)});
  const lines=[];
  Object.entries(need).forEach(([id,q])=>{const it=S.stock.items.find(i=>i.id===id);if(!it)return;let left=q;
    const P=lotPlan(fefo(it,lotOk),q);left-=P.reduce((a,x)=>a+x.q,0);const lots=lotCut(P);lines.push({id,q:-q,...(lots.length?{lots}:{}),...(left>0?{short:left}:{})})}); /* short = ใช้จริงแต่ในระบบไม่มีของให้ตัด */
  if(lines.length)S.stock.log.unshift({at:new Date().toISOString(),type:why,lines,by:'HN '+pt(rec.pi).hn,from:DEV()});
}

/* ----- บันทึกรวม ----- */
function renderSum(){
  const days=[...new Set(S.recs.map(r=>r.date))].sort().reverse();
  if(!selDay||!days.includes(selDay))selDay=days[0];
  const cnt=rs=>{const o={n:rs.length,C:0,S:0,U:0,X:0,draft:0,fix:0,ready:0,re:0,wait:0,pass:0};rs.forEach(r=>{o[r.right]++;const s=r.st;if(s==='draft')o.draft++;else if(s==='fix')o.fix++;else if(['ready','resend','packed'].includes(s)){o.ready++;if(s==='resend')o.re++}else if(s==='wait')o.wait++;else if(s==='pass')o.pass++});return o};
  const rowsD=days.map(d=>{const o=cnt(S.recs.filter(r=>r.date===d));return `<tr data-d="${d}" class="${d===selDay?'sel':''}"><td class="num">${thS(d)}</td><td class="n num">${o.n}</td><td class="n num">${o.C}</td><td class="n num">${o.S}</td><td class="n num">${o.U}</td><td class="n num">${o.X}</td><td class="n num">${o.draft}</td><td class="n num" style="${o.fix?'background:var(--sFix)':''}">${o.fix}</td><td class="n num" style="${o.re?'background:#F3A898':''}" title="${o.re?o.re+' รายการแก้แล้ว รอส่งอีกรอบ':''}">${o.ready}</td><td class="n num" style="${o.wait?'background:var(--sWait)':''}">${o.wait}</td><td class="n num">${o.pass}</td></tr>`}).join('');
  const all=cnt(S.recs);
  const dayAll=S.recs.filter(r=>r.date===selDay),nN=dayAll.filter(r=>r.send==='N').length;
  const list=dayAll.filter(r=>sumShowN||r.send!=='N').sort((a,b)=>(a.tS||'').localeCompare(b.tS||'')||a.u-b.u);
  const toPack=S.recs.filter(r=>r.st==='ready'||r.st==='resend');
  const rangeA=$('#rgA')?.value||TODAY.slice(0,8)+'01',rangeB=$('#rgB')?.value||TODAY,rgMode=$('#rgS')?.checked?'s':'d';
  const recv=S.pkgs.find(p=>p.st==='recv'),outP=S.pkgs.filter(p=>p.st==='out');
  $('#sheet').innerHTML=`<div id="topArea" class="toparea"></div>
  <div class="sum2">
    <div><h3 style="font-size:16px;margin-bottom:6px">ข้อมูลบริการสรุปรายวัน</h3>
      <div class="tw" style="max-height:260px;overflow:auto"><table class="g daysum"><thead><tr><th>วันที่</th><th class="n">รวม</th><th class="n">C</th><th class="n">S</th><th class="n">U</th><th class="n" title="เงินสด / อื่นๆ">X</th><th class="n">ยังไม่ส่ง</th><th class="n">ต้องแก้ไข</th><th class="n">รอส่ง</th><th class="n">รอตอบ</th><th class="n">ผ่าน</th></tr></thead>
      <tbody>${rowsD}</tbody><tfoot><tr><th>รวม</th><th class="n num">${all.n}</th><th class="n num">${all.C}</th><th class="n num">${all.S}</th><th class="n num">${all.U}</th><th class="n num">${all.X}</th><th class="n num">${all.draft}</th><th class="n num">${all.fix}</th><th class="n num">${all.ready}</th><th class="n num">${all.wait}</th><th class="n num">${all.pass}</th></tr></tfoot></table></div>
      <div class="row mt2"><button class="btn pri" id="pack" type="button" ${toPack.length?'':'disabled'}>จัดเก็บ</button><span class="muted">รอจัดเก็บ <b class="num">${toPack.length}</b> รายการ</span></div></div>
    <div class="panel"><h3 style="font-size:16px">สรุปการบริการ ตั้งแต่ – วันที่</h3>
      <div class="row mt2"><input class="in" type="date" id="rgA" value="${rangeA}" style="flex:1;min-width:140px" aria-label="ตั้งแต่"><span>ถึง</span><input class="in" type="date" id="rgB" value="${rangeB}" style="flex:1;min-width:140px" aria-label="ถึงวันที่"></div>
      <div class="rad mt2"><label><input type="radio" name="rgm" id="rgS" ${rgMode==='s'?'checked':''}>กำหนดให้ตรงกับรอบบัญชี statement (รายเดือน)</label><label><input type="radio" name="rgm" id="rgD" ${rgMode==='d'?'checked':''}>ตามวันที่</label></div>
      <div id="rgOut" class="mt2"></div>
      <div class="row mt2"><button class="btn pri" id="rgShow" type="button">แสดงรายงาน</button><button class="btn" id="rgPrint" type="button">พิมพ์</button></div>
      <div class="rsx mt"><span class="lb">รับ</span><input class="in" readonly value="${recv?esc(recv.name)+' · เอกสารตอบรับ':''}" placeholder="ยังไม่มีเอกสารตอบรับ" aria-label="เอกสารที่รับ"><button class="btn pri" id="bRecv" type="button" ${recv?'':'disabled'}>รับ</button></div>
      <div class="rsx mt2"><span class="lb">ส่ง</span><input class="in" readonly value="${outP.map(p=>esc(p.name)+' ('+p.ids.length+')').join(', ')}" placeholder="ยังไม่มีชุดรอส่ง" aria-label="ชุดรอส่ง"><button class="btn" id="bOut" type="button" ${outP.length?'':'disabled'}>ส่ง</button></div></div>
  </div>
  <div class="row mt"><span class="daytag">รายงานวันที่ ${th(selDay)}</span><button class="btn" id="openDoc" type="button">เปิดเอกสาร</button><span class="muted">ส่งได้ <b class="num">${dayAll.length-nN}</b> ราย</span>${nN?`<label class="chk"><input type="checkbox" id="showN" ${sumShowN?'checked':''}>แสดงที่ยังไม่ส่งด้วย (${nN})</label>`:''}</div>
  <div class="tw mt2"><table class="g"><thead><tr><th></th><th>hreg</th><th>hn</th><th>ชื่อ</th><th class="c">U</th><th class="c">เวร</th><th class="c">เริ่ม</th><th class="c">ถึง</th><th class="c">เบิก</th><th class="c">บัญชี</th><th class="n">เบิกเพิ่ม</th><th class="c">ส่ง</th><th>เลขรับ</th><th>เลขอนุมัติ</th><th>สถานะ</th></tr></thead><tbody>
  ${list.map(r=>{const p=pt(r.pi);const c=claimOf(r);return `<tr class="${['fix','resend','wait'].includes(r.st)?r.st:''}" data-id="${r.id}"><td class="go" style="padding:2px"><button type="button" class="btn sm" data-e="${r.id}" title="แก้ไข" ${['wait','packed','pass'].includes(r.st)?'disabled':''}>E</button></td>
    <td>${esc(S.hcode||'-')}</td><td class="num">${p.hn}</td><td class="${green(r.right,p.hn,r.date,r)?'gov':''}"><div class="ptn">${ppic(p)}<span>${esc(p.name)}${drTag(r)}</span></div></td><td class="c num">${pad(r.u+1)}</td><td class="c">${r.shift||''}</td><td class="c num">${r.tS||''}</td><td class="c num">${r.tE||''}</td><td class="c">${rtTag(r.right)}</td><td class="c">${r.acc||'O'}</td>
    <td class="n num">${c.unset&&!c.total?'ยังไม่ตั้ง':money(c.total)}</td><td class="c">${r.send==='N'?'N':'Y'}</td><td class="num">${r.recNo||''}</td><td class="num">${esc(r.appr||'')}</td><td>${stTag(r.st)}${r.reason?` <span class="muted">${r.st==='fix'?'':'ครั้งก่อนไม่ผ่าน: '}${esc(r.reason)}</span>`:''}</td></tr>`}).join('')||'<tr><td colspan="15" class="empty">ไม่มีรายการที่ส่งได้ในวันนี้</td></tr>'}
  </tbody></table></div>
  <div class="legend mt2"><span><span class="st" style="background:var(--gov)">ชื่อสีเขียว</span> ข้าราชการ อ่านบัตรแล้ว</span><span>สีแถว:</span><span><span class="st fix">ต้องแก้ไข</span> ไม่ผ่าน กด E เพื่อแก้</span><span><span class="st resend">แก้แล้ว รอส่ง</span> แก้แล้ว รอจัดเก็บและส่งอีกรอบ</span><span><span class="st wait">ส่งแล้ว รอตอบ</span></span><span><span class="st">ผ่าน</span> ไม่มีสี มีเลขรับ</span></div>`;
  imgFill($('#main'));
  $$('.daysum tbody tr').forEach(tr=>tr.onclick=()=>{selDay=tr.dataset.d;renderSum()});
  if($('#showN'))$('#showN').onchange=e=>{sumShowN=e.target.checked;renderSum()};
  $$('[data-e]').forEach(b=>b.onclick=e=>{e.stopPropagation();openRec(b.dataset.e)});
  $$('#sheet tbody tr[data-id]').forEach(tr=>tr.ondblclick=()=>{const b=$('[data-e]',tr);if(!b.disabled)openRec(tr.dataset.id)});
  const rg=()=>{const a=$('#rgA').value,b=$('#rgB').value;const R=repData(a,b);
    $('#rgOut').innerHTML=a>b?'<div class="bad">วันที่เริ่มต้องไม่เกินวันที่สิ้นสุด</div>':`<table class="g"><tr><th>จำนวนบริการ</th><td class="n num">${R.rs.length} ครั้ง (${R.pts} ราย)</td></tr>
      <tr><th>ส่งแล้ว ผ่าน</th><td class="n num">${R.st.pass} ครั้ง</td></tr><tr><th>ต้องแก้ไข</th><td class="n num">${R.st.fix} ครั้ง</td></tr>
      <tr><th>ยอดเบิกรวม</th><td class="n num"><b>${money(R.tot.total)}</b> บาท</td></tr></table>`};
  const stm=()=>{const b=$('#rgB').value||TODAY;const [y,m]=b.split('-').map(Number);const e=iso(new Date(y,m,0));$('#rgA').value=b.slice(0,8)+'01';$('#rgB').value=e>TODAY?TODAY:e;rg()};
  $('#rgS').onchange=stm;$('#rgD').onchange=rg;
  $('#rgA').onchange=()=>{$('#rgD').checked=true;rg()};$('#rgB').onchange=()=>{if($('#rgS').checked)stm();else rg()};rg();
  $('#rgShow').onclick=()=>serviceReport($('#rgA').value,$('#rgB').value,$('#rgS').checked);
  $('#rgPrint').onclick=()=>serviceReport($('#rgA').value,$('#rgB').value,$('#rgS').checked,true);

  $('#bOut').onclick=()=>go('hd/xfer');
  $('#bRecv').onclick=async()=>{const p=S.pkgs.find(p=>p.st==='recv');if(!p)return;checkPkg(p);save();renderSum();await showResult(p)};
  $('#pack').onclick=async()=>{
    if(!await confirmBox('จัดเก็บ',`รวม <b>${toPack.length}</b> รายการที่รอส่ง เป็นชุดส่ง 1 ชุด<br><span class="muted">หลังจัดเก็บ ไปกด ส่งข้อมูล ที่หน้า การรับส่งข้อมูล</span>`,'จัดเก็บ'))return;
    const id='p'+(++S.seq);const at=new Date();
    S.pkgs.push({id,name:'รอบส่ง '+thS(TODAY)+' '+nowT(),at:iso(at)+' '+nowT(),ids:toPack.map(r=>r.id),st:'out'});
    toPack.forEach(r=>{r.st='packed';r.pkg=id});
    S.log.unshift(nowT()+'  จัดเก็บ '+toPack.length+' รายการ เตรียมส่ง');save();
    await info('จัดเตรียมข้อมูลการเบิกสำเร็จ',`${toPack.length} รายการ อยู่ในช่อง <b>ส่ง</b> แล้ว กด ส่ง เพื่อไปหน้า การรับส่งข้อมูล`);renderSum();
  };
  $('#openDoc').onclick=()=>{const pk=S.pkgs.filter(p=>p.result&&p.ids.some(id=>S.recs.find(r=>r.id===id)?.date===selDay)).pop();
    pk?showResult(pk):info('เปิดเอกสาร','ยังไม่มีเอกสารตอบรับของวันนี้')};
}

/* ----- รายงานสรุปยอดการบริการ (ตามช่วงวันที่ หรือรอบบัญชีรายเดือน) ----- */
function repData(a,b){
  const rs=S.recs.filter(r=>r.date>=a&&r.date<=b).sort((x,y)=>x.date.localeCompare(y.date)||(x.tS||'').localeCompare(y.tS||''));
  const z=()=>({n:0,hd:0,esa:0,lab:0,total:0,inj:0});const by={C:z(),S:z(),U:z(),X:z()},tot=z(),day={};
  const st={draft:0,ready:0,wait:0,pass:0,fix:0};
  rs.forEach(r=>{const c=claimOf(r),k=by[r.right]?r.right:'X',inj=(r.drugs||[]).reduce((t,d)=>t+(num(d.q)||0),0);
    [by[k],tot].forEach(o=>{o.n++;o.hd+=c.hd;o.esa+=c.esa;o.lab+=c.lab;o.total+=c.total;o.inj+=inj});
    const d=day[r.date]=day[r.date]||{n:0,C:0,S:0,U:0,X:0,total:0};d.n++;d[k]++;d.total+=c.total;
    const s=r.st;st[s==='packed'||s==='resend'?'ready':s in st?s:'draft']++});
  return {rs,by,tot,day,st,pts:new Set(rs.map(r=>r.pi)).size};
}
async function serviceReport(a,b,stm,printNow){
  if(!a||!b||a>b){await info('ช่วงวันที่ไม่ถูกต้อง','เลือกวันที่เริ่มและวันที่สิ้นสุด โดยวันที่เริ่มต้องไม่เกินวันที่สิ้นสุด');return}
  const R=repData(a,b),m=v=>money(v),n=v=>Number(v).toLocaleString('th-TH');
  const body=`<div class="repdoc">
    <div class="rephd"><div><b style="font-size:18px">รายงานสรุปยอดการบริการ</b><br>หน่วยไตเทียม · รหัสหน่วยบริการ ${esc(S.hcode||'-')}</div>
      <div style="text-align:right">${stm?'ตามรอบบัญชี statement':'ตามวันที่ให้บริการ'}<br><b>${th(a)} – ${th(b)}</b><br><span class="muted">พิมพ์ ${th(TODAY)} ${nowT()}</span></div></div>
    ${R.rs.length?'':'<div class="bad mt">ไม่มีการบริการในช่วงวันที่นี้</div>'}
    <h4>1. สรุปตามสิทธิ์</h4>
    <table class="g"><thead><tr><th>สิทธิ์</th><th class="n">ครั้ง</th><th class="n">ฉีด ESA (เข็ม)</th><th class="n">ค่าฟอก</th><th class="n">ค่ายา</th><th class="n">เบิกเพิ่ม</th><th class="n">รวมเบิก</th></tr></thead><tbody>
    ${['C','S','U','X'].map(k=>{const o=R.by[k];return `<tr><td>${rtTag(k)} ${RTN[k]}${FEE[k]&&FEE[k].fee!=null?'':' <span class="muted">(ยังไม่ตั้งอัตรา)</span>'}</td><td class="n num">${n(o.n)}</td><td class="n num">${n(o.inj)}</td><td class="n num">${m(o.hd)}</td><td class="n num">${m(o.esa)}</td><td class="n num">${m(o.lab)}</td><td class="n num"><b>${m(o.total)}</b></td></tr>`}).join('')}
    </tbody><tfoot><tr><th>รวม</th><th class="n num">${n(R.tot.n)}</th><th class="n num">${n(R.tot.inj)}</th><th class="n num">${m(R.tot.hd)}</th><th class="n num">${m(R.tot.esa)}</th><th class="n num">${m(R.tot.lab)}</th><th class="n num">${m(R.tot.total)}</th></tr></tfoot></table>
    <h4>2. สถานะการเบิก</h4>
    <table class="g"><thead><tr><th class="n">ยังไม่ส่ง</th><th class="n">รอส่ง</th><th class="n">รอตอบรับ</th><th class="n">ผ่าน</th><th class="n">ต้องแก้ไข</th><th class="n">ผู้ป่วย (ราย)</th></tr></thead>
    <tbody><tr><td class="n num">${R.st.draft}</td><td class="n num">${R.st.ready}</td><td class="n num">${R.st.wait}</td><td class="n num">${R.st.pass}</td><td class="n num">${R.st.fix}</td><td class="n num">${R.pts}</td></tr></tbody></table>
    <h4>3. สรุปรายวัน</h4>
    <table class="g"><thead><tr><th>วันที่</th><th class="n">ครั้ง</th><th class="n">C</th><th class="n">S</th><th class="n">U</th><th class="n">X</th><th class="n">รวมเบิก</th></tr></thead><tbody>
    ${Object.keys(R.day).sort().map(d=>{const o=R.day[d];return `<tr><td class="num">${th(d)}</td><td class="n num">${o.n}</td><td class="n num">${o.C}</td><td class="n num">${o.S}</td><td class="n num">${o.U}</td><td class="n num">${o.X}</td><td class="n num">${m(o.total)}</td></tr>`}).join('')||'<tr><td colspan="7" class="c muted">ไม่มี</td></tr>'}
    </tbody></table>
    <h4>4. รายการบริการ</h4>
    <table class="g repl"><thead><tr><th class="c">#</th><th>วันที่</th><th>HN</th><th>ชื่อ - สกุล</th><th class="c">เตียง</th><th class="c">เวลา</th><th class="c">สิทธิ์</th><th class="n">ค่าฟอก</th><th class="n">ค่ายา</th><th class="n">รวมเบิก</th><th>สถานะ</th><th>เลขรับ</th></tr></thead><tbody>
    ${R.rs.map((r,i)=>{const p=pt(r.pi),c=claimOf(r);return `<tr><td class="c num">${i+1}</td><td class="num">${thS(r.date)}</td><td class="num">${p.hn}</td><td>${esc(p.name)}</td><td class="c num">${pad(r.u+1)}</td><td class="c num">${r.tS||''}–${r.tE||''}</td><td class="c">${r.right}</td><td class="n num">${m(c.hd)}</td><td class="n num">${m(c.esa)}</td><td class="n num">${m(c.total)}</td><td>${STN[r.st]||r.st}</td><td class="num">${r.recNo||''}</td></tr>`}).join('')||'<tr><td colspan="12" class="c muted">ไม่มี</td></tr>'}
    </tbody></table>
    <div class="repsign"><div>ผู้จัดทำ ........................................<br>วันที่ ............/............/............</div><div>ผู้ตรวจสอบ ........................................<br>วันที่ ............/............/............</div></div>
  </div>`;
  const doPrint=()=>{document.body.classList.add('printrep');setTimeout(()=>{print();document.body.classList.remove('printrep')},50)};
  await ask({title:'รายงานสรุปยอดการบริการ',cls:'wide rep',body,onOpen:()=>{if(printNow)doPrint()},
    buttons:[{label:'ปิด',value:true,cancel:true},{label:'พิมพ์',cls:'pri',value:false,check:()=>{doPrint();return false}}]});
}

/* ----- การรับส่งข้อมูล ----- */
function renderXfer(){
  const by=st=>S.pkgs.filter(p=>p.st===st);
  $('#sheet').classList.add('xsheet');
  const li=ps=>ps.length?ps.map(p=>`<div>${esc(p.name)} · ${p.ids.length} รายการ</div>`).join(''):'<span class="empty">ไม่มี</span>';
  $('#sheet').innerHTML=`<div class="xf"><div style="display:flex;flex-direction:column;gap:10px">
    <div class="xbox"><h3>เอกสารตอบรับรายวันพร้อมใช้งาน</h3><div class="xlist">${li(by('inbox'))}</div><div><button class="btn pri" id="bChk" type="button" ${by('inbox').length?'':'disabled'}>ตรวจรับ</button></div></div>
    <div class="xbox"><h3>ตอบรับเบื้องต้นแล้ว รอตอบรับรายวัน</h3><div class="xlist">${li(by('sent'))}</div><div><button class="btn" id="bPull" type="button" ${by('sent').length?'':'disabled'}>ดึงตอบรับรายวัน</button></div></div>
    <div class="xbox"><h3>เอกสารรอส่ง</h3><div class="xlist">${li(by('out'))}</div><div><button class="btn pri" id="bSend" type="button" ${by('out').length?'':'disabled'}>ส่งข้อมูล</button></div>
      <p class="muted" style="margin:0">ส่งได้ด้วยการกดปุ่มและยืนยันเท่านั้น กด Enter ไม่ส่ง</p></div>
    <p class="muted" style="margin:0">ลำดับงาน: บันทึกรวม › จัดเก็บ › ส่ง › <b>ส่งข้อมูล</b> › วันทำการถัดไป <b>ดึงตอบรับรายวัน</b> › <b>ตรวจรับ</b> › บันทึกรวม กด <b>รับ</b> › แถวสีเหลืองกด E แก้</p>
  </div><div><h3 style="font-size:16px;margin-bottom:6px">ผลการทำงาน</h3><div class="log" id="xlog">${esc(S.log.slice(0,40).join('\n'))||'<span class="empty">ยังไม่มีรายการ</span>'}</div></div></div>`;
  $('#bSend').onclick=async()=>{const ps=by('out');const n=ps.reduce((a,p)=>a+p.ids.length,0);
    if(!await confirmBox('ส่งข้อมูล',`ส่ง <b>${ps.length}</b> ชุด รวม <b>${n}</b> รายการไปส่วนกลาง<br><span class="muted">ส่งแล้วแก้ไม่ได้จนกว่าจะได้ผลตอบรับ</span>`,'ส่งข้อมูล'))return;
    ps.forEach(p=>{p.st='sent';p.ids.forEach(id=>{const r=S.recs.find(x=>x.id===id);if(r)r.st='wait'})});
    S.log.unshift(nowT()+'  ส่งข้อมูล '+n+' รายการ ('+ps.map(p=>p.name).join(', ')+') รอตอบรับ');save();renderXfer()};
  $('#bPull').onclick=()=>{const ps=by('sent');ps.forEach(p=>p.st='inbox');S.log.unshift(nowT()+'  ดึงตอบรับรายวัน ได้ '+ps.length+' เอกสาร');save();renderXfer()};
  $('#bChk').onclick=()=>{const ps=by('inbox');ps.forEach(p=>p.st='recv');S.log.unshift(nowT()+'  ตรวจรับ '+ps.length+' เอกสาร ไปกด รับ ที่หน้าบันทึกรวม');save();go('hd/sum')};
}
function checkPkg(p){
  let ok=0,bad=0;const fails=[];
  p.ids.forEach(id=>{const r=S.recs.find(x=>x.id===id);if(!r)return;
    const why=[];const a=mins(r.tS),z=mins(r.tE);
    if(a!=null&&z!=null&&z-a<240&&!r.spec)why.push('ฟอกไม่ครบ 4 ชม. และไม่มีรหัส Spec Cond');
    if(r.form&&(r.drugs||[]).length&&r.hct==null)why.push('มียา ESA แต่ไม่มีค่า Hct');
    if(why.length){r.st='fix';r.reason=why.join(', ');bad++;fails.push(r)}else{r.st='pass';r.reason='';r.recNo=String(++S.seq);ok++}});
  p.st='done';p.result={at:iso(new Date())+' '+nowT(),ok,bad,fails:fails.map(r=>({hn:pt(r.pi).hn,date:r.date,why:r.reason}))};
  S.log.unshift(nowT()+'  ตรวจรับ '+p.name+': ผ่าน '+ok+' ไม่ผ่าน '+bad);
}
function showResult(p){const r=p.result;
  return ask({title:'เอกสารตอบรับ',cls:'mid',body:`<table class="g"><tr><th>รหัส รพ.</th><td>${esc(S.hcode||'-')}</td></tr><tr><th>วันที่ออกเลขที่ตอบรับ</th><td class="num">${th(r.at.slice(0,10))} ${r.at.slice(11)}</td></tr><tr><th>ชุดส่ง</th><td>${esc(p.name)}</td></tr>
    <tr><th>รายการที่ส่งไปทั้งสิ้น</th><td class="num">${p.ids.length}</td></tr><tr><th>รายการที่ตรวจผ่าน</th><td class="num">${r.ok}</td></tr><tr><th>รายการที่ตรวจไม่ผ่าน</th><td class="num">${r.bad}</td></tr></table>
    ${r.fails.length?`<h3 class="mt" style="font-size:15px">รายการที่ไม่ผ่าน</h3><div class="tw mt2"><table class="g"><thead><tr><th>วันที่</th><th>HN</th><th>สาเหตุ</th></tr></thead><tbody>${r.fails.map(f=>`<tr style="cursor:default"><td class="num">${th(f.date)}</td><td class="num">${f.hn}</td><td>${esc(f.why)}</td></tr>`).join('')}</tbody></table></div><p class="muted mt2">ไปที่ บันทึกรวม เลือกวันที่ แล้วกด E หน้าแถวสีเหลืองเพื่อแก้</p>`:'<div class="ok mt">ผ่านทุกรายการ</div>'}`,
    buttons:[{label:'พิมพ์',value:'p'},{label:'ปิด',cls:'pri',value:true,cancel:true}]}).then(v=>{if(v==='p')print()});
}

/* ================= หน้าหลัก (ตามโปรแกรมเดิม: ข้อมูลผู้ป่วย ดูอย่างเดียว) ================= */
function renderHome(){
  const i=S.cur!=null&&D.P[S.cur]?S.cur:null;
  $('#main').innerHTML=`<div class="home view">${ptBody(i)}</div>`;
  $$('#main input,#main select,#main button').forEach(e=>e.disabled=true);
}
/* ข้อมูลผู้ป่วยในทะเบียน: ดูและแก้ไขได้ (#reg/p) */
const PT_EDIT=false; /* true = กดชื่อในทะเบียนเพื่อดู/แก้ข้อมูลผู้ป่วยได้ */
let regPt=null;
function renderPt(){
  const i=regPt,p=pt(i);
  $('#main').innerHTML=`<div class="ptbar"><button class="btn" id="ptBack" type="button">‹ กลับไปทะเบียน</button><span>HN <b class="num">${p.hn}</b></span><b>${esc(p.name)}</b></div><div class="home">${ptBody(i)}</div>`;
  const root=$('#main .home');ptTabs(root);enterNext(root);setDirty=false;
  root.oninput=root.onchange=()=>{setDirty=true};
  $('#ptBack').onclick=async()=>{if(await leaveSet())go('reg')};
  $('#hSave').onclick=async()=>{const v=readPt(root,i);
    if(!v.name){await info('กรอกชื่อ - สกุล','ช่อง ชื่อ - สกุล ต้องไม่ว่าง');$('#fName').focus();return}
    if(await confirmBox('บันทึก/ปรับปรุง',`บันทึกข้อมูล HN ${pt(i).hn} ${esc(v.name)}?`,'บันทึก')){storePt(i,v);renderPt()}};
  $$('[data-out]',root).forEach(b=>b.onclick=async()=>{if(await leaveSet()){renderPt();outPt(i,b.dataset.out)}});
  $('#rfPull').onclick=()=>info('ดึงข้อมูลส่งต่อ','ยังไม่เปิดใช้ ต้องเชื่อมต่อ สกส. ก่อน');
}
function readPt(root,i){const g=id=>($('#'+id,root)?.value||'').trim();const p=pt(i);
  const c={};$$('[data-cm]',root).forEach(x=>{if(x.value.trim())c[x.dataset.cm]=x.value.trim()});
  const t=new Date();
  return {name:g('fName'),right:g('fRt').split(' ')[0]||p.right,sex:g('fSex'),mar:g('fMar'),nat:g('fNat'),job:g('fJob'),inc:g('fInc'),pay:g('fPay'),
    cid:g('fCid'),dob:g('fDob'),amp:g('fAmp'),prov:g('fProv'),zip:g('fZip'),tel:g('fTel'),tel2:g('fTel2'),
    hs:g('fHs'),he:g('fHe'),rf:g('fRf'),rfT:g('fRfT'),rfS:g('fRfS'),rfE:g('fRfE'),oth1:g('fOth1'),oth2:g('fOth2'),dz:g('fDz'),
    pdH:g('fPDh'),pd:g('fPD'),hdH:g('fHDh'),hd:g('fHD'),ktH:g('fKTh'),kt:g('fKT'),dm:($('[name=fDM]:checked',root)||{}).value||'',cause:g('fCause'),causeT:g('fCauseT'),by:g('fBy'),
    cm:c,cancer:g('fCancer'),rt2:g('fRt2'),outWhy:g('fOutWhy'),upd:TODAY,updT:pad(t.getHours())+':'+pad(t.getMinutes())}}
function storePt(i,v){const p=pt(i);const o=S.pts[p.hn]||{};
  const n={...o,...v};if(n.name===D.P[i][1])delete n.name;if(n.right===RT[D.P[i][2]])delete n.right;S.pts[p.hn]=n;save();head()}
async function outPt(i,kind){const p=pt(i);const o=S.pts[p.hn]||{};
  if(p.status!=='active'){if(await confirmBox('รับกลับเข้ารักษา',`รับ HN ${p.hn} ${esc(p.name)} กลับเข้ารักษา?`,'รับเข้ารักษา')){S.pts[p.hn]={...o,status:'active'};save();renderPt()}return}
  if(await confirmBox(kind,`${kind} HN ${p.hn} ${esc(p.name)}?<br><span class="muted">ชื่อจะไม่ขึ้นในรายชื่อเลือกผู้ป่วย ข้อมูลเดิมยังอยู่ในทะเบียน</span>`,kind,true)){S.pts[p.hn]={...o,status:'out',outType:kind,outD:TODAY};save();renderPt()}}

/* ================= ทะเบียน ================= */
let regTab='reg';
/* รูปวาดแทนคนไข้ที่ยังไม่มีรูปถ่าย: วาดตามเพศและ HN คนเดิมได้หน้าเดิมเสมอ ไม่ได้เก็บลงข้อมูล ใส่รูปถ่ายแล้วรูปนี้หายไป */
const sexOf=p=>p.sex||(/^(นางสาว|นาง|น\.ส\.|ด\.ญ\.)/.test(p.name)?'หญิง':/^(นาย|ด\.ช\.|พระ)/.test(p.name)?'ชาย':'');
function face(p){
  let h=7;for(const c of String(p.hn))h=(h*31+c.charCodeAt(0))>>>0;const pick=(a,k)=>a[(h>>>k)%a.length];
  const x=sexOf(p),sk=pick(['#F0C9A4','#E3B48C','#D29F76'],2),hr=pick(['#2F2A28','#4A3F3A','#8A8683','#B9B6B2'],5),bg=pick(['#DCE8F3','#E3EDE2','#F1E8DA','#E9E3EF','#DDEBEA'],8),sh=pick(['#6F8FAF','#7D9C86','#A98B76','#8C83A8','#5F8C8E'],11),v=(h>>>14)%3;
  const back=x!=='หญิง'?'':['<path d="M12 23C11 9 37 9 36 23L37 35H11Z"/>','<path d="M11 24C10 8 38 8 37 24L36 30H12Z"/>','<circle cx="24" cy="7.5" r="4.6"/>'][v];
  const top=!x?'':x==='หญิง'?'<path d="M13.6 22C12.5 9 35.500 9 34.400 22C32 19 30 16 28.500 14C25 17.500 18 18.500 13.600 22Z"/>'
    :['<path d="M14 20C12.500 8.500 35.500 8.500 34 20L32.200 16.500C27 15 21 15 15.800 16.500Z"/>','<path d="M14 21C12 8 34 7 34 20L31.500 15.500C26 17 20 15 17.500 14.500Z"/>','<path d="M13.900 22C12.800 17 14 14 16.500 12.800L16 20ZM34.100 22C35.200 17 34 14 31.500 12.800L32 20Z"/>'][v];
  const gl=(h>>>17)%3===0?'<g fill="none" stroke="#4B5663" stroke-width="1"><circle cx="20" cy="22.500" r="3"/><circle cx="28" cy="22.500" r="3"/><path d="M23 22.500h2"/></g>':'';
  return `<svg class="face" viewBox="0 0 48 48" aria-hidden="true"><rect width="48" height="48" fill="${bg}"/><g fill="${hr}">${back}</g><path d="M7 48C8 38 16 35.500 24 35.500S40 38 41 48Z" fill="${sh}"/><path d="M20 29h8v7.500a4 4 0 0 1-8 0Z" fill="${sk}"/><ellipse cx="24" cy="22" rx="9.800" ry="11" fill="${sk}"/><g fill="${hr}">${top}</g><g fill="#3A3330"><circle cx="20" cy="22.700" r="1.100"/><circle cx="28" cy="22.700" r="1.100"/></g><path d="M20.800 27.500Q24 30 27.200 27.500" fill="none" stroke="#8C5A45" stroke-width="1.200" stroke-linecap="round"/>${gl}</svg>`}
/* พยาบาลและแพทย์ในทะเบียน: เลือกเองไว้ใช้ตามนั้น ไม่ได้เลือกใช้ชื่อจากบันทึก HD ครั้งล่าสุดที่มีชื่อ */
const lastWho=(i,k)=>{let m='',n='';S.recs.forEach(r=>{const t=r.date+(r.tS||'');if(r.pi===i&&r[k]&&t>=m){m=t;n=r[k]}});return n};
const whoOf=p=>({nr:p.nr||lastWho(p.i,'nurse'),dr:p.dr||lastWho(p.i,'doc')});
/* รูปหน้าชื่อในตาราง: รูปถ่ายถ้ามี ไม่มีใช้รูปวาด */
const ppic=p=>`<span class="ppic">${p.img?`<img data-img="${p.img}" alt="">`:face(p)}</span>`;
function renderReg(){
  const due=new Date(S.sks||TODAY);due.setDate(due.getDate()+15);const over=!S.sks||iso(due)<=TODAY;
  $('#main').innerHTML=`<div class="tabs"><button type="button" data-r="reg" class="${regTab==='reg'?'on':''}">ทะเบียน</button><button type="button" data-r="ref" class="${regTab==='ref'?'on':''}">ผู้ป่วยส่งต่อ</button></div>
  <div class="sheet"><div class="reg ${regTab==='ref'?'one':''}"><div style="min-width:0">
    ${regTab==='ref'?`<div class="rfg">
      <label class="f">HREG (รหัส รพ.)<input class="in num" id="aH" maxlength="5" autocomplete="off" placeholder="5 หลัก"></label>
      <label class="f">ชื่อหรือ HN<input class="in" id="aN" autocomplete="off" placeholder="พิมพ์ชื่อหรือ HN"></label>
      <label class="f rfa" style="color:var(--danger)">เลขอนุมัติ<input class="in" id="aA" autocomplete="off"></label>
      <button class="btn pri" id="aGo" type="button">ค้นหา</button></div><div id="aOut" role="status"></div>`
    :`<div class="row rsr"><label class="f search" style="flex:1">ค้นหาชื่อหรือ HN<input class="in" id="rq" autocomplete="off" placeholder="พิมพ์ชื่อหรือ HN"></label>
      <label class="f" style="width:170px">สิทธิ์<select class="in" id="rr"><option value="">ทุกสิทธิ์</option>${Object.keys(RTN).map(k=>`<option value="${k}">${k} ${RTN[k]}</option>`).join('')}</select></label>
      ${[['rn','พยาบาล','nr'],['rd','แพทย์','dr']].map(([id,l,k])=>`<label class="f" style="width:170px">${l}<select class="in" id="${id}"><option value="">ทุกคน</option>${[...new Set(D.P.map((_,i)=>whoOf(pt(i))[k]).filter(Boolean))].sort((a,b)=>a.localeCompare(b,'th')).map(n=>`<option value="=${esc(n)}">${esc(n)}</option>`).join('')}<option value="-">ยังไม่ระบุ</option></select></label>`).join('')}
      <button class="btn" id="newPt" type="button" style="align-self:flex-end">เพิ่มผู้ป่วยใหม่</button></div>`}
    <div class="tw mt2"><table class="g"><thead><tr>${regTab==='ref'?'<th></th>':''}<th>hreg</th><th>hn</th><th>name</th><th>flag</th><th>T</th><th>last sess</th><th class="c">u</th><th class="c">sh</th><th class="n">BF</th><th class="c">PT</th><th class="n">payrate</th><th>Last Update</th><th>Auth Code</th><th>พยาบาล</th><th>แพทย์</th></tr></thead><tbody id="rl" class="${PT_EDIT?'':'ro'}"></tbody></table></div>
    <p class="muted mt2">${regTab==='reg'?'คนไข้ทั้งหมดของหน่วย รวมคนที่เคยฟอกแล้วย้ายไป'+(PT_EDIT?' · คลิกชื่อเพื่อดูหรือแก้ข้อมูล':''):'ตารางนี้คือคนไข้ที่จำหน่ายหรือส่งต่อไปแล้ว กด เลือก เพื่อรับกลับเข้ามา'}</p></div>
  ${regTab==='ref'?'':`<div class="panel sksbox"><button class="btn pri" id="sks" type="button" style="width:100%">ตรวจ สกส.</button>
    <p class="muted" style="margin:8px 0 0">ปรับปรุงข้อมูลล่าสุด<br><b class="num">${S.sks?th(S.sks):'–'}</b></p>
    <p class="muted" style="margin:6px 0">ต้องกดทุก 15 วัน คนไข้ที่รับใหม่จึงจะเข้าฐานข้อมูลกลาง</p>
    ${!S.sks?'<div class="bad">ยังไม่เคยปรับปรุงข้อมูล</div>':over?`<div class="bad">เลยกำหนดแล้ว (ครบ ${th(iso(due))})</div>`:`<div class="ok">ครั้งถัดไป ${th(iso(due))}</div>`}</div>`}
  </div></div>`;
  $$('[data-r]').forEach(b=>b.onclick=()=>{regTab=b.dataset.r;renderReg()});
  const inRef=regTab==='ref';
  const draw=()=>{const q=inRef?'':$('#rq').value.trim().toLowerCase(),rr=inRef?'':$('#rr').value,who=(id,n)=>{const v=$(id).value;return !v||(v==='-'?!n:'='+n===v)};
    const L=inRef?referHits(referVal()):D.P.map((_,i)=>pt(i)).filter(p=>(!q||p.hn.includes(q)||p.name.toLowerCase().includes(q))&&(!rr||p.right===rr)&&who('#rd',whoOf(p).dr)&&who('#rn',whoOf(p).nr));
    $('#rl').innerHTML=L.map(p=>{const l=lastSess(p.i);const r=S.recs.filter(x=>x.pi===p.i).sort((a,b)=>b.date.localeCompare(a.date))[0];const f=fee(p.right).fee;const o=S.pts[p.hn]||{};
      return `<tr data-i="${p.i}" class="${p.status!=='active'?'out':''}">${inRef?`<td class="c">${p.status!=='active'?`<button class="btn sm" data-pick="${p.i}" type="button">เลือก</button>`:'ฟอกอยู่'}</td>`:''}<td>${esc(S.hcode||'-')}</td><td class="num">${p.hn}</td><td class="${green(p.right,p.hn)?'gov':''}"><div class="ptn"><button type="button" class="thb rd" data-who="${p.i}" aria-label="รูป แพทย์ และพยาบาลของ ${esc(p.name)}">${p.img?`<img data-img="${p.img}" alt="">`:face(p)}</button>${esc(p.name)}</div></td><td class="c">${p.status!=='active'?'E':''}</td><td></td><td class="num">${l?th(l)+' '+(r?.tS||''):''}</td><td class="c num">${r?pad(r.u+1):''}</td><td class="c">${r?r.shift:''}</td><td class="n num">${r?.bfr||''}</td><td class="c">${rtTag(p.right)}</td><td class="n num">${f==null?'':f}</td><td class="num">${o.upd?th(o.upd):''}</td><td class="num">${esc(o.auth||'')}</td>${(w=>[w.nr,w.dr])(whoOf(p)).map(n=>`<td><button type="button" class="lnk who${n?' has':''}" data-who="${p.i}">${n?esc(n):'+ เลือกชื่อ'}</button></td>`).join('')}</tr>`}).join('')||`<tr><td colspan="${inRef?16:15}" class="empty"><div class="rnone">${inRef?($('#aH').value.trim()||$('#aN').value.trim()?'ไม่พบในหน่วยนี้':'ยังไม่มีคนไข้ที่จำหน่ายหรือส่งต่อ'):D.P.length?'ไม่พบชื่อที่ค้นหา':'หน่วยนี้ยังไม่มีผู้ป่วยในทะเบียน กด เพิ่มผู้ป่วยใหม่ เพื่อเริ่ม'}</div></td></tr>`;
    imgFill($('#rl'));
    if(PT_EDIT)$$('#rl tr[data-i]').forEach(tr=>tr.onclick=()=>ptForm(+tr.dataset.i))};
  if(inRef)referUI(draw);else{$('#rl').onclick=e=>{const w=e.target.closest('[data-who]');if(w)ptWho(+w.dataset.who,()=>{const v=['rq','rr','rd','rn'].map(k=>$('#'+k).value);renderReg();['rq','rr','rd','rn'].forEach((k,i)=>{const e=$('#'+k);e.value=v[i];if(e.selectedIndex<0)e.value=''});$('#rq').oninput()})};$('#rq').oninput=draw;$('#rr').onchange=$('#rd').onchange=$('#rn').onchange=draw}draw();
  if($('#sks'))$('#sks').onclick=async()=>{if(await confirmBox('ตรวจ สกส.','ส่งรายชื่อคนไข้ที่รับใหม่และปรับปรุงข้อมูลสิทธิ์ล่าสุดจาก สกส.','ปรับปรุงข้อมูล')){S.sks=TODAY;save();renderReg()}};
  if($('#newPt'))$('#newPt').onclick=()=>newPatient();
}
/* รับผู้ป่วยส่งต่อ (คู่มือเดิมหน้า 15-17): HREG = รหัสโรงพยาบาลที่ส่งมา, HNR = HN ของโรงพยาบาลนั้น ไม่ใช่ HN ของหน่วยเรา
   หาในเครื่องก่อน: รหัสของหน่วยเราเอง = หา HN ในทะเบียน, HNR แบบ /เลขบัตร = หาเลขบัตร, รพ. อื่น = คนที่เคยรับจาก HREG+HNR นี้ (S.pts[hn].ref)
   ไม่เจอแล้วจึงถาม สกส.: กำหนด window.HD_REFER = async ({hreg,hnr,appr}) => ({name,cid,dob,sex,right}) ไม่พบให้คืน null */
const referVal=()=>({hreg:$('#aH').value.trim().toUpperCase(),hnr:$('#aN').value.trim(),appr:$('#aA').value.trim()});
const hasNum=t=>/[0-9]/.test(t);
/* แถวในตาราง: ไม่พิมพ์ = คนที่จำหน่าย/ส่งต่อ, พิมพ์แล้วรวมคนที่ฟอกอยู่ด้วย จะได้รู้ว่ามีอยู่แล้ว · รหัส รพ. อื่นครบ 5 หลัก เทียบ HN เดิม ไม่เทียบ HN ของเรา */
function referHits(v){const q=v.hnr.toLowerCase(),h=v.hreg,other=h.length===5&&h!==S.hcode,cid=q[0]==='/'?q.replace(/\D/g,''):'';
  return D.P.map((_,i)=>pt(i)).filter(p=>{const f=(S.pts[p.hn]||{}).ref||{};
    if(cid)return cid.length===13&&(p.cid||'').replace(/\D/g,'')===cid;
    if(h&&!String(S.hcode||'').startsWith(h)&&!(f.hreg||'').startsWith(h))return false;
    return q?p.name.toLowerCase().includes(q)||(!other&&p.hn.toLowerCase().includes(q))||(h!==S.hcode&&(f.hnr||'').toLowerCase().includes(q)):p.status!=='active'})}
/* คนเดียวที่ตรงพอดี: HN ต้องตรงทั้งเลข ชื่อใช้เมื่อเหลือคนเดียว */
function referFind(v){const L=referHits(v);if(!v.hnr)return -1;if(v.hnr[0]==='/')return L.length===1?L[0].i:-1;
  if(!hasNum(v.hnr))return L.length===1?L[0].i:-1;
  const other=v.hreg.length===5&&v.hreg!==S.hcode,E=L.filter(p=>other?((S.pts[p.hn]||{}).ref||{}).hnr===v.hnr:p.hn===v.hnr);return E.length===1?E[0].i:-1}
function referUI(draw){
  const out=$('#aOut'),val=referVal;let run=0,tm=0;
  const card=(p,sub,foot)=>{out.innerHTML=`<div class="rfc"><div class="cardok"><div class="tick">✓</div><div style="flex:1;min-width:0">${sub?`<div class="muted">${sub}</div>`:''}
    <div class="rfn">${esc(p.name)}</div>${p.right?`<div class="mt2">สิทธิ์ ${rtTag(p.right)} ${RTN[p.right]}</div>`:''}</div></div>${foot}</div>`};
  const local=i=>{const p=pt(i),on=p.status==='active';
    card(p,`<b class="num">HN ${esc(p.hn)}</b> · ${on?'ฟอกอยู่ในหน่วยนี้':'จำหน่าย / ส่งต่อไปแล้ว'}`,on?'<div class="ok mt2">อยู่ในทะเบียนแล้ว ไม่ต้องรับซ้ำ</div>':'<div class="rff"><button class="btn pri" id="aIn" type="button">รับเข้า</button></div>');
    if(!on)$('#aIn').onclick=async()=>{S.pts[p.hn]={...(S.pts[p.hn]||{}),status:'active'};save();await referDone(p.hn,p.name,p.right)}};
  const remote=(v,q)=>{const d=cardData(q),right=RTN[q.right]?q.right:'';const dup=byCid(d.cid);if(dup>=0)return local(dup);
    card({name:d.name,right},`ส่งมาจาก รพ. <b class="num">${esc(v.hreg)}</b> · HN เดิม <b class="num">${esc(v.hnr)}</b>`,`<div class="rff"><label class="f">HN ของหน่วยเรา *<input class="in num" id="aHN" autocomplete="off"></label>
      ${right?'':`<label class="f">สิทธิ์ *<select class="in" id="aR"><option value="">— เลือก —</option>${Object.keys(RTN).map(k=>`<option value="${k}">${k} ${RTN[k]}</option>`).join('')}</select></label>`}
      <button class="btn pri" id="aIn" type="button">รับเข้า</button></div><div id="aErr"></div>`);
    $('#aIn').onclick=async()=>{const hn=$('#aHN').value.trim(),rt=right||$('#aR').value;
      const e=!hn?'กรอก HN ของหน่วยเรา':D.P.some(p=>p[0]===hn)?'HN นี้มีในทะเบียนแล้ว':!rt?'เลือกสิทธิ์':'';$('#aErr').innerHTML=e?`<div class="bad mt2">${e}</div>`:'';if(e)return;
      addPt({hn,name:d.name,cid:d.cid,dob:d.dob,sex:d.sex,right:rt},v);await referDone(hn,d.name,rt)};
    $('#aHN').onkeydown=e=>{if(e.key==='Enter')$('#aIn').click()};$('#aHN').focus()};
  /* ask=false: หาเองตอนพิมพ์ ขึ้นการ์ดเมื่อเจอในเครื่อง · ask=true: กดค้นหา หรือ Enter แจ้งผลเสมอ */
  const go=async ask=>{const n=++run,v=val();
    const own=!v.hreg||v.hreg===S.hcode,num=hasNum(v.hnr);
    const e=v.hreg&&!/^[0-9A-Z]{5}$/.test(v.hreg)?['aH','รหัสโรงพยาบาลต้องมี 5 หลัก']:!v.hnr?['aN','กรอกชื่อหรือ HN']:null;
    if(e){out.innerHTML=ask?`<div class="bad mt2">${e[1]}</div>`:'';if(ask)$('#'+e[0]).focus();return}
    const i=referFind(v);if(i>=0)return local(i);out.innerHTML='';if(!ask)return;
    if(!(num&&!own)&&referHits(v).length)return;
    if(!v.hreg||(!own&&!num)){out.innerHTML=`<div class="warn mt2">${!v.hreg?'ไม่พบในหน่วยนี้ ถ้ามาจากโรงพยาบาลอื่น กรอกรหัส รพ. ด้วย':'ไม่พบชื่อนี้ในหน่วยเรา คนที่มาจากโรงพยาบาลอื่นครั้งแรก ต้องค้นหาด้วย HN ที่ รพ. เดิม'}</div>`;$(!v.hreg?'#aH':'#aN').focus();return}
    const self=v.hreg===S.hcode,cid=v.hnr[0]==='/'?v.hnr.replace(/\D/g,''):'';let q=null,bad=false;
    if(!self&&typeof window.HD_REFER==='function'){out.innerHTML='<div class="cardw"><div class="spin"></div>กำลังค้นหา…</div>';
      try{q=await window.HD_REFER(v)}catch(x){bad=true}if(n!==run||!out.isConnected)return;if(q&&q.name)return remote(v,q)}
    out.innerHTML=`<div class="warn mt2">${self?`ไม่พบ <b>${esc(v.hnr)}</b> ในทะเบียนของหน่วยนี้`
      :typeof window.HD_REFER!=='function'?'ยังไม่ได้เชื่อมกับ สกส. จึงดึงชื่อคนไข้จากโรงพยาบาลเดิมมาไม่ได้ ถ้ามีหนังสือส่งต่ออยู่ กรอกข้อมูลเองได้'
      :bad?'ติดต่อ สกส. ไม่ได้ ลองค้นหาอีกครั้ง หรือกรอกข้อมูลเองจากหนังสือส่งต่อ':'ไม่พบคนไข้นี้ ตรวจรหัส รพ. และ HN อีกครั้ง หรือกรอกข้อมูลเองจากหนังสือส่งต่อ'}
      <div class="rff"><button class="btn" id="aMan" type="button">${self?'เพิ่มผู้ป่วยใหม่':'กรอกข้อมูลเอง'}</button></div></div>`;
    $('#aMan').onclick=()=>self?newPatient(cid||!num?'':v.hnr):newPatient('',{...v,cid})};
  ['aH','aN'].forEach(id=>{const e=$('#'+id);e.oninput=()=>{run++;clearTimeout(tm);out.innerHTML='';draw();if(id==='aH'&&e.value.trim().length===5)$('#aN').focus();tm=setTimeout(()=>{if(out.isConnected)go(false)},300)}});
  ['aH','aN','aA'].forEach(id=>{$('#'+id).onkeydown=e=>{if(e.key!=='Enter')return;e.preventDefault();clearTimeout(tm);if(id==='aH'&&!$('#aN').value.trim())$('#aN').focus();else go(true)}});
  $('#aGo').onclick=()=>{clearTimeout(tm);go(true)};
  $('#rl').onclick=e=>{const w=e.target.closest('[data-who]');if(w)return ptWho(+w.dataset.who,draw);const b=e.target.closest('[data-pick]');if(!b)return;run++;clearTimeout(tm);local(+b.dataset.pick);out.scrollIntoView({block:'nearest'})};
}
async function referDone(hn,name,right){
  await info('รับเข้าแล้ว',`HN <b>${esc(hn)}</b> ${esc(name)} สิทธิ์ ${rtTag(right)} ${RTN[right]}<br>รับเข้าเตียงได้จากปุ่ม เลือกผู้ป่วย ในหน้าบันทึก HD`);regTab='reg';renderReg()}
/* เพิ่มคนเข้าทะเบียน (ต่อท้าย ลำดับเดิมไม่ขยับ) ref = ข้อมูลส่งต่อ */
/* รูปผู้ป่วย แพทย์ และพยาบาลประจำตัว (S.pts[hn].img / .dr / .nr) แก้ได้จากตารางทะเบียน ช่องอื่นยังดูอย่างเดียว */
async function ptWho(i,redraw){const p=pt(i);let box;
  const v=await ask({title:'รูป พยาบาล และแพทย์',body:`<div class="rfn">${esc(p.name)}</div><div class="muted">HN <b class="num">${esc(p.hn)}</b> · ${rtTag(p.right)} ${RTN[p.right]}</div>
    <div id="wI" class="mt"></div>
    <div class="row mt two2"><label class="f">พยาบาล${whoSel('wNr','nur',p.nr,lastWho(i,'nurse'))}</label><label class="f">แพทย์${whoSel('wDr','doc',p.dr,lastWho(i,'doc'))}</label></div>
`,
    onOpen:o=>{enterNext(o);box=imgBox($('#wI',o),p.img?[p.img]:[],1)},
    buttons:[{label:'ยกเลิก',value:null,cancel:true},{label:'บันทึก',cls:'pri',value:o=>({dr:$('#wDr',o).value,nr:$('#wNr',o).value})}]});
  if(!v)return;let ids;try{ids=await box.save()}catch(e){return imgFail()}
  const n={...(S.pts[p.hn]||{}),...v,img:ids[0]||''};['dr','nr','img'].forEach(k=>{if(!n[k])delete n[k]});S.pts[p.hn]=n;save();box.done();redraw()}
function addPt(v,ref){
  const row=[v.hn,v.name,{C:'COCD',S:'SOCD',U:'UC',X:'CASH'}[v.right],'active'];S.newP=S.newP||[];S.newP.push(row);D.P.push(row);
  S.pts[v.hn]={...(S.pts[v.hn]||{}),name:v.name,right:v.right,cid:v.cid,dob:v.dob,sex:v.sex,status:'active',addAt:TODAY,...(v.dr?{dr:v.dr}:{}),...(v.nr?{nr:v.nr}:{}),...(v.img?{img:v.img}:{}),...(ref?{ref:{hreg:ref.hreg,hnr:ref.hnr,appr:ref.appr}}:{})};save()}
/* ข้อมูลจากเครื่องอ่านบัตร → ค่าที่ใส่ในฟอร์มได้
   วันเกิดรับได้ทั้ง 1990-01-31, 25330131 และ 31/01/2533 (ปี พ.ศ. แปลงเป็น ค.ศ. ให้) เพศรับ ชาย/หญิง, 1/2, M/F */
const cardData=v=>{const d=String(v.dob||'').trim();let y,m,a;const q=/^(\d{1,2})[\/.-](\d{1,2})[\/.-](\d{4})$/.exec(d);
  if(q)[a,m,y]=[+q[1],+q[2],+q[3]];else{const n=d.slice(0,10).replace(/\D/g,'');if(n.length===8)[y,m,a]=[+n.slice(0,4),+n.slice(4,6),+n.slice(6)]}
  if(y>2400)y-=543;const t=y&&m&&a?new Date(y,m-1,a):null,ok=t&&t.getMonth()===m-1&&t.getDate()===a;
  const x=String(v.sex??'').trim().toUpperCase();
  return {cid:String(v.cid||'').replace(/\D/g,''),name:String(v.name||'').replace(/#/g,' ').replace(/\s+/g,' ').trim(),
    dob:ok&&iso(t)<=TODAY?iso(t):'',sex:['1','M','ชาย'].includes(x)?'ชาย':['2','F','หญิง'].includes(x)?'หญิง':''}};
const byCid=c=>{c=String(c||'').replace(/\D/g,'');return c?D.P.findIndex((_,k)=>(pt(k).cid||'').replace(/\D/g,'')===c):-1};
/* ปุ่มอ่านบัตรในฟอร์มเพิ่มผู้ป่วยใหม่: เติม ชื่อ เลขบัตร วันเกิด เพศ ให้ เหลือ HN กับสิทธิ์ที่ต้องใส่เอง */
async function cardToForm(o){
  const msg=(c,t)=>{$('#nCard',o).innerHTML=`<div class="${c}">${t}</div>`},b=$('#nRead',o);
  if(typeof window.HD_CARD_READER!=='function')return msg('warn','ยังไม่ได้ต่อเครื่องอ่านบัตร พิมพ์ข้อมูลเองได้เลย');
  b.disabled=true;msg('muted','กำลังอ่านบัตร…');let v=null;try{v=cardData(await window.HD_CARD_READER()||{})}catch(e){}
  if(!o.isConnected)return;b.disabled=false;
  if(!v||!v.cid)return msg('bad','อ่านบัตรไม่สำเร็จ ตรวจว่าเสียบบัตรถูกด้าน แล้วกดอีกครั้ง หรือพิมพ์เอง');
  const i=byCid(v.cid);if(i>=0)return msg('bad',`บัตรนี้มีในทะเบียนแล้ว HN <b>${esc(pt(i).hn)}</b> ${esc(pt(i).name)}`);
  /* ใส่ทับทุกช่องของบัตร ข้อมูลบัตรสองใบจึงไม่ปนกัน */
  $('#nN',o).value=v.name;$('#nC',o).value=v.cid;$('#nB',o).value=v.dob;$('#nS',o).value=v.sex;$('#nErr',o).innerHTML='';
  const no=[[v.name,'ชื่อ - สกุล'],[v.dob,'วันเกิด'],[v.sex,'เพศ']].filter(x=>!x[0]).map(x=>x[1]);
  msg(no.length?'warn':'ok',no.length?`อ่านบัตรแล้ว แต่ไม่ได้ ${no.join(', ')} กรอกเองให้ครบ`:'อ่านบัตรแล้ว ใส่ HN และเลือกสิทธิ์ต่อ');
  ($('#nH',o).value.trim()?$('#nR',o):$('#nH',o)).focus();
}
/* เพิ่มผู้ป่วยใหม่ที่ไม่อยู่ในระบบเบิก (โปรแกรมเดิม: เพิ่มผู้ป่วยนอกระบบ) */
async function newPatient(hn0='',ref=null){let box;
  const v=await ask({title:ref?'รับผู้ป่วยส่งต่อ':'เพิ่มผู้ป่วยใหม่',body:`<p class="muted" style="margin:0 0 8px">${ref?`ส่งมาจากโรงพยาบาล <b class="num">${esc(ref.hreg)}</b> · HNR <b class="num">${esc(ref.hnr)}</b>`:'ผู้ป่วยที่ยังไม่อยู่ในทะเบียน เช่น จ่ายเอง หรือสิทธิ์อื่นๆ'}</p>
    <button type="button" class="btn card" id="nRead"><span class="cic" aria-hidden="true"></span>อ่านบัตร</button>
    <div id="nCard" class="mt2" role="status"></div>
    <label class="f mt2">${ref?'HN ของหน่วยเรา':'HN'} *<input class="in num" id="nH" value="${esc(hn0)}" inputmode="numeric" autofocus></label>
    <label class="f mt2">ชื่อ - สกุล *<input class="in" id="nN"></label>
    <label class="f mt2">เลขประจำตัวประชาชน<input class="in num" id="nC" inputmode="numeric" maxlength="17" value="${esc(ref?.cid||'')}"></label>
    <div class="row mt2 nrow"><label class="f">ว/ด/ป เกิด<input class="in" type="date" id="nB" max="${TODAY}"></label>
      <label class="f">เพศ<select class="in" id="nS"><option value=""></option><option>ชาย</option><option>หญิง</option></select></label>
      <label class="f">สิทธิ์ *<select class="in" id="nR">${ref?'<option value="">— เลือก —</option>':''}${Object.keys(RTN).map(k=>`<option value="${k}" ${!ref&&k==='X'?'selected':''}>${k} ${RTN[k]}</option>`).join('')}</select></label></div>
    <div class="row mt2 two2"><label class="f">พยาบาล${whoSel('nNr','nur')}</label><label class="f">แพทย์${whoSel('nDr','doc')}</label></div>
    <div class="f mt2"><span class="muted">รูปผู้ป่วย</span><div id="nI"></div></div>
    <div id="nErr" class="mt2"></div>`,
    onOpen:o=>{box=imgBox($('#nI',o),[],1);enterNext(o);$('#nRead',o).onclick=()=>cardToForm(o)},
    buttons:[{label:'ยกเลิก',value:null,cancel:true},{label:'เพิ่มผู้ป่วย',cls:'pri',
      check:o=>{const h=$('#nH',o).value.trim(),n=$('#nN',o).value.trim();const e=!h?'กรอก HN':!n?'กรอกชื่อ - สกุล':D.P.some(p=>p[0]===h)?'HN นี้มีในทะเบียนแล้ว':!$('#nR',o).value?'เลือกสิทธิ์':byCid($('#nC',o).value)>=0?'เลขบัตรนี้มีในทะเบียนแล้ว HN '+esc(pt(byCid($('#nC',o).value)).hn):'';
        $('#nErr',o).innerHTML=e?`<div class="bad">${e}</div>`:'';return !e},
      value:o=>({hn:$('#nH',o).value.trim(),name:$('#nN',o).value.trim(),cid:$('#nC',o).value.trim(),dob:$('#nB',o).value,sex:$('#nS',o).value,right:$('#nR',o).value,dr:$('#nDr',o).value,nr:$('#nNr',o).value})}]});
  if(!v)return;
  try{v.img=(await box.save())[0]}catch(e){await imgFail()}
  addPt(v,ref);
  await info(ref?'รับผู้ป่วยส่งต่อแล้ว':'เพิ่มผู้ป่วยแล้ว',`HN <b>${esc(v.hn)}</b> ${esc(v.name)} สิทธิ์ ${rtTag(v.right)} ${RTN[v.right]}<br>รับเข้าเตียงได้จากปุ่ม เลือกผู้ป่วย ในหน้าบันทึก HD`);
  if(PT_EDIT)ptForm(D.P.length-1);else{regTab='reg';renderReg()}
}
const CM=['วินิจฉัย acute MI หรือ unstable angina','ทำ Coronary angioplasty หรือ CABG','วินิจฉัย Cerebrovascular accident','วินิจฉัย PVD หรือทำ amputation','วินิจฉัย Congestive heart failure','วินิจฉัย hypertension หรือได้รับยารักษา','วินิจฉัยเบาหวาน หรือได้รับการรักษา','วินิจฉัย COPD','วินิจฉัย Asthma','วินิจฉัย Pulmonary tuberculosis','วินิจฉัยมะเร็ง','วินิจฉัย Cirrhosis','การสูบบุหรี่'];
function ptBody(i){
  const p=i==null?{hn:'',name:'',right:'',status:'active'}:pt(i);const o=S.pts[p.hn]||{};const cm=o.cm||{};
  const sel=(id,l,opts,v,c='')=>`<label class="f ${c}"><span>${l}</span><select class="in" id="${id}"><option value=""></option>${opts.map(x=>`<option ${x===v?'selected':''}>${x}</option>`).join('')}</select></label>`;
  const inp=(id,l,v,t='text',c='',x='')=>`<label class="f ${c}"><span>${l}</span><input class="in" id="${id}" type="${t}" value="${esc(v??'')}" ${x}></label>`;
  const box=(id,v,l,x='')=>`<input class="in num" id="${id}" value="${esc(v??'')}" aria-label="${l}" ${x}>`;
  const hc=S.recs.filter(r=>r.pi===i&&r.hct!=null).sort((a,b)=>b.date.localeCompare(a.date));
  const rq='<b class="rq">*</b>';
  return `<div class="tabs" id="ptT"><button type="button" class="on" data-p="a">ข้อมูลผู้ป่วย/การวินิจฉัย</button><button type="button" data-p="b">การรักษาและส่งต่อ</button><button type="button" data-p="c">Laboratory</button></div>
    <div class="sheet">
    <div data-pp="a">
     <div class="pt1">
      <div class="pa">
        ${inp('fName','ชื่อ - สกุล '+rq,p.name,'text','c6')}
        ${inp('fCid','เลขประจำตัวประชาชน',o.cid,'text','c4','inputmode="numeric" maxlength="17" placeholder="_-____-_____-__-_"')}${inp('fDob','ว/ด/ป เกิด',o.dob,'date','c2')}
        ${inp('fAmp','อำเภอ/เขต',o.amp,'text','c2')}${inp('fProv','จังหวัด',o.prov,'text','c2')}${inp('fZip','รหัสไปรษณีย์',o.zip,'text','c2','inputmode="numeric" maxlength="5"')}
        ${inp('fTel','ตัวผู้ป่วย',o.tel,'text','c3','inputmode="tel"')}${inp('fTel2','ผู้ติดต่อแทน',o.tel2,'text','c3','inputmode="tel"')}
      </div>
      <div class="pb">
        ${sel('fSex','เพศ '+rq,['ชาย','หญิง'],o.sex)}${sel('fMar','สถานภาพสมรส '+rq,['โสด','สมรส','หม้าย','หย่า','แยกกันอยู่'],o.mar)}${sel('fNat','สัญชาติ '+rq,['ไทย','อื่นๆ'],o.nat??'ไทย')}${inp('fJob','อาชีพ '+rq,o.job)}
        ${inp('fInc','รายได้ครัวเรือนผู้ป่วย/เดือน '+rq,o.inc)}${inp('fPay','ผู้จ่ายค่ารักษา '+rq,o.pay)}${sel('fRt','สิทธิ',Object.keys(RTN).map(k=>k+' '+RTN[k]),p.right?p.right+' '+RTN[p.right]:'','c2')}
        <div class="hdbox c3">
          <div class="hdr"><span class="bl">สิทธิ HD</span>${inp('fHs','เริ่ม',o.hs,'date')}${inp('fHe','สิ้นสุด',o.he,'date')}</div>
          <div class="rfr"><span class="bl">refer</span>${inp('fRf','จาก รพ.',o.rf)}${inp('fRfT','ประเภท',o.rfT)}${inp('fRfS','เริ่ม',o.rfS,'date')}${inp('fRfE','สิ้นสุด',o.rfE,'date')}<button type="button" class="btn sm act" id="rfPull">ดึง</button></div>
        </div>
        <div class="upd"><span>ปรับปรุงครั้งสุดท้ายเมื่อ</span><input class="in num" readonly value="${o.upd?th(o.upd)+' '+(o.updT||''):'/ /  :'}" aria-label="ปรับปรุงครั้งสุดท้ายเมื่อ"><input class="in" readonly value="${esc(o.by||'')}" aria-label="ผู้ปรับปรุง"></div>
        <div class="f c2"><span>หน่วยไตเทียมอื่นที่ไปรักษา</span><div class="two">${box('fOth1',o.oth1,'หน่วยไตเทียมอื่น 1')}${box('fOth2',o.oth2,'หน่วยไตเทียมอื่น 2')}</div></div>
        ${inp('fDz','ผู้ป่วยมีโรคประจำตัว',o.dz,'text','c2')}
      </div>
     </div>
     <hr class="ptline">
     <div class="ptlow">
      <div class="lowl">
        <div class="rrt"><div class="rr3 rrh"><span>การรักษาทดแทนไต</span><span>รักษาที่ ร.พ.</span><span>ปี พ.ศ./เดือน</span></div>
          ${[['PD','Peritoneal Dialysis',o.pdH,o.pd],['HD','Hemodialysis',o.hdH,o.hd],['KT','Kidney Transplant',o.ktH,o.kt]].map(([k,l,h,y])=>`<div class="rr3"><span>${l}</span>${box('f'+k+'h',h,l+' รักษาที่ ร.พ.')}${box('f'+k,y,l+' ปี พ.ศ./เดือน','placeholder="/"')}</div>`).join('')}</div>
        <div class="dmbox">
          <div class="dmr"><span>ภาวะไตวายเรื้อรัง จาก DM</span><div class="rad"><label><input type="radio" name="fDM" value="ใช่" ${o.dm==='ใช่'?'checked':''}>ใช่</label><label><input type="radio" name="fDM" value="ไม่ใช่" ${o.dm==='ไม่ใช่'?'checked':''}>ไม่ใช่</label></div></div>
          <div class="dmr"><span>และสาเหตุคือ (เลือกข้อเดียว) ${rq}</span>${box('fCause',o.cause,'สาเหตุ')}</div>
          ${box('fCauseT',o.causeT,'รายละเอียดสาเหตุ')}
        </div>
        <div class="saverow"><label class="f">บันทึกโดย<input class="in" id="fBy" value="${esc(o.by||'')}"></label><button type="button" class="btn ok act" id="hSave">บันทึก/ปรับปรุง</button></div>
        ${p.status==='active'?'<div class="outrow"><button type="button" class="act" data-out="จำหน่าย">จำหน่าย</button><button type="button" class="act" data-out="ส่งต่อ">ส่งต่อ</button></div>':`<div class="outrow"><button type="button" class="act" data-out="รับกลับ">รับกลับเข้ารักษา</button></div><p class="muted" style="margin:4px 0 0">${esc(o.outType||'จำหน่าย / ส่งต่อ')} ${o.outD?th(o.outD):''}</p>`}
      </div>
      <div class="cmbx"><div class="cmh"><div class="cmt">Co-morbid conditions<br><small>อาการหรือการวินิจฉัยภายใน 10 ปี</small></div><span>ปี พ.ศ./เดือน</span></div>
        <div class="cm">${CM.map((c,k)=>`<span>${c===CM[10]?`${c} (ชนิด <input class="in sm" id="fCancer" value="${esc(o.cancer||'')}" aria-label="ชนิดมะเร็ง">)`:c}</span><input class="in num" data-cm="${k}" value="${esc(cm[k]||'')}" placeholder="/" aria-label="${c} ปี พ.ศ./เดือน">`).join('')}</div></div>
     </div>
    </div>
    <div data-pp="b" class="hide"><div class="ptf">${inp('fRt2','ส่งต่อไปที่',o.rt2,'text','s2')}${inp('fOutWhy','เหตุผลที่จำหน่าย / ส่งต่อ',o.outWhy,'text','s2')}</div>
      <p class="muted mt2">สถานะ: ${p.status==='active'?'ฟอกอยู่':esc(o.outType||'จำหน่าย / ส่งต่อ')+(o.outD?' '+th(o.outD):'')}</p></div>
    <div data-pp="c" class="hide"><div class="tw"><table class="g"><thead><tr><th>วันที่</th><th class="n">Hct (%)</th></tr></thead><tbody>${hc.map(r=>`<tr style="cursor:default"><td class="num">${th(r.date)}</td><td class="n num">${r.hct}</td></tr>`).join('')||'<tr><td colspan="2" class="empty">ยังไม่มีผลตรวจ</td></tr>'}</tbody></table></div></div>
    </div>`;
}
const ptTabs=root=>$$('#ptT button',root).forEach(b=>b.onclick=()=>{$$('#ptT button',root).forEach(x=>x.classList.toggle('on',x===b));$$('[data-pp]',root).forEach(x=>x.classList.toggle('hide',x.dataset.pp!==b.dataset.p))});
/* คลิกชื่อในทะเบียน: เปิดข้อมูลในหน้าทะเบียน */
function ptForm(i){if(!PT_EDIT)return;regPt=i;go('reg/p')}

/* ================= ระบบน้ำ: ตารางตรวจสอบระบบน้ำบริสุทธิ์ (ตามแบบฟอร์มกระดาษ PRETREATMENT / ระบบ RO) =================
   ชนิดช่อง: n ตัวเลข, io แรงดันเข้า/ออก, drop:<io> แรงดันลด = เข้า − ออก (คิดให้), calc:<สูตร>, ok:<ดี>/<ไม่ดี> */
const IO=(k,l)=>[[k,'แรงดันน้ำเข้า/ออก (Inlet/Outlet)','','psi','io'],[k+'d','แรงดันลด (Pressure drop)','<10','psi','drop:'+k]];
const CLK=k=>[k,'นาฬิกาตั้งเวลา (เวลาปัจจุบัน)','ตรง/ไม่ตรง','','ok:ตรง/ไม่ตรง'];
const WSEC=[
 ['PRETREATMENT',[
  ['Raw water pressure',[['raw','แรงดันน้ำดิบก่อนลงถัง','','psi','n']]],
  ['Chlorination unit',[['clp','ปั๊มจ่ายคลอรีน','ปกติ/ไม่ปกติ','','ok:ปกติ/ไม่ปกติ'],['orp','ORP meter','','mV','n'],['clt','Tank Chlorine level','','liter','n'],['clw','ปริมาณคลอรีนในน้ำ','0.3-0.5','ppm','n']]],
  ['Feed pump',[['fp1','ปั๊มจ่ายน้ำ 1','>40','psi','n'],['fp2','ปั๊มจ่ายน้ำ 2','>40','psi','n']]],
  ['ถังเก็บน้ำดิบ',[['rtk','การทำงานของชุดควบคุม','ปกติ/ไม่ปกติ','','ok:ปกติ/ไม่ปกติ']]],
  ['Multimedia',[...IO('mm'),CLK('mmc')]],
  ['Softener',[...IO('sf'),CLK('sfc'),['salt','ระดับเกลือในถัง','ปกติ/ไม่ปกติ','','ok:ปกติ/ไม่ปกติ'],['hard','ความกระด้างของน้ำ (Total Hardness)','<17.1','mg/L','n']]],
  ['Activated carbon 1',[...IO('c1'),CLK('c1c'),['c1r','ปริมาณคลอรีน (Residual Chlorine)','<0.1','mg/L','n']]],
  ['Activated carbon 2',[...IO('c2'),CLK('c2c'),['c2r','ปริมาณคลอรีน (Residual Chlorine)','<0.1','mg/L','n']]],
  ['5 Micron filter',[...IO('m5')]]]],
 ['ระบบ RO',[
  ['Pressure',[['rin','Inlet Pressure','','psi','n'],['rfd','RO Feed Pressure','<200','psi','n'],['rcp','Concentrate Pressure','','psi','n']]],
  ['Flow Meter',[['qp','Permeate Flow (QP)','','L/hr','n'],['qc','Concentrate Flow (QC)','','L/hr','n'],['qr','Recycle Flow','','L/hr','n'],['rcv','% Recovery (QP/QP+QC)','','%','calc:rcv'],['srj','% Salt Rejection (CD1-CD2/CD1)','','%','calc:srj']]],
  ['Conductivity 1',[['cd1','Conductivity Raw water (CD1)','','uS/cm','n']]],
  ['Conductivity 2',[['cd2','Conductivity RO (CD2)','<25','uS/cm','n']]],
  ['ถังเก็บน้ำ RO',[['rotk','การทำงานของชุดควบคุม','ปกติ/ไม่ปกติ','','ok:ปกติ/ไม่ปกติ']]],
  ['Circulation Pump',[['cp1','Circulation Pump 1','30-80','psi','n'],['cp2','Circulation Pump 2','30-80','psi','n']]],
  ['Supply-RO UV',[['uvs','ไฟหลอด UV','ติด/ดับ','','ok:ติด/ดับ']]],
  ['Supply 0.2 micron Filter (ขาไป)',[...IO('sp')]],
  ['Return-RO UV',[['uvr','ไฟหลอด UV','ติด/ดับ','','ok:ติด/ดับ']]],
  ['Return 0.2 micron Filter (ขากลับ)',[...IO('rp')]],
  ['การรั่วซึมของระบบท่อ',[['leak','การรั่วซึมของระบบท่อ','รั่ว/ไม่รั่ว','','ok:ไม่รั่ว/รั่ว']]]]]];
const WITEMS=WSEC.flatMap(([,gs])=>gs.flatMap(([,its])=>its));
/* ตรวจค่าปกติ: <a, >a, a-b  คืน true = นอกเกณฑ์ */
function wBad(std,v){const n=num(v);if(n==null||!std)return false;
  let m;if(m=/^<\s*([\d.]+)$/.exec(std))return !(n<+m[1]);if(m=/^>\s*([\d.]+)$/.exec(std))return !(n>+m[1]);
  if(m=/^([\d.]+)\s*-\s*([\d.]+)$/.exec(std))return n<+m[1]||n>+m[2];return false}
/* ค่าที่คิดให้ */
function wCalc(t,V){const g=k=>num(V[k]);
  if(t.startsWith('drop:')){const k=t.slice(5),a=g(k+'_i'),b=g(k+'_o');return a!=null&&b!=null?String(+(a-b).toFixed(2)):''}
  if(t==='calc:rcv'){const a=g('qp'),b=g('qc');return a!=null&&b!=null&&a+b>0?(a/(a+b)*100).toFixed(1):''}
  if(t==='calc:srj'){const a=g('cd1'),b=g('cd2');return a!=null&&b!=null&&a>0?((a-b)/a*100).toFixed(1):''}
  return ''}
const wDone=(it,V)=>{const t=it[4];if(t==='io')return V[it[0]+'_i']!=null&&V[it[0]+'_i']!==''&&V[it[0]+'_o']!=null&&V[it[0]+'_o']!=='';if(t==='n'||t.startsWith('ok'))return V[it[0]]!=null&&V[it[0]]!=='';return null};
const wIsBad=(it,V)=>{const t=it[4];if(t.startsWith('ok'))return V[it[0]]==='N';if(t==='n')return wBad(it[2],V[it[0]]);if(t.startsWith('drop')||t.startsWith('calc'))return wBad(it[2],wCalc(t,V));return false};
let wTab='day',wDay=null,wMon=null;
function renderWater(){
  wMon=wMon||TODAY.slice(0,7);
  $('#main').innerHTML=`<div class="tabs wtabs3"><button type="button" data-w="day" class="${wTab==='day'?'on':''}">บันทึกประจำวัน</button><button type="button" data-w="mon" class="${wTab==='mon'?'on':''}">ตารางรายเดือน</button><button type="button" data-w="graph" class="${wTab==='graph'?'on':''}">กราฟรายวัน</button></div><div class="sheet" id="wSheet"></div>`;
  $$('[data-w]').forEach(b=>b.onclick=()=>{wTab=b.dataset.w;wgFresh=false;renderWater()});
  wTab==='day'?waterDay():wTab==='graph'?waterGraph():waterMon();
}
/* วันที่ยังไม่ได้ตรวจ (ต้องตรวจทุกวัน) ของเดือนนั้น นับถึงวันนี้ */
const wMiss=mon=>{const [y,m]=mon.split('-').map(Number);const nd=new Date(y,m,0).getDate();const out=[];for(let d=1;d<=nd;d++){const k=mon+'-'+pad(d);if(k>TODAY)break;if(!S.water[k])out.push(k)}return out};
function waterPick(){
  const mon=TODAY.slice(0,7),miss=wMiss(mon);
  $('#wSheet').innerHTML=`<div class="wpick">
    <h3 style="font-size:17px;margin:0">เลือกวันที่ตรวจก่อน</h3>
    <p class="muted" style="margin:4px 0 12px">ระบบน้ำต้องตรวจทุกวัน เลือกวันแล้วรายการตรวจจะขึ้นให้กรอก</p>
    <div class="row"><label class="f" style="flex:1;min-width:180px">วันที่ตรวจ<input class="in" type="date" id="wD" max="${TODAY}"></label></div>
    ${miss.length?`<div class="bad mt"><b>เดือนนี้ยังไม่ได้ตรวจ ${miss.length} วัน</b> กดเพื่อกรอกย้อนหลัง<div class="wmiss mt2">${miss.map(d=>`<button type="button" class="btn sm" data-md="${d}">${thS(d)}</button>`).join('')}</div></div>`:'<div class="ok mt">เดือนนี้ตรวจครบทุกวันแล้ว</div>'}
  </div>`;
  const go=d=>{if(d){wDay=d;waterDay()}};
  $('#wD').onchange=e=>go(e.target.value);$$('[data-md]').forEach(b=>b.onclick=()=>go(b.dataset.md));
}
function waterDay(){
  if(!wDay)return waterPick();
  const rec=S.water[wDay];const V={...(rec?.v||{})};
  const CALCN={'calc:rcv':'คำนวณจาก QP และ QC','calc:srj':'คำนวณจาก CD1 และ CD2 (กรอกที่ Conductivity 1, 2)'};
  const unitT=it=>{const t=it[4];return [it[2]&&!t.startsWith('ok')&&'ค่าปกติ '+it[2],t.startsWith('drop')&&'คำนวณจาก เข้า − ออก',CALCN[t]].filter(Boolean).join(' · ')};
  const ctl=it=>{const [k,,,u,t]=it;
    if(t==='n')return `<div class="wv"><input class="in num" data-k="${k}" value="${esc(V[k]??'')}" inputmode="decimal" aria-label="${esc(it[1])}"><span class="wu">${u}</span></div>`;
    if(t==='io')return `<div class="wv io"><input class="in num" data-k="${k}_i" value="${esc(V[k+'_i']??'')}" inputmode="decimal" placeholder="เข้า" aria-label="แรงดันน้ำเข้า"><span>/</span><input class="in num" data-k="${k}_o" value="${esc(V[k+'_o']??'')}" inputmode="decimal" placeholder="ออก" aria-label="แรงดันน้ำออก"><span class="wu">${u}</span></div>`;
    if(t.startsWith('ok')){const [g,b]=t.slice(3).split('/');return `<div class="wv"><div class="seg" data-k="${k}"><button type="button" data-v="Y" class="${V[k]==='Y'?'on':''}">${g}</button><button type="button" data-v="N" class="${V[k]==='N'?'on bad':''}">${b}</button></div></div>`}
    return `<div class="wv"><input class="in num calc" data-c="${k}" readonly tabindex="-1" placeholder="อัตโนมัติ" aria-label="${esc(it[1])} (คิดให้)"><span class="wu">${u}</span></div>`};
  $('#wSheet').innerHTML=`<div class="wat">
    <div class="wtop"><label class="f">วันที่ตรวจ<input class="in" type="date" id="wD" value="${wDay}" max="${TODAY}"></label><button class="btn" id="wBack" type="button" style="align-self:flex-end">เลือกวันอื่น</button><label class="f">ผู้ตรวจสอบ *${staffSel('wBy',rec?.by)}</label></div>
    ${rec?`<div class="ok">ส่งแล้ว ${fmtAt(rec.at)} โดย ${esc(rec.by)} จาก${rec.from} · แก้แล้วกดส่งใหม่ได้</div>`:''}
    ${WSEC.map(([sec,gs])=>`<h3 class="wsec">${sec}</h3><div class="wcols">${gs.map(([g,its])=>`<div class="wgrp"><div class="wgh">${esc(g)}</div>${its.map(it=>`<div class="wrow" data-row="${it[0]}"><div class="wl">${esc(it[1])}<small>${esc(unitT(it))}</small></div>${ctl(it)}</div>`).join('')}</div>`).join('')}</div>`).join('')}
    <div class="wbar"><span id="wCnt"></span><button class="btn pri" id="wSend" type="button">ส่งไปที่คอม</button></div></div>`;
  const root=$('#wSheet');enterNext(root);
  const read=()=>{$$('[data-k]',root).forEach(e=>{if(e.classList.contains('seg'))return;V[e.dataset.k]=e.value.trim()})};
  const draw=()=>{read();let done=0,tot=0,bad=0;
    WITEMS.forEach(it=>{const t=it[4];if(t.startsWith('drop')||t.startsWith('calc')){const c=$('[data-c="'+it[0]+'"]',root);c.value=wCalc(t,V)}
      const d=wDone(it,V);if(d!=null){tot++;if(d)done++}const b=wIsBad(it,V);if(b)bad++;$('[data-row="'+it[0]+'"]',root).classList.toggle('bad',b)});
    $('#wCnt').innerHTML=`กรอกแล้ว <b class="num">${done}/${tot}</b>${bad?` · <span class="badt">นอกเกณฑ์ ${bad}</span>`:''}`};
  root.addEventListener('input',draw);
  $$('.seg',root).forEach(sg=>$$('button',sg).forEach(b=>b.onclick=()=>{const k=sg.dataset.k;V[k]=V[k]===b.dataset.v?'':b.dataset.v;
    $$('button',sg).forEach(x=>{x.classList.toggle('on',V[k]===x.dataset.v);x.classList.toggle('bad',V[k]==='N'&&x.dataset.v==='N')});draw()}));
  $('#wD').onchange=e=>{if(e.target.value){wDay=e.target.value;waterDay()}};
  $('#wBack').onclick=()=>{wDay=null;waterPick()};
  $('#wSend').onclick=async()=>{read();const by=$('#wBy').value.trim();
    if(!by){await info('ยังส่งไม่ได้','กรอกชื่อผู้ตรวจสอบก่อน');$('#wBy').focus();return}
    const miss=WITEMS.filter(it=>wDone(it,V)===false),bads=WITEMS.filter(it=>wIsBad(it,V));
    const name=it=>{const g=WSEC.flatMap(([,gs])=>gs).find(([,its])=>its.includes(it))[0];return esc(g===it[1]?g:g+' · '+it[1])};
    if(!await confirmBox('ส่งผลตรวจระบบน้ำ',`วันที่ ${th(wDay)} โดย ${esc(by)}
      ${bads.length?`<div class="bad mt2"><b>นอกเกณฑ์ ${bads.length} รายการ</b><br>${bads.map(name).join('<br>')}</div>`:'<div class="ok mt2">ทุกค่าอยู่ในเกณฑ์</div>'}
      ${miss.length?`<p class="muted mt2">ยังไม่ได้กรอก ${miss.length} รายการ</p>`:''}`,'ส่ง'))return;
    const keep={};Object.keys(V).forEach(k=>{if(V[k]!=='')keep[k]=V[k]});
    S.water[wDay]={by,at:new Date().toISOString(),from:DEV(),v:keep,hcode:S.hcode};localStorage.setItem('hd2By:'+S.hcode,by);save();waterDay();toTop()};
  draw();
}
/* ----- กราฟรายวัน: คลอรีน ความกระด้าง Conductivity น้ำดิบ (แยกกราฟละหน่วย ไม่ใช้แกนคู่) ----- */
const WG=[
  {t:'ปริมาณคลอรีนในน้ำ (Chlorination unit)',u:'ppm',lo:0.3,hi:0.5,s:[{k:'clw',n:'คลอรีนในน้ำ',c:'#4F7FE0'}]},
  {t:'ความกระด้างของน้ำ (Total Hardness)',u:'mg/L',hi:17.1,s:[{k:'hard',n:'Total Hardness',c:'#4F7FE0'}]},
  {t:'Conductivity Raw water (CD1)',u:'uS/cm',s:[{k:'cd1',n:'CD1',c:'#4F7FE0'}]}];
/* นอกเกณฑ์: ต่ำกว่า lo หรือ ตั้งแต่ hi ขึ้นไป (เกณฑ์ "<17.1" = 17.1 ก็ไม่ผ่าน, ช่วง 0.3-0.5 = เกิน 0.5 ไม่ผ่าน) */
const wgOut=(g,v)=>v!=null&&((g.lo!=null&&v<g.lo)||(g.hi!=null&&(g.lo!=null?v>g.hi:v>=g.hi)));
const wgLim=g=>g.lo!=null&&g.hi!=null?`เกณฑ์ ${fmtN(g.lo)}–${fmtN(g.hi)}`:g.hi!=null?`เกณฑ์ น้อยกว่า ${fmtN(g.hi)}`:'ยังไม่มีเกณฑ์';
let wgFresh=false;
const niceMax=v=>{if(!(v>0))return 1;const p=Math.pow(10,Math.floor(Math.log10(v)));const f=v/p;return (f<=1?1:f<=2?2:f<=2.5?2.5:f<=5?5:10)*p};
const fmtN=v=>v==null?'-':(Math.abs(v)<10?+v.toFixed(2):Math.abs(v)<100?+v.toFixed(1):Math.round(v)).toLocaleString('th-TH');
/* กราฟเส้นมีตัวเลขบนจุด ใช้ร่วมกันทั้งระบบน้ำและสต็อก: g = {t,u,lo,hi,loT,out,s:[{k,n,c}]}, days = แกนนอน, val(วัน,คีย์)
   o2: tick(i,W) ป้ายแกนนอน · head(d) หัวป้ายค่า · none(d) ข้อความวันที่ไม่มีค่า · zero:false = ไม่เขียนเลข 0 บนจุด */
function lineChart(box,g,days,val,o2={}){
    const nd=days.length,out=v=>g.out?v!=null&&g.out(v):wgOut(g,v);
    const W=Math.max(280,box.clientWidth),H=W<560?230:280,L=W<560?14:24,R=W<560?14:24,T=30,B=30,pw=W-L-R,ph=H-T-B;
    const all=days.flatMap(d=>g.s.map(s=>val(d,s.k))).filter(v=>v!=null);const mx=Math.max(...all,g.hi!=null?g.hi*1.2:g.lo!=null?g.lo*1.2:0),st=niceMax(mx/4)||1,nt=Math.max(1,Math.ceil(mx/st-1e-9)),ym=st*nt;
    const X=i=>L+(nd===1?pw/2:i*pw/(nd-1)),Y=v=>T+ph-(Math.min(v,ym)/ym)*ph;
    let o=`<svg viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" role="img" aria-label="${esc(g.t)} ${o2.aria||'รายวัน'}">`;
    for(let k=0;k<=nt;k++){const v=st*k,yy=Y(v);o+=`<line x1="${L}" x2="${W-R}" y1="${yy}" y2="${yy}" class="${k?'gl':'base'}"/>`}
    const step=W<560?7:nd>20?2:1;days.forEach((d,i)=>{const tk=o2.tick?o2.tick(i,W):i%step===0||(i===nd-1&&(nd-1)%step>=step/2)?i+1:'';if(tk!=='')o+=`<line x1="${X(i)}" x2="${X(i)}" y1="${T+ph}" y2="${T+ph+5}" class="tk"/><text x="${X(i)}" y="${H-6}" class="ax" text-anchor="middle">${tk}</text>`});
    if(g.lo!=null&&g.hi!=null)o+=`<rect x="${L}" y="${Y(g.hi)}" width="${pw}" height="${Y(g.lo)-Y(g.hi)}" class="band"/>`;
    [[g.hi,g.lo!=null?'สูงสุด ':'เกณฑ์ ',-5],[g.lo,g.loT||'ต่ำสุด ',g.loT?-5:14]].forEach(([v,t,dy])=>{if(v==null)return;const yy=Y(v);o+=`<line x1="${L}" x2="${W-R}" y1="${yy}" y2="${yy}" class="lim"/>`;if(!g.loT||W>=560)o+=`<text x="${W-R}" y="${yy+dy}" class="limt" text-anchor="end">${t}${fmtN(v)}</text>`});
    g.s.forEach(s=>{let p='';let pen=false;days.forEach((d,i)=>{const v=val(d,s.k);if(v==null)return;p+=(pen?'L':'M')+X(i).toFixed(1)+' '+Y(v).toFixed(1);pen=true});
      o+=`<path d="${p}" fill="none" stroke="${s.c}" stroke-width="2.5" stroke-linejoin="round" stroke-linecap="round"/>`;
      /* ตัวเลขบนทุกจุด (แบบในรูป) ถ้าจอแคบจนชนกัน ข้ามตัวที่ชน ส่วนจุดนอกเกณฑ์แสดงเสมอ */
      let lastX=-1e9;
      days.forEach((d,i)=>{const v=val(d,s.k);if(v==null)return;const over=out(v);const cx=X(i),cy=Y(v);
        o+=over?`<circle cx="${cx}" cy="${cy}" r="6" class="over"/>`:`<circle cx="${cx}" cy="${cy}" r="4.5" fill="${s.c}" stroke="#fff" stroke-width="1.5"/>`;
        if(v===0&&o2.zero===false)return;const t=fmtN(v),w=t.length*7+6;if((!over||g.loT)&&cx-lastX<w)return;lastX=cx;
        o+=`<text x="${cx}" y="${cy-10}" class="pv${over?' pvo':''}" fill="${s.c}" text-anchor="middle">${t}</text>`})});
    o+=`<line class="xh" x1="0" x2="0" y1="${T}" y2="${T+ph}" visibility="hidden"/><rect x="${L-8}" y="0" width="${pw+16}" height="${H}" fill="transparent" class="hit"/></svg><div class="wgtip" hidden></div>`;
    box.innerHTML=o;
    const svg=$('svg',box),tip=$('.wgtip',box),xh=$('.xh',svg);
    const at=ev=>{const r=svg.getBoundingClientRect();const x=(ev.clientX-r.left)*W/r.width;return Math.max(0,Math.min(nd-1,Math.round((x-L)/(nd===1?1:pw/(nd-1)))))};
    const show=ev=>{const i=at(ev),d=days[i];const vs=g.s.map(s=>({s,v:val(d,s.k)}));xh.setAttribute('x1',X(i));xh.setAttribute('x2',X(i));xh.setAttribute('visibility','visible');
      tip.innerHTML=`<b>${o2.head?o2.head(d):thS(d)+'/'+(+d.slice(0,4)+543)}</b>${o2.none&&o2.none(d)?`<div class="muted">${o2.none(d)}</div>`:vs.map(({s,v})=>`<div>${g.s.length>1?`<i style="background:${s.c}"></i>${esc(s.n)} `:''}<b class="num">${fmtN(v)}</b> ${g.u}${out(v)?` <span class="wgbad">⚠ ${g.loT?'ถึงจุดสั่งซื้อ':'นอกเกณฑ์'}</span>`:''}</div>`).join('')}`;
      tip.hidden=false;const bw=box.clientWidth,tx=X(i)*bw/W;tip.style.left=Math.max(0,Math.min(bw-tip.offsetWidth,tx+12>bw-tip.offsetWidth?tx-tip.offsetWidth-12:tx+12))+'px'};
    const hide=()=>{tip.hidden=true;xh.setAttribute('visibility','hidden')};
    svg.addEventListener('pointermove',show);svg.addEventListener('pointerdown',show);svg.addEventListener('pointerleave',e=>{if(e.pointerType==='mouse')hide()});
}
function waterGraph(){
  /* repo บนคลาวด์: โหลดบันทึกล่าสุดจาก Supabase ก่อนวาด (ทุกครั้งที่เปิดแท็บกราฟ) */
  if(typeof wDbLoad==='function'&&!wgFresh){wgFresh=true;$('#wSheet').innerHTML='<p class="muted">กำลังโหลดข้อมูลระบบน้ำจากฐานข้อมูล…</p>';
    wDbLoad().then(()=>{if(wTab==='graph'&&$('#wSheet'))waterGraph()});return}
  const dbBad=typeof wDbMsg!=='undefined'&&wDbMsg&&wDbMsg.cls==='bad'?`<div class="bad" style="margin-bottom:10px">${esc(wDbMsg.text)}</div>`:'';
  const [y,m]=wMon.split('-').map(Number);const nd=new Date(y,m,0).getDate();const days=[...Array(nd)].map((_,i)=>wMon+'-'+pad(i+1));
  const val=(d,k)=>num(S.water[d]?.v?.[k]);
  $('#wSheet').innerHTML=`${dbBad}<div class="row"><label class="f">เดือน<input class="in" type="month" id="wM" value="${wMon}" max="${TODAY.slice(0,7)}"></label>
    <span class="muted" style="align-self:flex-end">วันที่ไม่ได้ตรวจไม่มีจุด · <span class="wgbad">●</span> นอกเกณฑ์ · แตะหรือชี้ที่กราฟเพื่อดูค่า · ดูตัวเลขทั้งหมดที่ ตารางรายเดือน</span></div>
    <div class="wgs">${WG.map((g,gi)=>{
      const bad=days.filter(d=>g.s.some(s=>wgOut(g,val(d,s.k))));const lim=g.lo!=null||g.hi!=null;
      const has=days.some(d=>g.s.some(s=>val(d,s.k)!=null));
      return `<section class="wg" data-g="${gi}"><div class="wgh"><h3>${esc(g.t)}</h3><span class="muted">${g.u} · ${wgLim(g)}</span></div>
        ${g.s.length>1?`<div class="wgleg">${g.s.map(s=>`<span><i style="background:${s.c}"></i>${esc(s.n)}</span>`).join('')}</div>`:''}
        ${lim?(bad.length?`<div class="wgsum bad"><b>⚠ นอกเกณฑ์ ${bad.length} วัน:</b> ${bad.map(thS).join(', ')}</div>`:has?`<div class="wgsum ok">✓ ไม่มีวันที่นอกเกณฑ์</div>`:''):''}
        ${has?`<div class="wgc"></div>`:`<div class="empty" style="padding:24px 0">เดือนนี้ยังไม่มีบันทึก</div>`}</section>`}).join('')}</div>`;
  $('#wM').onchange=e=>{if(e.target.value){wMon=e.target.value;wgFresh=false;waterGraph()}};
  const draw=()=>$$('.wg').forEach(sec=>{const box=$('.wgc',sec);if(box)lineChart(box,WG[+sec.dataset.g],days,val,{none:d=>S.water[d]?'':'ยังไม่ได้ตรวจ'})});
  draw();
  if(window._wgRO)window._wgRO.disconnect();
  window._wgRO=new ResizeObserver(()=>{if(wTab==='graph'&&$('.wgs'))requestAnimationFrame(draw)});window._wgRO.observe($('.wgs'));
}
function waterMon(){
  const [y,m]=wMon.split('-').map(Number);const nd=new Date(y,m,0).getDate();const days=[...Array(nd)].map((_,i)=>wMon+'-'+pad(i+1));
  const cell=(it,d)=>{const r=S.water[d];if(!r)return d<=TODAY?`<td class="wc" data-d="${d}"></td>`:'<td></td>';const V=r.v,t=it[4];let s='';
    if(t==='io')s=V[it[0]+'_i']!=null||V[it[0]+'_o']!=null?(V[it[0]+'_i']??'')+'/'+(V[it[0]+'_o']??''):'';
    else if(t.startsWith('ok'))s=V[it[0]]==='Y'?'✓':V[it[0]]==='N'?'✗':'';
    else if(t==='n')s=V[it[0]]??'';else s=wCalc(t,V);
    return `<td class="c num wc ${wIsBad(it,V)?'wbad':''}" data-d="${d}" title="กดเพื่อแก้ไขวันนี้">${esc(s)}</td>`};
  $('#wSheet').innerHTML=`<div class="row"><label class="f">เดือน<input class="in" type="month" id="wM" value="${wMon}"></label><span style="align-self:flex-end">ตรวจแล้ว <b class="num">${days.filter(d=>S.water[d]).length}</b> วัน${wMiss(wMon).length?` · <span class="badt">ยังไม่ตรวจ ${wMiss(wMon).length} วัน</span>`:''} <span class="muted">· กดเลขวันหรือช่องไหนก็ได้ เพื่อเปิดแก้ไขวันนั้น</span></span><span style="flex:1"></span><button class="btn" id="wPrint" type="button" style="align-self:flex-end">พิมพ์</button></div>
  <div class="tw mt2 wmon"><table class="g"><thead><tr><th>รายการ</th><th>การตรวจ</th><th class="c">ค่าปกติ</th><th class="c">หน่วย</th>${days.map((d,i)=>`<th class="c wd ${S.water[d]?'has':d<=TODAY?'miss':''}" data-d="${d}" title="${S.water[d]?'ตรวจแล้ว':d<=TODAY?'ยังไม่ตรวจ':''}">${i+1}</th>`).join('')}</tr></thead><tbody>
  ${WSEC.map(([sec,gs])=>`<tr class="wsr"><td colspan="${4+nd}">${sec}</td></tr>${gs.map(([g,its])=>its.map((it,j)=>`<tr>${j===0?`<td rowspan="${its.length}" class="wg">${esc(g)}</td>`:''}<td>${esc(it[1])}</td><td class="c">${esc(it[2])}</td><td class="c">${esc(it[3])}</td>${days.map(d=>cell(it,d)).join('')}</tr>`).join('')).join('')}`).join('')}
  <tr><td colspan="4" class="c"><b>ผู้ตรวจสอบ</b></td>${days.map(d=>`<td class="c wby">${esc(S.water[d]?.by||'')}</td>`).join('')}</tr>
  </tbody></table></div>
  <p class="muted mt2">เลขวันพื้นเขียว = ตรวจแล้ว · พื้นแดง = ยังไม่ตรวจ · ตัวแดง = นอกเกณฑ์ · ✓ ปกติ / ตรง / ติด / ไม่รั่ว · ✗ ไม่ปกติ / ไม่ตรง / ดับ / รั่ว</p>`;
  $('#wM').onchange=e=>{if(e.target.value){wMon=e.target.value;waterMon()}};
  $('#wPrint').onclick=()=>print();
  $$('.wmon [data-d]').forEach(c=>c.onclick=()=>{if(c.dataset.d>TODAY)return;wDay=c.dataset.d;wTab='day';renderWater()});
}

/* ================= ตั้งค่า: ข้อมูลหน่วย (A–S) · แพทย์และยา · อัตราเบิก · สำรองข้อมูล ================= */
/* ชนิดช่อง: t ข้อความ, n ตัวเลข, d วันที่, yn มี/ไม่มี, c ติ๊ก, h รหัสหน่วย, a ข้อความยาว  · ตัวที่ 4 = รายการซ้ำได้ (คน/เครื่อง) */
const DRF=[['ชื่อ-สกุล','t'],['เลขที่ใบประกอบวิชาชีพ','t'],['อายุรแพทย์โรคไต','c'],['กุมารแพทย์โรคไต','c'],['แพทย์ประกาศนียบัตรไตเทียม','c'],['แพทย์สาขาอื่น','c'],['รายละเอียดสาขาอื่น','t']];
const NRF=[['ชื่อ-สกุล','t'],['เลขที่ใบประกอบวิชาชีพ','t'],['พยาบาลผู้เชี่ยวชาญไตเทียม','c'],['พยาบาลอบรมไตเทียม','c'],['พยาบาลวิชาชีพ','c']];
const T=l=>l.split('|').map(x=>{const m=/^(.*):(\w+)$/.exec(x);return m?[m[1],m[2]]:[x,'t']});
const USEC=[
 ['A','ข้อมูลทั่วไปของหน่วยไตเทียม',T('รหัสหน่วยบริการ (HCode) *:h|ชื่อหน่วยไตเทียม|ชื่อสถานพยาบาล|วันที่ปรับปรุงข้อมูลล่าสุด:d|อาคาร|ชั้น|ห้อง|โทรศัพท์|e-mail')],
 ['B','ประเภทการขอรับรอง',T('ประเภทการขอรับรอง (ใส่ได้มากกว่า 1):a|วันที่สิ้นอายุการรับรอง:d|วันที่เริ่มดำเนินการ:d')],
 ['C','ผู้บริหารและผู้ประสานงาน',T('แพทย์หัวหน้าหน่วยไตเทียม|แพทย์ที่ปรึกษาหัวหน้าหน่วยไตเทียม|พยาบาลหัวหน้าหน่วยไตเทียม|TRT coordinator|ผู้ประสานงานกับ ตรต.|โทรศัพท์ผู้ประสานงาน|e-mail หน่วยงาน')],
 ['D','รูปแบบการดำเนินงาน',T('ผู้ดำเนินการ|ชื่อบริษัท/หน่วยงานผู้ดำเนินการ')],
 ['E','ข้อมูลสถานพยาบาล',T('ที่อยู่:a|สังกัด|ระบุสังกัด (กรมอื่น / กระทรวงอื่น / อื่น ๆ)')],
 ['F','ศักยภาพสถานพยาบาล',T('แผนกผู้ป่วยใน:yn|จำนวนเตียงทั้งหมด:n|จำนวนเตียง ICU:n|โรงพยาบาลรับส่งต่อกรณีฉุกเฉิน')],
 ['G','วันและเวลาเปิดทำการ',T('จันทร์|อังคาร|พุธ|พฤหัสบดี|ศุกร์|เสาร์|อาทิตย์')],
 ['H','ประเภทการรักษา',T('ประเภทการรักษา (ใส่ได้มากกว่า 1):a|ระบุการรักษาอื่น ๆ')],
 ['I','บุคลากรของสถานพยาบาล',T('แพทย์ full time (คน):n|อายุรแพทย์โรคไต (คน):n|กุมารแพทย์โรคไต (คน):n|แพทย์ประกาศนียบัตรไตเทียม (คน):n')],
 ['J','แพทย์ Full time',[],DRF],
 ['K','แพทย์ Part time',[],DRF],
 ['L','แพทย์ที่ปรึกษา',[],[['ชื่อ-สกุล','t'],['อายุรแพทย์โรคไต','c'],['กุมารแพทย์โรคไต','c']]],
 ['M','พยาบาล Full time',[],NRF],
 ['N','พยาบาล Part time',[],NRF],
 ['O','บุคลากรต่อรอบ',T('พยาบาลผู้เชี่ยวชาญไตเทียม (คน/รอบ):n|พยาบาลอบรมไตเทียม (คน/รอบ):n|พยาบาลวิชาชีพ (คน/รอบ):n|ผู้ช่วยพยาบาล/ผู้ช่วยเหลือคนไข้ (คน/รอบ):n|ธุรการ/คนงาน (คน/รอบ):n|จำนวนผู้ป่วย ESRD ต่อพยาบาลไตเทียม:n|จำนวนผู้ป่วย ESRD ต่อผู้ช่วย:n')],
 ['P','ผู้ช่วยพยาบาล/ผู้ช่วยเหลือคนไข้',[],[['ชื่อ-สกุล','t'],['ตำแหน่ง','t'],['หมายเหตุ','t']]],
 ['Q','พื้นที่หน่วยไตเทียม',T('ความกว้างทั้งหมด (ม.):n|ความยาวทั้งหมด (ม.):n|พื้นที่รวม (ตร.ม.):n|ความกว้างพื้นที่ฟอกเลือด (ม.):n|ความยาวพื้นที่ฟอกเลือด (ม.):n|พื้นที่ฟอกเลือด (ตร.ม.):n|จำนวนหัวจ่ายน้ำ:n')],
 ['R','เครื่องไตเทียม',T('จำนวนเครื่องทั้งหมด:n|จำนวนเครื่องที่ใช้งาน:n|จำนวนตำแหน่งที่สามารถฟอกเลือดได้:n'),T('บริษัทผู้ผลิต|รุ่น|รหัสเครื่อง|ปีที่ซื้อ/เช่า|Endotoxin retentive filter:yn|สัญญาบำรุงรักษา:yn|วันสิ้นสุดสัญญา:d')],
 ['S','ระบบผลิตน้ำบริสุทธิ์',T('บริษัทผู้ติดตั้ง|วันที่ติดตั้ง:d|บริษัทผู้ดูแลระบบปัจจุบัน|วันสิ้นสุดสัญญา:d|แหล่งน้ำดิบ|ระบุแหล่งน้ำอื่น ๆ|Chlorination unit:yn|Antiscalant:yn|Softener:yn|Activated carbon 2 ถัง:yn|ระบบ (ใส่ได้มากกว่า 1):a|จำนวน loop:n|จำนวนหัวจ่ายในห้องฟอกเลือด:n|จำนวนหัวจ่ายที่ต่อกับเครื่อง:n|จำนวนอ่างล้างตัวกรอง:n|จำนวนอ่างเตรียมตัวกรอง:n|จำนวนเครื่องล้างตัวกรองอัตโนมัติ:n|ต่อท่อน้ำออกนอกหน่วย เช่น ICU:yn|ระบบผลิตน้ำยาไตเทียมเข้มข้น:yn|ใช้ตัวกรองซ้ำ:yn|น้ำยาที่ใช้|ระบุน้ำยาอื่น ๆ|การเตรียม dialysate part|ระบบบำบัดน้ำเสีย:yn|รายละเอียดระบบ:a')]];
let setDirty=false,setTab='unit',setSec='A';
async function leaveSet(){if(!setDirty)return true;
  const ok=await ask({title:'ยังไม่ได้บันทึก',body:'ข้อมูลที่แก้ในหน้านี้ยังไม่ได้บันทึก ถ้าออกตอนนี้ที่แก้ไว้จะหายไป',buttons:[{label:'กลับไปแก้ต่อ',value:false,cancel:true},{label:'ทิ้งการแก้ไข',cls:'red',value:true}]});
  if(ok)setDirty=false;return !!ok}
const SETT={unit:'ข้อมูลหน่วย',docs:'แพทย์และยา',rate:'อัตราเบิก',pkg:'แพ็คเกจ',backup:'สำรองข้อมูล'};
function renderSet(t){
  if(SETT[t])setTab=t;
  $('#main').innerHTML=`<div class="tabs stabs">${Object.entries(SETT).map(([k,l])=>`<button type="button" data-st="${k}" class="${k===setTab?'on':''}">${l}</button>`).join('')}</div><div class="sheet"><div class="uline"><span>หน่วยที่ใช้งานอยู่ HCode</span><b class="num">${esc(S.hcode||'-')}</b><span>${esc(S.hcodeName||'')}</span></div><div id="setB"></div></div>`;
  $$('[data-st]').forEach(b=>b.onclick=async()=>{if(b.dataset.st!==setTab&&await leaveSet()){setTab=b.dataset.st;renderSet()}});
  setDirty=false;({unit:setUnit,docs:setDocs,rate:setRate,pkg:setPkg,backup:setBackup})[setTab]();
}
const saved=m=>{const e=$('#setMsg');if(e)e.innerHTML=`<span class="durok">✓ ${m}</span>`};
function setUnit(){
  S0().unit=S0().unit||{};const sec=USEC.find(x=>x[0]===setSec)||USEC[0],[id,ttl,fs,rf]=sec;
  const cur=JSON.parse(JSON.stringify(S0().unit[id]||{}));cur.list=cur.list||[];
  const fld=([l,ty],v,k)=>{const at=`data-f="${esc(k)}"`,e=esc(v??'');
    if(ty==='c')return `<label class="chk uc"><input type="checkbox" ${at} ${v==='✓'?'checked':''}>${esc(l)}</label>`;
    const i=ty==='yn'?`<select class="in" ${at}><option value=""></option>${['มี','ไม่มี'].map(o=>`<option ${o===v?'selected':''}>${o}</option>`).join('')}</select>`
      :ty==='a'?`<textarea class="in" ${at}>${e}</textarea>`
      :ty==='d'?`<input class="in" type="date" ${at} value="${e}">`
      :ty==='h'?`<input class="in num" id="uH" value="${esc(S.hcode||'')}" inputmode="numeric" maxlength="5" placeholder="ตัวเลข 5 หลัก">`
      :`<input class="in ${ty==='n'?'num':''}" ${at} value="${e}" ${ty==='n'?'inputmode="decimal"':''}>`;
    return `<label class="f ${ty==='a'?'wide':''}">${esc(l)}${i}</label>`};
  const filled=x=>{const u=S0().unit[x[0]]||{};return (x[0]==='A'&&S.hcode)||Object.entries(u).some(([k,v])=>k==='list'?v.length:v)};
  const draw=()=>{$('#setB').innerHTML=`<div class="sgrid">
    <nav class="snav" aria-label="หัวข้อ A–S">${USEC.map(x=>`<button type="button" data-us="${x[0]}" class="${x[0]===id?'on':''}"><b>${x[0]}</b><span>${esc(x[1])}</span>${filled(x)?'<i title="กรอกแล้ว">✓</i>':''}</button>`).join('')}</nav>
    <label class="f ssel">หัวข้อ<select class="in" id="uSel">${USEC.map(x=>`<option value="${x[0]}" ${x[0]===id?'selected':''}>${x[0]} ${esc(x[1])}</option>`).join('')}</select></label>
    <form class="scard" id="uF" novalidate><h3>${id} · ${esc(ttl)}</h3>
      ${fs.length?`<div class="sfld">${fs.map(f=>fld(f,cur[f[0]],f[0])).join('')}</div>`:''}
      ${rf?`${cur.list.map((r,i)=>`<div class="srep"><div class="srh"><b>${id==='R'?'เครื่องที่':'คนที่'} ${i+1}</b><button type="button" class="btn sm redo" data-ux="${i}">ลบ</button></div><div class="sfld">${rf.map(f=>fld(f,r[f[0]],i+'|'+f[0])).join('')}</div></div>`).join('')||'<p class="muted">ยังไม่มีรายการ</p>'}<button type="button" class="btn" id="uAdd">+ เพิ่ม${id==='R'?'เครื่อง':'คน'}</button>`:''}
      <div class="sbar"><span id="setMsg" role="status"></span><button type="submit" class="btn pri">บันทึก</button></div></form></div>`;
    const F=$('#uF');enterNext(F);
    const read=()=>{$$('[data-f]',F).forEach(e=>{const v=e.type==='checkbox'?(e.checked?'✓':''):e.value.trim();const m=/^(\d+)\|(.*)$/.exec(e.dataset.f);if(m)cur.list[+m[1]][m[2]]=v;else cur[e.dataset.f]=v})};
    F.oninput=()=>{setDirty=true;$('#setMsg').textContent=''};F.onchange=F.oninput;
    if(rf){$('#uAdd').onclick=()=>{read();cur.list.push({});setDirty=true;draw();const a=$$('.srep');$('input',a[a.length-1]).focus()};
      $$('[data-ux]',F).forEach(b=>b.onclick=async()=>{read();if(await confirmBox('ลบรายการ',`ลบรายการที่ ${+b.dataset.ux+1} ออกจากหัวข้อ ${esc(ttl)}? กดบันทึกแล้วจะกู้คืนไม่ได้`,'ลบรายการ',true)){cur.list.splice(+b.dataset.ux,1);setDirty=true;draw()}})}
    const sw=async k=>{if(await leaveSet()){setSec=k;setUnit()}else $('#uSel').value=id};
    $$('[data-us]').forEach(b=>b.onclick=()=>b.dataset.us!==id&&sw(b.dataset.us));$('#uSel').onchange=e=>sw(e.target.value);
    F.onsubmit=async e=>{e.preventDefault();read();
      if(id==='A'){const h=$('#uH').value.trim();
        if(!/^\d{5}$/.test(h)){await info('ยังบันทึกไม่ได้','HCode ต้องเป็นตัวเลข 5 หลัก');$('#uH').focus();return}
        if(h!==S.hcode&&(S.hcode||localStorage.getItem(unitKey(h)))){
          /* เปลี่ยนรหัส = เปิดข้อมูลของหน่วยนั้น ข้อมูลหน่วยเดิมยังอยู่ */
          const has=!!(localStorage.getItem(unitKey(h))||localStorage.getItem('hd2'));
          if(!await confirmBox('เปลี่ยนหน่วย',`เปลี่ยนจาก <b class="num">${esc(S.hcode||'ยังไม่ระบุรหัส')}</b> ไปใช้หน่วย <b class="num">${esc(h)}</b>?<br>${has?'จะแสดงข้อมูลของหน่วยนั้นที่มีในเครื่องนี้':'หน่วยนี้ยังไม่มีข้อมูลในเครื่อง จะเริ่มจากว่าง'}<br><span class="muted">ข้อมูลของหน่วยเดิมยังอยู่ ใส่รหัสเดิมเพื่อกลับมาได้ · ที่แก้ค้างไว้ในหน้านี้จะไม่ถูกบันทึก</span>`,'เปลี่ยนหน่วย'))return;
          useUnit(h);setDirty=false;head();renderSet();saved('เปลี่ยนหน่วยแล้ว');return}
        if(!S.hcode)useUnit(h);
        S.hcodeName=S0().name=cur['ชื่อหน่วยไตเทียม']||''}
      cur.list=cur.list.filter(r=>Object.values(r).some(Boolean));if(!rf)delete cur.list;
      S0().unit[id]=cur;save();setDirty=false;head();renderSet();saved('บันทึกแล้ว')};
  };
  if(id==='A'&&S.hcodeName)cur['ชื่อหน่วยไตเทียม']=S.hcodeName;
  draw();
}
function setDocs(q=''){
  S0().docs=S0().docs||[];
  const L=S0().docs.map((d,i)=>({...d,i})).filter(d=>!q||(d.n+' '+(d.lic||'')).includes(q));
  $('#setB').innerHTML=`<div class="stwo"><div class="scard"><h3>แพทย์</h3>
      <div class="row"><input class="in search" id="dQ" placeholder="ค้นหาชื่อแพทย์หรือเลข ว." value="${esc(q)}" aria-label="ค้นหาแพทย์"><button type="button" class="btn" id="dAdd">+ เพิ่มแพทย์</button></div>
      <div class="tw mt"><table class="g"><thead><tr><th>ชื่อ-สกุล</th><th>เลข ว.</th><th>สถานะ</th></tr></thead><tbody>${L.map(d=>`<tr data-d="${d.i}"><td style="white-space:normal">${esc(d.n)}</td><td class="num">${esc(d.lic||'-')}</td><td>${d.on===false?'<span class="sx0">✕ ไม่ใช้งาน</span>':'<span class="sxok">✓ ใช้งาน</span>'}</td></tr>`).join('')||`<tr><td colspan="3" class="empty">${q?'ไม่พบชื่อที่ค้นหา':'ยังไม่มีรายชื่อ'}</td></tr>`}</tbody></table></div>
      <p class="muted mt2">กดที่ชื่อเพื่อแก้ไข · ชื่อที่ใช้งานจะขึ้นให้เลือกในช่องแพทย์ของฟอร์มการฟอก</p></div>
    <div class="scard"><h3>ยา EPO</h3><div class="tw"><table class="g"><thead><tr><th>ชื่อยา</th><th class="n">คงเหลือ</th></tr></thead><tbody>${epo().map(i=>`<tr data-goto><td>${esc(i.nm)} <span class="muted">${GRP[i.grp]}</span></td><td class="n num">${qOf(i)} ${esc(i.unit)}</td></tr>`).join('')}</tbody></table></div><button type="button" class="btn mt" id="toStk">ไปที่สต็อก</button></div></div>`;
  $('#dQ').oninput=e=>{const v=e.target.value;setDocs(v.trim()===q?q:v);const n=$('#dQ');n.focus();n.setSelectionRange(n.value.length,n.value.length)};
  $('#toStk').onclick=()=>go('stock');$$('[data-goto]').forEach(r=>r.onclick=()=>go('stock'));
  const edit=async i=>{const d=i==null?{n:'',lic:''}:S0().docs[i];
    const v=await ask({title:i==null?'เพิ่มแพทย์':'แก้ไขแพทย์',body:`<label class="f">ชื่อ-สกุล *<input class="in" id="eN" value="${esc(d.n)}" autofocus></label><label class="f mt2">เลข ว.<input class="in num" id="eL" value="${esc(d.lic||'')}" inputmode="numeric"></label><label class="chk mt"><input type="checkbox" id="eO" ${d.on===false?'':'checked'}>ใช้งานอยู่</label><div id="eE" class="mt2"></div>`,
      onOpen:o=>enterNext(o),
      buttons:[...(i==null?[]:[{label:'ลบแพทย์',cls:'redo',value:'del'}]),{label:'ยกเลิก',value:null,cancel:true},{label:'บันทึก',cls:'pri',check:o=>{const n=$('#eN',o).value.trim(),l=$('#eL',o).value.trim();const m=!n?'กรอกชื่อแพทย์':l&&!/^\d{3,6}$/.test(l)?'เลข ว. เป็นตัวเลข 3–6 หลัก':'';$('#eE',o).innerHTML=m?`<div class="bad">${m}</div>`:'';return !m},
        value:o=>({n:$('#eN',o).value.trim(),lic:$('#eL',o).value.trim(),on:$('#eO',o).checked})}]});
    if(!v)return;if(v==='del'){if(!await confirmBox('ลบแพทย์',`ลบ <b>${esc(d.n)}</b> ออกจากรายชื่อแพทย์? ลบแล้วกู้คืนไม่ได้`,'ลบแพทย์',true))return;S0().docs.splice(i,1)}
    else if(i==null)S0().docs.push(v);else S0().docs[i]=v;
    save();setDocs(q)};
  $('#dAdd').onclick=()=>edit(null);$$('[data-d]',$('#setB')).forEach(r=>r.onclick=()=>edit(+r.dataset.d));
}
function setRate(){
  const s=v=>v==null?'':v;
  $('#setB').innerHTML=`<form class="scard snar" id="rF" novalidate><h3>อัตราเบิกแยกตามสิทธิ์</h3><p class="muted" style="margin:0 0 12px">เว้นว่าง = ยังไม่ได้ตั้ง ระบบจะไม่คิดยอดของสิทธิ์นั้น · ใส่ 0 = ไม่เก็บ</p>
    <div class="rrow rh"><span>สิทธิ์</span><span>ค่าฟอก (บาท/ครั้ง)</span><span>ค่ายา (บาท/เข็ม)</span></div>
    ${Object.keys(RTN).map(k=>`<div class="rrow"><span>${rtTag(k)} ${RTN[k]}</span><input class="in n num" data-r="${k}|fee" value="${s(FEE[k].fee)}" inputmode="decimal" placeholder="ยังไม่ตั้ง" aria-label="ค่าฟอก ${RTN[k]}"><input class="in n num" data-r="${k}|drug" value="${s(FEE[k].drug)}" inputmode="decimal" placeholder="ยังไม่ตั้ง" aria-label="ค่ายา ${RTN[k]}"></div>`).join('')}
    <div class="sbar"><span id="setMsg" role="status"></span><button type="submit" class="btn pri">บันทึก</button></div></form>`;
  const F=$('#rF');enterNext(F);F.oninput=()=>{setDirty=true;$('#setMsg').textContent=''};
  F.onsubmit=async e=>{e.preventDefault();const o={};let bad=null;
    $$('[data-r]',F).forEach(i=>{const [k,f]=i.dataset.r.split('|');const t=i.value.trim().replace(/,/g,'');const n=t===''?null:num(t);const er=t!==''&&(n==null||n<0||!/^[\d๐-๙.]+$/.test(t));i.style.borderColor=er?'var(--danger)':'';if(er)bad=bad||i;(o[k]=o[k]||{})[f]=n});
    if(bad){await info('ยังบันทึกไม่ได้','อัตราเบิกต้องเป็นตัวเลข 0 ขึ้นไป');bad.focus();return}
    if(!await confirmBox('บันทึกอัตราเบิก','ยอดเบิกในฟอร์มและรายงานจะคิดด้วยอัตราใหม่','บันทึก'))return;
    S0().fee=o;applyFee();save();setDirty=false;setRate();saved('บันทึกแล้ว')};
}
/* แพ็คเกจ: แต่ละหน่วยเลือกและต่ออายุเอง เก็บแยกตาม HCode ใน S.units[hcode].pkg={t,cyc,from,to,auto}
   ยังไม่มีราคา ยังไม่ผูกกับการชำระเงิน และยังไม่ปิดเมนูตามแพ็คเกจ */
const PKGS=[
 {id:'p1',n:'เริ่มต้น',cases:300,f:['บันทึก HD และตารางเตียง','ทะเบียนผู้ป่วย','บันทึกรวม และการรับส่งข้อมูล']},
 {id:'p2',n:'มาตรฐาน',cases:800,f:['ทุกอย่างในแพ็คเกจเริ่มต้น','สต็อกยาและเวชภัณฑ์','ระบบน้ำ พร้อมกราฟ']},
 {id:'p3',n:'เต็มรูปแบบ',cases:0,f:['ทุกอย่างในแพ็คเกจมาตรฐาน','ไม่จำกัดจำนวนเคส']}];
let pkCyc='m';
const cycT=c=>c==='y'?'รายปี':'รายเดือน';
const addCyc=(d,c)=>{const [y,m,k]=d.split('-').map(Number);const t=new Date(y,m-1+(c==='y'?12:1),1);const z=new Date(t.getFullYear(),t.getMonth()+1,0).getDate();t.setDate(Math.min(k,z));return iso(t)};
function setPkg(){
  const u=S0(),P=u.pkg;
  if(P&&P.auto&&P.to<TODAY){while(P.to<TODAY)P.to=addCyc(P.to,P.cyc);save()}
  const end=P&&P.to<TODAY,cur=P&&PKGS.find(x=>x.id===P.t);
  const used=S.recs.filter(r=>r.hcode===S.hcode&&r.date.slice(0,7)===TODAY.slice(0,7)).length;
  const lim=cur?.cases;
  $('#setB').innerHTML=`<div class="scard pkcur"><div><span class="muted">แพ็คเกจของหน่วยนี้</span><h3>${cur?esc(cur.n):'ยังไม่ได้เลือกแพ็คเกจ'}</h3>${!cur?'<span class="durok">✓ ใช้ได้ทุกเมนูตามปกติ ไม่ต้องเลือกแพ็คเกจก่อน</span>':end?'<span class="bad">✕ หมดอายุแล้ว</span> <span class="muted">ยังใช้ได้ทุกเมนูตามปกติ</span>':'<span class="durok">✓ ใช้งานอยู่</span>'}</div>
    ${cur?`<dl><div><dt>รอบ</dt><dd>${cycT(P.cyc)}</dd></div><div><dt>เริ่มใช้</dt><dd class="num">${th(P.from)}</dd></div><div><dt>${end?'หมดอายุเมื่อ':P.auto?'ต่ออายุครั้งถัดไป':'ใช้ได้ถึง'}</dt><dd class="num">${th(P.to)}</dd></div><div><dt>เคสเดือนนี้</dt><dd class="num">${used}${lim?' / '+lim:' (ไม่จำกัด)'}</dd></div></dl>
    <div class="pkact"><button type="button" class="btn" id="pkR">ต่ออายุ</button>${end?'':`<button type="button" class="btn" id="pkA">${P.auto?'ปิดต่ออายุอัตโนมัติ':'เปิดต่ออายุอัตโนมัติ'}</button>`}</div>`:''}</div>
    <div class="pkhd"><h3>เลือกแพ็คเกจ</h3><div class="rad" role="radiogroup" aria-label="รอบการใช้งาน">${['m','y'].map(c=>`<label><input type="radio" name="pkC" value="${c}" ${pkCyc===c?'checked':''}>${cycT(c)}</label>`).join('')}</div></div>
    <div class="pkg3">${PKGS.map(x=>{const me=cur&&cur.id===x.id&&!end,same=me&&P.cyc===pkCyc;return `<div class="scard pkc ${me?'me':''}"><h3>${x.n}</h3><p class="pkn2"><b class="num">${x.cases||'ไม่จำกัด'}</b> ${x.cases?'เคส/เดือน':'เคส'}</p><ul>${x.f.map(t=>`<li>${t}</li>`).join('')}</ul><button type="button" class="btn ${same?'':'pri'}" data-pk="${x.id}" ${same?'disabled':''}>${same?'✓ ใช้แพ็คเกจนี้อยู่':me?'เปลี่ยนเป็น'+cycT(pkCyc):cur&&!end?'เปลี่ยนเป็นแพ็คเกจนี้':'เลือกแพ็คเกจนี้'}</button></div>`}).join('')}</div>
    <p class="muted mt2">ตอนนี้ทุกหน่วยใช้ได้ทุกเมนูไม่ว่าจะเลือกแพ็คเกจหรือไม่ · ยังไม่กำหนดราคา และยังไม่มีการเรียกเก็บเงินในระบบ</p><span id="setMsg" role="status"></span>`;
  const done=m=>{save();setPkg();saved(m)};
  $$('[name=pkC]').forEach(r=>r.onchange=()=>{pkCyc=r.value;setPkg();$(`[name=pkC][value=${pkCyc}]`).focus()});
  $$('[data-pk]').forEach(b=>b.onclick=async()=>{const x=PKGS.find(k=>k.id===b.dataset.pk),c=pkCyc,to=addCyc(TODAY,c),ch=cur&&!end;
    if(!await confirmBox(ch?'เปลี่ยนแพ็คเกจ':'เลือกแพ็คเกจ',`<b>${x.n}</b> ${cycT(c)}<br>เริ่มใช้ ${th(TODAY)} · ต่ออายุอัตโนมัติ ${th(to)}`,ch?'เปลี่ยนแพ็คเกจ':'เลือกแพ็คเกจ'))return;
    u.pkg={t:x.id,cyc:c,from:TODAY,to,auto:true};done(ch?'เปลี่ยนแพ็คเกจแล้ว':'เลือกแพ็คเกจแล้ว')});
  if(!cur)return;
  $('#pkR').onclick=async()=>{const to=addCyc(end?TODAY:P.to,P.cyc);
    if(!await confirmBox('ต่ออายุแพ็คเกจ',`<b>${cur.n}</b> ต่ออีก ${P.cyc==='y'?'1 ปี':'1 เดือน'}<br>ใช้ได้ถึง ${th(to)}`,'ต่ออายุ'))return;
    if(end)P.from=TODAY;P.to=to;done('ต่ออายุแล้ว')};
  if($('#pkA'))$('#pkA').onclick=async()=>{if(P.auto&&!await confirmBox('ปิดต่ออายุอัตโนมัติ',`แพ็คเกจใช้ได้ถึง ${th(P.to)} แล้วจะหมดอายุ กลับมาต่ออายุเองได้ทุกเมื่อ`,'ปิดต่ออายุ'))return;
    P.auto=!P.auto;done(P.auto?'เปิดต่ออายุอัตโนมัติแล้ว':'ปิดต่ออายุอัตโนมัติแล้ว')};
}
/* กู้คืนทั้งหมด: ใส่ให้หน่วยตาม HCode ในไฟล์ (ไฟล์ไม่มีรหัส = หน่วยที่เปิดอยู่) */
async function restoreAll(o){
  const d=o.data,P=o.P,hf=String(o.hcode||'');
  const ok=d&&d.v===2&&Array.isArray(d.recs)&&Array.isArray(d.beds)&&d.pts&&typeof d.pts==='object'&&d.stock&&Array.isArray(d.stock.items)&&(!hf||/^\d{5}$/.test(hf))
    &&Array.isArray(P)&&P.every(p=>Array.isArray(p)&&typeof p[0]==='string'&&typeof p[1]==='string')&&d.recs.every(r=>r&&P[r.pi]);
  if(!ok){await info('เปิดไฟล์ไม่ได้','ไฟล์ไม่ครบหรือเสียหาย ข้อมูลในเครื่องไม่เปลี่ยน');return}
  const h=hf||S.hcode||'',k=unitKey(h);save();
  let c=null;try{c=JSON.parse(localStorage.getItem(k))}catch(x){}
  const now=k===KEY?bkCount(S,D.P):c&&c.v===2?`รายการฟอก ${c.recs.length} · ระบบน้ำ ${Object.keys(c.water||{}).length} วัน`:'ยังไม่มีข้อมูล';
  const at=new Date(o.at),when=isNaN(at)?'':` (สำรองเมื่อ ${th(iso(at))})`;
  if(!await confirmBox('กู้คืนข้อมูลทั้งหมด',`หน่วย <b class="num">${esc(h||'ยังไม่ระบุรหัส')}</b>${when}<br><b>ในไฟล์:</b> ${bkCount(d,P)}<br><b>ในเครื่องตอนนี้:</b> ${now}<br>ข้อมูลในเครื่องของหน่วยนี้จะถูกแทนที่ทั้งหมดและย้อนกลับไม่ได้`,'กู้คืน',true))return;
  const n={...d,hcode:h,base:false,reg:1,newP:P,cur:null,shared:c&&c.v===2?!!c.shared:!!d.shared};
  try{localStorage.setItem(k,JSON.stringify(n))}catch(x){await info('กู้คืนไม่ได้','พื้นที่เก็บข้อมูลของเบราว์เซอร์ไม่พอ ข้อมูลเดิมยังอยู่ครบ');return}
  localStorage.removeItem('hd2Dr:'+h);
  let lost=0;const im=v=>v&&/^data:image\/jpeg;base64,/.test(v.f)&&/^data:image\/jpeg;base64,/.test(v.t);
  for(const id of imgRefs(d)){const v=(o.imgs||{})[id];if(!im(v)){lost++;continue}try{await imgPut(id,{f:v.f,t:v.t})}catch(x){lost++}}
  if(h)localStorage.setItem('hd2Unit',h);
  KEY=k;S=load();if(h)ownBy(h);addNewP();S.hcodeName=S0().name||'';applyFee();save();head();renderSet();imgClean();saved('กู้คืนแล้ว'+(lost?` แต่ใส่รูปไม่ได้ ${lost} รูป`:''))}
/* ไฟล์สำรอง: ข้อมูลทั้งหมดของหน่วยที่เปิดอยู่ (S ทั้งชุด + ทะเบียน P ตามลำดับเดิม เพราะรายการฟอกอ้างผู้ป่วยด้วยลำดับ) */
const bkCount=(d,P)=>`รูป ${imgRefs(d).length} รูป · ผู้ป่วย ${P.length} คน · รายการฟอก ${d.recs.length} · ระบบน้ำ ${Object.keys(d.water||{}).length} วัน · สต็อก ${(d.stock?.items||[]).length} รายการ`;
function setBackup(){
  const f=S.shared&&window.HD2_WATERDB?'<p class="muted">ผลตรวจน้ำของเครื่องนี้อยู่ในฐานข้อมูลกลาง กู้คืนแล้วจะแสดงตามฐานข้อมูลกลาง</p>':'';
  $('#setB').innerHTML=`<div class="stwo"><div class="scard"><h3>สำรองข้อมูลทั้งหมด</h3><p>ไฟล์เดียวมีครบ: ทะเบียนผู้ป่วย รายการฟอก สต็อก ระบบน้ำ รูป และการตั้งค่าของหน่วยนี้</p><p class="muted">${bkCount(S,D.P)}</p>${f}<div class="warn">⚠ ไฟล์มีข้อมูลผู้ป่วย เก็บในที่ปลอดภัยนอกเครื่องนี้ และไม่ส่งต่อให้คนนอกหน่วย</div><button type="button" class="btn pri mt" id="bD">ดาวน์โหลดไฟล์สำรอง</button></div>
    <div class="scard"><h3>กู้คืนจากไฟล์</h3><p>เลือกไฟล์ที่ดาวน์โหลดจากหน้านี้ ระบบจะถามยืนยันก่อนใส่แทนข้อมูลปัจจุบัน</p><input type="file" id="bF" accept=".json,application/json" hidden><button type="button" class="btn" id="bP">เลือกไฟล์</button></div></div><div id="setMsg" class="mt2" role="status"></div>`;
  $('#bD').onclick=async()=>{const imgs={};for(const id of imgRefs(S)){const v=await imgGet(id);if(v)imgs[id]=v}
    const b=new Blob([JSON.stringify({type:'hd2-all',at:new Date().toISOString(),hcode:S.hcode||'',hcodeName:S.hcodeName||'',P:D.P,data:S,imgs})],{type:'application/json'});
    const a=document.createElement('a');a.href=URL.createObjectURL(b);a.download='HD-backup-'+(S.hcode?S.hcode+'-':'')+TODAY+'.json';document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),60000);saved('ดาวน์โหลดแล้ว')};
  $('#bP').onclick=()=>$('#bF').click();
  $('#bF').onchange=async e=>{const f=e.target.files[0];e.target.value='';if(!f)return;let o=null;try{o=JSON.parse(await f.text())}catch(x){}
    if(o&&o.type==='hd2-all')return restoreAll(o);
    const num0=v=>v===null||(typeof v==='number'&&v>=0);
    const ok=o&&o.type==='hd2-settings'&&o.unit&&typeof o.unit==='object'&&Array.isArray(o.docs)&&(!o.fee||Object.keys(FEE0).every(k=>o.fee[k]&&num0(o.fee[k].fee)&&num0(o.fee[k].drug)));
    if(!ok){await info('เปิดไฟล์ไม่ได้','ไฟล์นี้ไม่ใช่ไฟล์สำรองที่ดาวน์โหลดจากหน้านี้');return}
    if(!await confirmBox('กู้คืนการตั้งค่า',`ใส่ให้หน่วย <b class="num">${esc(S.hcode||'-')}</b> จากไฟล์ของ HCode <b class="num">${esc(o.hcode||'-')}</b> · ข้อมูลหน่วย ${Object.keys(o.unit).length} หัวข้อ · แพทย์ ${o.docs.length} คน<br>ค่าปัจจุบันในเครื่องนี้จะถูกแทนที่`,'กู้คืน',true))return;
    S.hcodeName=S0().name=String(o.hcodeName||'');S0().unit=o.unit;S0().docs=o.docs.filter(d=>d&&typeof d.n==='string');S0().fee=o.fee||undefined;applyFee();save();head();renderSet();saved('กู้คืนแล้ว')};
}

/* ================= สต็อก ================= */
const qOf=it=>it.lots.reduce((a,l)=>a+l.q,0);
/* พร้อมใช้ = ของที่ยังไม่หมดอายุ รวมของที่ไม่ได้ใส่วันหมดอายุ (ใบนับของหน่วยไม่มีช่องวันหมดอายุ) · ใกล้หมดอายุ = เหลือไม่เกิน EXPN วัน */
const EXPN=90;
const stkInfo=it=>{const L=it.lots.filter(l=>l.q>0);const good=L.filter(l=>!l.exp||l.exp>=TODAY);
  const sum=a=>a.reduce((x,l)=>x+l.q,0);const ready=sum(good),expired=sum(L.filter(l=>l.exp&&l.exp<TODAY)),unk=sum(L.filter(l=>!l.exp));
  const nx=L.filter(l=>l.exp).sort((a,b)=>a.exp.localeCompare(b.exp))[0];
  const left=nx?Math.round((new Date(nx.exp)-new Date(TODAY))/864e5):null;
  const st=!it.lots.length&&!S.stock.log.some(l=>l.lines.some(x=>x.id===it.id))?['na','–','ยังไม่เคยนับ']:ready<=0?['no','✕','หมด']:ready<=it.min?['lo','⚠','ใกล้หมด ควรสั่งซื้อ']:['ok','✓','เพียงพอ'];
  const ex=!L.length?['na','–','ไม่มีของ']:!nx?['na','–','ไม่ได้ใส่วันหมดอายุ']:left<0?['no','✕','มีของหมดอายุ']:left<=EXPN?['lo','⚠',`ใกล้หมดอายุ เหลือ ${left} วัน`]:['ok','✓','ไม่ใกล้หมดอายุ'];
  const lim=iso(new Date(+new Date(TODAY)+EXPN*864e5)),near=sum(good.filter(l=>l.exp&&l.exp<=lim));
  return {ready,expired,unk,nx,st,ex,near}};
const stkTag=([c,i,t])=>`<span class="sk ${c}"><span aria-hidden="true">${i}</span> ${t}</span>`;
const REPT=[['mon','สรุป'],['loss','ตัดจำหน่าย'],['top','ใช้มากสุด'],['graph','กราฟ']];
let kShow='mv',kGrp='',kQry='',stkF='',mvF='',mvN=50;
let stkTab='list',kMon=TODAY.slice(0,7),kVal='left',kIt='';
/* รายการที่ใช้งานอยู่ เรียงตามส่วน (ลบแล้ว = off เก็บไว้ให้ประวัติเก่าอ่านชื่อได้) */
const stkOn=()=>Object.keys(GRP).flatMap(g=>S.stock.items.filter(i=>i.grp===g&&!i.off));
/* แท็บอยู่ใน hash ด้วย (#stock/count) รีเฟรชหรือเปิดจากลิงก์แล้วได้แท็บเดิม */
const stkGo=k=>{stkTab=k;history.replaceState(null,'','#stock'+(k==='list'?'':'/'+k));renderStock()};
/* ตัวเลขเตือนที่ปุ่มเมนู สต็อก: รายการที่ต่ำกว่าจุดสั่งซื้อ ใกล้หมดอายุ หรือหมดอายุ */
function stkBadge(){const b=$('#prog [data-go=stock]');if(!b)return;const n=stkOn().filter(i=>{const k=stkInfo(i);return ['no','lo'].includes(k.st[0])||['no','lo'].includes(k.ex[0])}).length;
  b.innerHTML='สต็อก'+(n?` <i class="nbd num" title="ต้องดูแล ${n} รายการ">${n}</i>`:'')}
function renderStock(){
  stkBadge();
  const rep=REPT.some(x=>x[0]===stkTab),T=(k,a,b,on=stkTab===k)=>`<button type="button" data-k="${k}" class="${on?'on':''}"><span style="white-space:nowrap">${a}</span>${b?`<wbr><span style="white-space:nowrap">${b}</span>`:''}</button>`;
  $('#main').innerHTML=`<div class="tabs wtabs3 wtabs4 wtabs5">${T('list','รายการ','สต็อก')}${T('move','รับเข้า-','เบิกออก')}${T('count','นับสต็อก')}${T('mon','รายงาน','รายเดือน',rep)}${T('items','จัดการ','รายการ')}</div>${rep?`<div class="sheet"><div class="seg ksg">${REPT.map(([k,t])=>`<button type="button" data-k="${k}" class="${stkTab===k?'on':''}">${t}</button>`).join('')}</div><div id="kSheet"></div></div>`:'<div class="sheet" id="kSheet"></div>'}`;
  $$('[data-k]').forEach(b=>b.onclick=()=>{stkGo(b.dataset.k)});
  ({graph:stockGraph,mon:stockMon,loss:stockLoss,top:stockTop,count:stockCount,items:stockItems,move:stockMove})[stkTab]?.()??(stkTab==='list'&&stockList())}
/* ลำดับตัดล็อต FEFO: หมดอายุก่อนออกก่อน ของที่ไม่ได้ใส่วันหมดอายุอยู่ท้ายสุด */
const fefo=(it,f=()=>true)=>it.lots.filter(l=>l.q>0&&f(l)).sort((a,b)=>(a.exp||'9').localeCompare(b.exp||'9'));
const lotOk=l=>!l.exp||l.exp>=TODAY;
/* แบ่งจำนวน q ลงล็อตตามลำดับ L คืน [{l,q}] (ยังไม่ตัดจริง) */
const lotPlan=(L,q)=>{const P=[];for(const l of L){if(q<=0)break;const t=Math.min(l.q,q);P.push({l,q:t});q-=t}return P};
const lotCut=P=>P.map(({l,q})=>{l.q-=q;return {lot:l.lot,exp:l.exp,q}});
const lotT=x=>x.lots?.length?x.lots.map(l=>`${l.lot?'ล็อต '+esc(l.lot):'ไม่ระบุล็อต'}${l.exp?' หมดอายุ '+th(l.exp):''}${x.lots.length>1?' ('+l.q+')':''}`).join(', '):'';
/* ประวัติที่ปรับยอดจากการนับ (นับสต็อก = รุ่นก่อน ปรับทันทีตอนบันทึก) */
const isCnt=l=>l.type==='นับสต็อก'||l.type==='ปรับยอดจากผลนับ';
const cutT=i=>i.kind==='esa'?'ตัดตามที่บวกยาในฟอร์มการฟอก':i.kind==='dz'?'ตัดเมื่อ new dialyzer = Y':num(i.use)?`ตัดต่อการฟอก ${i.use} ${esc(i.unit)}`:'ไม่ตัดอัตโนมัติ';
const stkLines=(l,max=1e9)=>{const cn=isCnt(l),L=cn?l.lines.filter(x=>x.after!==x.before):l.lines;if(cn&&!L.length)return `นับ ${l.lines.length} รายการ ยอดตรงทั้งหมด`;return L.slice(0,max).map(x=>{const it=S.stock.items.find(i=>i.id===x.id);return esc(it?.nm||x.id)+' '+(x.after!=null?x.before+' → '+x.after:(x.q>0?'+':'')+x.q)}).join(', ')+(L.length>max?` และอีก ${L.length-max} รายการ`:'')};
function stockList(){
  const its=S.stock.items;
  const lastCount=S.stock.log.find(isCnt);
  const row=i=>{const k=stkInfo(i);
      const more=[k.expired&&`หมดอายุ ${k.expired}`,k.unk&&k.nx&&`ไม่ได้ใส่วันหมดอายุ ${k.unk}`].filter(Boolean).join(' · ');
      return `<tr data-it="${i.id}" data-al="${[['no','lo'].includes(k.st[0])&&'low',k.near&&'near',k.expired&&'exp'].filter(Boolean).join(' ')}"><td><div class="itn"><button type="button" class="thb" data-gal="${i.id}" aria-label="${i.imgs.length?`ดูรูป ${esc(i.nm)} ${i.imgs.length} รูป`:`ดูล็อต ${esc(i.nm)}`}">${i.imgs[0]?`<img data-img="${i.imgs[0]}" alt="">${i.imgs.length>1?`<i class="num">${i.imgs.length}</i>`:''}`:noPic}</button><div><button type="button" class="stn">${esc(i.nm)}</button><small>${[i.code&&esc(i.code),cutT(i)].filter(Boolean).join(' · ')}</small></div></div></td>
        <td data-l="พร้อมใช้"><div><b class="num">${k.ready}</b><small>${esc(i.unit)}${more?'<br>'+more:''}</small></div></td>
        <td data-l="จุดสั่งซื้อ"><span class="num">${i.min}</span></td><td data-l="สถานะสต็อก">${stkTag(k.st)}</td>
        <td data-l="หมดอายุเร็วสุด"><div>${k.nx?`<span class="num">${th(k.nx.exp)}</span><small>${esc(k.nx.lot)}</small>`:'–'}</div></td><td data-l="สถานะอายุสินค้า">${stkTag(k.ex)}</td></tr>`};
  $('#kSheet').innerHTML=`<div class="stk">
    <div class="skbar"><label class="f search">ค้นหารายการ<input class="in" id="sQ" placeholder="พิมพ์ชื่อรายการ"></label><div class="seg skf" id="sF"></div></div>
    ${lastCount?`<p class="muted" style="margin:0">นับล่าสุด ${cntAt(lastCount.cnt||lastCount)} โดย ${esc((lastCount.cnt||lastCount).by)} · ${lastCount.lines.length} รายการ</p>`:''}
    ${Object.entries(GRP).map(([g,n])=>{const L=its.filter(i=>i.grp===g&&!i.off);
      return `<section class="skg"><h3 class="grh">${n} <span class="muted">${L.length} รายการ</span></h3>${L.length?`<table class="stt fx"><colgroup><col style="width:30%"><col style="width:13%"><col style="width:10%"><col style="width:17%"><col style="width:14%"><col style="width:16%"></colgroup><thead><tr><th>รายการ</th><th>พร้อมใช้</th><th>จุดสั่งซื้อ</th><th>สถานะสต็อก</th><th>หมดอายุเร็วสุด</th><th>สถานะอายุสินค้า</th></tr></thead><tbody>${L.map(row).join('')}</tbody></table>`
        :`<div class="gre"><span class="muted">ยังไม่มี${n}</span></div>`}</section>`}).join('')}
      <p class="muted" style="margin:0">พร้อมใช้ = ยอดที่ยังไม่หมดอายุ · ใกล้หมดอายุ = เหลือไม่เกิน ${EXPN} วัน · กดรูปเพื่อดูรูปทั้งหมด กดชื่อเพื่อดู Stock Card</p>
    <div class="empty hide" id="sE"></div></div>`;
  const F=[['','ทั้งหมด'],['low','ต่ำกว่าจุดสั่งซื้อ'],['near','ใกล้หมดอายุ'],['exp','หมดอายุแล้ว']],RW=$$('.stk [data-it]'),has=(x,f)=>!f||x.dataset.al.split(' ').includes(f);
  const filt=()=>{const q=nmKey($('#sQ').value);let all=0;$$('.skg').forEach(g=>{let n=0;$$('[data-it]',g).forEach(x=>{const i=its.find(j=>j.id===x.dataset.it),ok=has(x,stkF)&&(!q||nmKey(i.nm).includes(q)||nmKey(i.code).includes(q));x.classList.toggle('hide',!ok);if(ok)n++});g.classList.toggle('hide',!!(q||stkF)&&!n);all+=n});
    $('#sE').classList.toggle('hide',all>0||!(q||stkF));$('#sE').textContent=q?'ไม่พบรายการนี้':'ไม่มีรายการในกลุ่มนี้';
    $('#sF').innerHTML=F.map(([f,t])=>{const n=RW.filter(x=>has(x,f)).length;return `<button type="button" data-f="${f}" class="${stkF===f?'on':''} ${f&&n?'al '+f:''}">${t}${f?` <b class="num">${n}</b>`:''}</button>`}).join('');$$('#sF [data-f]').forEach(b=>b.onclick=()=>{stkF=b.dataset.f;filt()})};
  $('#sQ').oninput=filt;filt();
  $$('.stt [data-it]').forEach(el=>el.onclick=e=>{const g=e.target.closest('[data-gal]');if(g&&S.stock.items.find(i=>i.id===g.dataset.gal)?.imgs.length)return itemPics(g.dataset.gal);itemCard(el.dataset.it)});
  imgFill($('#kSheet'));
}
/* Stock Card: ยอดแยกล็อต + ความเคลื่อนไหวพร้อมยอดคงเหลือหลังแต่ละรายการ (คิดย้อนจากยอดปัจจุบัน) ดูอย่างเดียว */
const itemCard=(id,m)=>{const it=S.stock.items.find(i=>i.id===id);if(!it)return;const lots=fefo(it),mr=m?monRow(it,m):null;if(m&&!mr.r)m='';let bal=m?mr.r.left:qOf(it);
  const H=S.stock.log.flatMap((l,k)=>l.lines.filter(x=>x.id===id).map(x=>({l,x,k}))).filter(({l})=>!m||logDay(l).startsWith(m));
  if(m)H.sort((a,b)=>logDay(b.l).localeCompare(logDay(a.l))||a.k-b.k);
  H.forEach(h=>{const x=h.x;h.net=x.after!=null?x.after-x.before:x.q+(x.short||0);h.b=bal;bal-=h.net});
  if(m){const c=(t,v)=>`<div><span>${t}</span><b class="num">${v}</b></div>`,g=v=>(v>0?'+':v<0?'−':'')+f2(Math.abs(v));
    return ask({title:'Stock Card '+monT(m),cls:'mid stc',body:`<div class="cntl"><b style="font-size:17px">${esc(it.nm)}</b><span class="muted">${esc(it.unit)}</span></div>
    <div class="kst">${c('ยกมา',f2(mr.op))}${c('รับเข้า',f2(mr.r.in))}${c('เบิกจ่าย',f2(mr.out))}${c('ปรับยอด',g(mr.adj)||0)}${c('ยกไป',f2(mr.r.left))}</div>
    <div class="stcb"><table class="g ro"><thead><tr><th>วันที่</th><th>รายการ</th><th class="dby">ผู้ทำรายการ</th><th class="n">เข้า</th><th class="n">ออก</th><th class="n">คงเหลือ</th></tr></thead><tbody>${H.map(({l,x,net,b})=>`<tr><td class="num">${l.day&&l.day!==iso(new Date(l.at))?th(l.day).slice(0,5):fmtAt(l.at)}</td><td class="cnm">${esc(l.type)}<small>${[lotT(x),x.r&&'เหตุผล: '+esc(x.r),l.note&&'หมายเหตุ: '+esc(l.note),l.ref&&esc(l.ref),x.short&&'ในระบบไม่มีของให้ตัด '+x.short].filter(Boolean).join(' · ')}<span class="pby">${esc(l.by)}</span></small></td><td class="cnm dby">${esc(l.by)}</td><td class="n num">${net>0?net:''}</td><td class="n num">${net<0?-net:''}</td><td class="n num"><b>${b}</b></td></tr>`).join('')||'<tr><td colspan="6" class="empty">เดือนนี้ไม่มีการเคลื่อนไหว</td></tr>'}<tr class="kop"><td></td><td>ยอดยกมา</td><td class="dby"></td><td></td><td></td><td class="n num"><b>${f2(mr.op)}</b></td></tr></tbody></table></div>`,
      buttons:[{label:'ดูทุกเดือน',value:'all'},{label:'ปิด',cls:'pri',value:null,cancel:true}]}).then(v=>{if(v==='all')itemCard(id)})}
  return ask({title:'Stock Card',cls:'mid stc',body:`<div class="cntl"><b style="font-size:17px">${esc(it.nm)}</b><span>คงเหลือ <b class="num" style="font-size:20px">${qOf(it)}</b> ${esc(it.unit)} <span class="muted">· จุดสั่งซื้อ ${it.min}</span></span></div>
    <h3>คงเหลือแยกล็อต</h3><table class="g ro"><thead><tr><th>ล็อต</th><th class="c">หมดอายุ</th><th class="n">คงเหลือ</th></tr></thead><tbody>${lots.map(l=>`<tr><td>${esc(l.lot||'ไม่ระบุ')}</td><td class="c num">${l.exp?th(l.exp)+(l.exp<TODAY?' <span class="sk no">✕ หมดอายุ</span>':''):'ไม่ระบุ'}</td><td class="n num">${l.q}</td></tr>`).join('')||'<tr><td colspan="3" class="empty">ยังไม่มีของ</td></tr>'}</tbody></table>
    <h3>ความเคลื่อนไหว</h3><div class="stcb"><table class="g ro"><thead><tr><th>วันที่</th><th>รายการ</th><th class="n">เข้า</th><th class="n">ออก</th><th class="n">คงเหลือ</th></tr></thead><tbody>${H.slice(0,200).map(({l,x,net,b})=>`<tr><td class="num">${fmtAt(l.at)}</td><td class="cnm">${esc(l.type)}<small>${[lotT(x),l.day&&l.day!==iso(new Date(l.at))&&'นับวันที่ '+th(l.day),x.r&&'เหตุผล: '+esc(x.r),l.ref&&esc(l.ref),esc(l.by),x.short&&'ในระบบไม่มีของให้ตัด '+x.short].filter(Boolean).join(' · ')}</small></td><td class="n num">${net>0?net:''}</td><td class="n num">${net<0?-net:''}</td><td class="n num"><b>${b}</b></td></tr>`).join('')||'<tr><td colspan="5" class="empty">ยังไม่มีรายการ</td></tr>'}</tbody></table></div>${H.length>200?`<p class="muted">แสดง 200 รายการล่าสุด จาก ${H.length}</p>`:''}`,buttons:[{label:'ปิด',cls:'pri',value:null,cancel:true}]})};
/* ----- รับเข้า-เบิกออก (#stock/move) ----- */
function stockMove(){const K=[['','ทั้งหมด'],['in','รับเข้า'],['out','เบิกออก'],['hd','ตัดจากการฟอก'],['adj','ปรับยอด']],kd=l=>isCnt(l)?'adj':/^รับเข้า/.test(l.type)?'in':/^ตัดจากการฟอก/.test(l.type)?'hd':'out';
  $('#kSheet').innerHTML=`<div class="stk"><div class="mvb"><button class="btn pri" id="sIn" type="button">รับของเข้า</button><button class="btn" id="sOut" type="button">เบิกออก</button></div>
    <div class="skbar"><label class="f search">ค้นหา<input class="in" id="mvQ" placeholder="ชื่อรายการ ล็อต หรือผู้ทำรายการ"></label><div class="seg skf" id="mvS">${K.map(([k,t])=>`<button type="button" data-f="${k}">${t}</button>`).join('')}</div></div><div id="mvL"></div></div>`;
  const draw=()=>{const q=nmKey($('#mvQ').value),nm=x=>S.stock.items.find(i=>i.id===x.id)?.nm||'';
    const L=S.stock.log.filter(l=>(!mvF||kd(l)===mvF)&&(!q||nmKey(l.by+' '+(l.ref||'')).includes(q)||l.lines.some(x=>nmKey(nm(x)).includes(q)||(x.lots||[]).some(y=>nmKey(y.lot).includes(q)))));
    $$('#mvS [data-f]').forEach(b=>b.classList.toggle('on',b.dataset.f===mvF));
    $('#mvL').innerHTML=`<div class="tw"><table class="g ro mvt"><thead><tr><th>เวลา</th><th>ประเภท</th><th>รายการ</th><th>โดย</th></tr></thead><tbody>${L.slice(0,mvN).map(l=>{const one=l.lines.length===1&&lotT(l.lines[0]);return `<tr><td class="num">${fmtAt(l.at)}</td><td>${esc(l.type)}</td><td class="cnm">${stkLines(l,6)}${one||l.ref?`<small>${[one,l.ref&&esc(l.ref)].filter(Boolean).join(' · ')}</small>`:''}</td><td class="cnm">${esc(l.by)}<small>${l.from}</small></td></tr>`}).join('')||`<tr><td colspan="4" class="empty">${q||mvF?'ไม่พบรายการ':'ยังไม่มีรายการ'}</td></tr>`}</tbody></table></div>${L.length>mvN?`<button type="button" class="btn mt2" id="mvM">ดูเพิ่ม (เหลือ ${L.length-mvN})</button>`:''}`;
    if($('#mvM'))$('#mvM').onclick=()=>{mvN+=50;draw()}};
  mvN=50;$('#mvQ').oninput=draw;$$('#mvS [data-f]').forEach(b=>b.onclick=()=>{mvF=b.dataset.f;draw()});
  $('#sIn').onclick=receiveStock;$('#sOut').onclick=issueStock;draw()}
/* ----- จัดการรายการ (#stock/items): ข้อมูลหลักของรายการ ชื่อ รหัส หน่วยนับ จุดสั่งซื้อ รูป -----
   แก้ยอดคงเหลือที่นี่ไม่ได้ ยอดเปลี่ยนผ่านประวัติเท่านั้น (รับเข้า เบิกออก ตัดจากการฟอก ปรับยอดจากผลนับ)
   ปิดใช้งาน = off (ประวัติเดิมยังอ่านชื่อได้ เปิดกลับได้) · ลบถาวรได้เฉพาะรายการที่ไม่เคยใช้เลย */
let itF='on';
const itUsed=i=>i.id==='esa'||i.lots.length>0||S.stock.log.some(l=>l.lines.some(x=>x.id===i.id))||!!S.stock.cnt?.v[i.id]||[...S.recs,...S.beds].some(r=>r&&(r.dzItem===i.id||(r.drugs||[]).some(d=>drugIt(d)===i.id)));
function stockItems(){
  const on=S.stock.items.filter(i=>!i.off),off=S.stock.items.filter(i=>i.off);if(!off.length)itF='on';const L0=itF==='on'?on:off;
  const row=i=>`<tr data-it="${i.id}"><td><div class="itn"><button type="button" class="thb" data-gal aria-label="${i.imgs.length?'ดูรูป':'เพิ่มรูป'} ${esc(i.nm)}">${i.imgs[0]?`<img data-img="${i.imgs[0]}" alt="">${i.imgs.length>1?`<i class="num">${i.imgs.length}</i>`:''}`:noPic}</button><div><b class="stn" style="font-size:inherit">${esc(i.nm)}</b><small>${cutT(i)}</small></div></div></td>
    <td data-l="รหัสสินค้า">${esc(i.code||'–')}</td><td data-l="หน่วยนับ">${esc(i.unit)}</td><td data-l="จุดสั่งซื้อ"><span class="num">${i.min}</span></td>
    <td class="ske"><div>${i.off?`<button type="button" class="btn sm" data-a="on">เปิดใช้งาน</button>${itUsed(i)?'':'<button type="button" class="btn sm redo" data-a="del">ลบถาวร</button>'}`:'<button type="button" class="btn sm" data-a="ed">แก้ไข</button><button type="button" class="btn sm" data-a="off">ปิดใช้งาน</button>'}</div></td></tr>`;
  $('#kSheet').innerHTML=`<div class="stk">
    <div class="skbar"><label class="f search">ค้นหารายการ<input class="in" id="sQ" placeholder="พิมพ์ชื่อหรือรหัสสินค้า"></label><div class="skbtn"><button class="btn" id="sBk" type="button">สำรองรายการ</button><button class="btn" id="sX" type="button">นำเข้าจาก Excel</button><input type="file" id="sXF" accept=".xlsx" hidden><button class="btn pri" id="sAdd" type="button">+ เพิ่มรายการ</button></div></div>
    <div class="cntl"><div class="seg"><button type="button" data-f="on" class="${itF==='on'?'on':''}">ใช้งาน ${on.length}</button><button type="button" data-f="off" class="${itF==='off'?'on':''}" ${off.length?'':'disabled'}>ปิดใช้งาน ${off.length}</button></div><span class="muted">ยอดคงเหลือแก้ที่หน้านี้ไม่ได้ ใช้แท็บ รับเข้า-เบิกออก หรือ นับสต็อก</span></div>
    ${Object.entries(GRP).map(([g,n])=>{const L=L0.filter(i=>i.grp===g);if(!L.length)return '';
      return `<section class="skg"><h3 class="grh">${n} <span class="muted">${L.length} รายการ</span></h3><table class="stt fx itm"><colgroup><col style="width:40%"><col style="width:15%"><col style="width:12%"><col style="width:11%"><col style="width:22%"></colgroup><thead><tr><th>รายการ</th><th>รหัสสินค้า</th><th>หน่วยนับ</th><th>จุดสั่งซื้อ</th><th>จัดการ</th></tr></thead><tbody>${L.map(row).join('')}</tbody></table></section>`}).join('')}
    <div class="empty hide" id="sE">ไม่พบรายการนี้</div></div>`;
  const root=$('#kSheet');
  $('#sQ').oninput=e=>{const q=nmKey(e.target.value);let all=0;$$('.skg',root).forEach(g=>{let n=0;$$('[data-it]',g).forEach(r=>{const i=S.stock.items.find(x=>x.id===r.dataset.it),ok=!q||nmKey(i.nm).includes(q)||nmKey(i.code).includes(q);r.classList.toggle('hide',!ok);if(ok)n++});g.classList.toggle('hide',!n);all+=n});$('#sE').classList.toggle('hide',all>0)};
  $$('[data-f]',root).forEach(b=>b.onclick=()=>{itF=b.dataset.f;stockItems()});
  $('#sAdd').onclick=()=>editItem(null);$('#sBk').onclick=stkBackup;$('#sX').onclick=()=>$('#sXF').click();$('#sXF').onchange=e=>{const f=e.target.files[0];e.target.value='';if(f)itmImport(f)};
  $$('[data-it]',root).forEach(el=>{const id=el.dataset.it,i=S.stock.items.find(x=>x.id===id);el.onclick=e=>{const a=e.target.closest('[data-a]')?.dataset.a;
    if(a)return ({ed:()=>editItem(id),off:()=>offItem(i),on:()=>onItem(i),del:()=>delItem(i)})[a]();
    if(e.target.closest('[data-gal]')&&i.imgs.length)return itemPics(id,!i.off);if(!i.off)editItem(id)}});
  imgFill(root)}
async function offItem(it){const q=qOf(it);
  if(q>0)return info('ปิดใช้งานไม่ได้',`<b>${esc(it.nm)}</b> ยังมีของเหลือ ${q} ${esc(it.unit)}<br>เบิกออกให้หมดก่อน`);
  if(S.stock.cnt?.v[it.id])return info('ปิดใช้งานไม่ได้',`<b>${esc(it.nm)}</b> อยู่ในใบนับที่ยังไม่เสร็จ<br>ทำใบนับให้เสร็จก่อน`);
  if(!await confirmBox('ปิดใช้งานรายการ',`ปิดใช้งาน <b>${esc(it.nm)}</b> ?<br>จะไม่ขึ้นในหน้าสต็อกและหน้านับ ประวัติเดิมยังอยู่ และเปิดกลับมาใช้ได้`,'ปิดใช้งาน'))return;it.off=true;save();renderStock()}
function onItem(it){if(S.stock.items.some(i=>i!==it&&!i.off&&i.grp===it.grp&&nmKey(i.nm)===nmKey(it.nm)))return info('เปิดใช้งานไม่ได้',`มีรายการชื่อ <b>${esc(it.nm)}</b> ที่ใช้งานอยู่แล้วใน${GRP[it.grp]}`);
  delete it.off;save();renderStock()}
async function delItem(it){if(!it.off||itUsed(it))return;
  if(!await confirmBox('ลบถาวร',`ลบ <b>${esc(it.nm)}</b> และรูปของรายการนี้ออกจากระบบ?<br>รายการนี้ไม่เคยใช้งาน ลบแล้วย้อนกลับไม่ได้`,'ลบถาวร',true))return;
  S.stock.items=S.stock.items.filter(i=>i!==it);save();imgClean();renderStock()}
/* ----- สำรองรายการสต็อกพร้อมรูป: ไฟล์ {type:'hd2-stock',at,hcode,items,log,imgs:{รหัส:{f,t}}} -----
   นำเข้าได้ 2 แบบ: add = เพิ่มรายการที่ยังไม่มี (ยอด 0) และเติมรูปให้รายการที่ยังไม่มีรูป · all = แทนที่ทั้งสต็อก (เฉพาะไฟล์ของหน่วยเดียวกัน)
   รหัสรูปออกใหม่ทุกครั้งที่นำเข้า เพราะหน่วยอื่นในเครื่องเดียวกันอาจใช้รหัสเดิมอยู่ */
const STK0=()=>new Set(Object.values(PIC0).flat().map(x=>'stk:'+x));
function stkRead(o){
  if(!o||o.type!=='hd2-stock'||!Array.isArray(o.items)||!Array.isArray(o.log))return null;
  const idOk=x=>typeof x==='string'&&/^[\w-]{1,40}$/.test(x),n=x=>Number.isFinite(x)&&x>=0?x:0,st=STK0(),seen=new Set();
  const pic=v=>v&&/^data:image\/jpeg;base64,[\w+/=]+$/.test(v.f)&&/^data:image\/jpeg;base64,[\w+/=]+$/.test(v.t);
  const items=[];for(const i of o.items){if(!i||!idOk(i.id)||seen.has(i.id)||typeof i.nm!=='string'||!i.nm.trim()||typeof i.unit!=='string'||!GRP[i.grp]||!Array.isArray(i.lots))return null;seen.add(i.id);
    items.push({id:i.id,nm:i.nm,unit:i.unit,...(typeof i.code==='string'&&i.code?{code:i.code.slice(0,40)}:{}),grp:i.grp,min:n(i.min),...(Number.isFinite(i.price)&&i.price>=0?{price:i.price}:{}),use:n(i.use),kind:['esa','dz'].includes(i.kind)?i.kind:'',...(i.off?{off:true}:{}),
      lots:i.lots.filter(Boolean).map(l=>({lot:String(l.lot??''),exp:/^\d{4}-\d\d-\d\d$/.test(l.exp)?l.exp:'',q:n(l.q)})),
      imgs:(Array.isArray(i.imgs)?i.imgs:[]).filter(x=>st.has(x)||(typeof x==='string'&&Object.hasOwn(o.imgs||{},x)&&pic(o.imgs[x]))).slice(0,IMG_MAX)})}
  const f=x=>Number.isFinite(x)?x:undefined,dy=x=>/^\d{4}-\d\d-\d\d$/.test(x||'');
  const log=o.log.filter(l=>l&&!isNaN(new Date(l.at))&&Array.isArray(l.lines)).map(l=>({at:String(l.at),type:String(l.type??''),by:String(l.by??''),from:l.from==='มือถือ'?'มือถือ':'คอม',...(dy(l.day)?{day:l.day}:{}),...(l.note?{note:String(l.note)}:{}),...(l.ref?{ref:String(l.ref)}:{}),...(l.cnt&&!isNaN(new Date(l.cnt.at))?{cnt:{at:String(l.cnt.at),by:String(l.cnt.by??''),from:l.cnt.from==='มือถือ'?'มือถือ':'คอม',...(dy(l.cnt.day)?{day:l.cnt.day}:{})}}:{}),
    lines:l.lines.filter(x=>x&&idOk(x.id)).map(x=>JSON.parse(JSON.stringify({id:x.id,q:f(x.q),short:f(x.short),before:f(x.before),after:f(x.after),s:f(x.s),c:f(x.c),r:typeof x.r==='string'?x.r.slice(0,60):undefined,lots:Array.isArray(x.lots)?x.lots.filter(Boolean).map(y=>({lot:String(y.lot??''),exp:/^\d{4}-\d\d-\d\d$/.test(y.exp)?y.exp:'',q:n(y.q)})):undefined})))}));
  return {items,log,imgs:o.imgs||{},hcode:/^\d{5}$/.test(o.hcode)?o.hcode:'',at:o.at}}
async function stkSave(){const its=S.stock.items,imgs={};
  for(const id of its.flatMap(i=>i.imgs))if(!imgStk(id)){const v=await imgGet(id);if(v)imgs[id]=v}
  const b=new Blob([JSON.stringify({type:'hd2-stock',at:new Date().toISOString(),hcode:S.hcode||'',items:its,log:S.stock.log,imgs})],{type:'application/json'});
  const a=document.createElement('a');a.href=URL.createObjectURL(b);a.download='HD-stock-'+(S.hcode?S.hcode+'-':'')+TODAY+'.json';document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),60000)}
async function stkBackup(){const L=S.stock.items.filter(i=>!i.off),np=L.reduce((a,i)=>a+i.imgs.length,0);let file=null;
  const v=await ask({title:'สำรองรายการสต็อก',cls:'mid',body:`<div class="stwo skbk"><div class="scard"><h3>สำรอง</h3><p>ไฟล์เดียวมีครบ: รายการ รูป ยอดคงเหลือ ล็อต และประวัติ</p><p class="muted">${L.length} รายการ · ${np} รูป</p><button type="button" class="btn pri" id="kD">ดาวน์โหลดไฟล์</button><div id="kDm" role="status"></div></div>
    <div class="scard"><h3>นำเข้าจากไฟล์</h3><p>เลือกไฟล์ที่ดาวน์โหลดจากหน้านี้ เลือกได้ว่าจะเพิ่มเข้ารายการเดิม หรือแทนที่ทั้งหมด</p><input type="file" id="kF" accept=".json,application/json" hidden><button type="button" class="btn" id="kP">เลือกไฟล์</button></div></div>
    <p class="muted" style="margin:10px 0 0">ในประวัติมี HN และชื่อผู้ทำรายการ เก็บไฟล์ไว้ในที่ปลอดภัย</p>`,
    buttons:[{label:'ปิด',value:null,cancel:true}],
    onOpen:(o,done)=>{$('#kD',o).onclick=async()=>{await stkSave();$('#kDm',o).innerHTML='<span class="durok">✓ ดาวน์โหลดแล้ว</span>'};$('#kP',o).onclick=()=>$('#kF',o).click();$('#kF',o).onchange=e=>{file=e.target.files[0];if(file)done('file')}}});
  if(v!=='file')return;let d=null;try{d=stkRead(JSON.parse(await file.text()))}catch(e){}
  if(!d)return info('เปิดไฟล์ไม่ได้','ไฟล์นี้ไม่ใช่ไฟล์สำรองรายการสต็อก หรือไฟล์เสียหาย ข้อมูลเดิมไม่เปลี่ยน');
  const fi=d.items.filter(i=>!i.off),same=i=>S.stock.items.find(x=>!x.off&&x.grp===i.grp&&nmKey(x.nm)===nmKey(i.nm)),add=fi.filter(i=>!same(i)),fill=fi.filter(i=>i.imgs.length&&same(i)&&!same(i).imgs.length);
  const own=d.hcode===(S.hcode||''),at=new Date(d.at);
  const m=await ask({title:'นำเข้ารายการสต็อก',body:`<p style="margin:0 0 10px">ในไฟล์มี <b>${fi.length}</b> รายการ · <b>${fi.reduce((a,i)=>a+i.imgs.length,0)}</b> รูป<br><span class="muted">HCode ${esc(d.hcode||'-')}${isNaN(at)?'':' · สำรองเมื่อ '+th(iso(at))}</span></p>
    <div class="skim"><label><input type="radio" name="kM" value="add" checked><span><b>เพิ่มเข้ารายการเดิม</b><small>เพิ่มใหม่ ${add.length} รายการ ยอดเริ่มที่ 0 · เติมรูปให้ ${fill.length} รายการที่ยังไม่มีรูป · ยอดเดิมไม่เปลี่ยน</small></span></label>
    <label class="${own?'':'dis'}"><input type="radio" name="kM" value="all" ${own?'':'disabled'}><span><b>แทนที่ทั้งหมด</b><small>${own?'รายการ รูป ยอดคงเหลือ และประวัติ กลับไปเหมือนวันที่สำรอง':'ใช้ได้เฉพาะไฟล์ของหน่วยเดียวกัน'}</small></span></label></div>`,
    buttons:[{label:'ยกเลิก',value:null,cancel:true},{label:'นำเข้า',cls:'pri',value:o=>$('[name=kM]:checked',o).value}]});
  if(!m)return;
  if(m==='add'&&!add.length&&!fill.length)return info('ไม่มีอะไรให้เพิ่ม','รายการและรูปในไฟล์มีอยู่ครบแล้ว');
  if(m==='all'&&!await confirmBox('แทนที่สต็อกทั้งหมด','รายการ รูป ยอดคงเหลือ และประวัติสต็อกตอนนี้จะหายไป'+(S.stock.cnt?' รวมใบนับที่ยังไม่เสร็จ':'')+' และย้อนกลับไม่ได้','แทนที่ทั้งหมด',true))return;
  const put=[],before=JSON.stringify(S.stock);let nw=0;const nid=()=>Date.now().toString(36)+(nw++).toString(36)+Math.random().toString(36).slice(2,7);
  try{const pics=async i=>{const r=[];for(const id of i.imgs){if(imgStk(id)){r.push(id);continue}const k='im'+nid();await imgPut(k,{f:d.imgs[id].f,t:d.imgs[id].t});put.push(k);r.push(k)}return r};
    if(m==='add'){const P=[];for(const i of add)P.push({...i,id:'it'+nid(),lots:[],imgs:await pics(i)});const F=[];for(const i of fill)F.push([same(i),await pics(i)]);
      S.stock.items.push(...P);F.forEach(([x,p])=>x.imgs=p)}
    else{const N=[];for(const i of d.items)N.push({...i,imgs:await pics(i)});const has=new Set(N.map(i=>i.id));
      /* รายการที่มีการใช้ในบันทึกการฟอกแต่ไม่อยู่ในไฟล์ เก็บชื่อไว้แบบซ่อน */
      const used=new Set([...S.recs,...S.beds].filter(Boolean).flatMap(r=>[r.dzItem,...(r.drugs||[]).map(x=>x.it)]));
      S.stock.items.filter(i=>used.has(i.id)&&!has.has(i.id)).forEach(i=>N.push({...i,off:true,lots:[],imgs:[]}));
      const pic0={...(S.stock.pic0||{})};Object.keys(PIC0).forEach(k=>pic0[k]=1);S.stock={items:N,log:d.log,l47:1,pic0}}
    save()}
  catch(e){S.stock=JSON.parse(before);for(const k of put)await imgDel(k);return imgFail()}
  imgClean();renderStock();
  info('นำเข้าแล้ว',m==='add'?`เพิ่มรายการใหม่ ${add.length} รายการ · เติมรูป ${fill.length} รายการ`:`สต็อกกลับไปเหมือนในไฟล์แล้ว ${fi.length} รายการ`)}
/* ดูรูปของรายการ: รูปใหญ่ + แถวรูปเล็ก */
async function itemPics(id,canEd=false){const it=S.stock.items.find(i=>i.id===id);let n=0;
  const v=await ask({title:it.nm,cls:'mid gal',body:'<div id="gB"></div>',
    onOpen:o=>{const L=it.imgs,draw=()=>{$('#gB',o).innerHTML=`<div class="galm"><img data-img="${L[n]}" data-full alt="${esc(it.nm)} รูปที่ ${n+1}">${L.length>1?'<button type="button" class="btn gp" data-g="-1" aria-label="รูปก่อนหน้า">‹</button><button type="button" class="btn gn" data-g="1" aria-label="รูปถัดไป">›</button>':''}</div>
        <div class="muted galc">รูปที่ ${n+1} จาก ${L.length}</div>${L.length>1?`<div class="galt">${L.map((x,i)=>`<button type="button" class="thb ${i===n?'on':''}" data-n="${i}" aria-label="ดูรูปที่ ${i+1}"><img data-img="${x}" alt=""></button>`).join('')}</div>`:''}`;
        imgFill(o);$$('[data-g]',o).forEach(b=>b.onclick=()=>mv(+b.dataset.g));$$('[data-n]',o).forEach(b=>b.onclick=()=>{n=+b.dataset.n;draw();$('.ft .pri',o).focus()})};
      const mv=d=>{n=(n+d+L.length)%L.length;draw();$('.ft .pri',o).focus()};
      o.addEventListener('keydown',e=>{if(e.key==='ArrowRight')mv(1);else if(e.key==='ArrowLeft')mv(-1)});draw()},
    buttons:[...(canEd?[{label:'เพิ่มหรือแก้รูป',value:'edit'}]:[]),{label:'ปิด',cls:'pri',value:null,cancel:true}]});
  if(v==='edit')editItem(id)}
/* เพิ่มรายการ (id = null) หรือดูล็อตและแก้ไขรายการเดิม
   การตัดสต็อก: per = ทุกครั้งที่ฟอก (item.use), esa = เลือกในปุ่มบวกยา, dz = เลือกตอน new dialyzer = Y */
async function editItem(id,g0){
  const it=id==null?{nm:'',unit:'',min:0,use:0,kind:'',grp:g0||'free',imgs:[],lots:[]}:S.stock.items.find(i=>i.id===id);if(!it)return;let box;
  const cut0=it.kind||(num(it.use)?'per':'');
  const v=await ask({title:id==null?'เพิ่มรายการสต็อก':it.nm,cls:'itd',body:`
    <div class="f"><span class="fl">รูป (รูปแรกเป็นรูปหลัก)</span><div id="eI"></div></div>
    <label class="f mt2">ส่วน *<select class="in" id="eG">${Object.entries(GRP).map(([k,n])=>`<option value="${k}" ${k===it.grp?'selected':''}>${n}</option>`).join('')}</select></label>
    <label class="f mt2">ชื่อรายการ *<input class="in" id="eN" value="${esc(it.nm)}" ${id==null?'autofocus':''}></label>
    <label class="f mt2">รหัสสินค้า (ถ้ามี)<input class="in" id="eK" maxlength="40" value="${esc(it.code||'')}"></label>
    <div class="row mt2 two2"><label class="f">หน่วยนับ *<input class="in" id="eU" list="eUL" value="${esc(it.unit)}"><datalist id="eUL">${[...new Set(S.stock.items.map(i=>i.unit))].map(u=>`<option value="${esc(u)}">`).join('')}</datalist></label>
      <label class="f">จุดสั่งซื้อ<input class="in num" id="eMin" inputmode="numeric" value="${it.min}"></label></div>
    <label class="f mt2">ราคาต่อหน่วย บาท (ถ้ามี)<input class="in num" id="eP" inputmode="decimal" autocomplete="off" value="${it.price??''}"></label>
    <label class="f mt2">ตัดสต็อกอัตโนมัติ<select class="in" id="eC"></select></label>
    <label class="f mt2" id="eUw">ใช้ต่อการฟอก 1 ครั้ง<input class="in num" id="eUse" inputmode="decimal" value="${num(it.use)||''}"></label>
    <div id="eE" class="mt2"></div>`,
    onOpen:o=>{enterNext(o);box=imgBox($('#eI',o),it.imgs,IMG_MAX);
      const C=$('#eC',o),G=$('#eG',o),show=()=>$('#eUw',o).classList.toggle('hide',C.value!=='per');
      const opts=c=>{const drug=G.value!=='sup';const L=[['','ไม่ตัด เบิกออกเอง'],['per','ทุกครั้งที่ฟอก'],drug?['esa','ยา EPO: ตัดตามที่บวกยาในฟอร์มการฟอก']:['dz','ตัวกรอง: ตัดเมื่อ new dialyzer = Y']];
        C.innerHTML=L.map(([k,t])=>`<option value="${k}" ${k===c?'selected':''}>${t}</option>`).join('');show()};
      G.onchange=()=>opts(C.value);C.onchange=show;opts(cut0)},
    buttons:[{label:'ยกเลิก',value:null,cancel:true},{label:id==null?'เพิ่มรายการ':'บันทึก',cls:'pri',
      check:o=>{const n=$('#eN',o).value.trim(),u=$('#eU',o).value.trim(),g=$('#eG',o).value,ck=$('#eK',o).value.trim().toLowerCase(),m=num($('#eMin',o).value),us=num($('#eUse',o).value);
        const e=!n?['eN','กรอกชื่อรายการ']:S.stock.items.some(i=>i!==it&&!i.off&&i.grp===g&&i.nm.trim().toLowerCase()===n.toLowerCase())?['eN',`มีชื่อนี้ใน${GRP[g]}แล้ว`]:ck&&S.stock.items.some(i=>i!==it&&!i.off&&(i.code||'').toLowerCase()===ck)?['eK','รหัสสินค้านี้ใช้กับรายการอื่นแล้ว']:!u?['eU','กรอกหน่วยนับ']:m!=null&&m<0?['eMin','จุดสั่งซื้อต้องไม่ติดลบ']:prc($('#eP',o).value)===undefined?['eP',PRCE]:$('#eC',o).value==='per'&&!(us>0)?['eUse','กรอกจำนวนที่ใช้ต่อการฟอก 1 ครั้ง']:null;
        $('#eE',o).innerHTML=e?`<div class="bad">${e[1]}</div>`:'';if(e)$('#'+e[0],o).focus();return !e},
      value:o=>{const c=$('#eC',o).value;return {nm:$('#eN',o).value.trim(),code:$('#eK',o).value.trim(),unit:$('#eU',o).value.trim(),grp:$('#eG',o).value,min:num($('#eMin',o).value)||0,price:prc($('#eP',o).value),kind:c==='per'?'':c,use:c==='per'?num($('#eUse',o).value):0}}}]});
  if(!v)return;
  let ids;try{ids=await box.save()}catch(e){return imgFail()}
  Object.assign(it,v,{imgs:ids});if(id==null){it.id='it'+Date.now().toString(36);S.stock.items.push(it)}
  save();box.done();renderStock()}
/* ----- ตารางและกราฟรายเดือน (รูปแบบเดียวกับระบบน้ำ) คิดจากประวัติ S.stock.log -----
   stockMv(it): {วัน: {in,hd,out,adj,loss,ret,sh,net}}  loss = ชำรุด/หมดอายุ (ติดลบ) ret = คืนบริษัท (ติดลบ) adj = ปรับจากการนับ  short = ใช้จริงแต่ในระบบไม่มีของให้ตัด จึงไม่นับในยอดคงเหลือ
   stockAt(it,mv,k): ค่าของวัน (yyyy-mm-dd) หรือเดือน (yyyy-mm) k: left = คงเหลือตอนสิ้นช่วง คิดย้อนจากยอดปัจจุบัน
   คืน null เมื่อยังไม่ถึงหรือยังไม่มีประวัติของรายการนั้น */
const MS=['ม.ค.','ก.พ.','มี.ค.','เม.ย.','พ.ค.','มิ.ย.','ก.ค.','ส.ค.','ก.ย.','ต.ค.','พ.ย.','ธ.ค.'];
const f2=v=>v==null?'':(+v.toFixed(2)).toLocaleString('th-TH');
const logDay=l=>l.day||iso(new Date(l.at)); /* day = วันที่นับจริงของใบนับ (กรอกย้อนหลังได้) */
/* เหตุผลของการเบิกออก: OUTX (ชำรุด หมดอายุ คืนบริษัท) ไม่นับเป็นการใช้ */
const outWhy=l=>(/^เบิกออก \((.+)\)$/.exec(l.type)||[])[1]||'';
function stockMv(it){const mv={};S.stock.log.forEach(l=>l.lines.forEach(x=>{if(x.id!==it.id)return;const d=logDay(l),r=mv[d]=mv[d]||{in:0,hd:0,out:0,adj:0,loss:0,ret:0,sh:0,net:0},w=outWhy(l);
    if(x.after!=null){r.adj+=x.after-x.before;r.net+=x.after-x.before}else if(x.q>0){r.in+=x.q;r.net+=x.q}else if(OUTX.includes(w)){r[w==='คืนบริษัท'?'ret':'loss']+=x.q;r.net+=x.q}else{r[/^ตัดจากการฟอก/.test(l.type)?'hd':'out']-=x.q;r.sh+=x.short||0;r.net+=x.q+(x.short||0)}}));
  return mv}
function stockAt(it,mv,k){const ds=Object.keys(mv),n=k.length;if(k>TODAY.slice(0,n)||k<[...ds,TODAY].reduce((a,b)=>a<b?a:b).slice(0,n))return null;
  const r={in:0,used:0,adj:0,loss:0,ret:0,sh:0,left:qOf(it)};ds.forEach(d=>{const p=d.slice(0,n),x=mv[d];if(p===k){r.in+=x.in;r.used+=x.hd+x.out;r.adj+=x.adj;r.loss+=x.loss;r.ret+=x.ret;r.sh+=x.sh}else if(p>k)r.left-=x.net});r.left=Math.max(0,r.left);return r}
const isLow=(it,v)=>it.min>0&&v!=null&&v<=it.min;
/* ----- รายงานรายเดือน (#stock/mon สรุป · #stock/loss ตัดจำหน่าย · #stock/top ใช้มากสุด) -----
   ยกมา + รับเข้า − เบิกจ่าย ± ปรับยอด = ยกไป   ปรับยอด = ผลนับ + ชำรุด + หมดอายุ + คืนบริษัท (แยกให้เห็นใต้ตัวเลข)
   มูลค่า = จำนวน × item.price (ราคาต่อหน่วยที่ใส่ไว้ตอนนี้) ยังไม่ใส่ราคา = ไม่คิด และบอกจำนวนรายการที่ขาด */
const monT=m=>MTH[+m.slice(5)-1]+' '+(+m.slice(0,4)+543);
const PRCE='ราคาเป็นตัวเลข ทศนิยมไม่เกิน 2 ตำแหน่ง';
/* ราคา: ว่าง = null · ผิดรูปแบบ = undefined */
const prc=v=>{const t=String(v??'').replace(/[๐-๙]/g,c=>'๐๑๒๓๔๕๖๗๘๙'.indexOf(c)).replace(/[,\s]/g,'');return t===''?null:/^\d{1,8}(\.\d{1,2})?$/.test(t)?+t:undefined};
const hasP=i=>Number.isFinite(i.price);
function monRow(it,m){const mv=stockMv(it),r=stockAt(it,mv,m),D=Object.keys(mv).filter(d=>d.startsWith(m));if(!r)return {it,r:null,mv:false};
  const net=D.reduce((a,d)=>a+mv[d].net,0),adj=r.adj+r.loss+r.ret,na=!it.lots.length&&!Object.keys(mv).length;
  const k=m===TODAY.slice(0,7)?stkInfo(it).st[0]:na?'na':r.left<=0?'no':isLow(it,r.left)?'lo':'ok';
  return {it,r,mv:D.length>0,op:Math.max(0,r.left-net),out:r.used-r.sh,adj,k,st:{na:['na','–','ยังไม่เคยนับ'],no:['no','✕','หมด'],lo:['lo','⚠','ใกล้หมด'],ok:['ok','✓','ปกติ']}[k]}}
const monRows=()=>stkOn().map(it=>monRow(it,kMon));
/* รวมมูลค่า: v = บาท, miss = จำนวนรายการที่มีของแต่ยังไม่ใส่ราคา */
const monVal=(R,f)=>R.reduce((a,x)=>{const q=x.r?f(x):0;if(!q)return a;if(hasP(x.it)){a.v+=q*x.it.price;a.n++}else a.miss++;return a},{v:0,n:0,miss:0});
const valT=o=>o.miss&&!o.n?'<span class="knp">ยังไม่ใส่ราคา</span>':`<b class="num">${money(o.v)}</b>`;
const missT=o=>o.miss&&o.n?`<small>ไม่รวม ${o.miss} รายการที่ยังไม่มีราคา</small>`:'';
/* รายการที่ตัดจำหน่ายในเดือน แยกตามล็อต ใหม่สุดอยู่บน */
const monLoss=m=>S.stock.log.filter(l=>OUTX.includes(outWhy(l))&&logDay(l).startsWith(m)).flatMap(l=>l.lines.flatMap(x=>{const it=S.stock.items.find(i=>i.id===x.id)||{nm:x.id,unit:''};
  return (x.lots?.length?x.lots:[{lot:'',exp:'',q:-x.q}]).map(y=>({l,it,lot:y.lot,exp:y.exp,q:y.q,why:outWhy(l)}))}));
const prevM=m=>{const d=new Date(+m.slice(0,4),+m.slice(5)-2,1);return d.getFullYear()+'-'+pad(d.getMonth()+1)};
const monTop=()=>{const pm=prevM(kMon);return monRows().filter(x=>x.r?.used>0).sort((a,b)=>b.r.used-a.r.used).slice(0,10).map(x=>({...x,pv:stockAt(x.it,stockMv(x.it),pm)?.used??null}))};
const monBar=x=>`<h3 class="ptl">รายงานสต็อก ${monT(kMon)}${S.hcode?' · HCode '+esc(S.hcode):''}</h3><div class="row kmh"><label class="f">เดือน<input class="in" type="month" id="kM" value="${kMon}" max="${TODAY.slice(0,7)}"></label>${x||''}<span class="kgap"></span><div class="kbn"><button class="btn" id="kXls" type="button">ส่งออก Excel</button><button class="btn" id="kPrint" type="button">พิมพ์ / PDF</button></div></div>`;
const monBind=()=>{$('#kM').onchange=e=>{const v=e.target.value;if(v&&v<=TODAY.slice(0,7))kMon=v;renderStock()};$('#kPrint').onclick=()=>print();$('#kXls').onclick=monXlsx;$$('[data-ki]').forEach(t=>t.onclick=()=>itemCard(t.dataset.ki,kMon))};
function stockMon(){
  const R=monRows(),now=kMon===TODAY.slice(0,7),n=v=>v?f2(v):'<span class="z">0</span>',sg=v=>v?(v>0?'+':'−')+f2(Math.abs(v)):'<span class="z">0</span>';
  const isL=x=>['no','lo'].includes(x.k),M=R.filter(x=>x.mv),W=R.filter(isL),noP=R.filter(x=>!hasP(x.it)).length,I=R.map(x=>stkInfo(x.it)),near=I.filter(k=>k.near).length,exp=I.filter(k=>k.expired).length;
  const vL=monVal(R,x=>x.r.left),vI=monVal(R,x=>x.r.in),vO=monVal(R,x=>x.out),vX=monVal(R,x=>-x.r.loss),lossN=new Set(monLoss(kMon).filter(x=>x.why!=='คืนบริษัท').map(x=>x.it.id)).size,d=vI.v-vO.v,full=!vI.miss&&!vO.miss;
  const show=x=>kShow==='all'||(kShow==='low'?isL(x):x.mv);
  const sub=x=>[['นับ',x.r.adj],['ชำรุด/หมดอายุ',x.r.loss],['คืนบริษัท',x.r.ret]].filter(a=>a[1]).map(a=>a[0]+' '+sg(a[1])).join('<br>');
  $('#kSheet').innerHTML=monBar()+`
  <div class="kpi"><div class="kc"><span>มูลค่าคงเหลือ${now?'ถึงวันนี้':'สิ้นเดือน'}</span>${valT(vL)}${missT(vL)||(vL.miss?'':'<small>บาท</small>')}</div>
    <div class="kc k2"><div><span>มูลค่ารับเข้า</span>${valT(vI)}${missT(vI)}</div><div><span>มูลค่าเบิกจ่าย</span>${valT(vO)}${missT(vO)}</div><small class="kcf">${full&&(vI.v||vO.v)?d>0?`รับเข้ามากกว่า ${money(d)} บาท`:d<0?`เบิกจ่ายมากกว่า ${money(-d)} บาท`:'เท่ากัน':vI.miss&&!vI.n&&vO.miss&&!vO.n?'':'บาท'}</small></div>
    <button type="button" class="kc ${lossN?'bad':''}" id="kcX"><span>มูลค่าสูญเสีย</span>${valT(vX)}${missT(vX)}<small>ชำรุดหรือหมดอายุ ${lossN} รายการ ›</small></button>
    <button type="button" class="kc ${W.length?'warn':''}" id="kcL"><span>ใกล้หมดหรือหมด</span><b class="num">${W.length}</b><small>รายการ ›</small></button>
    <button type="button" class="kc ${near||exp?'warn':''}" id="kcE"><span>ใกล้หมดอายุ</span><b class="num">${near}</b><small>รายการ${exp?` · หมดอายุแล้ว ${exp}`:''} ›${now?'':'<br>นับ ณ วันนี้'}</small></button></div>
  <div class="kpn">${noP?`<span>ยังไม่ใส่ราคา <b class="num">${noP}</b> รายการ</span>`:'<span class="muted">มูลค่าคิดจากราคาต่อหน่วยที่ใส่ไว้ตอนนี้</span>'}<button type="button" class="btn" id="kPr">${noP?'ใส่ราคา':'แก้ราคา'}</button></div>
  <div class="row kflt"><label class="f">ค้นหารายการ<input class="in" id="kQ" placeholder="พิมพ์ชื่อหรือรหัสสินค้า" value="${esc(kQry)}"></label><label class="f">หมวด<select class="in" id="kG"><option value="">ทุกหมวด</option>${Object.entries(GRP).map(([k,t])=>`<option value="${k}" ${k===kGrp?'selected':''}>${t}</option>`).join('')}</select></label>
    <div class="seg" id="kA">${[['mv','มีการเคลื่อนไหว',M.length],['all','ทุกรายการ',R.length],['low','ใกล้หมด',W.length]].map(([k,t,c])=>`<button type="button" data-s="${k}" class="${kShow===k?'on':''}">${t} ${c}</button>`).join('')}</div></div>
  <div class="tw"><table class="g kml kms kmo"><thead><tr><th>รายการ</th><th class="ku">หน่วย</th><th class="n">ยกมา</th><th class="n">รับเข้า</th><th class="n">เบิกจ่าย</th><th class="n">ปรับยอด</th><th class="n">ยกไป</th><th class="n kv">มูลค่าคงเหลือ</th><th class="kt">สถานะ</th></tr></thead><tbody>
  ${Object.entries(GRP).map(([g,t])=>`<tr class="wsr" data-gh="${g}"><td colspan="9">${t}</td></tr>`+R.filter(x=>x.it.grp===g&&show(x)).map(x=>{const {it,r}=x;return `<tr data-ki="${it.id}" data-g="${g}"><td class="cnm"><button type="button" class="kbt">${esc(it.nm)}</button><small><span class="kun">${esc(it.unit)}${it.code||it.min?' · ':''}</span>${[it.code&&esc(it.code),it.min&&'จุดสั่งซื้อ '+f2(it.min)].filter(Boolean).join(' · ')}</small></td><td class="ku">${esc(it.unit)}</td>${r?`<td class="n num" data-l="ยกมา">${n(x.op)}</td><td class="n num" data-l="รับเข้า">${n(r.in)}</td><td class="n num" data-l="เบิกจ่าย">${n(x.out)}${r.sh?`<small>ไม่มีของตัดอีก ${f2(r.sh)}</small>`:''}</td><td class="n num" data-l="ปรับยอด">${sg(x.adj)}${sub(x)?`<small>${sub(x)}</small>`:''}</td><td class="n num kl" data-l="ยกไป">${f2(r.left)}</td><td class="n num kv" data-l="มูลค่าคงเหลือ">${hasP(it)?money(r.left*it.price):'<span class="z">ไม่มีราคา</span>'}</td><td class="kt" data-l="สถานะ">${stkTag(x.st)}</td>${r.sh||sub(x)?`<td class="kph">${[r.sh&&'ไม่มีของตัดอีก '+f2(r.sh),sub(x)&&'ปรับยอด: '+sub(x).replaceAll('<br>',' · ')].filter(Boolean).join('<br>')}</td>`:''}`:`<td class="c muted" colspan="7">ยังไม่มีประวัติ</td>`}</tr>`}).join('')).join('')}
  <tr class="kft"><td colspan="9"><span>มูลค่าคงเหลือรวม <span id="kFn"></span></span> <b class="num" id="kFv"></b></td></tr></tbody></table></div><div class="empty hide" id="kNo"></div>
  <p class="muted mt2">ยกมา + รับเข้า − เบิกจ่าย ± ปรับยอด = ยกไป · กดรายการเพื่อดู Stock Card ของเดือนนี้</p>`;
  const filt=()=>{const q=nmKey(kQry),V=[];$$('.kmo [data-ki]').forEach(t=>{const x=R.find(y=>y.it.id===t.dataset.ki),ok=(!kGrp||x.it.grp===kGrp)&&(!q||nmKey(x.it.nm).includes(q)||nmKey(x.it.code).includes(q));t.classList.toggle('hide',!ok);if(ok)V.push(x)});
    $$('.kmo [data-gh]').forEach(t=>t.classList.toggle('hide',!V.some(x=>x.it.grp===t.dataset.gh)));const o=monVal(V,x=>x.r.left);
    $('.kmo').classList.toggle('hide',!V.length);$('#kNo').classList.toggle('hide',!!V.length);$('#kNo').textContent=q||kGrp?'ไม่พบรายการนี้':kShow==='low'?'ไม่มีรายการใกล้หมด':'เดือนนี้ไม่มีการเคลื่อนไหว';
    $('#kFn').textContent=V.length+' รายการ'+(o.miss&&o.n?` (ไม่รวม ${o.miss} รายการที่ยังไม่มีราคา)`:'');$('#kFv').textContent=o.miss&&!o.n?'ยังไม่ใส่ราคา':money(o.v)+' บาท'};
  monBind();filt();$('#kQ').oninput=e=>{kQry=e.target.value;filt()};$('#kG').onchange=e=>{kGrp=e.target.value;filt()};
  $$('#kA button').forEach(b=>b.onclick=()=>{kShow=b.dataset.s;stockMon()});$('#kPr').onclick=setPrices;
  $('#kcX').onclick=()=>stkGo('loss');$('#kcL').onclick=()=>{kShow='low';kGrp='';kQry='';stockMon();$('.kflt').scrollIntoView({block:'start'})};$('#kcE').onclick=()=>{stkF=!near&&exp?'exp':'near';stkGo('list')}}
/* ตัดจำหน่าย: ของที่ออกเพราะชำรุด หมดอายุ หรือคืนบริษัท */
function stockLoss(){const L=monLoss(kMon),v=x=>hasP(x.it)?x.q*x.it.price:null,lose=L.filter(x=>x.why!=='คืนบริษัท'),miss=lose.filter(x=>v(x)==null).length,sum=lose.reduce((a,x)=>a+(v(x)||0),0);
  $('#kSheet').innerHTML=monBar()+(L.length?`<div class="tw mt2"><table class="g kml kms kmx"><thead><tr><th>วันที่</th><th>รายการ</th><th>ล็อต</th><th>หมดอายุ</th><th class="n">จำนวน</th><th>สาเหตุ</th><th class="n">มูลค่า</th><th>ผู้ทำรายการ</th></tr></thead><tbody>${L.map(x=>`<tr data-ki="${esc(x.it.id||'')}"><td class="n1 num" data-l="วันที่">${th(logDay(x.l))}</td><td class="cnm"><button type="button" class="kbt">${esc(x.it.nm)}</button></td><td class="n1" data-l="ล็อต">${esc(x.lot||'ไม่ระบุ')}</td><td class="n1 num" data-l="หมดอายุ">${x.exp?th(x.exp):'ไม่ระบุ'}</td><td class="n num" data-l="จำนวน">${f2(x.q)} ${esc(x.it.unit)}</td><td class="n1" data-l="สาเหตุ">${esc(x.why)}</td><td class="n num" data-l="มูลค่า">${v(x)==null?'<span class="z">ไม่มีราคา</span>':money(v(x))}</td><td class="n1" data-l="ผู้ทำรายการ">${esc(x.l.by)}</td></tr>`).join('')}
    <tr class="kft"><td colspan="8"><span>มูลค่าสูญเสียรวม${miss&&miss<lose.length?` (ไม่รวม ${miss} แถวที่ยังไม่มีราคา)`:''}</span> <b class="num">${miss&&miss===lose.length?'ยังไม่ใส่ราคา':money(sum)+' บาท'}</b></td></tr></tbody></table></div><p class="muted mt2">ของที่คืนบริษัทไม่นับเป็นมูลค่าสูญเสีย</p>`:'<div class="empty mt2">เดือนนี้ไม่มีของชำรุด หมดอายุ หรือคืนบริษัท</div>')+'<p class="muted mt2">บันทึกได้ที่แท็บ รับเข้า-เบิกออก เลือกเหตุผล ชำรุด หมดอายุ หรือคืนบริษัท</p>';monBind()}
function stockTop(){const T=monTop(),ch=x=>x.pv==null?'–':x.r.used===x.pv?'เท่าเดิม':(x.r.used>x.pv?'+':'−')+f2(Math.abs(x.r.used-x.pv));
  $('#kSheet').innerHTML=monBar()+(T.length?`<div class="tw mt2"><table class="g kml kms kmt"><thead><tr><th class="c">อันดับ</th><th>รายการ</th><th class="n">เบิกจ่าย</th><th class="n">เดือนก่อน</th><th class="n">ต่างจากเดือนก่อน</th><th class="n">จุดสั่งซื้อ</th><th class="n">มูลค่า</th></tr></thead><tbody>${T.map((x,i)=>`<tr data-ki="${x.it.id}"><td class="c num krk">${i+1}</td><td class="cnm"><button type="button" class="kbt"><span class="krn">${i+1}. </span>${esc(x.it.nm)}</button><small>${esc(x.it.unit)} · ${GRP[x.it.grp]}</small></td><td class="n num kl" data-l="เบิกจ่าย">${f2(x.r.used)}</td><td class="n num" data-l="เดือนก่อน">${x.pv==null?'–':f2(x.pv)}</td><td class="n num" data-l="ต่าง">${ch(x)}</td><td class="n num" data-l="จุดสั่งซื้อ">${f2(x.it.min)||0}</td><td class="n num" data-l="มูลค่า">${hasP(x.it)?money(x.r.used*x.it.price):'<span class="z">ไม่มีราคา</span>'}</td></tr>`).join('')}</tbody></table></div><p class="muted mt2">10 รายการที่เบิกจ่ายมากที่สุด เรียงตามจำนวน รวมของที่ใช้จริงแต่ในระบบไม่มีให้ตัด</p>`:'<div class="empty mt2">เดือนนี้ไม่มีการเบิกจ่าย</div>');monBind()}
/* ใส่ราคาต่อหน่วยหลายรายการในครั้งเดียว */
async function setPrices(){const its=stkOn(),V=Object.fromEntries(its.map(i=>[i.id,hasP(i)?String(i.price):''])),V0={...V};let fin;
  const quit=async()=>{if(!its.some(i=>V[i.id]!==V0[i.id])||await confirmBox('ยังไม่ได้บันทึก','ทิ้งราคาที่กรอกไว้หรือไม่','ทิ้ง',true))fin(null)};
  const v=await ask({title:'ราคาต่อหน่วย',cls:'mid iss',body:`<p class="muted" style="margin:0 0 8px">เว้นว่าง = ยังไม่รู้ราคา · ของที่ได้ฟรีใส่ 0</p><label class="f">ค้นหารายการ<input class="in" id="pQ" placeholder="พิมพ์ชื่อรายการ" autocomplete="off" autofocus></label><div class="ol mt2">${Object.entries(GRP).map(([g,t])=>{const L=its.filter(i=>i.grp===g);return L.length?`<div class="olg" data-pg="${g}">${t}</div>`+L.map(i=>`<label class="olr" data-pr="${i.id}" data-g="${g}"><span class="oln"><b>${esc(i.nm)}</b><small>ต่อ 1 ${esc(i.unit)}</small></span><input class="in num kpi1" data-p="${i.id}" inputmode="decimal" autocomplete="off" value="${V[i.id]}" aria-label="ราคา ${esc(i.nm)}"><span>บาท</span></label>`).join(''):''}).join('')}</div><div id="pE" class="mt2" aria-live="polite"></div>`,
    onOpen:(o,done)=>{fin=done;enterNext(o);o.addEventListener('keydown',e=>{if(e.key==='Escape')quit()});
      $$('[data-p]',o).forEach(x=>x.oninput=()=>{V[x.dataset.p]=x.value;x.style.borderColor=prc(x.value)===undefined?'var(--danger)':''});
      $('#pQ',o).oninput=e=>{const q=nmKey(e.target.value);$$('[data-pr]',o).forEach(r=>{const i=its.find(y=>y.id===r.dataset.pr);r.classList.toggle('hide',!!q&&!nmKey(i.nm).includes(q)&&!nmKey(i.code).includes(q))});$$('[data-pg]',o).forEach(h=>h.classList.toggle('hide',!$(`[data-pr][data-g=${h.dataset.pg}]:not(.hide)`,o)))}},
    buttons:[{label:'ยกเลิก',check:()=>{quit();return false}},{label:'บันทึก',cls:'pri',value:true,check:o=>{const b=its.find(i=>prc(V[i.id])===undefined);$('#pE',o).innerHTML=b?`<div class="bad">${esc(b.nm)}: ${PRCE}</div>`:'';if(b){const q=$('#pQ',o);q.value='';q.oninput({target:q});$(`[data-p="${b.id}"]`,o).focus()}return !b}}]});
  if(!v)return;its.forEach(i=>{i.price=prc(V[i.id])});save();renderStock()}
/* ส่งออก Excel (.xlsx) สร้างในเครื่อง ไม่ส่งไฟล์ไปไหน · ทุกรายการของเดือน ไม่ขึ้นกับตัวกรองบนจอ · ไม่ใส่ HN คนไข้ */
function monXlsx(){const R=monRows().filter(x=>x.r),m=monT(kMon),hd=[`รายงานสต็อก ${m}${S.hcode?' · HCode '+S.hcode:''}`],val=(i,q)=>hasP(i)?{m:q*i.price}:'',pr=i=>hasP(i)?{m:i.price}:'',sum=o=>o.miss&&!o.n?'':{m:o.v};
  const A=[hd,[],['H','หมวด','รหัส','ชื่อรายการ','หน่วย','ยอดยกมา','รับเข้า (+)','เบิกจ่าย (-)','ปรับยอด (+/-)','ยอดยกไป','ราคาต่อหน่วย','มูลค่าคงเหลือ','สถานะ','ปรับยอด: ผลนับ','ปรับยอด: ชำรุด/หมดอายุ','ปรับยอด: คืนบริษัท','ใช้จริงแต่ไม่มีของตัด'],
    ...R.map(x=>[GRP[x.it.grp],x.it.code||'',x.it.nm,x.it.unit,x.op,x.r.in,x.out,x.adj,x.r.left,pr(x.it),val(x.it,x.r.left),x.st[2],x.r.adj,x.r.loss,x.r.ret,x.r.sh]),['H','รวมมูลค่า','','','','','','','','','',sum(monVal(R,x=>x.r.left))],[],
    ['มูลค่ารับเข้า','','','','','','','','','',sum(monVal(R,x=>x.r.in))],['มูลค่าเบิกจ่าย','','','','','','','','','',sum(monVal(R,x=>x.out))],['มูลค่าสูญเสีย (ชำรุด/หมดอายุ)','','','','','','','','','',sum(monVal(R,x=>-x.r.loss))],['ยังไม่ใส่ราคา (รายการ)','','','','','','','','','',R.filter(x=>!hasP(x.it)).length]];
  const B=[hd,[],['H','วันที่','ชื่อรายการ','ล็อต','วันหมดอายุ','จำนวน','หน่วย','สาเหตุ','มูลค่า','ผู้ทำรายการ'],...monLoss(kMon).map(x=>[th(logDay(x.l)),x.it.nm,x.lot||'ไม่ระบุ',x.exp?th(x.exp):'ไม่ระบุ',x.q,x.it.unit,x.why,val(x.it,x.q),x.l.by])];
  const C=[hd,[],['H','อันดับ','ชื่อรายการ','หมวด','หน่วย','เบิกจ่าย','เดือนก่อน','จุดสั่งซื้อ','มูลค่า'],...monTop().map((x,i)=>[i+1,x.it.nm,GRP[x.it.grp],x.it.unit,x.r.used,x.pv??'',x.it.min||0,val(x.it,x.r.used)])];
  const D=[hd,[],['H','วันที่','ชื่อรายการ','หน่วย','ประเภท','เข้า','ออก','ล็อต','ผู้ทำรายการ','อ้างอิง'],...S.stock.log.filter(l=>logDay(l).startsWith(kMon)).sort((a,b)=>logDay(a).localeCompare(logDay(b))||(a.at<b.at?-1:1)).flatMap(l=>l.lines.map(x=>{const i=S.stock.items.find(y=>y.id===x.id)||{nm:x.id,unit:''},q=x.after!=null?x.after-x.before:x.q+(x.short||0);
    return q?[th(logDay(l)),i.nm,i.unit,l.type.replace(/^ตัดจากการฟอก.*/,'ตัดจากการฟอก'),q>0?q:'',q<0?-q:'',(x.lots||[]).map(y=>y.lot).filter(Boolean).join(', '),l.by,/^รับเข้า/.test(l.type)?l.ref||'':l.note||'']:null}).filter(Boolean))];
  const a=document.createElement('a');a.href=URL.createObjectURL(xlsxMake([['สรุปรายเดือน',A,[18,12,50,10,12,12,13,14,12,15,17,14,18,26,22,26]],['ตัดจำหน่าย',B,[12,46,16,13,10,10,13,13,22]],['เบิกจ่ายสูงสุด 10',C,[8,46,18,10,11,11,11,13]],['ความเคลื่อนไหว',D,[12,46,10,24,9,9,20,22,28]]]));
  a.download=`HD-stock-${S.hcode?S.hcode+'-':''}${kMon}.xlsx`;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),60000)}
/* แถว: ข้อความ/ตัวเลข/{m:เงิน} · แถวที่ช่องแรกเป็น 'H' = หัวตาราง (ตัดตัว H ออก) */
function xlsxMake(sheets){const en=new TextEncoder(),X=v=>String(v).replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g,'').replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c])),col=n=>{let t='';for(n++;n;n=Math.floor((n-1)/26))t=String.fromCharCode(65+(n-1)%26)+t;return t};
  const H='<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n',NS='http://schemas.openxmlformats.org/',M=NS+'spreadsheetml/2006/main',O=NS+'officeDocument/2006/relationships',P=NS+'package/2006/';
  const sh=([,rows,w])=>H+`<worksheet xmlns="${M}"><sheetPr><pageSetUpPr fitToPage="1"/></sheetPr><sheetViews><sheetView workbookViewId="0"><pane ySplit="3" topLeftCell="A4" activePane="bottomLeft" state="frozen"/></sheetView></sheetViews><cols>${w.map((x,i)=>`<col min="${i+1}" max="${i+1}" width="${x}" customWidth="1"/>`).join('')}</cols><sheetData>${rows.map((r0,i)=>{const h=r0[0]==='H',r=h?r0.slice(1):r0;return `<row r="${i+1}">${r.map((v,c)=>{if(v===''||v==null)return h?`<c r="${col(c)}${i+1}" s="1"/>`:'';const a=`r="${col(c)}${i+1}"`,o=v&&typeof v==='object';return o||typeof v==='number'?`<c ${a} s="${o?h?3:2:h?1:0}"><v>${+(o?v.m:v).toFixed(4)}</v></c>`:`<c ${a} s="${h||!i?1:0}" t="inlineStr"><is><t xml:space="preserve">${X(v)}</t></is></c>`}).join('')}</row>`}).join('')}</sheetData><pageSetup paperSize="9" orientation="landscape" fitToHeight="0"/></worksheet>`;
  const F=[['[Content_Types].xml',H+`<Types xmlns="${P}content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/>${sheets.map((_,i)=>`<Override PartName="/xl/worksheets/sheet${i+1}.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>`).join('')}</Types>`],
    ['_rels/.rels',H+`<Relationships xmlns="${P}relationships"><Relationship Id="rId1" Type="${O}/officeDocument" Target="xl/workbook.xml"/></Relationships>`],
    ['xl/workbook.xml',H+`<workbook xmlns="${M}" xmlns:r="${O}"><sheets>${sheets.map(([n],i)=>`<sheet name="${X(n)}" sheetId="${i+1}" r:id="rId${i+1}"/>`).join('')}</sheets></workbook>`],
    ['xl/_rels/workbook.xml.rels',H+`<Relationships xmlns="${P}relationships">${sheets.map((_,i)=>`<Relationship Id="rId${i+1}" Type="${O}/worksheet" Target="worksheets/sheet${i+1}.xml"/>`).join('')}<Relationship Id="rId${sheets.length+1}" Type="${O}/styles" Target="styles.xml"/></Relationships>`],
    ['xl/styles.xml',H+`<styleSheet xmlns="${M}"><fonts count="2"><font><sz val="11"/><name val="Tahoma"/></font><font><b/><sz val="11"/><name val="Tahoma"/></font></fonts><fills count="2"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill></fills><borders count="1"><border><left/><right/><top/><bottom/><diagonal/></border></borders><cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs><cellXfs count="4"><xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/><xf numFmtId="0" fontId="1" fillId="0" borderId="0" xfId="0" applyFont="1"/><xf numFmtId="4" fontId="0" fillId="0" borderId="0" xfId="0" applyNumberFormat="1"/><xf numFmtId="4" fontId="1" fillId="0" borderId="0" xfId="0" applyNumberFormat="1" applyFont="1"/></cellXfs></styleSheet>`],
    ...sheets.map((s,i)=>[`xl/worksheets/sheet${i+1}.xml`,sh(s)])].map(([n,t])=>[en.encode(n),en.encode(t)]);
  const T=Array.from({length:256},(_,n)=>{for(let k=0;k<8;k++)n=n&1?0xEDB88320^(n>>>1):n>>>1;return n>>>0}),crc=b=>{let c=~0;for(const x of b)c=T[(c^x)&255]^(c>>>8);return ~c>>>0};
  const out=[],cd=[];let off=0,cl=0;const hdr=(sz,f)=>{const b=new Uint8Array(sz),v=new DataView(b.buffer);f(v);return b};
  for(const [n,b] of F){const c=crc(b),com=(v,p)=>{v.setUint16(p,20,true);v.setUint16(p+2,0x800,true);v.setUint16(p+8,0x5C21,true);v.setUint32(p+10,c,true);v.setUint32(p+14,b.length,true);v.setUint32(p+18,b.length,true);v.setUint16(p+22,n.length,true)};
    out.push(hdr(30,v=>{v.setUint32(0,0x04034b50,true);com(v,4)}),n,b);cd.push(hdr(46,v=>{v.setUint32(0,0x02014b50,true);v.setUint16(4,20,true);com(v,6);v.setUint32(42,off,true)}),n);off+=30+n.length+b.length;cl+=46+n.length}
  return new Blob([...out,...cd,hdr(22,v=>{v.setUint32(0,0x06054b50,true);v.setUint16(8,F.length,true);v.setUint16(10,F.length,true);v.setUint32(12,cl,true);v.setUint32(16,off,true)})],{type:'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'})}
/* กราฟเส้นแบบระบบน้ำ รายการละกราฟ: 12 เดือนของปีที่เลือก */
const KV={left:'คงเหลือ',used:'ใช้ไป',in:'รับเข้า'};
function stockGraph(){
  const ys=[...new Set([TODAY.slice(0,4),...S.stock.log.map(l=>logDay(l).slice(0,4))])].sort().reverse(),y=kMon.slice(0,4);if(!ys.includes(y))ys.push(y);
  const all=stkOn();if(kIt&&!all.some(i=>i.id===kIt))kIt='';
  const xs=MS.map((_,i)=>y+'-'+pad(i+1)),C=[],none=[];
  all.filter(i=>!kIt||i.id===kIt).forEach(it=>{const mv=stockMv(it),R=Object.fromEntries(xs.map(x=>[x,stockAt(it,mv,x)])),V=x=>R[x]?R[x][kVal]:null;
    (xs.some(x=>kVal==='left'?V(x)!=null:V(x)>0)&&(kIt||kVal!=='left'||qOf(it)>0||Object.values(mv).some(m=>m.in||m.hd||m.out||m.adj||m.loss||m.ret))?C:none).push({it,R,V})});
  const u=it=>esc(it.unit),lab=x=>MS[+x.slice(5)-1];
  $('#kSheet').innerHTML=`<div class="row kf"><label class="f">ปี พ.ศ.<select class="in" id="kY">${ys.map(v=>`<option value="${v}" ${v===y?'selected':''}>${+v+543}</option>`).join('')}</select></label>
    <label class="f">ค่าที่แสดง<select class="in" id="kV">${Object.entries(KV).map(([k,t])=>`<option value="${k}" ${k===kVal?'selected':''}>${t}</option>`).join('')}</select></label>
    <div class="f"><label class="fl" for="kI">รายการ</label><div id="kIb"></div></div></div>
    <p class="muted" style="margin:8px 0 0">${kVal==='left'?'<span class="wgbad">●</span> เหลือเท่ากับหรือต่ำกว่าจุดสั่งซื้อ · ':''}แตะหรือชี้ที่กราฟเพื่อดูค่า · ดูตัวเลขได้ที่ปุ่ม ตาราง</p>
    <div class="wgs">${C.map(({it,R,V},n)=>{const lim=kVal==='left'&&it.min>0,bad=lim?xs.filter(x=>isLow(it,V(x))):[],tot=xs.reduce((a,x)=>a+(R[x]?R[x][kVal]:0),0);
      return `<section class="wg" data-g="${n}"><div class="wgh kh">${it.imgs[0]?`<button type="button" class="thb rs" data-gal="${it.id}" aria-label="ดูรูป ${esc(it.nm)}"><img data-img="${it.imgs[0]}" alt=""></button>`:''}<h3>${esc(it.nm)}</h3><span class="muted">${GRP[it.grp]} · ${KV[kVal]} (${u(it)})${kVal==='left'?lim?` · จุดสั่งซื้อ ${f2(it.min)}`:'':` · รวม ${f2(tot)}`}</span></div>
        ${lim?bad.length?`<div class="wgsum bad"><b>⚠ ถึงจุดสั่งซื้อ ${bad.length} เดือน:</b> ${bad.slice(0,6).map(lab).join(', ')}${bad.length>6?` และอีก ${bad.length-6} เดือน`:''}</div>`:`<div class="wgsum ok">✓ ไม่มีเดือนที่ถึงจุดสั่งซื้อ</div>`:''}<div class="wgc"></div></section>`}).join('')}</div>
    ${none.length?`<p class="muted mt">${kVal==='left'?'ยังไม่มีประวัติ':`ไม่มี${KV[kVal]}`}ในปีนี้: ${none.slice(0,6).map(c=>`${esc(c.it.nm)} (${GRP[c.it.grp]})`).join(', ')}${none.length>6?` และอีก ${none.length-6} รายการ`:''}</p>`:''}`;
  const on=(id,fn)=>{const e=$(id);if(e)e.onchange=()=>{if(e.value){fn(e.value);stockGraph()}}};
  on('#kY',v=>{kMon=v+kMon.slice(4);if(kMon>TODAY.slice(0,7))kMon=TODAY.slice(0,7)});on('#kV',v=>kVal=v);pickBox($('#kIb'),{id:'kI',its:all,value:kIt,all:'ทุกรายการ',onPick:v=>{kIt=v;stockGraph()}});
  $$('.kh [data-gal]').forEach(b=>b.onclick=()=>itemPics(b.dataset.gal));imgFill($('#kSheet'));
  const draw=()=>$$('#kSheet .wg').forEach(sec=>{const {it,R,V}=C[+sec.dataset.g],lim=kVal==='left'&&it.min>0;
    lineChart($('.wgc',sec),{t:it.nm+' '+KV[kVal],u:u(it),lo:lim?it.min:null,loT:'จุดสั่งซื้อ ',out:v=>lim&&isLow(it,v),s:[{k:'v',n:KV[kVal],c:'#4F7FE0'}]},xs,V,
      {aria:'รายเดือน',tick:(i,W)=>W>=560||i%2===0?MS[i]:'',zero:kVal==='left',head:x=>MTH[+x.slice(5)-1]+' '+(+y+543),none:x=>R[x]?'':x>TODAY.slice(0,x.length)?'ยังไม่ถึง':'ยังไม่มีประวัติ'})});
  draw();if(window._sgRO)window._sgRO.disconnect();const w=$('#kSheet .wgs');let w0=w.clientWidth;
  window._sgRO=new ResizeObserver(()=>{if(stkTab==='graph'&&w.isConnected&&w.clientWidth!==w0){w0=w.clientWidth;requestAnimationFrame(draw)}});window._sgRO.observe(w)}
const fmtAt=s=>{const d=new Date(s);return thS(iso(d))+' '+pad(d.getHours())+':'+pad(d.getMinutes())};
/* ----- นับสต็อก: ฟอร์มเต็มหน้าแบบบันทึกประจำวันของระบบน้ำ เปิดตรงด้วย #stock/count -----
   ลำดับรายการตามใบนับของหน่วย · ในระบบ = ยอดก่อนนับ (ช่อง เหลือจริง ในใบ) · ช่องว่าง = ยังไม่ได้นับ ยอดเดิมไม่เปลี่ยน
   ขั้นตอน: กำลังนับ S.stock.cnt={v:{รหัส:ค่า},b:{รหัส:ยอดในระบบตอนที่กรอก},d:วันที่นับ} → บันทึกผลนับ: ดูยอดต่างในกล่อง แล้วปรับยอดทันที ไม่มีผู้ตรวจ
   ปรับด้วยส่วนต่าง c-s ไม่ทับยอด (ของที่รับหรือใช้หลังกรอกจึงไม่หาย) แล้วลงประวัติ 'ปรับยอดจากผลนับ' */
const nmKey=s=>String(s||'').toLowerCase().replace(/[\s"'“”‘’″]+/g,'');
const cntInt=v=>{const s=String(v??'').replace(/[๐-๙]/g,c=>'๐๑๒๓๔๕๖๗๘๙'.indexOf(c)).replace(/,/g,'').trim();return /^\d+(\.0+)?$/.test(s)?Math.round(+s):null};
const cntDiff=(a,b)=>{const d=a-b;return d?`<b class="${d<0?'cdn':'cup'}">${d>0?'+':'−'}${Math.abs(d)}</b>`:'<span class="ceq">ตรง</span>'};
const cntHead='<thead><tr><th class="c">อันดับ</th><th>ชื่อรายการ</th><th class="n">เหลือจริง</th><th>หน่วย</th><th class="n">นับจริง</th><th class="c cdf">ต่าง</th></tr></thead>';
let cntMsg='',cntF='all',cntDay='';
/* วันที่นับ: ถ้านับวันอื่นที่ไม่ใช่วันที่กรอก แสดงแค่วันที่ */
const cntAt=o=>o.day&&o.day!==iso(new Date(o.at))?th(o.day):fmtAt(o.at);
/* ยอดในระบบ ณ สิ้นวันที่ d (คิดย้อนจากยอดปัจจุบัน) */
const qOn=(i,d)=>{if(d>=TODAY)return qOf(i);const mv=stockMv(i);return Math.max(0,Object.keys(mv).reduce((a,k)=>k>d?a-mv[k].net:a,qOf(i)))};
function stockCount(){
  const GO=['sup','hosp','free'],D0=S.stock.cnt||{v:{},b:{}},V=D0.v,B=D0.b,day=[D0.d||cntDay||TODAY,TODAY].sort()[0],past=day<TODAY,cL=S.stock.log.filter(isCnt).map(logDay).sort().at(-1)||'',its=GO.flatMap(g=>stkOn().filter(i=>i.grp===g)),byId=id=>its.find(i=>i.id===id);
  const hist=S.stock.log.filter(isCnt),sysQ=i=>V[i.id]?B[i.id]??(B[i.id]=qOn(i,day)):qOn(i,day);
  const row=(i,k)=>`<div class="wrow" data-row="${i.id}">${i.imgs[0]?`<button type="button" class="thb rs" data-gal="${i.id}" aria-label="ดูรูป ${esc(i.nm)}"><img data-img="${i.imgs[0]}" alt=""></button>`:''}<div class="wl"><span><span class="num cno">${k}.</span> <span class="cnm">${esc(i.nm)}</span></span><small>ในระบบ <b class="num" data-sq>${sysQ(i)}</b> ${esc(i.unit)} <span data-df></span></small></div>
    <div class="wv"><input class="in num" data-c="${i.id}" value="${esc(V[i.id]??'')}" inputmode="numeric" enterkeyhint="next" autocomplete="off" placeholder="นับจริง" aria-label="นับจริง ${esc(i.nm)}"><span class="wu">${esc(i.unit)}</span></div></div>`;
  let n0=0;
  $('#kSheet').innerHTML=`<div class="wat cnt">
    <div class="wtop"><label class="f">วันที่นับ<input class="in" type="date" id="cD" value="${day}" max="${TODAY}" min="${cL}"></label><label class="f">ผู้นับ *${staffSel('cBy')}</label></div>
    ${past?`<p class="muted" style="margin:8px 0 0">เทียบกับยอดในระบบตอนสิ้นวันที่ ${th(day)}</p>`:''}
    <div id="cM" aria-live="polite">${cntMsg||(Object.keys(V).length?'<div class="ok">ใส่ตัวเลขที่กรอกค้างไว้ให้แล้ว</div>':'')}</div>
    <div class="row cntf"><label class="f search">ค้นหารายการ<input class="in" id="cQ" placeholder="พิมพ์ชื่อรายการ"></label><div class="seg" id="cS"><button type="button" data-f="all">ทั้งหมด</button><button type="button" data-f="todo">ยังไม่ได้นับ</button><button type="button" data-f="diff">ยอดต่าง</button></div></div>
    ${GO.map(g=>{const L=its.filter(i=>i.grp===g);if(!L.length)return '';const h=L.length>12?Math.ceil(L.length/2):L.length,H=[L.slice(0,h),L.slice(h)].filter(x=>x.length);
      return `<div data-g="${g}"><h3 class="wsec">${GRP[g]}</h3><div class="wcols">${H.map(x=>`<div class="wgrp">${x.map(i=>row(i,++n0)).join('')}</div>`).join('')}</div></div>`}).join('')}
    <div class="empty hide" id="cE"></div>
    <div class="wbar"><span id="cN"></span><button class="btn pri" id="cSend" type="button">บันทึกผลนับ</button></div></div>${cntHist(hist)}`;
  cntMsg='';const root=$('#kSheet'),inp=$$('[data-c]',root);imgFill(root);
  const st=x=>{const t=x.value.trim(),c=cntInt(x.value),q=sysQ(byId(x.dataset.c));return {t,c,bad:!!t&&c==null,ok:c!=null&&!!t,d:c!=null&&!!t&&c!==q,q}};
  const filt=()=>{const q=nmKey($('#cQ').value);let n=0;inp.forEach(x=>{const r=x.closest('.wrow'),s=st(x),show=(!q||nmKey($('.cnm',r).textContent).includes(q))&&(cntF==='all'||(cntF==='todo'?!s.ok:s.d));r.classList.toggle('hide',!show);if(show)n++});
    $$('.wgrp',root).forEach(g=>g.classList.toggle('hide',!$('.wrow:not(.hide)',g)));$$('[data-g]',root).forEach(g=>g.classList.toggle('hide',!$('.wrow:not(.hide)',g)));
    $$('[data-f]',root).forEach(b=>b.classList.toggle('on',b.dataset.f===cntF));$('#cE').classList.toggle('hide',n>0);$('#cE').textContent=q?'ไม่พบรายการนี้':cntF==='todo'?'นับครบทุกรายการแล้ว':'ยังไม่มียอดต่าง'};
  const draw=()=>{let n=0,d=0;inp.forEach(x=>{const s=st(x),r=x.closest('.wrow');if(s.ok)n++;if(s.d)d++;r.classList.toggle('cdiff',s.d);r.classList.toggle('cok',s.ok&&!s.d);x.style.borderColor=s.bad?'var(--danger)':'';
      $('[data-df]',r).innerHTML=s.ok?'· '+cntDiff(s.c,s.q):s.bad?'· <b class="cdn">ใส่เป็นตัวเลขจำนวนเต็ม</b>':''});
    $('#cN').innerHTML=`นับแล้ว <b class="num">${n}/${its.length}</b>${d?` · ยอดต่าง <b class="num">${d}</b>`:''}`};
  const keep=()=>{Object.keys(V).forEach(k=>delete V[k]);inp.forEach(x=>{if(x.value.trim())V[x.dataset.c]=x.value});Object.keys(B).forEach(k=>{if(!V[k])delete B[k]});if(Object.keys(V).length)S.stock.cnt={v:V,b:B,d:day};else delete S.stock.cnt;cntDay=day;save()};
  inp.forEach(x=>{x.oninput=()=>{const i=byId(x.dataset.c);B[i.id]=qOn(i,day);keep();$('[data-sq]',x.closest('.wrow')).textContent=B[i.id]??qOn(i,day);draw()};x.onfocus=()=>x.select();x.onkeydown=e=>{if(!['Enter','ArrowDown','ArrowUp'].includes(e.key))return;e.preventDefault();
    const L=inp.filter(y=>!y.closest('.hide')),y=L[L.indexOf(x)+(e.key==='ArrowUp'?-1:1)];if(y)y.focus();else if(e.key==='Enter')$('#cSend').focus()}});
  $('#cQ').oninput=filt;$$('[data-f]',root).forEach(b=>b.onclick=()=>{cntF=b.dataset.f;filt()});
  $$('[data-gal]',root).forEach(b=>b.onclick=()=>itemPics(b.dataset.gal));cntHistOn(hist);
  $('#cD').onchange=e=>{const d=e.target.value;if(!d||d===day)return;if(d>TODAY||(cL&&d<cL)){e.target.value=day;return}
    cntDay=d;if(S.stock.cnt){S.stock.cnt.d=d;Object.keys(V).forEach(k=>{const i=byId(k);if(i)B[k]=qOn(i,d)});save()}stockCount()};
  $('#cSend').onclick=async()=>{const by=$('#cBy').value.trim(),bad=inp.find(x=>st(x).bad),cnt=inp.filter(x=>st(x).ok).map(x=>byId(x.dataset.c));
    if(!cnt.length&&!bad){await info('ยังส่งไม่ได้','กรอกนับจริงอย่างน้อย 1 รายการ');return}
    if(bad){cntF='all';$('#cQ').value='';filt();await info('ยังส่งไม่ได้',`<b>${esc(byId(bad.dataset.c).nm)}</b> ต้องใส่เป็นตัวเลขจำนวนเต็ม`);bad.focus();return}
    if(!by||by==='__new'){await info('ยังส่งไม่ได้','เลือกผู้นับก่อน');$('#cBy').focus();return}
    const L=cnt.map(i=>({i,s:sysQ(i),c:cntInt(V[i.id])})),D=L.filter(x=>x.c!==x.s),left=its.length-L.length,aft=x=>Math.max(0,qOf(x.i)+x.c-x.s),mv=D.some(x=>aft(x)!==x.c);
    const note=await ask({title:'บันทึกผลนับ',cls:'mid',body:`<p style="margin:0 0 10px">วันที่นับ <b>${th(day)}</b> · นับโดย <b>${esc(by)}</b> · นับแล้ว <b>${L.length}</b> รายการ${left?`<br><span class="muted">ยังไม่ได้นับ ${left} รายการ ยอดเดิมไม่เปลี่ยน</span>`:''}</p>
      ${D.length?`<table class="g ro cntc"><thead><tr><th>ยอดต่าง ${D.length} รายการ</th><th class="n">ในระบบ</th><th class="n">นับจริง</th><th class="c">ต่าง</th>${mv?'<th class="n">หลังปรับ</th>':''}</tr></thead><tbody>${D.map(x=>`<tr><td class="cnm">${esc(x.i.nm)} <span class="muted">${esc(x.i.unit)}</span></td><td class="n num">${x.s}</td><td class="n num">${x.c}</td><td class="c num">${cntDiff(x.c,x.s)}</td>${mv?`<td class="n num"><b>${aft(x)}</b></td>`:''}</tr>`).join('')}</tbody></table>
      ${mv?'<p class="muted" style="margin:8px 0 0">มีการรับ เบิก หรือตัดจากการฟอกหลังจากนับ ระบบจึงปรับเฉพาะส่วนต่าง</p>':''}<label class="f mt">หมายเหตุ (ถ้ามี)<input class="in" id="cNt" maxlength="200" placeholder="เช่น แตก 1 กล่อง"></label>`:'<div class="ok">✓ ยอดตรงกับระบบทุกรายการ</div>'}`,
      buttons:[{label:'กลับไปแก้',value:null,cancel:true},{label:D.length?'บันทึกและปรับยอด':'บันทึก',cls:'pri',value:o=>$('#cNt',o)?.value.trim()||''}]});
    if(note==null)return;
    const lines=L.map(x=>{const {i,s,c}=x,before=qOf(i),after=aft(x),df=after-before;
      if(df>0){if(!i.lots.length)i.lots.push({lot:'',exp:'',q:0});i.lots.sort((a,b)=>b.exp.localeCompare(a.exp))[0].q+=df}
      else{let l0=-df;i.lots.sort((a,b)=>a.exp.localeCompare(b.exp)).forEach(l=>{const t=Math.min(l.q,l0);l.q-=t;l0-=t})}
      return {id:i.id,before,after,s,c}});
    S.stock.log.unshift({at:new Date().toISOString(),type:'ปรับยอดจากผลนับ',day,lines,by,from:DEV(),...(note?{note}:{})});delete S.stock.cnt;cntDay='';localStorage.setItem('hd2By:'+S.hcode,by);cntF='all';save();
    cntMsg=`<div class="ok">✓ ${D.length?`บันทึกแล้ว ปรับยอด ${D.length} รายการ`:'บันทึกแล้ว ยอดตรงทุกรายการ'}</div>`;stockCount();toTop()};
  draw();filt()}
/* ประวัติใบนับ */
const cntHist=H=>H.length?`<div class="cnth"><h3>ใบนับที่ผ่านมา</h3><div class="tw"><table class="g"><thead><tr><th>วันที่นับ</th><th>ผู้นับ</th><th class="n">นับ</th><th class="n">ยอดต่าง</th><th></th></tr></thead><tbody>${H.slice(0,12).map((l,k)=>`<tr style="cursor:default"><td class="num">${cntAt(l.cnt||l)}</td><td>${esc((l.cnt||l).by)}</td><td class="n num">${l.lines.length}</td><td class="n num">${l.lines.filter(cntD).length}</td><td class="c"><button type="button" class="btn sm" data-cs="${k}">ดูใบนับ</button></td></tr>`).join('')}</tbody></table></div></div>`:'';
const cntHistOn=H=>$$('[data-cs]').forEach(b=>b.onclick=()=>countSheet(H[+b.dataset.cs]));
const cS=x=>x.s??x.before,cC=x=>x.c??x.after,cntD=x=>cC(x)!==cS(x);
/* ใบนับ 1 ใบ หน้าตาเดียวกับตอนนับ (ยอดในระบบตอนนับ กับนับจริง) */
const countSheet=l=>ask({title:'ใบนับ '+cntAt(l.cnt||l),cls:'wide',body:`<p style="margin:0 0 8px">ผู้นับ <b>${esc((l.cnt||l).by)}</b>${l.cnt?` · ผู้ตรวจ <b>${esc(l.by)}</b> ${fmtAt(l.at)}`:''} · ${l.lines.length} รายการ · ยอดต่าง ${l.lines.filter(cntD).length} รายการ${l.note?`<br>หมายเหตุ: ${esc(l.note)}`:''}</p>
  <table class="g ro cntt">${cntHead}<tbody>${l.lines.map((x,k)=>{const i=S.stock.items.find(j=>j.id===x.id);return `<tr class="${cntD(x)?'cdiff':''}"><td class="c num">${k+1}</td><td class="cnm">${esc(i?.nm||x.id)}${x.r?`<small>เหตุผล: ${esc(x.r)}</small>`:''}</td><td class="n num">${cS(x)}</td><td>${esc(i?.unit||'')}</td><td class="n num"><b>${cC(x)}</b></td><td class="c num cdf">${cntDiff(cC(x),cS(x))}</td></tr>`}).join('')}</tbody></table>`,buttons:[{label:'ปิด',cls:'pri',value:true,cancel:true}]});
/* อ่านรายชื่อสินค้าจากไฟล์: ต้องมีหัวคอลัมน์ ชื่อรายการ (หรือ รายการ/ชื่อสินค้า) · หน่วย รหัสสินค้า จุดสั่งซื้อ มีก็อ่านให้ ช่องอื่นไม่อ่าน */
function itmRead(sheets){const T=v=>String(v??'').replace(/\s+/g,' ').trim();
  for(const rows of sheets){const h=rows.findIndex(r=>r&&Array.from(r,T).some(c=>/^(ชื่อ|รายการ|ชื่อรายการ|ชื่อสินค้า|สินค้า|รายการสินค้า|ชื่อรายการสินค้า|ชื่อยา)$/.test(c)));if(h<0)continue;
    const H=Array.from(rows[h],T),at=re=>H.findIndex(c=>re.test(c)),n=[/^ชื่อ/,/^(รายการ|สินค้า)/].map(at).find(i=>i>=0),u=at(/หน่วย/),k=at(/รหัส/),m=at(/จุดสั่งซื้อ/),seen=new Set(),g=(r,i)=>i<0?'':T(r[i]);
    const R=rows.slice(h+1).filter(r=>r&&/[^\d\s.,]/.test(g(r,n))).map(r=>({nm:g(r,n).slice(0,200),unit:g(r,u).slice(0,40),code:g(r,k).slice(0,40),min:cntInt(g(r,m))||0})).filter(x=>!seen.has(nmKey(x.nm))&&seen.add(nmKey(x.nm)));
    if(R.length)return R}
  throw new Error('ไม่พบรายชื่อสินค้าในไฟล์ ต้องมีหัวคอลัมน์ ชื่อรายการ')}
async function itmImport(file){let R;try{R=itmRead(await xlsxRows(await file.arrayBuffer()))}catch(x){return info('นำเข้าไม่ได้',esc(x.message))}
  const have=new Set(S.stock.items.map(i=>nmKey(i.nm))),N=R.filter(x=>!have.has(nmKey(x.nm))),old=R.length-N.length,noU=N.filter(x=>!x.unit).length;
  if(!N.length)return info('ไม่มีรายการใหม่',`ในไฟล์มี ${R.length} รายการ มีในระบบครบแล้ว`);
  const v=await ask({title:'นำเข้ารายการจาก Excel',cls:'mid',body:`<p style="margin:0 0 8px">รายการใหม่ <b class="num">${N.length}</b> รายการ${old?` · มีในระบบแล้ว ${old} รายการ จะข้ามให้`:''}</p>
    <div class="row two2"><label class="f">ใส่ไว้ในส่วน *<select class="in" id="xG">${Object.entries(GRP).map(([k,n])=>`<option value="${k}" ${k==='sup'?'selected':''}>${n}</option>`).join('')}</select></label>${noU?`<label class="f">หน่วยนับของ ${noU} รายการที่ไฟล์ไม่ได้บอก *<input class="in" id="xU" maxlength="40" placeholder="เช่น ชิ้น กล่อง"></label>`:''}</div>
    <div class="ol mt2 xl">${N.map((x,k)=>`<label class="olr"><input type="checkbox" data-x="${k}" checked><span class="oln"><b>${esc(x.nm)}</b><small>${[x.unit&&esc(x.unit),x.code&&'รหัส '+esc(x.code),x.min&&'จุดสั่งซื้อ '+x.min].filter(Boolean).join(' · ')}</small></span></label>`).join('')}</div>
    <p class="muted" style="margin:8px 0 0">นำเข้าเฉพาะรายชื่อ ยอดเริ่มที่ 0</p><div id="xE" class="mt2" aria-live="polite"></div>`,
    onOpen:o=>{const f=()=>{$('.ft .pri',o).textContent=`เพิ่ม ${$$('[data-x]:checked',o).length} รายการ`};$$('[data-x]',o).forEach(c=>c.onchange=f);f()},
    buttons:[{label:'ยกเลิก',value:null,cancel:true},{label:'เพิ่ม',cls:'pri',check:o=>{const L=$$('[data-x]:checked',o).map(c=>N[+c.dataset.x]),e=!L.length?'เลือกอย่างน้อย 1 รายการ':L.some(x=>!x.unit)&&!$('#xU',o).value.trim()?'ใส่หน่วยนับ':'';
      $('#xE',o).innerHTML=e?`<div class="bad">${e}</div>`:'';if(e&&L.length)$('#xU',o).focus();return !e},value:o=>({g:$('#xG',o).value,u:$('#xU',o)?.value.trim(),L:$$('[data-x]:checked',o).map(c=>N[+c.dataset.x])})}]});
  if(!v)return;const codes=new Set(S.stock.items.map(i=>(i.code||'').toLowerCase()).filter(Boolean)),t=Date.now().toString(36);
  v.L.forEach((x,k)=>{const c=x.code.toLowerCase(),ok=c&&!codes.has(c);if(ok)codes.add(c);S.stock.items.push({id:'it'+t+'x'+k,nm:x.nm,unit:x.unit||v.u,...(ok?{code:x.code}:{}),grp:v.g,min:x.min,use:0,kind:'',imgs:[],lots:[]})});
  itF='on';save();renderStock();info('นำเข้าแล้ว',`เพิ่ม ${v.L.length} รายการใน${GRP[v.g]}<br>ใส่ยอดได้ที่แท็บ นับสต็อก หรือ รับเข้า-เบิกออก`)}
/* อ่าน .xlsx ในเครื่อง ไม่ส่งไฟล์ไปไหน: คืนแถวของทุกชีต */
async function xlsxRows(buf){
  const bad=()=>new Error('เปิดไฟล์ไม่ได้ ต้องเป็นไฟล์ Excel นามสกุล .xlsx'),u=new Uint8Array(buf),v=new DataView(buf);let e=-1;
  for(let i=u.length-22;i>=Math.max(0,u.length-65558);i--)if(v.getUint32(i,true)===0x06054b50){e=i;break}
  if(e<0)throw bad();
  const F={},dec=new TextDecoder();let p=v.getUint32(e+16,true);
  try{for(let k=v.getUint16(e+10,true);k>0;k--){const m=v.getUint16(p+10,true),cs=v.getUint32(p+20,true),nl=v.getUint16(p+28,true),lo=v.getUint32(p+42,true),name=dec.decode(u.subarray(p+46,p+46+nl));
      p+=46+nl+v.getUint16(p+30,true)+v.getUint16(p+32,true);const ds=lo+30+v.getUint16(lo+26,true)+v.getUint16(lo+28,true);F[name]={m,raw:u.subarray(ds,ds+cs)}}}catch(x){throw bad()}
  const X=async n=>{const f=F[n];if(!f)return null;let b=f.raw;if(f.m){if(typeof DecompressionStream==='undefined')throw new Error('เบราว์เซอร์นี้เก่าเกินไป เปิดไฟล์ Excel ไม่ได้');b=new Uint8Array(await new Response(new Blob([b]).stream().pipeThrough(new DecompressionStream('deflate-raw'))).arrayBuffer())}return new DOMParser().parseFromString(dec.decode(b),'application/xml')};
  const G=(x,t)=>[...x.getElementsByTagNameNS('*',t)],tx=x=>G(x,'t').map(t=>t.textContent).join('');
  const sx=await X('xl/sharedStrings.xml'),ss=sx?G(sx,'si').map(tx):[],out=[];
  for(const n of Object.keys(F).filter(n=>/^xl\/worksheets\/[^/]+\.xml$/.test(n)).sort((a,b)=>a.localeCompare(b,'en',{numeric:true}))){const x=await X(n);
    out.push(G(x,'row').map(r=>{const row=[];G(r,'c').forEach(c=>{const L=(c.getAttribute('r')||'').replace(/\d+/g,'');let ci=0;for(const ch of L)ci=ci*26+ch.charCodeAt(0)-64;ci=L?ci-1:row.length;
      const t=c.getAttribute('t'),vv=G(c,'v')[0];row[ci]=t==='s'?ss[+vv?.textContent]??'':t==='inlineStr'?tx(c):vv?vv.textContent:''});return row}))}
  if(!out.length)throw bad();return out}
/* ช่องเลือกรายการสต็อกแบบพิมพ์ค้นหา (ใช้แทน dropdown): แตะหรือพิมพ์แล้วรายการจึงขึ้น (ลอยทับ ไม่ดันช่องอื่น) แยกหมวด ลูกศรขึ้นลง + Enter เลือกได้
   sub(i) = บรรทัดเล็กใต้ชื่อ · its เป็นฟังก์ชันได้ · top = รหัสที่ขึ้นหมวด เบิกบ่อย · empty = ลบชื่อออกแล้วไปช่องอื่น = ไม่เลือก · all = ข้อความตัวเลือก "ทุกรายการ" (ค่าว่าง) · พิมพ์ค้างไว้โดยไม่เลือก = กลับเป็นค่าเดิม */
function pickBox(host,{id,its,value='',all='',sub=i=>esc(i.unit),auto=false,empty=false,top,onPick}){let v=value,h=-1,L=[];const A=()=>typeof its==='function'?its():its,nm=()=>v?A().find(i=>i.id===v)?.nm||'':all;
  host.classList.add('skpb');host.innerHTML=`<input class="in" id="${id}" role="combobox" aria-expanded="false" aria-autocomplete="list" aria-controls="${id}L" autocomplete="off" placeholder="พิมพ์ชื่อหรือรหัสเพื่อค้นหา" ${auto?'autofocus':''}><div class="skpl hide" id="${id}L" role="listbox"></div><small class="skps"></small>`;
  const x=$('input',host),P=$('.skpl',host),show=()=>{x.value=nm();const i=A().find(i=>i.id===v);$('.skps',host).innerHTML=i&&!all?sub(i):''};
  const close=()=>{P.classList.add('hide');x.setAttribute('aria-expanded','false');x.removeAttribute('aria-activedescendant')};
  const hi=n=>{h=n;$$('[data-pk]',P).forEach((e,k)=>{const on=k===n;e.classList.toggle('on',on);e.setAttribute('aria-selected',on);if(on){x.setAttribute('aria-activedescendant',e.id);const t=e.offsetTop,b=t+e.offsetHeight;if(t<P.scrollTop+30)P.scrollTop=t-30;else if(b>P.scrollTop+P.clientHeight)P.scrollTop=b-P.clientHeight}})};
  const list=q0=>{const q=nmKey(q0),M=A().filter(i=>!q||nmKey(i.nm).includes(q)||nmKey(i.code).includes(q)),F=q||!top?[]:top().map(k=>M.find(i=>i.id===k)).filter(Boolean);L=[];
    const op=(k,t,s)=>`<div class="skpo" role="option" id="${id}o${L.push(k)-1}" data-pk="${k}"><b>${t}</b>${s?`<small>${s}</small>`:''}</div>`,sec=(t,G)=>G.length?`<div class="olg">${t}</div>`+G.map(i=>op(i.id,esc(i.nm),sub(i))).join(''):'';
    P.innerHTML=(all&&!q?op('',esc(all)):'')+sec('เบิกบ่อย',F)+Object.entries(GRP).map(([g,t])=>sec(t,M.filter(i=>i.grp===g&&!F.includes(i)))).join('');if(!L.length)P.innerHTML='<div class="empty">ไม่พบรายการนี้</div>';
    P.classList.remove('hide');x.setAttribute('aria-expanded','true');P.scrollTop=0;x.removeAttribute('aria-activedescendant');hi(q?(L.length?0:-1):L.indexOf(v))};
  const pick=k=>{v=k;show();close();onPick&&onPick(k)},open=()=>!P.classList.contains('hide');
  x.onfocus=()=>x.select();x.onclick=()=>{if(!open()){x.select();list('')}};x.oninput=()=>list(x.value);x.onblur=()=>{if(empty&&v&&!x.value.trim()){v='';onPick('')}show();close()};
  x.onkeydown=e=>{if(e.key==='ArrowDown'||e.key==='ArrowUp'){e.preventDefault();if(!open())return list('');if(L.length)hi((h+(e.key==='ArrowDown'?1:h<0?0:-1)+L.length)%L.length)}
    else if(e.key==='Enter'&&open()){e.preventDefault();e.stopPropagation();if(h>=0)pick(L[h])}else if(e.key==='Escape'&&open()){e.stopPropagation();show();close()}};
  P.onmousedown=e=>e.preventDefault();P.onclick=e=>{const o=e.target.closest('[data-pk]');if(o)pick(o.dataset.pk)};show();return {get value(){return v},set(k){v=k;show()}}}
/* รับเข้า: ต้องมีล็อตและวันหมดอายุ (วัสดุที่บนกล่องไม่มี ติ๊กบอกได้ ยาติ๊กไม่ได้) */
const MIN_FROM=['ผู้ขาย','บริจาค','อื่นๆ'],OUTU=['ใช้ในหน่วย','ห้องตรวจ'],OUTX=['ชำรุด','หมดอายุ','คืนบริษัท'];
const optL=L=>L.map(x=>`<option>${x}</option>`).join('');
const stkLog=(type,lines,by,ref)=>{localStorage.setItem('hd2By:'+S.hcode,by);S.stock.log.unshift({at:new Date().toISOString(),type,lines,by,from:DEV(),...(ref?{ref}:{})});save();renderStock()};
async function receiveStock(){
  const its=stkOn();if(!its.length)return info('ยังไม่มีรายการ','เพิ่มที่แท็บ จัดการรายการ ก่อน');
  let pk;const itOf=()=>its.find(i=>i.id===pk.value);
  const v=await ask({title:'รับของเข้า',cls:'mid rcv',body:`<div class="f"><label class="fl" for="mI">รายการ *</label><div id="mIb"></div></div>
    <div class="row mt2 two2"><label class="f">จำนวน *<input class="in num" id="mQ" inputmode="numeric" autocomplete="off"></label><label class="f">รับจาก *<select class="in" id="mR">${optL(MIN_FROM)}</select></label></div>
    <div class="row mt2 two2"><label class="f">เลขล็อต *<input class="in" id="mL" autocomplete="off" maxlength="40"></label><label class="f">วันหมดอายุ *<input class="in" type="date" id="mE"></label></div>
    <label class="mnl hide" id="mNw"><input type="checkbox" id="mN"> บนกล่องไม่มีเลขล็อตหรือวันหมดอายุ</label>
    <div class="row mt2 two2"><label class="f">ชื่อผู้ขาย หรือเลขที่ใบส่งของ (ถ้ามี)<input class="in" id="mF" maxlength="100"></label><label class="f">ผู้ทำรายการ *${staffSel('mB')}</label></div><div id="mErr" class="mt2"></div>`,
    buttons:[{label:'ยกเลิก',value:null,cancel:true},{label:'บันทึก',cls:'pri',value:o=>({it:itOf(o),q:cntInt($('#mQ',o).value),why:$('#mR',o).value,ref:$('#mF',o).value.trim(),by:$('#mB',o).value.trim(),lot:$('#mL',o).value.trim(),exp:$('#mE',o).value}),
      check:o=>{const by=$('#mB',o).value.trim(),no=$('#mN',o).checked,l=$('#mL',o).value.trim(),x=$('#mE',o).value;
        const e=!itOf()?['mI','เลือกรายการ']:!(cntInt($('#mQ',o).value)>0)?['mQ','กรอกจำนวนเป็นตัวเลขจำนวนเต็ม']:!l&&!no?['mL','กรอกเลขล็อต']:!x&&!no?['mE','กรอกวันหมดอายุ']:x&&x<TODAY?['mE','ของหมดอายุแล้ว รับเข้าไม่ได้']:!by||by==='__new'?['mB','เลือกผู้ทำรายการ']:null;
        $('#mErr',o).innerHTML=e?`<div class="bad">${esc(e[1])}</div>`:'';if(e){const x=$('#'+e[0],o);(x.type!=='date'?x:x.closest('.f').querySelector('input:not([type=date])')||x).focus()}return !e}}],
    onOpen:o=>{enterNext(o);const f=()=>{const sup=itOf()?.grp==='sup';$('#mNw',o).classList.toggle('hide',!sup);if(!sup)$('#mN',o).checked=false};pk=pickBox($('#mIb',o),{id:'mI',its,auto:true,sub:i=>`มี ${qOf(i)} ${esc(i.unit)}`,onPick:()=>{f();$('#mQ',o).focus()}});f()}});
  if(!v)return;const it=v.it,l=it.lots.find(x=>x.lot===v.lot&&x.exp===v.exp);
  if(l)l.q+=v.q;else it.lots.push({lot:v.lot,exp:v.exp,q:v.q});
  stkLog('รับเข้า ('+v.why+')',[{id:it.id,q:v.q,lots:[{lot:v.lot,exp:v.exp,q:v.q}]}],v.by,v.ref);
}
/* เบิกออก: วางช่องเหมือนรับของเข้า (รายการ / จำนวน / ล็อต / ผู้ทำรายการ) เบิกหลายรายการกด เพิ่มอีกรายการ แล้วบันทึกครั้งเดียว ไม่ถามคนไข้ (ของที่ใช้กับคนไข้ตัดจากบันทึก HD เอง)
   เบิกบ่อยใน 60 วันขึ้นก่อน · ตัดแบบ FEFO หรือเลือกล็อตเอง · ของหมดอายุออกได้เฉพาะเหตุผล OUTX */
async function issueStock(){
  const n60=Date.now()-60*864e5,fq={};S.stock.log.forEach(l=>{if(/^เบิกออก/.test(l.type)&&+new Date(l.at)>n60)l.lines.forEach(x=>fq[x.id]=(fq[x.id]||0)+1)});
  const its=stkOn().filter(i=>qOf(i)>0),often=its.filter(i=>fq[i.id]).sort((a,b)=>fq[b.id]-fq[a.id]).slice(0,6).map(i=>i.id);if(!its.length)return info('ยังไม่มีของให้เบิก','รับของเข้า หรือนับสต็อกก่อน');
  const Q={},K={};let why=OUTU[0],C=[],cur=null,pk; /* cur = รายการในฟอร์ม · C = รายการที่เพิ่มไว้แล้ว */
  const all=()=>cur?[...C,cur]:C,errOf=i=>{const q=cntInt(Q[i.id]);return !av(i)?(why==='หมดอายุ'?'ไม่มีของหมดอายุ':'ไม่มีของให้เบิก')+' เปลี่ยนเหตุผลหรือรายการ':!(q>0)?'กรอกจำนวนเป็นตัวเลขจำนวนเต็ม':q>av(i)?`เบิกได้ไม่เกิน ${av(i)} ${i.unit}`:''};
  const lotsOf=i=>{const L=fefo(i,why==='หมดอายุ'?l=>l.exp&&!lotOk(l):OUTX.includes(why)?undefined:lotOk);return K[i.id]?L.filter(l=>l===K[i.id]):L},av=i=>lotsOf(i).reduce((a,l)=>a+l.q,0);
  const free=i=>{const k=K[i.id];delete K[i.id];const L=lotsOf(i);if(k)K[i.id]=k;return L},lt=l=>`${l.lot?'ล็อต '+esc(l.lot):'ไม่ระบุล็อต'}${l.exp?' หมดอายุ '+th(l.exp):''}`;
  let fin;const quit=async()=>{if(!C.length&&!(cur&&Q[cur.id])||await confirmBox('ยังไม่ได้บันทึก','ทิ้งรายการที่เลือกไว้หรือไม่','ทิ้ง',true))fin(null)};
  const v=await ask({title:'เบิกออก',cls:'mid rcv',body:`<div class="f"><label class="fl" for="mI">รายการ *</label><div id="mIb"></div></div>
    <div class="row mt2 two2"><label class="f">จำนวน *<input class="in num" id="mQ" inputmode="numeric" autocomplete="off"></label><label class="f">เหตุผล *<select class="in" id="mR"><optgroup label="เบิกใช้">${optL(OUTU)}</optgroup><optgroup label="เอาออกจากคลัง">${optL(OUTX)}</optgroup></select></label></div>
    <div class="row mt2 two2"><label class="f">เลขล็อต<select class="in" id="oK"></select></label><label class="f">ผู้ทำรายการ *${staffSel('mB')}</label></div>
    <small id="oP" class="oup"></small><div id="mErr" class="mt2" aria-live="polite"></div>
    <button type="button" class="btn mt2" id="oA">+ เพิ่มอีกรายการ</button><div id="oL"></div>`,
    buttons:[{label:'ยกเลิก',check:()=>{quit();return false}},{label:'บันทึก',cls:'pri',value:o=>({by:$('#mB',o).value.trim(),L:all().map(i=>({i,q:cntInt(Q[i.id]),plan:lotPlan(lotsOf(i),cntInt(Q[i.id]))}))}),
      check:o=>{const by=$('#mB',o).value.trim(),bad=C.find(errOf);
        const e=!cur&&(!C.length||$('#mQ',o).value.trim())?['mI','เลือกรายการ']:cur&&errOf(cur)?['mQ',errOf(cur)]:bad?['mR',bad.nm+': '+errOf(bad)]:!by||by==='__new'?['mB','เลือกผู้ทำรายการ']:null;
        err(o,e);return !e}}],
    onOpen:(o,done)=>{fin=done;enterNext(o);o.addEventListener('keydown',e=>{if(e.key==='Escape')quit()});const q=$('#mQ',o),k=$('#oK',o);
      $('#mR',o).onchange=e=>{why=e.target.value;all().forEach(i=>{if(K[i.id]&&!free(i).includes(K[i.id]))delete K[i.id]});if(cur)pk.set(cur.id);draw(o)};
      q.oninput=()=>{if(cur)Q[cur.id]=q.value;draw(o)};k.onchange=()=>{if(k.value==='')delete K[cur.id];else K[cur.id]=free(cur)[+k.value];draw(o)};
      /* Enter ที่จำนวน และปุ่ม เพิ่มอีกรายการ = เก็บรายการนี้ลงด้านล่าง แล้วกลับไปช่องรายการ */
      const add=()=>{const e=!cur?['mI','เลือกรายการ']:errOf(cur)?['mQ',errOf(cur)]:null;err(o,e);if(e)return;C.push(cur);cur=null;pk.set('');q.value='';draw(o);$('#mI',o).focus()};
      q.onkeydown=e=>{if(e.key==='Enter'){e.preventDefault();e.stopPropagation();add()}};$('#oA',o).onclick=add;
      pk=pickBox($('#mIb',o),{id:'mI',its:()=>its.filter(i=>i===cur||free(i).length),top:()=>often,auto:true,empty:true,sub:i=>`มี ${free(i).reduce((a,l)=>a+l.q,0)} ${esc(i.unit)}${C.includes(i)?' · เพิ่มไว้แล้ว':''}`,
        /* เลือกรายการใหม่ทั้งที่รายการเดิมใส่จำนวนแล้ว = เก็บรายการเดิมไว้ให้ ไม่ให้หาย · เลือกรายการที่เพิ่มไว้แล้ว = ดึงกลับมาแก้ */
        onPick:id=>{const i=its.find(x=>x.id===id)||null;if(cur&&cur!==i){if(i&&!errOf(cur))C.push(cur);else{delete Q[cur.id];delete K[cur.id]}q.value=''}
          C=C.filter(x=>x!==i);cur=i;if(i){if(Q[i.id]==null&&q.value)Q[i.id]=q.value;q.value=Q[i.id]??'';pk&&pk.set(i.id)}err(o,null);draw(o);if(i){q.focus();q.select()}}});draw(o)}});
  function err(o,e){$('#mErr',o).innerHTML=e?`<div class="bad">${esc(e[1])}</div>`:'';if(e)$('#'+e[0],o).focus()}
  function draw(o){const A=cur?free(cur):[],n=all().length,q=cur&&cntInt(Q[cur.id]),x=cur&&!OUTX.includes(why)?qOf(cur)-A.reduce((a,l)=>a+l.q,0):0,cut=i=>i.lots.some(l=>l.q>0&&(l.lot||l.exp))?lotPlan(lotsOf(i),cntInt(Q[i.id])).map(p=>`${lt(p.l)} (${p.q})`).join(', '):'';
    $('.ft .pri',o).textContent=n>1?`บันทึก ${n} รายการ`:'บันทึก';
    $('#oK',o).innerHTML=`<option value="">ล็อตที่หมดอายุก่อน</option>`+A.map((l,m)=>`<option value="${m}" ${K[cur.id]===l?'selected':''}>${lt(l)} · มี ${l.q}</option>`).join('');
    $('#oP',o).innerHTML=[q>0&&q>av(cur)?`<b class="cdn">เกินที่มี (${K[cur.id]?'ล็อตนี้':''}มี ${av(cur)} ${esc(cur.unit)})</b>`:q>0&&cut(cur)?'ตัด '+cut(cur):'',x>0?`<span class="cdn">มีของหมดอายุอีก ${x} ${esc(cur.unit)} เบิกใช้ไม่ได้</span>`:''].filter(Boolean).join(' · ');
    $('#oL',o).innerHTML=C.length?`<div class="fl mt2">เพิ่มไว้แล้ว ${C.length} รายการ</div><div class="ol">${C.map(i=>`<div class="olr"><div class="oln"><b>${esc(i.nm)}</b><small>${errOf(i)?`<b class="cdn">${esc(errOf(i))}</b>`:cut(i)}</small></div><b class="num">${esc(Q[i.id])} ${esc(i.unit)}</b><button type="button" class="btn olx" data-x="${i.id}" aria-label="เอา ${esc(i.nm)} ออก">เอาออก</button></div>`).join('')}</div>`:'';
    $$('[data-x]',o).forEach(b=>b.onclick=()=>{const i=C.find(y=>y.id===b.dataset.x);C=C.filter(y=>y!==i);delete Q[i.id];delete K[i.id];draw(o)})}
  if(!v)return;
  stkLog('เบิกออก ('+why+')',v.L.map(x=>({id:x.i.id,q:-x.q,lots:lotCut(x.plan)})),v.by);
}

/* ข้อมูลจากเครื่องอื่นในเบราว์เซอร์เดียวกัน (แท็บอื่น) อัปเดตทันที */
addEventListener('storage',e=>{if(e.key===KEY){S=load();addNewP();applyFee();if(!$('.ov')&&!setDirty)route()}});
/* ความกว้าง scroll bar ของเครื่องนี้ ใช้กันที่ไว้ทุกหน้า ไม่ให้หน้าขยับตอนมีหรือไม่มี scroll bar */
const sbw=()=>{const d=document.createElement('div');d.style.cssText='position:absolute;top:-99px;width:50px;height:50px;'+(window.CSS&&CSS.supports('scrollbar-gutter','stable')?'overflow:hidden;scrollbar-gutter:stable':'overflow:scroll');document.body.appendChild(d);document.documentElement.style.setProperty('--sbw',Math.min(20,d.offsetWidth-d.clientWidth)+'px');d.remove()};
sbw();addEventListener('resize',sbw);
route();
if(QRH){if(PREV!==QRH.h&&!location.hash.startsWith('#water'))info('สแกน QR Code แล้ว',`HCode <b>${esc(QRH.h)}</b>${S.hcodeName?' · '+esc(S.hcodeName):''}`)}
})();
