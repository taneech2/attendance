// สรุปผลเช็คชื่อรายคนสำหรับหน้าผู้ปกครอง (my-attendance.html)
// ใช้ร่วมกัน 2 ที่: หน้าเช็คชื่อเป็นผู้เขียน, หน้าผู้ปกครองเป็นผู้อ่าน
(function(){
  const asObj = v => {
    if(!v) return {};
    if(Array.isArray(v)){ const o = {}; v.forEach((x, i) => { if(x !== null && x !== undefined) o[i] = x; }); return o; }
    return v;
  };
  const normName = s => String(s || '').replace(/\s+/g, '').replace(/^(นางสาว|นาง|นาย|เด็กชาย|เด็กหญิง|ด\.ช\.|ด\.ญ\.|น\.ส\.)/, '');
  const normId = s => String(s || '').replace(/\D/g, '');

  // ชื่อ path = แฮชของรหัส+ชื่อ ต้องรู้ทั้งสองอย่างจึงเปิดได้ และฐานข้อมูลไม่ให้ไล่ดูรายการ
  async function key(name, id){
    const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(normId(id) + '|' + normName(name)));
    return Array.from(new Uint8Array(buf), b => b.toString(16).padStart(2, '0')).join('');
  }

  // เก็บเฉพาะวันที่และผลของคนนั้น (index 0) — ไม่มีรหัสนักศึกษา ใบหน้า หรือข้อมูลเพื่อน
  function pick(src, idx){
    const out = {};
    Object.entries(asObj(src)).forEach(([k, v]) => {
      if(!v || !v.dates) return;
      const rec = asObj(v.attendance)[idx];
      out[k] = { dates: v.dates, attendance: rec ? { 0: rec } : {} };
    });
    return out;
  }

  async function build(room){
    const studs = asObj(room.students), bars = asObj(room.studentBarcodes);
    const hidden = new Set(Object.values(asObj(room.hiddenStudents)).map(Number));
    const out = {};
    for(const k of Object.keys(studs)){
      const i = Number(k);
      if(hidden.has(i) || !normId(bars[i]) || !normName(studs[k])) continue;
      out[await key(studs[k], bars[i])] = { n: studs[k], wd: pick(room.weekData, i), cd: pick(room.classData, i) };
    }
    return out;
  }

  window.MYATT = { ROOMS: ['attendance-t2', 'attendance-y2-t2'], asObj, normName, normId, key, build };
})();
