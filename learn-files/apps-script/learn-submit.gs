/**
 * ห้องเรียนออนไลน์ — รับรูปงานปฏิบัติจริงของผู้เรียน (learn.html)
 * เก็บรูปลง Google Drive ของครู + บันทึกแถวลงชีต "ห้องเรียนออนไลน์ - ตรวจงาน"
 * ครูตรวจในชีต: เลือกคอลัมน์ "ผลตรวจ" = ผ่าน / แก้ไข แล้วพิมพ์ "คำแนะนำครู" → ผู้เรียนเห็นในหน้าเว็บ
 *
 * ติดตั้ง (ครั้งเดียว):
 *  1) script.google.com → โครงการใหม่ → วางโค้ดนี้ทั้งไฟล์ → บันทึก
 *  2) เลือกฟังก์ชัน setup → กด เรียกใช้ → อนุญาตสิทธิ์ (Drive + Sheets) — ได้โฟลเดอร์และชีตใน Drive ของครู
 *  3) ทำให้ใช้งานได้ → การทำให้ใช้งานได้รายการใหม่ → ประเภท: เว็บแอป
 *     เรียกใช้ในฐานะ: ฉัน · ผู้ที่มีสิทธิ์เข้าถึง: ทุกคน → คัดลอก URL ที่ลงท้าย /exec ส่งให้ Claude ใส่ใน learn.html
 *  แก้โค้ดภายหลัง: จัดการการทำให้ใช้งานได้ → แก้ไข → เวอร์ชันใหม่ (URL เดิม)
 *
 * กระดานความก้าวหน้า + ตรวจงาน (learn-board.html) — เพิ่ม 8 ธ.ค. 69:
 *  - ครูกดปุ่ม ✓ ผ่าน / ↩ ให้แก้ไข + คำแนะนำ ได้ในหน้ากระดาน → เขียนลงคอลัมน์ ผลตรวจ/คำแนะนำครู ในชีตนี้
 *  - learn.html ส่งสรุปความก้าวหน้าของผู้เรียนมาเก็บในแท็บ "ความก้าวหน้า" (สร้างให้อัตโนมัติ 1 แถว/คน/หลักสูตร)
 *  - ครูตั้งรหัสเปิดกระดานเอง: ตั้งค่าโครงการ (รูปเฟือง) → พร็อพเพอร์ตีของสคริปต์ → เพิ่ม
 *    ชื่อ BOARD_KEY  ค่า = รหัสที่ครูต้องการ (อย่างน้อย 6 ตัว) → บันทึก
 *  - แล้วทำให้ใช้งานได้เป็น "เวอร์ชันใหม่" (URL เดิม)
 *
 * เข้าสู่ระบบด้วยชื่อเดิม / ดึงความก้าวหน้าคืน — เพิ่ม 9 ธ.ค. 69:
 *  - ผู้เรียนที่ข้อมูลในเครื่องหาย (รีเฟรชในแอป LINE/Facebook, โหมดไม่ระบุตัวตน, เปลี่ยนเครื่อง) กรอกชื่อ-นามสกุลเดิม
 *    → POST {action:'login', fname, lname} → คืนรหัสผู้เรียนเดิม + ความก้าวหน้าทุกหลักสูตร (จากแท็บ ความก้าวหน้า + งานที่ส่ง)
 *  - learn.html ส่งรายการขั้นที่ทำแล้ว (done) มาเก็บในคอลัมน์ "ขั้นที่ทำแล้ว (JSON)" ของแท็บ ความก้าวหน้า
 *  - อัปเดตโค้ดแล้วต้อง: ทำให้ใช้งานได้ → จัดการ → แก้ไข → เวอร์ชันใหม่ (URL เดิม)
 *
 * ใบสมัครเรียนออนไลน์ ปวช./ปวส. 2570 + ระยะสั้น — เพิ่ม 14 ธ.ค. 69 (ดูท้ายไฟล์ apply_):
 *  - apply-pvc-2570.html / apply-pvs-2570.html / short-course-apply.html กด "ส่งใบสมัครถึงครู"
 *    → POST {action:'apply', level:'pvc'|'pvs'|'short', sum:{...}, data:{...}, photo}
 *  - เก็บในชีตแยก "ใบสมัครเรียนออนไลน์ (ข้อมูลส่วนบุคคล)" แท็บละระดับ + รูปถ่ายในโฟลเดอร์แยก (สร้างเองครั้งแรกที่มีคนส่ง)
 *    ⚠️ มีเลขบัตรประชาชน/ที่อยู่ — ห้ามแชร์ชีต/โฟลเดอร์นี้ (PDPA) · เว็บส่งเข้าได้อย่างเดียว อ่านกลับไม่ได้
 *  - ส่งซ้ำด้วยเลขบัตรเดิม = แทนที่แถวเดิม (คอลัมน์ สถานะ/หมายเหตุครู ไม่ถูกทับ)
 *  - ดูลิงก์ชีต: เลือกฟังก์ชัน applyLinks → เรียกใช้ → ดูบันทึกการดำเนินการ
 */
const STATUS = ['รอตรวจ', 'ผ่าน', 'แก้ไข'];
const HEAD = ['เวลาส่ง', 'รหัสผู้เรียน', 'หลักสูตร', 'รหัสงาน', 'ชื่องาน', 'ชื่อ-สกุล', 'สถานะผู้เรียน',
              'สถานศึกษา/หน่วยงาน', 'รูปงาน', 'ข้อความจากผู้เรียน', 'ผลตรวจ', 'คำแนะนำครู', 'โฟลเดอร์'];
const COL = Object.fromEntries(HEAD.map((h, i) => [h, i + 1]));
const PROG_HEAD = ['อัปเดตล่าสุด', 'รหัสผู้เรียน', 'หลักสูตร', 'ชื่อหลักสูตร', 'ชื่อ-สกุล', 'สถานะผู้เรียน', 'สถานศึกษา/หน่วยงาน',
                   'ขั้นที่ทำแล้ว', 'ขั้นทั้งหมด', 'คลิปผ่าน', 'คลิปทั้งหมด', 'ใบงานส่งแล้ว', 'ใบงานทั้งหมด', 'ร้อยละ', 'เริ่มเรียน', 'ขั้นที่ทำแล้ว (JSON)'];
const DONE_COL = 16;   // คอลัมน์ P ของแท็บ ความก้าวหน้า
const MAX_IMAGES = 8, MAX_B64 = 4 * 1024 * 1024;   // ต่อรูป ~3 MB

function setup() {
  const p = PropertiesService.getScriptProperties();
  if (!p.getProperty('ROOT')) {
    p.setProperty('ROOT', DriveApp.createFolder('ห้องเรียนออนไลน์ - งานผู้เรียน').getId());
  }
  if (!p.getProperty('SHEET')) {
    const ss = SpreadsheetApp.create('ห้องเรียนออนไลน์ - ตรวจงาน');
    const sh = ss.getSheets()[0];
    sh.setName('งานที่ส่ง');
    sh.appendRow(HEAD);
    sh.setFrozenRows(1);
    sh.getRange(1, 1, 1, HEAD.length).setFontWeight('bold').setBackground('#fde7cf');
    sh.getRange(2, COL['ผลตรวจ'], 1000, 1).setDataValidation(
      SpreadsheetApp.newDataValidation().requireValueInList(STATUS, true).build());
    sh.setColumnWidth(COL['รูปงาน'], 260);
    sh.setColumnWidth(COL['คำแนะนำครู'], 260);
    DriveApp.getFileById(ss.getId()).moveTo(DriveApp.getFolderById(p.getProperty('ROOT')));
    p.setProperty('SHEET', ss.getId());
  }
  Logger.log('โฟลเดอร์: https://drive.google.com/drive/folders/' + p.getProperty('ROOT'));
  Logger.log('ชีตตรวจงาน: https://docs.google.com/spreadsheets/d/' + p.getProperty('SHEET'));
}

function sheet_() {
  return SpreadsheetApp.openById(PropertiesService.getScriptProperties().getProperty('SHEET')).getSheetByName('งานที่ส่ง');
}
function progSheet_() {
  const ss = SpreadsheetApp.openById(PropertiesService.getScriptProperties().getProperty('SHEET'));
  let sh = ss.getSheetByName('ความก้าวหน้า');
  if (!sh) {
    sh = ss.insertSheet('ความก้าวหน้า');
    sh.appendRow(PROG_HEAD);
    sh.setFrozenRows(1);
    sh.getRange(1, 1, 1, PROG_HEAD.length).setFontWeight('bold').setBackground('#dbeafe');
  }
  return sh;
}
const int_ = (v, max) => Math.max(0, Math.min(max, Math.floor(Number(v) || 0)));

// learn.html ส่งสรุปความก้าวหน้า → อัปเดตแถวเดิมของผู้เรียน+หลักสูตร (ไม่มีก็เพิ่มแถว)
function saveProgress_(d, id, course) {
  const n = int_(d.n, 999), steps = Math.min(int_(d.steps, 999), n);
  const row = [new Date(), id, course, clean_(d.courseTitle, 120), clean_(d.fname, 60) + ' ' + clean_(d.lname, 60),
    clean_(d.kind, 60), clean_(d.dept, 120), steps, n, int_(d.v, 999), int_(d.vn, 999), int_(d.ws, 999), int_(d.wn, 999),
    n ? Math.round(steps / n * 100) : 0];
  const done = Array.isArray(d.done) ? JSON.stringify(d.done.slice(0, 600).map(k => clean_(k, 60)).filter(String)) : '';
  const lock = LockService.getScriptLock(); lock.waitLock(20000);
  try {
    const sh = progSheet_(), vals = sh.getDataRange().getValues();
    if (sh.getRange(1, DONE_COL).getValue() === '') sh.getRange(1, DONE_COL).setValue(PROG_HEAD[DONE_COL - 1]).setFontWeight('bold').setBackground('#dbeafe');
    let r = 0;
    for (let i = 1; i < vals.length; i++) if (vals[i][1] === id && vals[i][2] === course) { r = i + 1; break; }
    if (r) sh.getRange(r, 1, 1, row.length).setValues([row]);
    else { sh.appendRow(row.concat([new Date()])); r = sh.getLastRow(); }
    if (done && done.length < 45000) sh.getRange(r, DONE_COL).setValue(done);
  } finally { lock.releaseLock(); }
  return out_({ok: true});
}

// รหัสครู (Script Property BOARD_KEY) — คืนข้อความผิดพลาด หรือ '' ถ้าผ่าน
function keyError_(key) {
  const real = PropertiesService.getScriptProperties().getProperty('BOARD_KEY') || '';
  if (real.length < 6) return 'ครูยังไม่ได้ตั้ง BOARD_KEY ใน Apps Script';
  if (key !== real) { Utilities.sleep(1500); return 'รหัสไม่ถูกต้อง'; }
  return '';
}

// กระดานของครู: POST {action:'board', key} (ไม่ใส่รหัสใน URL) → ความก้าวหน้าทุกคน + งานที่ส่งทุกแถว (ไว้ตรวจในหน้าเว็บ)
function board_(key) {
  const err = keyError_(key);
  if (err) return out_({ok: false, error: err});
  const tz = 'Asia/Bangkok', iso = v => v ? Utilities.formatDate(new Date(v), tz, "yyyy-MM-dd'T'HH:mm:ss") : '';
  const prog = progSheet_().getDataRange().getValues().slice(1).map(r => ({
    at: iso(r[0]), id: r[1], course: r[2], courseTitle: r[3], name: r[4], kind: r[5], dept: r[6],
    steps: r[7], n: r[8], v: r[9], vn: r[10], ws: r[11], wn: r[12], pct: r[13], start: iso(r[14])}));
  const g = (r, h) => r[COL[h] - 1];
  const subs = sheet_().getDataRange().getValues().slice(1).map((r, i) => ({
    row: i + 2, at: iso(g(r, 'เวลาส่ง')), id: g(r, 'รหัสผู้เรียน'), course: g(r, 'หลักสูตร'), task: g(r, 'รหัสงาน'), title: g(r, 'ชื่องาน'),
    name: g(r, 'ชื่อ-สกุล'), kind: g(r, 'สถานะผู้เรียน'), dept: g(r, 'สถานศึกษา/หน่วยงาน'),
    imgs: String(g(r, 'รูปงาน') || '').split(String.fromCharCode(10)).filter(String), note: g(r, 'ข้อความจากผู้เรียน'),
    status: g(r, 'ผลตรวจ') || 'รอตรวจ', comment: String(g(r, 'คำแนะนำครู') || ''), folder: g(r, 'โฟลเดอร์')})).filter(x => x.id);
  return out_({ok: true, now: iso(new Date()), prog, subs});
}

// ครูกดตรวจในหน้ากระดาน: POST {action:'review', key, row, id, task, status:'ผ่าน'|'แก้ไข'|'รอตรวจ', comment}
function review_(d) {
  const err = keyError_(String(d.key || ''));
  if (err) return out_({ok: false, error: err});
  const row = Math.floor(Number(d.row) || 0), status = String(d.status || '');
  if (row < 2 || STATUS.indexOf(status) < 0) return out_({ok: false, error: 'ข้อมูลไม่ครบ'});
  const lock = LockService.getScriptLock(); lock.waitLock(20000);
  try {
    const sh = sheet_();
    if (row > sh.getLastRow()) return out_({ok: false, error: 'ไม่พบงานแถวนี้'});
    const r = sh.getRange(row, 1, 1, HEAD.length).getValues()[0];
    if (r[COL['รหัสผู้เรียน'] - 1] !== d.id || r[COL['รหัสงาน'] - 1] !== d.task) return out_({ok: false, error: 'ชีตถูกแก้ไข — กดรีเฟรชแล้วลองใหม่'});
    sh.getRange(row, COL['ผลตรวจ']).setValue(status);
    sh.getRange(row, COL['คำแนะนำครู']).setValue(clean_(d.comment, 500));
  } finally { lock.releaseLock(); }
  return out_({ok: true});
}

// ผู้เรียนเข้าสู่ระบบด้วยชื่อ-นามสกุลเดิม: POST {action:'login', fname, lname}
// → {ok, found, id, kind, dept, courses:{<หลักสูตร>:{steps, done:[...], ws:{<ใบงาน>:{at,status,comment}}}}}
const normName_ = s => clean_(s, 130).replace(/\s+/g, '').toLowerCase();
function login_(d) {
  const target = normName_(d.fname) + normName_(d.lname);
  Utilities.sleep(400);
  if (target.length < 4) return out_({ok: false, error: 'กรุณากรอกชื่อและนามสกุล'});
  const score = {}, last = {}, who = {}, courses = {};
  const C = c => courses[c] || (courses[c] = {steps: 0, done: [], ws: {}});
  const bump = (id, n, at, kind, dept) => {
    score[id] = (score[id] || 0) + n;
    if (!who[id] || at >= (last[id] || 0)) who[id] = {kind: String(kind || ''), dept: String(dept || '')};
    last[id] = Math.max(last[id] || 0, at);
  };
  progSheet_().getDataRange().getValues().slice(1).forEach(r => {
    if (!r[1] || normName_(r[4]) !== target) return;
    const c = C(r[2]), steps = Number(r[7]) || 0;
    c.steps = Math.max(c.steps, steps);
    try { JSON.parse(r[DONE_COL - 1] || '[]').forEach(k => { if (c.done.indexOf(k) < 0) c.done.push(k); }); } catch (e) {}
    bump(r[1], steps, new Date(r[0]).getTime() || 0, r[5], r[6]);
  });
  sheet_().getDataRange().getValues().slice(1).forEach(r => {
    const id = r[COL['รหัสผู้เรียน'] - 1];
    if (!id || normName_(r[COL['ชื่อ-สกุล'] - 1]) !== target) return;
    const c = C(r[COL['หลักสูตร'] - 1]), t = r[COL['รหัสงาน'] - 1], at = new Date(r[COL['เวลาส่ง'] - 1]).getTime() || 0;
    if (!c.ws[t] || c.ws[t].at <= at) c.ws[t] = {at, status: r[COL['ผลตรวจ'] - 1] || 'รอตรวจ', comment: String(r[COL['คำแนะนำครู'] - 1] || '')};
    bump(id, 1, at, r[COL['สถานะผู้เรียน'] - 1], r[COL['สถานศึกษา/หน่วยงาน'] - 1]);
  });
  const ids = Object.keys(score);
  if (!ids.length) return out_({ok: true, found: false});
  ids.sort((a, b) => (score[b] - score[a]) || (last[b] - last[a]));
  return out_({ok: true, found: true, id: ids[0], kind: who[ids[0]].kind, dept: who[ids[0]].dept, courses});
}

function folder_(parent, name) {
  const it = parent.getFoldersByName(name);
  return it.hasNext() ? it.next() : parent.createFolder(name);
}
function out_(o) {
  return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON);
}
const clean_ = (s, n) => String(s || '').replace(/[\u0000-\u001f<>]/g, '').trim().slice(0, n);
const ID_RE = /^[a-z0-9-]{8,40}$/i;

// ผู้เรียนส่งงาน (POST text/plain JSON)
function doPost(e) {
  try {
    const d = JSON.parse(e.postData.contents);
    if (d.action === 'apply') return apply_(d);
    if (d.action === 'board') return board_(String(d.key || ''));
    if (d.action === 'review') return review_(d);
    if (d.action === 'login') return login_(d);
    const id = clean_(d.id, 40), course = clean_(d.course, 40), task = clean_(d.task, 20);
    if (d.action === 'progress') {
      if (!ID_RE.test(id) || !/^[a-z0-9-]+$/i.test(course)) return out_({ok: false, error: 'ข้อมูลไม่ครบ'});
      return saveProgress_(d, id, course);
    }
    if (!ID_RE.test(id) || !/^[a-z0-9-]+$/i.test(course) || !/^[a-z0-9-]+$/i.test(task)) return out_({ok: false, error: 'ข้อมูลไม่ครบ'});
    const name = clean_(d.fname, 60) + ' ' + clean_(d.lname, 60);
    const imgs = (d.images || []).slice(0, MAX_IMAGES);
    if (!imgs.length) return out_({ok: false, error: 'ไม่มีรูปงาน'});

    const lock = LockService.getScriptLock(); lock.waitLock(20000);
    try {
      const root = DriveApp.getFolderById(PropertiesService.getScriptProperties().getProperty('ROOT'));
      const dir = folder_(folder_(folder_(root, course), task), name.trim() || id);
      const stamp = Utilities.formatDate(new Date(), 'Asia/Bangkok', 'yyyyMMdd-HHmm');
      const links = imgs.map((b64, i) => {
        const m = /^data:image\/(jpeg|png);base64,(.+)$/.exec(b64 || '');
        if (!m || m[2].length > MAX_B64) throw new Error('รูปไม่ถูกต้องหรือใหญ่เกิน');
        const blob = Utilities.newBlob(Utilities.base64Decode(m[2]), 'image/' + m[1], `${task}_${stamp}_${i + 1}.${m[1] === 'png' ? 'png' : 'jpg'}`);
        return dir.createFile(blob).getUrl();
      });
      sheet_().appendRow([new Date(), id, course, task, clean_(d.taskTitle, 120), name, clean_(d.kind, 60), clean_(d.dept, 120),
        links.join('\n'), clean_(d.note, 500), 'รอตรวจ', '', dir.getUrl()]);
    } finally { lock.releaseLock(); }
    return out_({ok: true});
  } catch (err) {
    return out_({ok: false, error: String(err.message || err)});
  }
}

// ผู้เรียนดูผลตรวจ: ?action=status&id=<รหัสผู้เรียน>&course=<รหัสหลักสูตร> → งานล่าสุดของแต่ละใบงาน
function doGet(e) {
  const q = e.parameter || {};
  if (q.action !== 'status' || !ID_RE.test(q.id || '')) return out_({ok: true, service: 'learn-submit'});
  const rows = sheet_().getDataRange().getValues().slice(1);
  const tasks = {};
  rows.forEach(r => {
    if (r[COL['รหัสผู้เรียน'] - 1] !== q.id || r[COL['หลักสูตร'] - 1] !== q.course) return;
    const t = r[COL['รหัสงาน'] - 1], at = new Date(r[COL['เวลาส่ง'] - 1]).getTime();
    if (!tasks[t] || tasks[t].at <= at) {
      tasks[t] = {at, status: r[COL['ผลตรวจ'] - 1] || 'รอตรวจ', comment: String(r[COL['คำแนะนำครู'] - 1] || '')};
    }
  });
  return out_({ok: true, tasks});
}

// ===================== ใบสมัครเรียนออนไลน์ (ปวช./ปวส. 2570 + ระยะสั้น) — 14 ธ.ค. 69 =====================
const APPLY_LEVELS = {pvc: ['ปวช. 2570', 'PVC'], pvs: ['ปวส. 2570', 'PVS'], short: ['ระยะสั้น', 'SC']};
const APPLY_HEAD = ['ส่งล่าสุด', 'เลขอ้างอิง', 'คำนำหน้า', 'ชื่อ', 'นามสกุล', 'เลขบัตรประชาชน', 'โทรศัพท์', 'สาขา/วิชาที่สมัคร',
                    'วันเกิด', 'ที่อยู่', 'ผู้ปกครอง/ผู้ติดต่อ', 'โทรผู้ปกครอง', 'สถานศึกษาเดิม/ที่ทำงาน', 'รูปถ่าย',
                    'สถานะ', 'หมายเหตุครู', 'ส่ง (ครั้ง)', 'ส่งครั้งแรก', 'ข้อมูลทั้งหมด (JSON)'];
const APPLY_STATUS = ['ใหม่', 'ติดต่อแล้ว', 'ยื่นเอกสารแล้ว', 'มอบตัวแล้ว', 'ยกเลิก'];
const AC = Object.fromEntries(APPLY_HEAD.map((h, i) => [h, i + 1]));
const MAX_PHOTO = 1.5 * 1024 * 1024;

// ข้อความลงชีตเป็นตัวหนังสือเสมอ (กันเลข 0 หน้าเบอร์โทรหาย และกันสูตรที่ขึ้นต้นด้วย = + - @)
const txt_ = (s, n) => { const v = clean_(s, n); return v ? "'" + v : ''; };

function applyBook_() {
  const p = PropertiesService.getScriptProperties();
  const id = p.getProperty('APPLY_SHEET');
  if (id) return SpreadsheetApp.openById(id);
  const dir = DriveApp.createFolder('ใบสมัครเรียนออนไลน์ (ข้อมูลส่วนบุคคล — ห้ามแชร์)');
  const ss = SpreadsheetApp.create('ใบสมัครเรียนออนไลน์ (ข้อมูลส่วนบุคคล)');
  DriveApp.getFileById(ss.getId()).moveTo(dir);
  p.setProperty('APPLY_DIR', dir.getId());
  p.setProperty('APPLY_SHEET', ss.getId());
  return ss;
}
function applySheet_(ss, title) {
  let sh = ss.getSheetByName(title);
  if (sh) return sh;
  sh = ss.insertSheet(title);
  sh.appendRow(APPLY_HEAD);
  sh.setFrozenRows(1);
  sh.getRange(1, 1, 1, APPLY_HEAD.length).setFontWeight('bold').setBackground('#dcfce7');
  sh.getRange(2, AC['สถานะ'], 2000, 1).setDataValidation(
    SpreadsheetApp.newDataValidation().requireValueInList(APPLY_STATUS, true).build());
  sh.setColumnWidth(AC['ที่อยู่'], 280);
  sh.setColumnWidth(AC['ข้อมูลทั้งหมด (JSON)'], 120);
  // ลบแผ่นงานว่างที่ติดมากับไฟล์ใหม่
  ss.getSheets().forEach(s => { if (s.getSheetId() !== sh.getSheetId() && !APPLY_HEAD_SHEETS_().includes(s.getName()) && s.getLastRow() === 0) ss.deleteSheet(s); });
  return sh;
}
const APPLY_HEAD_SHEETS_ = () => Object.values(APPLY_LEVELS).map(v => v[0]);

function apply_(d) {
  const lv = APPLY_LEVELS[d.level];
  const s = d.sum || {};
  if (!lv) return out_({ok: false, error: 'ไม่รู้จักประเภทใบสมัคร'});
  const fname = clean_(s.fname, 60), lname = clean_(s.lname, 60);
  const idno = String(s.idno || '').replace(/\D/g, '').slice(0, 13);
  if (!fname || !lname) return out_({ok: false, error: 'กรุณากรอกชื่อ-นามสกุล'});
  if (idno.length !== 13) return out_({ok: false, error: 'กรุณากรอกเลขบัตรประชาชน 13 หลัก'});
  const full = Object.assign({}, d.data || {}); delete full.photo;
  let json = JSON.stringify(full); if (json.length > 45000) json = json.slice(0, 45000);

  const lock = LockService.getScriptLock(); lock.waitLock(20000);
  try {
    const ss = applyBook_();
    const sh = applySheet_(ss, lv[0]);
    const now = new Date();
    // หาแถวเดิมจากเลขบัตร (ส่งซ้ำ = แก้ไขข้อมูล)
    const last = sh.getLastRow();
    let row = 0, prev = null;
    if (last > 1) {
      const ids = sh.getRange(2, AC['เลขบัตรประชาชน'], last - 1, 1).getValues();
      for (let i = ids.length - 1; i >= 0; i--) if (String(ids[i][0]).replace(/\D/g, '') === idno) { row = i + 2; break; }
      if (row) prev = sh.getRange(row, 1, 1, APPLY_HEAD.length).getValues()[0];
    }
    const ref = row ? String(prev[AC['เลขอ้างอิง'] - 1]) : lv[1] + '-' + ('000' + (row || last)).slice(-4);

    let photoUrl = prev ? String(prev[AC['รูปถ่าย'] - 1] || '') : '';
    const m = /^data:image\/(jpeg|png);base64,(.+)$/.exec(d.photo || '');
    if (m && m[2].length <= MAX_PHOTO) {
      const root = DriveApp.getFolderById(PropertiesService.getScriptProperties().getProperty('APPLY_DIR'));
      const dir = folder_(root, lv[0]);
      const stamp = Utilities.formatDate(now, 'Asia/Bangkok', 'yyyyMMdd-HHmm');
      const blob = Utilities.newBlob(Utilities.base64Decode(m[2]), 'image/' + m[1], `${ref}_${fname}_${lname}_${stamp}.${m[1] === 'png' ? 'png' : 'jpg'}`);
      photoUrl = dir.createFile(blob).getUrl();
    }

    const vals = [now, ref, txt_(s.title, 20), txt_(fname, 60), txt_(lname, 60),
      "'" + idno.replace(/^(\d)(\d{4})(\d{5})(\d{2})(\d)$/, '$1-$2-$3-$4-$5'),
      txt_(s.tel, 40), txt_(s.choice, 200), txt_(s.birth, 40), txt_(s.addr, 300),
      txt_(s.contact, 120), txt_(s.contactTel, 40), txt_(s.from, 200), photoUrl,
      prev ? prev[AC['สถานะ'] - 1] : 'ใหม่', prev ? prev[AC['หมายเหตุครู'] - 1] : '',
      prev ? (Number(prev[AC['ส่ง (ครั้ง)'] - 1]) || 1) + 1 : 1, prev ? prev[AC['ส่งครั้งแรก'] - 1] : now, "'" + json];
    if (row) sh.getRange(row, 1, 1, vals.length).setValues([vals]);
    else sh.appendRow(vals);
    return out_({ok: true, ref: ref, updated: !!row});
  } finally { lock.releaseLock(); }
}

// ครูเรียกใช้เองในตัวแก้ไขสคริปต์ เพื่อดูลิงก์ชีต/โฟลเดอร์ใบสมัคร
function applyLinks() {
  const ss = applyBook_();
  Logger.log('ชีตใบสมัคร: ' + ss.getUrl());
  Logger.log('โฟลเดอร์รูปถ่าย: https://drive.google.com/drive/folders/' + PropertiesService.getScriptProperties().getProperty('APPLY_DIR'));
}
