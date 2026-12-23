"""Local render helper: serves this folder and saves frames the page posts back. Never deployed."""
import re
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
ROOT = Path(__file__).resolve().parent
class H(SimpleHTTPRequestHandler):
    def __init__(self, *a, **k): super().__init__(*a, directory=str(ROOT), **k)
    def end_headers(self):
        self.send_header("Cache-Control", "no-store"); super().end_headers()
    def do_POST(self):
        m = re.fullmatch(r"/out/([a-z0-9_-]+\.(?:jpg|webp))", self.path)
        n = int(self.headers.get("Content-Length", 0))
        if not m or n > 20_000_000: return self.send_error(400)
        (ROOT / "out" / m[1]).write_bytes(self.rfile.read(n))
        self.send_response(204); self.end_headers()
    def log_message(self, *a): pass
if __name__ == "__main__":
    ThreadingHTTPServer(("127.0.0.1", 3100), H).serve_forever()
