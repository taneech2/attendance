/* ส่งใบสมัครถึงครู — ใช้ร่วม: apply-pvc-2570.html, apply-pvs-2570.html, short-course-apply.html
   ปลายทาง = Apps Script ตัวเดียวกับ learn.html (learn-files/apps-script/learn-submit.gs, action 'apply')
   ข้อมูลไปลงชีต "ใบสมัครเรียนออนไลน์ (ข้อมูลส่วนบุคคล)" ใน Drive ครู — ส่งเข้าได้อย่างเดียว อ่านกลับจากเว็บไม่ได้

   ใช้: ApplySend.mount(กล่อง, {level:'pvc'|'pvs'|'short', getData:()=>{...}, summary:d=>({...}), check:d=>[ช่องที่ขาด], doneMsg?:'ข้อความหลังส่งสำเร็จ'}) */
(function(){
const SUBMIT_URL='https://script.google.com/macros/s/AKfycbwwLqKx67q-43fusVP27Tq1OBA-9ijO_2tOo_-9wsWKydFYsWtAU-v9kUzMCyl1pN8n/exec';
const css=`.asend{margin-top:12px;padding:12px;border:2px solid #16a34a;border-radius:10px;background:#f0fdf4}
.asend h3{margin:0 0 6px;font-size:16px;color:#166534}
.asend .cons{display:flex;gap:8px;align-items:flex-start;font-size:14px;line-height:1.5;margin:6px 0 10px}
.asend .cons input{width:20px;height:20px;flex:none;margin-top:2px}
.asend .st{margin-top:8px;font-size:14px;line-height:1.5}
.asend .st.ok{color:#166534;font-weight:600}.asend .st.err{color:#b91c1c;font-weight:600}
.asend button[disabled]{opacity:.55}`;
// ผู้แนะนำ/ทูต: ลิงก์ ...?src=ชื่อทูต — จำไว้ในเครื่อง แม้เปิดใหม่ไม่มี ?src ก็ยังนับให้ทูตคนเดิม
let SRC='';
try{ const q=(new URLSearchParams(location.search).get('src')||'').trim().slice(0,60);
  if(q){ SRC=q; localStorage.setItem('applySrc',q); } else SRC=localStorage.getItem('applySrc')||''; }catch(e){}
function mount(box,o){
  if(!document.getElementById('asendCss')){ const s=document.createElement('style'); s.id='asendCss'; s.textContent=css; document.head.appendChild(s); }
  const sentKey='applySent_'+o.level;
  box.insertAdjacentHTML('beforeend',`<div class="asend noprint">
    <h3>📨 ส่งใบสมัครถึงครู (ออนไลน์)</h3>
    <label class="cons"><input type="checkbox" class="asCons"><span>ข้าพเจ้ายินยอมให้วิทยาลัยการอาชีพบุรีรัมย์เก็บข้อมูลในใบสมัครนี้ เพื่อใช้ในการรับสมัครและติดต่อกลับเท่านั้น</span></label>
    <button class="btn ok asBtn" type="button">📨 ส่งใบสมัคร</button>
    <div class="st asSt"></div>
  </div>`);
  const el=box.lastElementChild, btn=el.querySelector('.asBtn'), st=el.querySelector('.asSt'), cons=el.querySelector('.asCons');
  const show=(t,c)=>{ st.className='st asSt '+(c||''); st.innerHTML=t; };
  const fmt=t=>new Date(t).toLocaleString('th-TH',{dateStyle:'medium',timeStyle:'short'});
  try{ const p=JSON.parse(localStorage.getItem(sentKey)||'null');
    if(p) show(`✓ เคยส่งแล้ว เลขอ้างอิง <b>${p.ref}</b> (${fmt(p.at)}) — แก้ข้อมูลแล้วกดส่งใหม่ได้ ระบบจะแทนที่ข้อมูลเดิม`,'ok'); }catch(e){}
  btn.onclick=async()=>{
    const d=o.getData(), miss=o.check(d);
    if(miss.length){ show('ยังกรอกไม่ครบ: '+miss.join(', '),'err'); return; }
    if(!cons.checked){ show('กรุณาติ๊กยินยอมให้เก็บข้อมูลก่อนส่ง','err'); cons.focus(); return; }
    btn.disabled=true; show('⏳ กำลังส่ง… (ถ้ามีรูปถ่ายอาจใช้เวลาสักครู่)');
    const ac=new AbortController(), t=setTimeout(()=>ac.abort(),45000);
    try{
      const data=Object.assign({},d); const photo=data.photo||''; delete data.photo; if(SRC) data.src=SRC;
      const r=await fetch(SUBMIT_URL,{method:'POST',headers:{'Content-Type':'text/plain;charset=utf-8'},signal:ac.signal,
        body:JSON.stringify({action:'apply',level:o.level,sum:o.summary(d),data,photo})});
      const j=await r.json();
      if(!j.ok) throw new Error(j.error||'ส่งไม่สำเร็จ');
      localStorage.setItem(sentKey,JSON.stringify({ref:j.ref,at:Date.now()}));
      show(`✓ ${j.updated?'แก้ไขใบสมัครเดิม':'ส่งใบสมัคร'}เรียบร้อย เลขอ้างอิง <b>${j.ref}</b> — ครูจะติดต่อกลับทางโทรศัพท์ · ${o.doneMsg||'กรุณาพิมพ์ใบสมัครลงลายมือชื่อแล้วนำมายื่นพร้อมหลักฐานที่วิทยาลัย'}`,'ok');
    }catch(e){
      show('✗ ส่งไม่สำเร็จ: '+(e.name==='AbortError'?'อินเทอร์เน็ตช้าหรือหลุด':e.message)+' — ข้อมูลยังอยู่ในเครื่อง ลองกดส่งอีกครั้ง','err');
    }finally{ clearTimeout(t); btn.disabled=false; }
  };
}
window.ApplySend={mount};
})();
