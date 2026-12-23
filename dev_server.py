"""Local preview server for the R2Y Global site (no Node needed).

Serves the static pages with clean URLs and mimics the Vercel /api routes,
storing messages in .data/messages.json. Not deployed to Vercel.

    ADMIN_PASSWORD=secret python3 dev_server.py   # then open http://127.0.0.1:3000
"""
import hashlib
import hmac
import json
import os
import re
import secrets
import time
from datetime import datetime, timezone
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from urllib.parse import parse_qs, urlparse

ROOT = Path(__file__).resolve().parent
DATA = ROOT / ".data" / "messages.json"
PASSWORD = os.environ.get("ADMIN_PASSWORD", "admin123")
SECRET = (os.environ.get("SESSION_SECRET") or PASSWORD).encode()
PORT = int(os.environ.get("PORT", "3000"))
EMAIL_RE = re.compile(r"^[^\s@]+@[^\s@]+\.[^\s@]{2,}$")
SERVICES = {"sourcing", "quality", "shipping", "customs", "warehousing", "samples", "other"}


def load():
    try:
        return json.loads(DATA.read_text())
    except Exception:
        return {}


def save(data):
    DATA.parent.mkdir(exist_ok=True)
    DATA.write_text(json.dumps(data, ensure_ascii=False, indent=2))


def sign(payload: str) -> str:
    return hmac.new(SECRET, payload.encode(), hashlib.sha256).hexdigest()


class Handler(SimpleHTTPRequestHandler):
    def __init__(self, *a, **kw):
        super().__init__(*a, directory=str(ROOT), **kw)

    # ---- helpers
    def json(self, code, obj, cookie=None):
        body = json.dumps(obj).encode()
        self.send_response(code)
        self.send_header("Content-Type", "application/json")
        self.send_header("Cache-Control", "no-store")
        if cookie is not None:
            self.send_header("Set-Cookie", cookie)
        self.send_header("Content-Length", str(len(body)))
        self.end_headers()
        self.wfile.write(body)

    def body(self):
        n = int(self.headers.get("Content-Length") or 0)
        try:
            return json.loads(self.rfile.read(n) or b"{}")
        except Exception:
            return {}

    def authed(self):
        cookie = self.headers.get("Cookie") or ""
        m = re.search(r"r2y_admin=([^;]+)", cookie)
        if not m or "." not in m.group(1):
            return False
        payload, sig = m.group(1).rsplit(".", 1)
        return hmac.compare_digest(sig, sign(payload)) and float(payload) > time.time()

    # ---- routing
    def route(self, method):
        url = urlparse(self.path)
        p = url.path
        if p == "/api/contact" and method == "POST":
            b = self.body()
            if b.get("website"):
                return self.json(200, {"ok": True})
            msg = {
                "id": f"{int(time.time()*1000):x}-{secrets.token_hex(4)}",
                "createdAt": datetime.now(timezone.utc).isoformat().replace("+00:00", "Z"),
                "status": "new",
                "name": str(b.get("name", "")).strip()[:120],
                "email": str(b.get("email", "")).strip().lower()[:160],
                "phone": str(b.get("phone", "")).strip()[:40],
                "company": str(b.get("company", "")).strip()[:120],
                "country": str(b.get("country", "")).strip()[:80],
                "service": b.get("service") if b.get("service") in SERVICES else "other",
                "message": str(b.get("message", "")).strip()[:5000],
                "lang": b.get("lang") if b.get("lang") in ("en", "fr", "ar") else "en",
            }
            errors = {}
            if len(msg["name"]) < 2:
                errors["name"] = "required"
            if not EMAIL_RE.match(msg["email"]):
                errors["email"] = "invalid"
            if len(msg["message"]) < 10:
                errors["message"] = "short"
            if errors:
                return self.json(400, {"ok": False, "error": "validation", "fields": errors})
            data = load()
            data[msg["id"]] = msg
            save(data)
            return self.json(200, {"ok": True, "id": msg["id"]})

        if p == "/api/admin/login":
            if method == "GET":
                return self.json(200, {"authed": self.authed(), "configured": True, "persistent": True})
            if method == "DELETE":
                return self.json(200, {"ok": True}, cookie="r2y_admin=; Path=/; HttpOnly; Max-Age=0")
            if method == "POST":
                if not hmac.compare_digest(str(self.body().get("password", "")), PASSWORD):
                    return self.json(401, {"ok": False, "error": "wrong_password"})
                payload = str(time.time() + 12 * 3600)
                cookie = f"r2y_admin={payload}.{sign(payload)}; Path=/; HttpOnly; SameSite=Strict; Max-Age=43200"
                return self.json(200, {"ok": True}, cookie=cookie)

        if p == "/api/admin/messages":
            if not self.authed():
                return self.json(401, {"ok": False, "error": "unauthorized"})
            data = load()
            if method == "GET":
                msgs = sorted(data.values(), key=lambda m: m.get("createdAt", ""), reverse=True)
                return self.json(200, {"ok": True, "persistent": True, "messages": msgs})
            if method == "PATCH":
                b = self.body()
                m = data.get(str(b.get("id")))
                if not m:
                    return self.json(404, {"ok": False, "error": "not_found"})
                if b.get("status") not in ("new", "read", "archived"):
                    return self.json(400, {"ok": False, "error": "status"})
                m["status"] = b["status"]
                save(data)
                return self.json(200, {"ok": True, "message": m})
            if method == "DELETE":
                data.pop(parse_qs(url.query).get("id", [""])[0], None)
                save(data)
                return self.json(200, {"ok": True})

        if p.startswith("/api/"):
            return self.json(404, {"ok": False, "error": "not_found"})

        # old article links, as in vercel.json
        if p == "/article":
            slug = parse_qs(url.query).get("p", [""])[0]
            self.send_response(308)
            self.send_header("Location", f"/blog/{slug}" if re.fullmatch(r"[a-z0-9-]+", slug) else "/blog")
            self.end_headers()
            return None

        # clean URLs: /about -> /about.html, /fr -> /fr/index.html
        if method == "GET":
            if p in ("/fr", "/ar"):
                self.path = p + "/index.html"
            elif p != "/" and not Path(p).suffix and (ROOT / (p.lstrip("/") + ".html")).exists():
                self.path = p + ".html" + (("?" + url.query) if url.query else "")
            elif p != "/" and not (ROOT / p.lstrip("/")).exists():
                self.path = "/404.html"
            return super().do_GET()
        return self.json(405, {"ok": False})

    def do_GET(self):
        self.route("GET")

    def do_POST(self):
        self.route("POST")

    def do_PATCH(self):
        self.route("PATCH")

    def do_DELETE(self):
        self.route("DELETE")

    def end_headers(self):
        if not self.path.startswith("/api/"):
            self.send_header("Cache-Control", "no-cache")
        super().end_headers()


if __name__ == "__main__":
    print(f"R2Y Global preview on http://127.0.0.1:{PORT}  (admin password: {'from env' if 'ADMIN_PASSWORD' in os.environ else 'admin123'})")
    ThreadingHTTPServer(("127.0.0.1", PORT), Handler).serve_forever()
