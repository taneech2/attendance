/* ใช้ร่วมกัน: apply-pvc-2570.html (ปวช.) และ apply-pvs-2570.html (ปวส.)
   หน้า HTML กำหนด window.CFG = {key, levelFull} + ส่วนหัว/สาขา/กล่องการเงินของใบสมัครใน #sheet
   ไฟล์นี้สร้างฟอร์มกรอกข้อมูล + ส่วนกลางของใบสมัคร (#sheetCommon) + OCR + พิมพ์ */
(function(){
const C=window.CFG;
const MONTHS=['มกราคม','กุมภาพันธ์','มีนาคม','เมษายน','พฤษภาคม','มิถุนายน','กรกฎาคม','สิงหาคม','กันยายน','ตุลาคม','พฤศจิกายน','ธันวาคม'];
const MABBR=['มค','กพ','มีค','เมย','พค','มิย','กค','สค','กย','ตค','พย','ธค'];
const RADIOS=['title','faStatus','moTitle','moStatus','marital','gTitle'];
const MARITAL=['อยู่ร่วมกัน','แยกกันอยู่','หย่าร้าง','บิดาแต่งงานใหม่','มารดาแต่งงานใหม่','บิดาและมารดาแต่งงานใหม่','บิดาเสียชีวิต','มารดาเสียชีวิต','บิดาและมารดาเสียชีวิต'];
const ADDR=['houseId','h','m','soi','t','a','p'];
const $=s=>document.querySelector(s), $$=s=>[...document.querySelectorAll(s)];
let photo='';

/* ---------------- ฟอร์มกรอก ---------------- */
const I=(k,l,a='')=>`<div><label class="l">${l}</label><input type="text" data-k="${k}" ${a}></div>`;
const R=(name,vals,checked)=>`<div class="chips">${vals.map(v=>`<label><input type="radio" name="${name}" value="${v}"${v===checked?' checked':''}>${v}</label>`).join('')}</div>`;
const NUM='inputmode="numeric"', TEL='inputmode="tel"';
const addrInputs=(p)=>`
  ${I(p+'houseId','รหัสประจำบ้าน 11 หลัก (ดูในทะเบียนบ้าน)',NUM+' maxlength="13" data-fmt="4,6,1" placeholder="xxxx-xxxxxx-x"')}
  <div class="row r3">${I(p+'h','บ้านเลขที่')}${I(p+'m','หมู่ที่',NUM)}${I(p+'soi','ถนน/ซอย')}</div>
  <div class="row r3">${I(p+'t','ตำบล')}${I(p+'a','อำเภอ')}${I(p+'p','จังหวัด')}</div>`;

$('#formcol').innerHTML=`
<div class="card">
  <h2>① ถ่ายรูปบัตรประชาชน / ทะเบียนบ้าน (ไม่บังคับ)</h2>
  <div class="ocrbox">
    <div style="font-size:14px">เป็นบัตร / ทะเบียนบ้านของ</div>
    ${R('ocrWho',['นักเรียน','บิดา','มารดา','ผู้ปกครอง'],'นักเรียน')}
    <div class="btns" style="margin-top:8px"><label class="btn">📷 ถ่ายรูป / เลือกรูป<input id="ocrFile" type="file" accept="image/*" hidden></label></div>
    <div class="prog" id="ocrProg"><i></i></div>
    <div id="ocrStatus">ระบบจะอ่านตัวหนังสือแล้วกรอกให้อัตโนมัติ — <b>ตรวจทานทุกช่องอีกครั้ง</b></div>
    <p class="note">🔒 รูปอ่านในเครื่องของท่านเท่านั้น ไม่ถูกส่งขึ้นอินเทอร์เน็ต · ถ่ายให้เต็มกรอบ แสงพอ ไม่มีแสงสะท้อน</p>
    <details id="ocrRawBox" hidden><summary>ข้อความที่อ่านได้</summary><pre id="ocrRaw"></pre></details>
  </div>
</div>

<div class="card">
  <h2>② รูปถ่ายติดใบสมัคร (ไม่บังคับ)</h2>
  <div class="photoRow">
    <div class="pv" id="photoPv">ไม่มีรูป</div>
    <div>
      <div class="btns"><label class="btn sec">🖼️ เลือกรูปถ่าย<input id="photoFile" type="file" accept="image/*" hidden></label>
      <button class="btn red" id="photoDel" type="button">ลบรูป</button></div>
      <p class="note">รูปหน้าตรง ชุดนักเรียน พื้นหลังสีเรียบ — ระบบตัดเป็นขนาดรูปติดบัตรให้ หรือเว้นไว้แล้วติดรูปจริงทีหลัง</p>
    </div>
  </div>
</div>

<div class="card">
  <h2>③ สาขาวิชาที่สมัคร</h2>
  <select data-k="major" id="majorSel"><option value="">— เลือกสาขาวิชา —</option></select>
</div>

<div class="card">
  <h2>④ ข้อมูลส่วนตัว</h2>
  ${I('idno','เลขประจำตัวประชาชน 13 หลัก',NUM+' maxlength="17" data-fmt="1,4,5,2,1" placeholder="x-xxxx-xxxxx-xx-x"')}
  <div class="chk" id="idok"></div>
  <label class="l">คำนำหน้า</label>${R('title',['นาย','นางสาว'])}
  <div class="row r3">${I('fname','ชื่อ')}${I('lname','นามสกุล')}${I('nick','ชื่อเล่น')}</div>
  <label class="l">วันเกิด</label>
  <div class="row r3">
    <select data-k="bd"><option value="">วันที่</option>${Array.from({length:31},(_,i)=>`<option>${i+1}</option>`).join('')}</select>
    <select data-k="bm"><option value="">เดือน</option>${MONTHS.map((m,i)=>`<option value="${i+1}">${m}</option>`).join('')}</select>
    <input type="text" data-k="by" ${NUM} maxlength="4" placeholder="พ.ศ. เช่น 2555">
  </div>
  <div class="row r3">${I('height','ส่วนสูง (ซม.)',NUM)}${I('weight','น้ำหนัก (กก.)',NUM)}
    <div><label class="l">หมู่เลือด</label><select data-k="blood"><option></option><option>A</option><option>B</option><option>AB</option><option>O</option></select></div></div>
  <div class="row r2">${I('race','เชื้อชาติ')}${I('nation','สัญชาติ')}</div>
  <div class="row r3">${I('childNo','เป็นบุตรคนที่',NUM)}${I('siblings','พี่น้องทั้งหมด (คน)',NUM)}${I('siblingsStudy','พี่น้องที่กำลังเรียน (คน)',NUM)}</div>
  <div class="row r2">${I('disability','ความพิการ (ถ้ามี)','placeholder="ไม่มี เว้นว่างได้"')}${I('talent','ความสามารถพิเศษ')}</div>
  ${I('tel','โทรศัพท์นักเรียน',TEL)}
</div>

<div class="card">
  <h2>⑤ ที่อยู่ที่สามารถติดต่อได้</h2>
  ${addrInputs('')}
</div>

<div class="card">
  <h2>⑥ ข้อมูลการศึกษา</h2>
  ${I('school','สำเร็จการศึกษาจากโรงเรียน')}
  <div class="row r2">${I('gpa','เกรดเฉลี่ย','inputmode="decimal"')}${I('credits','จำนวนหน่วยกิต',NUM)}</div>
  <div class="row r3">${I('st','ตำบล (โรงเรียน)')}${I('sa','อำเภอ')}${I('sp','จังหวัด')}</div>
</div>

<div class="card">
  <h2>⑦ ข้อมูลบิดา-มารดา</h2>
  <h3>บิดา</h3>
  ${I('faName','ชื่อ-นามสกุลบิดา (นาย)')}
  <div class="row r2">${I('faJob','อาชีพ')}${I('faInc','รายได้/เดือน (บาท)',NUM)}</div>
  <label class="l">สถานะ</label>${R('faStatus',['มีชีวิต','เสียชีวิต'])}
  ${I('faTel','โทรศัพท์บิดา',TEL)}
  <h3>มารดา</h3>
  <label class="l">คำนำหน้า</label>${R('moTitle',['นาง','นางสาว'])}
  ${I('moName','ชื่อ-นามสกุลมารดา')}
  <div class="row r2">${I('moJob','อาชีพ')}${I('moInc','รายได้/เดือน (บาท)',NUM)}</div>
  <label class="l">สถานะ</label>${R('moStatus',['มีชีวิต','เสียชีวิต'])}
  ${I('moTel','โทรศัพท์มารดา',TEL)}
  <h3>สถานภาพการสมรสของบิดา-มารดา</h3>${R('marital',MARITAL)}
</div>

<div class="card">
  <h2>⑧ ข้อมูลผู้ปกครอง</h2>
  <p class="note" style="margin-top:0">กรอกเฉพาะกรณีผู้ปกครอง<b>ไม่ใช่</b>บิดา-มารดา (เช่น ปู่ ย่า ตา ยาย ลุง ป้า)</p>
  <label class="l">คำนำหน้า</label>${R('gTitle',['นาย','นาง','นางสาว'])}
  ${I('gName','ชื่อ-นามสกุลผู้ปกครอง')}
  <div class="row r2">${I('gJob','อาชีพ')}${I('gInc','รายได้/เดือน (บาท)',NUM)}</div>
  <div class="row r2">${I('gRel','ความสัมพันธ์กับนักเรียน','placeholder="เช่น ยาย, ลุง"')}${I('gTel','โทรศัพท์',TEL)}</div>
  <div class="chips" style="margin-top:10px"><label><input type="checkbox" id="gSame">ที่อยู่เดียวกับนักเรียน</label></div>
  <div id="gAddr">${addrInputs('g')}</div>
</div>

<div class="card">
  <div class="btns">
    <button class="btn ok" type="button" id="printBtn1">🖨️ พิมพ์ใบสมัคร / บันทึก PDF</button>
    <button class="btn red" type="button" id="clearBtn">🗑️ ล้างข้อมูล</button>
  </div>
  <p class="note">ข้อมูลเก็บไว้ในเครื่องนี้ (กลับมาแก้ได้) จนกว่าจะกด “ส่งใบสมัคร” ด้านล่าง · ใช้เครื่องสาธารณะ กด “ล้างข้อมูล” หลังพิมพ์/ส่ง · <b>กดส่งใบสมัครด้านล่างแล้ว ไม่ต้องพิมพ์</b> — แผนกพิมพ์ใบสมัครรอไว้ให้ลงลายมือชื่อที่วิทยาลัย (ถ้าจะพิมพ์มาเอง พิมพ์แล้วลงลายมือชื่อด้วยปากกา)</p>
</div>`;
// ช่องที่อยู่ของผู้ปกครองใช้ key ขึ้นต้นด้วย g: gHouseId, gh, gm, gsoi, gt, ga, gp
$$('#gAddr [data-k]').forEach(el=>{ if(el.dataset.k==='ghouseId') el.dataset.k='gHouseId'; });
const gKey=k=>k==='houseId'?'gHouseId':'g'+k;

/* ---------------- ส่วนกลางของใบสมัคร ---------------- */
const F=(k,w)=>`<span class="f${w?'':' g'}"${w?` style="width:${w}mm"`:''}${k?` data-o="${k}"`:''}></span>`;
const CB=(c,r)=>`<span class="cb${r?' r':''}" data-c="${c}"></span>`;
const TT=(k,vals)=>`<span class="titles">${vals.map(v=>`<span data-t="${k}=${v}">${v}</span>`).join('/')}</span>`;
const BOX=(k,g)=>`<span class="idb" data-boxes="${k}" data-g="${g}"></span>`;
const addrLine=(p)=>{const k=x=>p?gKey(x):x; return `<div class="ln">บ้านเลขที่${F(k('h'),16)}หมู่ที่${F(k('m'),10)}ถนน/ซอย${F(k('soi'))}ตำบล${F(k('t'))}อำเภอ${F(k('a'))}จังหวัด${F(k('p'))}</div>`;};
$('#sheetCommon').innerHTML=`
<div class="ln"><b>ข้อมูลส่วนตัว</b>&nbsp; เลขที่ประจำตัวประชาชน${BOX('idno','1,4,5,2,1')}</div>
<div class="ln">ชื่อ-สกุล&nbsp; ${TT('title',['นาย','นางสาว'])}${F('fullname2')}ชื่อเล่น${F('nick',30)}</div>
<div class="ln">เกิดวันที่${F('bd',9)}เดือน${F('bmName',21)}พ.ศ.${F('by',12)}ส่วนสูง${F('height',12)}น้ำหนัก${F('weight',12)}หมู่เลือด${F('blood',11)}เชื้อชาติ${F('race')}สัญชาติ${F('nation')}</div>
<div class="ln">เป็นบุตรคนที่${F('childNo',22)}จำนวนพี่น้องทั้งหมด${F('siblings',34)}จำนวนพี่น้องที่กำลังศึกษาอยู่${F('siblingsStudy')}</div>
<div class="ln"><b><u>**ความพิการ**</u></b>${F('disability')}ความสามารถพิเศษ${F('talent')}โทรศัพท์${F('tel',36)}</div>
<div class="ln"><b>ที่อยู่ที่สามารถติดต่อได้</b>&nbsp; รหัสประจำบ้าน${BOX('houseId','4,6,1')}</div>
${addrLine('')}
<div class="ln"><b>ข้อมูลการศึกษา</b>&nbsp; สำเร็จการศึกษา จากโรงเรียน${F('school')}เกรดเฉลี่ย${F('gpa',30)}</div>
<div class="ln">จำนวนหน่วยกิต${F('credits',32)}ตำบล${F('st')}อำเภอ${F('sa')}จังหวัด${F('sp')}</div>
<div class="ln"><b>ข้อมูลบิดา-มารดา</b></div>
<div class="ln">ชื่อบิดา นาย${F('faName')}อาชีพ${F('faJob',42)}รายได้/เดือน${F('faInc',22)}บาท</div>
<div class="ln">สถานะ&nbsp; บิดา${CB('faStatus=มีชีวิต',1)}มีชีวิต${CB('faStatus=เสียชีวิต',1)}เสียชีวิต&nbsp;&nbsp; โทรศัพท์${F('faTel',62)}</div>
<div class="ln">ชื่อมารดา${TT('moTitle',['นาง','นางสาว'])}${F('moName')}อาชีพ${F('moJob',42)}รายได้/เดือน${F('moInc',22)}บาท</div>
<div class="ln">สถานะ&nbsp; มารดา${CB('moStatus=มีชีวิต',1)}มีชีวิต${CB('moStatus=เสียชีวิต',1)}เสียชีวิต&nbsp;&nbsp; โทรศัพท์${F('moTel',62)}</div>
<div class="ln"><b>สถานภาพการสมรสของบิดา-มารดา</b>${MARITAL.slice(0,5).map(v=>CB('marital='+v,1)+v).join('')}</div>
<div class="ln">${MARITAL.slice(5).map((v,i)=>CB('marital='+v,1).replace('class="cb r"',i?'class="cb r"':'class="cb r" style="margin-left:0"')+v).join('')}</div>
<div class="ln"><b><u>ข้อมูลผู้ปกครอง (กรณีที่ไม่ใช่บิดา-มารดา)</u></b>&nbsp; รหัสประจำบ้าน${BOX('gHouseId','4,6,1')}</div>
<div class="ln">${TT('gTitle',['นาย','นาง','นางสาว'])}${F('gName')}อาชีพ${F('gJob',40)}รายได้/เดือน${F('gInc',26)}บาท</div>
${addrLine('g')}
<div class="ln">โทรศัพท์${F('gTel',62)}ความสัมพันธ์กับนักเรียน${F('gRel')}</div>
<div class="ln" style="padding-left:6mm">ข้าพเจ้าขอสมัครเข้ารับการคัดเลือกเข้าศึกษาต่อ${C.levelFull} ในสาขาวิชาดังนี้</div>`;

/* สาขาวิชา: ใส่ช่องติ๊กในใบสมัคร + สร้างรายการให้เลือก */
(function(){
  const sel=$('#majorSel'); let og=null;
  $$('#sheet .mgrp,#sheet .maj').forEach(el=>{
    if(el.classList.contains('mgrp')){ og=document.createElement('optgroup'); og.label=el.textContent.replace(/\(สาขาวิชา\)/,'').trim(); sel.appendChild(og); return; }
    const v=el.dataset.v; el.insertAdjacentHTML('afterbegin',CB('major='+v));
    (og||sel).appendChild(new Option(v+(el.querySelector('.mnote')?' — '+el.querySelector('.mnote').textContent:''),v));
  });
})();

/* ---------------- ข้อมูล ---------------- */
function getData(){
  const d={};
  $$('#formcol [data-k]').forEach(el=>d[el.dataset.k]=el.value.trim());
  RADIOS.forEach(n=>d[n]=(($(`input[name=${n}]:checked`)||{}).value)||'');
  d.gSame=$('#gSame').checked; d.photo=photo;
  return d;
}
function setData(d){
  $$('#formcol [data-k]').forEach(el=>{ if(d[el.dataset.k]!=null) el.value=d[el.dataset.k]; });
  RADIOS.forEach(n=>$$(`input[name=${n}]`).forEach(x=>x.checked=(x.value===d[n])));
  if(d.gSame!=null) $('#gSame').checked=d.gSame;
  if(d.photo!=null) photo=d.photo;
}
const TEACHER=location.hash==='#teacher';   // โหมดครู: ไม่เก็บข้อมูลผู้สมัครไว้ในเครื่องครู
function save(){ if(TEACHER) return; try{ localStorage.setItem(C.key,JSON.stringify(getData())); }catch(e){} }

const digits=s=>(s||'').replace(/\D/g,'');
function idValid(s){ const n=digits(s); if(n.length!==13) return false;
  let sum=0; for(let i=0;i<12;i++) sum+=+n[i]*(13-i); return (11-sum%11)%10===+n[12]; }
function fmtGroups(v,groups){ const n=digits(v).slice(0,groups.reduce((a,b)=>a+b,0)); let o=[],i=0;
  for(const L of groups){ if(i>=n.length) break; o.push(n.slice(i,i+L)); i+=L; } return o.join('-'); }

/* ---------------- แสดงผลใบสมัคร ---------------- */
function fit(el){ el.style.fontSize=''; if(!el.textContent) return;
  let fs=100; while(el.scrollWidth>el.clientWidth+1 && fs>55){ fs-=5; el.style.fontSize=fs+'%'; } }
function render(){
  const d=getData();
  if(d.gSame) ADDR.forEach(k=>d[gKey(k)]=d[k]);
  $('#gAddr').style.display=d.gSame?'none':'';
  d.bmName=d.bm?MONTHS[d.bm-1]:'';
  d.fullname2=[d.fname,d.lname].filter(Boolean).join(' ');
  d.fullname=d.fullname2?(d.title+d.fullname2):'';
  const t=new Date(); d.sdD=t.getDate(); d.sdM=MONTHS[t.getMonth()]; d.sdY=t.getFullYear()+543;
  $$('#sheet [data-o]').forEach(el=>{ const v=d[el.dataset.o]; el.textContent=v==null?'':v; fit(el); });
  $$('#sheet [data-t]').forEach(el=>{ const [k,v]=el.dataset.t.split('='); el.classList.toggle('on',d[k]===v); });
  $$('#sheet [data-c]').forEach(el=>{ const [k,v]=el.dataset.c.split('='); const on=d[k]===v;
    el.classList.toggle('on',on); if(!el.classList.contains('r')) el.textContent=on?'✓':''; });
  $$('#sheet [data-boxes]').forEach(el=>{ const n=digits(d[el.dataset.boxes]), g=el.dataset.g.split(',').map(Number); let h='',i=0;
    g.forEach((L,gi)=>{ for(let j=0;j<L;j++,i++) h+=`<b><em>${n[i]||''}</em></b>`; if(gi<g.length-1) h+='<i>-</i>'; }); el.innerHTML=h; });
  const pb=$('#photoBox'); pb.innerHTML=photo?`<img src="${photo}" alt="">`:'รูปถ่าย';
  $('#photoPv').innerHTML=photo?`<img src="${photo}" alt="">`:'ไม่มีรูป';
  const n=digits(d.idno), ok=$('#idok');
  if(!n) ok.textContent=''; else if(n.length<13){ ok.textContent=`กรอกแล้ว ${n.length}/13 หลัก`; ok.className='chk bad'; }
  else if(idValid(n)){ ok.textContent='✓ เลขบัตรถูกต้อง'; ok.className='chk good'; }
  else { ok.textContent='✗ เลขบัตรไม่ถูกต้อง กรุณาตรวจสอบ'; ok.className='chk bad'; }
  save();
}
function scalePreview(){
  const wrap=$('#pvwrap'), sc=$('#pvscale'), sh=$('#sheet');
  const s=Math.min(1,(wrap.clientWidth-24)/sh.offsetWidth);
  sc.style.transform=`scale(${s})`; sc.style.height=(sh.offsetHeight*s)+'px';
}
function doPrint(){
  const d=getData(), miss=[];
  if(!d.major) miss.push('สาขาวิชา');
  if(!d.title) miss.push('คำนำหน้า');
  if(!d.fname||!d.lname) miss.push('ชื่อ-นามสกุล');
  if(!digits(d.idno)) miss.push('เลขบัตรประชาชน'); else if(!idValid(d.idno)) miss.push('เลขบัตรประชาชน (ไม่ถูกต้อง)');
  if(miss.length && !confirm('ยังไม่ได้กรอก: '+miss.join(', ')+'\nต้องการพิมพ์เลยหรือไม่?')) return;
  window.print();
}
function clearAll(){
  if(!confirm('ล้างข้อมูลผู้สมัครทั้งหมดในเครื่องนี้?')) return;
  wipe();
}
function wipe(){
  $$('#formcol [data-k]').forEach(el=>el.value=''); $$('#formcol input[type=radio]:not([name=ocrWho]),#gSame').forEach(x=>x.checked=false);
  photo=''; $('#ocrRawBox').hidden=true; $('#ocrRaw').textContent=''; render();
}

/* ---------------- รูปถ่าย (ตัด 3:4) ---------------- */
function loadImg(file){ return new Promise((ok,no)=>{ const img=new Image();
  img.onload=()=>{ URL.revokeObjectURL(img.src); ok(img); }; img.onerror=()=>no(new Error('เปิดรูปไม่ได้')); img.src=URL.createObjectURL(file); }); }
$('#photoFile').addEventListener('change',async e=>{
  const f=e.target.files[0]; if(!f) return;
  try{ const img=await loadImg(f), W=360, H=480, c=document.createElement('canvas'); c.width=W; c.height=H;
    const r=Math.max(W/img.width,H/img.height), w=img.width*r, h=img.height*r;
    c.getContext('2d').drawImage(img,(W-w)/2,(H-h)/2.6,w,h); photo=c.toDataURL('image/jpeg',.85); render();
  }catch(err){ alert(err.message); }
  e.target.value='';
});
$('#photoDel').onclick=()=>{ photo=''; render(); };

/* ---------------- OCR (Tesseract.js ทำงานในเครื่อง) ---------------- */
let tessLoading=null;
function loadTess(){
  if(window.Tesseract) return Promise.resolve();
  return tessLoading||(tessLoading=new Promise((ok,no)=>{
    const s=document.createElement('script'); s.src='https://cdn.jsdelivr.net/npm/tesseract.js@5/dist/tesseract.min.js';
    s.onload=ok; s.onerror=()=>{tessLoading=null;no(new Error('โหลดตัวอ่านไม่ได้ ตรวจสอบอินเทอร์เน็ต'));}; document.head.appendChild(s); }));
}
async function prepImage(file){
  const img=await loadImg(file), W=Math.min(2200,Math.max(1600,img.width)), sc=W/img.width;
  const c=document.createElement('canvas'); c.width=W; c.height=Math.round(img.height*sc);
  const x=c.getContext('2d'); x.drawImage(img,0,0,c.width,c.height);
  const id=x.getImageData(0,0,c.width,c.height), p=id.data;
  for(let i=0;i<p.length;i+=4){ let g=.299*p[i]+.587*p[i+1]+.114*p[i+2]; g=(g-128)*1.5+128; p[i]=p[i+1]=p[i+2]=g<0?0:g>255?255:g; }
  x.putImageData(id,0,0); return c;
}
function monthIdx(s){ const k=s.replace(/[\s.]/g,''); let i=MABBR.indexOf(k); if(i>=0) return i;
  return MONTHS.findIndex(m=>m===k||(m.startsWith(k)&&k.length>=4)); }
function parseThai(raw){
  const g={}, T=raw.replace(/[|‘’“”"]/g,' ').replace(/[ \t]+/g,' ');
  let flat=T.replace(/\n/g,' ');
  // รหัสประจำบ้าน 11 หลัก (ทะเบียนบ้าน) — ตัดออกก่อนหาเลขบัตร
  const hm=flat.match(/ประจำบ้าน\s*[:：]?\s*(\d(?:[\s\-.]*\d){10})/);
  if(hm){ g.houseId=digits(hm[1]); flat=flat.replace(hm[1],' '); }
  const cands=(flat.match(/\d(?:[\s\-.]*\d){12}/g)||[]).map(digits).filter(x=>x.length===13);
  const afterKw=((flat.split(/ประชาชน/)[1]||'').match(/\d(?:[\s\-.]*\d){12}/)||[])[0];
  g.idno=cands.find(idValid)||(afterKw?digits(afterKw):'');
  const tm=flat.match(/(นางสาว|น\.?\s?ส\.?|เด็กชาย|ด\.?\s?ช\.?|เด็กหญิง|ด\.?\s?ญ\.?|นาย|นาง)\s*([ก-๙]{2,})\s+([ก-๙]{2,})/);
  if(tm){ let t=tm[1].replace(/[\s.]/g,''); t={'นส':'นางสาว','ดช':'เด็กชาย','ดญ':'เด็กหญิง'}[t]||t; g.title=t; g.fname=tm[2]; g.lname=tm[3]; }
  const dateRe=/(\d{1,2})\s*([ก-๙]{1,4}\.?\s?[ก-๙]{0,3}\.?|[ก-๙]{4,12})\s*(2[45]\d\d)/g;
  const after=flat.split(/เกิด/)[1]||flat; let dm;
  while((dm=dateRe.exec(after))){ const mi=monthIdx(dm[2]); if(mi>=0&&+dm[1]<=31){ g.bd=String(+dm[1]); g.bm=String(mi+1); g.by=dm[3]; break; } }
  const am=T.match(/(?:ที่อยู่|บ้านเลขที่)\s*([\s\S]{5,160}?)(?:วันออกบัตร|ออกบัตร|Date|$)/);
  const A=(am?am[1]:flat).replace(/\n/g,' ');
  const hn=A.match(/^\s*(\d+(?:\/\d+)?)/)||A.match(/บ้านเลขที่\s*(\d+(?:\/\d+)?)/); if(hn) g.h=hn[1];
  const mo=A.match(/(?:หมู่ที่|หมู่|ม\.)\s*(\d{1,2})/); if(mo) g.m=mo[1];
  const rd=A.match(/(?:ถนน|ซอย|ถ\.|ซ\.)\s*([ก-๙0-9]{2,})/); if(rd) g.soi=rd[1];
  const tb=A.match(/(?:ตำบล|แขวง|ต\.)\s*([ก-๙]{2,})/); if(tb) g.t=tb[1];
  const ap=A.match(/(?:อำเภอ|เขต|อ\.)\s*([ก-๙]{2,})/); if(ap) g.a=ap[1];
  const pv=A.match(/(?:จังหวัด|จ\.)\s*([ก-๙]{2,})/); if(pv) g.p=pv[1];
  return g;
}
function setField(k,v,cnt){ const el=$(`#formcol [data-k="${k}"]`); if(!v||!el||el.value.trim()) return;
  el.value=el.dataset.fmt?fmtGroups(v,el.dataset.fmt.split(',').map(Number)):v; el.classList.add('filled'); cnt.n++; }
function setRadio(name,v,cnt){ const r=$(`input[name=${name}][value="${v}"]`); if(r&&!$(`input[name=${name}]:checked`)){ r.checked=true; cnt.n++; } }
function applyParsed(g,who){
  const cnt={n:0}, full=[g.fname,g.lname].filter(Boolean).join(' ');
  if(who==='นักเรียน'){
    ['idno','fname','lname','bd','bm','by',...ADDR].forEach(k=>setField(k,g[k],cnt));
    if(g.title) setRadio('title',{'เด็กชาย':'นาย','เด็กหญิง':'นางสาว','นาง':'นางสาว'}[g.title]||g.title,cnt);
    if(g.idno){ setField('race','ไทย',cnt); setField('nation','ไทย',cnt); }
  }else if(who==='บิดา'){ setField('faName',full,cnt); }
  else if(who==='มารดา'){ setField('moName',full,cnt); if(/^นาง/.test(g.title||'')) setRadio('moTitle',g.title,cnt); }
  else { setField('gName',full,cnt); if(/^(นาย|นาง|นางสาว)$/.test(g.title||'')) setRadio('gTitle',g.title,cnt);
    ADDR.forEach(k=>setField(gKey(k),g[k],cnt)); }
  render(); return cnt.n;
}
$('#ocrFile').addEventListener('change',async e=>{
  const f=e.target.files[0]; if(!f) return;
  const who=($('input[name=ocrWho]:checked')||{}).value||'นักเรียน';
  const st=$('#ocrStatus'), pg=$('#ocrProg'), bar=pg.querySelector('i');
  pg.style.display='block'; bar.style.width='3%';
  try{
    st.textContent='⏳ กำลังเตรียมตัวอ่าน (ครั้งแรกอาจใช้เวลา 10–30 วินาที)…';
    await loadTess(); const canvas=await prepImage(f);
    const r=await Tesseract.recognize(canvas,'tha+eng',{logger:m=>{
      if(m.status==='recognizing text'){ bar.style.width=(10+m.progress*90)+'%'; st.textContent=`🔎 กำลังอ่านตัวหนังสือ ${Math.round(m.progress*100)}%`; }
      else if(m.progress!=null) bar.style.width=(m.progress*10)+'%'; }});
    const text=r.data.text||''; $('#ocrRaw').textContent=text; $('#ocrRawBox').hidden=false;
    const n=applyParsed(parseThai(text),who); bar.style.width='100%';
    st.innerHTML=n?`✅ กรอกข้อมูล${who}ให้แล้ว ${n} ช่อง (ช่องสีเหลือง) — <b>กรุณาตรวจทานให้ถูกต้อง</b>`:'⚠️ อ่านข้อมูลไม่ได้ หรือช่องนั้นกรอกไว้แล้ว — ลองถ่ายใหม่ให้ชัดขึ้น หรือกรอกเอง';
  }catch(err){ st.textContent='❌ '+err.message; }
  e.target.value=''; setTimeout(()=>pg.style.display='none',1500);
});

/* ---------------- events / init ---------------- */
document.addEventListener('input',e=>{ const el=e.target; if(el.dataset&&el.dataset.fmt) el.value=fmtGroups(el.value,el.dataset.fmt.split(',').map(Number)); render(); });
document.addEventListener('change',render);
document.addEventListener('focusin',e=>e.target.classList&&e.target.classList.remove('filled'));
window.addEventListener('resize',scalePreview);
/* ---------------- ส่งใบสมัครถึงครู (apply-send.js) ---------------- */
if(window.ApplySend) ApplySend.mount($('#printBtn1').closest('.card'),{level:C.level,getData,
  doneMsg:'<b>ไม่ต้องพิมพ์ใบสมัคร</b> แผนกพิมพ์รอไว้ให้แล้ว เพียงนำหลักฐานมายื่น ลงลายมือชื่อ และชำระเงินที่วิทยาลัย<br>💬 แอด LINE แผนก <a href="https://line.me/R/ti/p/@449fycri" target="_blank" rel="noopener"><b>@449fycri</b></a> รับข่าวและถามครูได้ทุกเรื่อง',
  check:d=>{ const m=[]; if(!d.title) m.push('คำนำหน้า'); if(!d.fname||!d.lname) m.push('ชื่อ-นามสกุล');
    if(!idValid(d.idno)) m.push('เลขบัตรประชาชน 13 หลักที่ถูกต้อง'); if(!d.major) m.push('สาขาวิชา');
    if(digits(d.tel).length<9 && digits(d.gTel).length<9) m.push('เบอร์โทรนักเรียนหรือผู้ปกครอง'); return m; },
  summary:d=>{
    const addr=(f)=>[f('h')&&'บ้านเลขที่ '+f('h'),f('m')&&'ม.'+f('m'),f('soi'),f('t')&&'ต.'+f('t'),f('a')&&'อ.'+f('a'),f('p')&&'จ.'+f('p')].filter(Boolean).join(' ');
    return {title:d.title,fname:d.fname,lname:d.lname,idno:d.idno,tel:d.tel,choice:d.major,
      birth:d.bd&&d.bm&&d.by?`${d.bd} ${MONTHS[d.bm-1]} ${d.by}`:'', addr:addr(k=>d[k]),
      contact:[d.gName,d.gRel&&'('+d.gRel+')'].filter(Boolean).join(' '), contactTel:d.gTel||d.faTel||d.moTel,
      from:[d.school,d.sp&&'จ.'+d.sp,d.gpa&&'GPA '+d.gpa].filter(Boolean).join(' '),
      };
  }});
$('#printBtn1').onclick=doPrint; $('#printBtn2').onclick=doPrint; $('#clearBtn').onclick=clearAll;
if(!TEACHER) try{ const s=JSON.parse(localStorage.getItem(C.key)||'null'); if(s) setData(s); }catch(e){}
/* โหมดครู (เปิด ...html#teacher): แผนกพิมพ์ใบสมัครรอไว้ให้ผู้สมัครที่ส่งออนไลน์มาแล้ว
   คัดลอกช่องคอลัมน์ "ข้อมูลทั้งหมด (JSON)" จากชีตใบสมัคร → วาง → โหลด → พิมพ์ · ข้อมูลอยู่ในหน้านี้เท่านั้น ไม่ส่งออก ไม่เก็บในเครื่อง */
if(TEACHER){
  const box=$('#printBtn1').closest('.card');
  box.querySelectorAll('.asend').forEach(e=>e.remove());
  box.insertAdjacentHTML('afterbegin',`<div class="noprint" style="padding:12px;border:2px solid #2563eb;border-radius:10px;background:#eff6ff;margin-bottom:12px">
    <h3 style="margin:0 0 6px;font-size:16px;color:#1e3a8a">👨‍🏫 โหมดครู — พิมพ์ใบสมัครรอไว้ให้ผู้สมัคร</h3>
    <p class="note" style="margin:0 0 8px">ชีตใบสมัคร → คลิกช่องคอลัมน์ <b>“ข้อมูลทั้งหมด (JSON)”</b> ของผู้สมัคร → Ctrl+C → วางในช่องนี้ → กด “โหลดข้อมูล” → กด “พิมพ์ใบสมัคร” · รูปถ่าย: ดาวน์โหลดจากลิงก์ในชีต แล้วกดเลือกรูปในข้อ ①</p>
    <textarea id="tJson" rows="3" style="width:100%;box-sizing:border-box;font-size:13px" placeholder='วาง {"title":"นาย","fname":...} ที่นี่'></textarea>
    <div style="margin-top:6px"><button class="btn ok" type="button" id="tLoad">📥 โหลดข้อมูล</button> <span id="tSt" style="font-weight:600"></span></div></div>`);
  $('#tLoad').onclick=()=>{
    let t=$('#tJson').value.trim(), d=null;
    if(/^"[\s\S]*"$/.test(t)) t=t.slice(1,-1).replace(/""/g,'"');   // กรณีชีตครอบด้วยเครื่องหมายคำพูด
    try{ d=JSON.parse(t.replace(/^'/,'')); }catch(e){}
    if(!d||typeof d!=='object'){ $('#tSt').textContent='✗ ข้อมูลไม่ถูกต้อง — คัดลอกทั้งช่องคอลัมน์ JSON มาใหม่'; $('#tSt').style.color='#b91c1c'; return; }
    wipe(); setData(d); photo=''; render(); scalePreview(); $('#tJson').value='';
    $('#tSt').style.color='#166534'; $('#tSt').textContent=`✓ โหลดแล้ว: ${d.title||''}${d.fname||''} ${d.lname||''} — กดพิมพ์ได้เลย`;
  };
}
/* ลิงก์/QR ประชาสัมพันธ์ ?m=weld (หรือ ?major=ชื่อสาขาเต็ม) → เลือกสาขาไว้ให้ ถ้ายังไม่ได้เลือกเอง
   ใช้รหัสสั้นเพื่อให้ QR ไม่แน่น: weld = ช่างเชื่อมโลหะ (ปวช.) / เทคนิคโลหะ (ปวส.) */
try{ const q=new URLSearchParams(location.search), sel=$('#majorSel'), opts=[...sel.options].map(o=>o.value);
  const ALIAS={weld:/เชื่อม|เทคนิคโลหะ/};
  const mj=q.get('major')||'', re=ALIAS[q.get('m')];
  const hit=opts.find(v=>v&&(v===mj||(re&&re.test(v))));
  if(hit && !sel.value) sel.value=hit; }catch(e){}
render(); scalePreview();
if(document.fonts) document.fonts.ready.then(()=>{ render(); scalePreview(); });
window.__apply={parseThai,applyParsed,render,setData,getData}; // ใช้ทดสอบ
})();
