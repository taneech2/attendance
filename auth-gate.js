// ล็อกอินครูด้วย Google ก่อนเปิดหน้าเช็คชื่อ
// สิทธิ์จริงอยู่ที่กฎของ Firebase ไฟล์นี้แค่แนบตัวตนไปกับทุกคำขอ และไม่เริ่มแอปจนกว่าจะอ่านข้อมูลได้
(function(){
  const DB_HOST = 'attendance-bric-default-rtdb.asia-southeast1.firebasedatabase.app';
  const SDK = 'https://www.gstatic.com/firebasejs/12.0.0/';
  const cfg = window.FB_AUTH_CONFIG;      // null = ยังไม่เปิดใช้, undefined = โหลดไฟล์ค่าไม่ได้
  const enabled = cfg !== null;
  const rawFetch = window.fetch.bind(window);
  let auth = null, sdk = null, started = false;

  // ── แนบ token ให้คำขอไปยังฐานข้อมูลนี้เท่านั้น ──
  async function dbFetch(url, opt){
    const u = new URL(url);
    const user = auth && auth.currentUser;
    if(!user) throw new Error('ยังไม่ได้ล็อกอิน');
    u.searchParams.set('auth', await user.getIdToken());
    const res = await rawFetch(u.href, opt);
    const isRead = !opt || !opt.method || opt.method === 'GET';
    // อ่านไม่ได้ = โยน error กันหน้าเว็บเอาข้อความปฏิเสธไปใช้เป็นข้อมูลนักเรียน
    if(isRead && (res.status === 401 || res.status === 403)){
      if(started) showGate('บัญชีนี้ไม่มีสิทธิ์เปิดข้อมูลแล้ว กรุณาล็อกอินใหม่');
      const e = new Error('ไม่มีสิทธิ์อ่านข้อมูล'); e.denied = true; throw e;
    }
    if(!isRead && res.ok) schedulePublish(u.pathname);
    return res;
  }
  if(enabled) window.fetch = (input, opt) => {
    let host = '';
    try{ host = new URL(typeof input === 'string' ? input : input.url, location.href).host; }catch(e){}
    return host === DB_HOST ? dbFetch(typeof input === 'string' ? input : input.url, opt) : rawFetch(input, opt);
  };

  // ── เผยแพร่สรุปรายคนให้หน้าผู้ปกครอง หลังมีการบันทึก ──
  const timers = {}, lastSent = {};
  function schedulePublish(pathname){
    const room = decodeURIComponent(pathname.split('/')[1] || '').replace(/\.json$/, '');
    if(!window.MYATT || !MYATT.ROOMS.includes(room)) return;
    clearTimeout(timers[room]);
    timers[room] = setTimeout(() => publish(room).catch(e => console.warn('[myatt]', room, e.message)), 4000);
  }
  async function publish(room){
    const base = 'https://' + DB_HOST + '/';
    const data = await (await dbFetch(base + room + '.json', { cache: 'no-store' })).json();
    if(!data || !data.students) return;
    const body = JSON.stringify(await MYATT.build(data));
    if(body === '{}' || body === lastSent[room]) return;
    const res = await dbFetch(base + 'myatt/' + room + '.json', { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body });
    if(!res.ok) throw new Error('HTTP ' + res.status);
    lastSent[room] = body;
  }

  // ── หน้าจอล็อกอิน ──
  let gate = null;
  function showGate(msg, opts = {}){
    if(!gate){
      gate = document.createElement('div');
      gate.id = 'auth-gate';
      gate.style.cssText = 'position:fixed;inset:0;z-index:2147483000;background:#0a0f1e;display:flex;align-items:center;justify-content:center;padding:20px;font-family:Sarabun,sans-serif';
      gate.innerHTML = '<div role="dialog" aria-modal="true" aria-labelledby="ag-title" style="max-width:380px;width:100%;text-align:center;color:#d4c4a0;border:1px solid #c9a84c;border-radius:12px;padding:28px 22px;background:#0d1530">'
        + '<h1 id="ag-title" style="font-size:21px;color:#c9a84c;margin:0 0 10px">ระบบเช็คชื่อ สำหรับครู</h1>'
        + '<p id="ag-msg" role="status" style="font-size:15px;line-height:1.6;margin:0 0 18px"></p>'
        + '<button id="ag-login" type="button" style="width:100%;min-height:48px;border:0;border-radius:8px;background:#c9a84c;color:#0a0f1e;font:700 16px Sarabun,sans-serif;cursor:pointer">ล็อกอินด้วย Google</button>'
        + '<button id="ag-cancel" type="button" style="width:100%;min-height:44px;margin-top:8px;border:1px solid #c9a84c55;border-radius:8px;background:transparent;color:#d4c4a0;font:15px Sarabun,sans-serif;cursor:pointer">ยกเลิก</button>'
        + '<p style="font-size:14px;margin:18px 0 0">นักเรียนและผู้ปกครอง <a href="my-attendance.html" style="color:#c9a84c">ดูผลเช็คชื่อรายคนที่นี่</a></p></div>';
      document.body.appendChild(gate);
    }
    gate.style.display = 'flex';
    gate.querySelector('#ag-msg').textContent = msg;
    const btn = gate.querySelector('#ag-login'), cancel = gate.querySelector('#ag-cancel');
    btn.style.display = opts.wait ? 'none' : '';
    btn.textContent = opts.label || 'ล็อกอินด้วย Google';
    btn.onclick = opts.onclick || login;
    cancel.style.display = opts.oncancel ? '' : 'none';
    cancel.onclick = opts.oncancel || null;
  }
  const hideGate = () => { if(gate) gate.style.display = 'none'; };
  const explain = e => ({
    'auth/popup-closed-by-user': 'ปิดหน้าต่างล็อกอินก่อนเสร็จ ลองใหม่อีกครั้ง',
    'auth/cancelled-popup-request': 'มีหน้าต่างล็อกอินเปิดอยู่แล้ว',
    'auth/popup-blocked': 'เบราว์เซอร์บล็อกหน้าต่างล็อกอิน กรุณาอนุญาตป๊อปอัปแล้วลองใหม่',
    'auth/unauthorized-domain': 'ยังไม่ได้เพิ่มเว็บนี้ใน Firebase → Authentication → Settings → Authorized domains',
    'auth/operation-not-allowed': 'ยังไม่ได้เปิด Google ใน Firebase → Authentication → Sign-in method',
    'auth/network-request-failed': 'เชื่อมต่ออินเทอร์เน็ตไม่ได้',
    'auth/user-mismatch': 'ต้องใช้บัญชีเดียวกับที่ล็อกอินอยู่',
  }[e.code] || 'ล็อกอินไม่สำเร็จ: ' + (e.code || e.message));

  const provider = () => { const p = new sdk.GoogleAuthProvider(); p.setCustomParameters({ prompt: 'select_account' }); return p; };
  async function login(){
    // เริ่มใหม่ทั้งหน้าหลังล็อกอิน เพื่อโหลดข้อมูลจาก Cloud ก่อนมีการบันทึกใด ๆ
    try{ await sdk.signInWithPopup(auth, provider()); location.reload(); }
    catch(e){ showGate(explain(e)); }
  }
  async function logout(){ await sdk.signOut(auth); location.reload(); }

  // ยืนยันตัวซ้ำเมื่อลืม PIN → คืน true เมื่อสำเร็จ
  function reauth(){
    return new Promise(done => {
      const ask = msg => showGate(msg, {
        label: 'ยืนยันด้วย Google',
        onclick: async () => {
          try{ await sdk.reauthenticateWithPopup(auth.currentUser, provider()); hideGate(); done(true); }
          catch(e){ ask(explain(e)); }
        },
        oncancel: () => { hideGate(); done(false); },
      });
      ask('ลืม PIN: ยืนยันตัวด้วยบัญชีครูเพื่อปลดล็อก แล้วตั้ง PIN ใหม่ได้');
    });
  }

  // เรียกก่อนเริ่มแอป — คืนค่าเมื่ออ่านฐานข้อมูลของห้องนี้ได้แล้วเท่านั้น
  async function ready(dbUrl){
    if(!enabled) return;
    const halt = () => new Promise(() => {});
    const retry = { label: 'ลองใหม่', onclick: () => location.reload() };
    showGate('กำลังตรวจสอบการล็อกอิน...', { wait: true });
    if(!cfg || !cfg.apiKey){ showGate('โหลดค่าล็อกอินไม่ได้ ตรวจอินเทอร์เน็ตแล้วลองใหม่', retry); return halt(); }
    try{
      const [app, a] = await Promise.all([import(SDK + 'firebase-app.js'), import(SDK + 'firebase-auth.js')]);
      sdk = a; auth = a.getAuth(app.initializeApp(cfg));
      await auth.authStateReady();
    }catch(e){ showGate('โหลดระบบล็อกอินไม่ได้ ตรวจอินเทอร์เน็ตแล้วลองใหม่', retry); return halt(); }
    if(!auth.currentUser){ showGate('ข้อมูลนักเรียนเปิดได้เฉพาะครู กรุณาล็อกอินก่อน'); return halt(); }
    try{
      await dbFetch(dbUrl.replace(/\.json$/, '/savedAt.json'), { cache: 'no-store' });
    }catch(e){
      if(e.denied){
        showGate('บัญชี ' + auth.currentUser.email + ' ไม่มีสิทธิ์เปิดข้อมูลนี้', { label: 'ใช้บัญชีอื่น' });
        return halt();
      }
      // เน็ตหลุด: บัญชีนี้ล็อกอินไว้แล้ว ใช้ข้อมูลในเครื่องต่อได้เหมือนเดิม
    }
    started = true;
    hideGate();
    schedulePublish(new URL(dbUrl).pathname);
    const b = document.createElement('button');
    b.type = 'button'; b.className = 'no-print'; b.textContent = 'ออกจากระบบ';
    b.title = auth.currentUser.email;
    b.style.cssText = 'display:block;margin:24px auto;padding:10px 18px;border:1px solid #c9a84c55;border-radius:20px;background:transparent;color:#c9a84c;font:14px Sarabun,sans-serif;cursor:pointer';
    b.onclick = () => { if(confirm('ออกจากระบบในเครื่องนี้?')) logout(); };
    document.body.appendChild(b);
  }

  window.AUTH = { enabled, ready, reauth, logout };
})();
