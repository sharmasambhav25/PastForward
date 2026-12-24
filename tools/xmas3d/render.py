#!/usr/bin/env python3
"""Serve the Christmas render studio and collect the frames it posts back.
   python3 tools/xmas3d/render.py <frames-folder>   then open http://localhost:8765/tools/xmas3d/
   In the page's console: await SHOTS.flight({}), SHOTS.dozer({}) ... then run pack.py."""
import http.server, os, re, sys
ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..'))
OUT = os.path.abspath(sys.argv[1]); os.makedirs(OUT, exist_ok=True)

class H(http.server.SimpleHTTPRequestHandler):
    def __init__(self, *a, **k): super().__init__(*a, directory=ROOT, **k)
    def end_headers(self): self.send_header('Cache-Control', 'no-store'); super().end_headers()
    def log_message(self, *a): pass
    def do_POST(self):
        m = re.fullmatch(r'/save/([a-z0-9-]+\.png)', self.path)
        if not m: return self.send_error(404)
        with open(os.path.join(OUT, m[1]), 'wb') as f: f.write(self.rfile.read(int(self.headers['Content-Length'])))
        self.send_response(204); self.end_headers()
http.server.ThreadingHTTPServer(('127.0.0.1', 8765), H).serve_forever()
