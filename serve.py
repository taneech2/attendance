import os, sys, re, json, shutil, subprocess, tempfile
from urllib.parse import urlsplit, parse_qs
from http.server import ThreadingHTTPServer, SimpleHTTPRequestHandler

FFMPEG = shutil.which('ffmpeg') or r'C:\Users\tanee\AppData\Local\Microsoft\WinGet\Links\ffmpeg.exe'
MAX_UPLOAD = 1024 * 1024 * 1024  # 1 GB
# voice-recorder.html: สำรองไฟล์เสียงลงเครื่อง (โฟลเดอร์ Music ไม่ซิงค์ขึ้น OneDrive)
BACKUP_DIR = os.path.join(os.path.expanduser('~'), 'Music', 'โปรแกรมอัดเสียง')
AUDIO_EXT = ('webm', 'wav', 'mp3', 'ogg', 'm4a')
NO_WINDOW = getattr(subprocess, 'CREATE_NO_WINDOW', 0)


def ffmpeg_to_mp3(src, dst, kbps='192', norm=False):
    """แปลงเป็น MP3; norm=True ปรับความดังมาตรฐานสำหรับคลิป (-16 LUFS)"""
    # -nostdin + stdin=DEVNULL: ใต้ pythonw (ไม่มีหน้าต่าง) ffmpeg จะไม่ค้างรอคีย์บอร์ด — เดิมช้า 7–24 วิ
    cmd = [FFMPEG, '-nostdin', '-hide_banner', '-loglevel', 'error', '-y', '-i', src, '-vn']
    if norm:
        cmd += ['-af', 'loudnorm=I=-16:TP=-1.5:LRA=11', '-ar', '48000']
    cmd += ['-c:a', 'libmp3lame', '-b:a', kbps + 'k', dst]
    r = subprocess.run(cmd, stdin=subprocess.DEVNULL, capture_output=True, timeout=600, creationflags=NO_WINDOW)
    if r.returncode != 0 or not os.path.exists(dst):
        err = r.stderr.decode('utf-8', 'replace').strip().splitlines()[-1:] or ['?']
        raise RuntimeError('ffmpeg: ' + err[0][:150].encode('ascii', 'replace').decode())


def safe_name(name):
    name = re.sub(r'[\\/:*?"<>|\x00-\x1f]', '_', name or '').strip().strip('.') or 'เสียง'
    return name[:80]


def unique_path(folder, base, ext):
    p = os.path.join(folder, f'{base}.{ext}')
    i = 2
    while os.path.exists(p):
        p = os.path.join(folder, f'{base} ({i}).{ext}'); i += 1
    return p


class HTMLHandler(SimpleHTTPRequestHandler):
    def do_GET(self):
        path = self.translate_path(self.path)
        if not os.path.exists(path) and os.path.exists(path + '.html'):
            self.path = self.path + '.html'
        return super().do_GET()

    def _route(self):
        return self.path.split('?')[0]

    def _from_local_file(self):
        # หน้า voice-recorder.html ที่เปิดเป็นไฟล์ตรงๆ (file://) ส่ง Origin มาเป็น "null"
        return self._route() == '/mp3' and self.headers.get('Origin') == 'null'

    def _allowed_caller(self):
        """รับเฉพาะจากเครื่องนี้ + หน้าเว็บของเราเอง (กันเว็บอื่นแอบสั่งงานผ่านเบราว์เซอร์)"""
        if self.client_address[0] not in ('127.0.0.1', '::1'):
            return False
        origin = self.headers.get('Origin')
        if origin is None:                      # เครื่องมือในเครื่อง (curl/PowerShell) ไม่ส่ง Origin
            return True
        port = self.server.server_address[1]
        if origin in (f'http://localhost:{port}', f'http://127.0.0.1:{port}'):
            return True
        return self._from_local_file()

    def end_headers(self):
        # หน้า .html ห้ามแคช — แก้โปรแกรมแล้วกด F5 ได้ของใหม่ทันที
        if self.command == 'GET' and self._route().endswith(('.html', '/')):
            self.send_header('Cache-Control', 'no-cache')
        if self._from_local_file():
            self.send_header('Access-Control-Allow-Origin', 'null')
        super().end_headers()

    def do_OPTIONS(self):
        if not self._from_local_file() or self.client_address[0] not in ('127.0.0.1', '::1'):
            return self.send_error(403)
        self.send_response(204)
        self.send_header('Access-Control-Allow-Methods', 'POST')
        self.send_header('Access-Control-Allow-Headers', 'Content-Type')
        self.send_header('Access-Control-Allow-Private-Network', 'true')
        self.send_header('Access-Control-Max-Age', '600')
        self.end_headers()

    def _read_body_to(self, path):
        n = int(self.headers.get('Content-Length') or 0)
        if n <= 0 or n > MAX_UPLOAD:
            return False
        with open(path, 'wb') as f:
            left = n
            while left:
                chunk = self.rfile.read(min(left, 1 << 20))
                if not chunk: break
                f.write(chunk); left -= len(chunk)
        return True

    def _send(self, data, ctype):
        self.send_response(200)
        self.send_header('Content-Type', ctype)
        self.send_header('Content-Length', str(len(data)))
        self.end_headers()
        self.wfile.write(data)

    def do_POST(self):
        route = self._route()
        if route not in ('/mp3', '/save', '/open-folder'):
            return self.send_error(404)
        if not self._allowed_caller():
            return self.send_error(403, 'not allowed')
        q = {k: v[0] for k, v in parse_qs(urlsplit(self.path).query).items()}

        if route == '/open-folder':
            os.makedirs(BACKUP_DIR, exist_ok=True)
            os.startfile(BACKUP_DIR)
            return self._send(b'{"ok":true}', 'application/json')

        kbps = q.get('kbps', '192')
        kbps = kbps if kbps in ('128', '192', '256', '320') else '192'
        norm = q.get('norm') == '1'
        if not (os.path.exists(FFMPEG) or shutil.which(FFMPEG)) and (route == '/mp3' or q.get('to') == 'mp3'):
            return self.send_error(500, 'ffmpeg not found')

        with tempfile.TemporaryDirectory() as tmp:
            src = os.path.join(tmp, 'in.bin')
            if not self._read_body_to(src):
                return self.send_error(413)

            if route == '/mp3':
                # รับไฟล์เสียง (webm/wav/mp3) แล้วส่งกลับเป็น MP3
                dst = os.path.join(tmp, 'out.mp3')
                try: ffmpeg_to_mp3(src, dst, kbps, norm)
                except Exception as e: return self.send_error(500, str(e))
                return self._send(open(dst, 'rb').read(), 'audio/mpeg')

            # /save — สำรองไฟล์ลงโฟลเดอร์ Music\โปรแกรมอัดเสียง (to=mp3 = แปลงก่อนเก็บ)
            os.makedirs(BACKUP_DIR, exist_ok=True)
            base = safe_name(q.get('name'))
            if q.get('to') == 'mp3':
                out = unique_path(BACKUP_DIR, base, 'mp3')
                try: ffmpeg_to_mp3(src, out, kbps, False)
                except Exception as e: return self.send_error(500, str(e))
            else:
                ext = q.get('ext', 'webm').lower()
                if ext not in AUDIO_EXT:
                    return self.send_error(400, 'bad ext')
                out = unique_path(BACKUP_DIR, base, ext)
                shutil.copyfile(src, out)
            body = json.dumps({'ok': True, 'file': os.path.basename(out), 'dir': BACKUP_DIR}, ensure_ascii=False)
            return self._send(body.encode('utf-8'), 'application/json; charset=utf-8')

    def log_message(self, fmt, *args):
        pass


port = int(sys.argv[1]) if len(sys.argv) > 1 else 5555
os.chdir(os.path.dirname(os.path.abspath(__file__)))
print(f'Serving at http://localhost:{port}')
ThreadingHTTPServer(('', port), HTMLHandler).serve_forever()
