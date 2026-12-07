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
 */
const STATUS = ['รอตรวจ', 'ผ่าน', 'แก้ไข'];
const HEAD = ['เวลาส่ง', 'รหัสผู้เรียน', 'หลักสูตร', 'รหัสงาน', 'ชื่องาน', 'ชื่อ-สกุล', 'สถานะผู้เรียน',
              'สถานศึกษา/หน่วยงาน', 'รูปงาน', 'ข้อความจากผู้เรียน', 'ผลตรวจ', 'คำแนะนำครู', 'โฟลเดอร์'];
const COL = Object.fromEntries(HEAD.map((h, i) => [h, i + 1]));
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
    const id = clean_(d.id, 40), course = clean_(d.course, 40), task = clean_(d.task, 20);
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
