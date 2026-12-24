"""Run python server.py for the shared Balegh community."""
import json
import os
import re
import secrets
import sqlite3
import shutil
import subprocess
from http.cookies import SimpleCookie
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path

ROOT = Path(__file__).resolve().parent
DB = os.environ.get("BALEGH_DB", ROOT / "community.sqlite")
CATEGORIES = ("Roads", "Lighting", "Cleanliness", "Public spaces")


def initialize(db):
    db.executescript("""
        CREATE TABLE IF NOT EXISTS profiles (
            token TEXT PRIMARY KEY, name TEXT DEFAULT '', avatar INTEGER DEFAULT 0
        );
        CREATE TABLE IF NOT EXISTS entries (
            id INTEGER PRIMARY KEY, owner TEXT, data TEXT
        );
        CREATE TABLE IF NOT EXISTS votes (
            entry INTEGER, voter TEXT, PRIMARY KEY(entry, voter)
        );
        CREATE TABLE IF NOT EXISTS replies (entry INTEGER, body TEXT);
    """)
    # Preserve ownership and votes from the first anonymous version.
    db.execute("""INSERT OR IGNORE INTO profiles(token)
                  SELECT owner FROM entries WHERE owner IS NOT NULL
                  UNION SELECT voter FROM votes""")
    # Localized demo content lives in the client.
    # IDs 2–6 belong to the original Casablanca examples. Keep their
    # interactions separate from the nationwide examples with negative IDs.
    for i in (1, -2, -3, -4, -5, -6, 7, 8):
        kind = "report" if i <= 6 else "topic"
        db.execute("INSERT OR IGNORE INTO entries VALUES (?, NULL, ?)",
                   (i, json.dumps({"kind": kind, "sample": True})))


def snapshot(db, user):
    entries = {}
    rows = db.execute("""
        SELECT id, owner, data, name, avatar FROM entries
        LEFT JOIN profiles ON owner = token
        ORDER BY CASE WHEN id <= 8 THEN -abs(id) ELSE id END DESC
    """)
    for key, owner, data, name, avatar in rows:
        entries[key] = dict(json.loads(data), id=key, mine=owner == user,
                            author=name, avatar=avatar, replies=[], count=0, confirmed=False)
    for key, voter in db.execute("SELECT * FROM votes"):
        entries[key]["count"] += 1
        if voter == user:
            entries[key]["confirmed"] = True
    for key, body in db.execute("SELECT * FROM replies ORDER BY rowid"):
        entries[key]["replies"].append(body)
    return [item for item in entries.values()
            if not 2 <= item["id"] <= 6 or item["count"] or item["replies"]]


def validate(data):
    def field(key, limit):
        value = data[key].strip()
        if len(value) > limit or (not value and key != "area"):
            raise ValueError
        return value

    entry = dict(kind=data["kind"], title=field("title", 100),
                 description=field("description", 1000))
    if entry["kind"] == "report":
        lat, lng = data["point"]
        if not (-85 <= lat <= 85 and -180 <= lng <= 180):
            raise ValueError
        if data["category"] not in CATEGORIES:
            raise ValueError
        entry.update(city=field("city", 65), area=field("area", 90),
                     category=data["category"], point=[lat, lng], status="open",
                     approximate=bool(data.get("approximate")))
    elif entry["kind"] != "topic":
        raise ValueError
    return entry


def change(db, user, data):
    action = data["action"]
    if action == "profile":
        name = data["name"].strip()
        avatar = data["avatar"]
        if not 1 <= len(name) <= 32 or type(avatar) is not int or not 0 <= avatar < 4:
            raise ValueError
        db.execute("UPDATE profiles SET name=?, avatar=? WHERE token=?", (name, avatar, user))
        return
    if action == "create":
        db.execute("INSERT INTO entries(owner,data) VALUES (?,?)",
                   (user, json.dumps(validate(data))))
        return
    key = int(data["id"])
    owner, raw = db.execute("SELECT owner,data FROM entries WHERE id=?", (key,)).fetchone()
    if action == "reply":
        body = data["body"].strip()
        if not body or len(body) > 500:
            raise ValueError
        db.execute("INSERT INTO replies VALUES (?,?)", (key, body))
    elif action == "vote" and owner != user and json.loads(raw)["kind"] == "report":
        if data["confirmed"]:
            db.execute("INSERT OR IGNORE INTO votes VALUES (?,?)", (key, user))
        else:
            db.execute("DELETE FROM votes WHERE entry=? AND voter=?", (key, user))
    else:
        raise ValueError


class Handler(SimpleHTTPRequestHandler):
    def send_head(self):
        if not re.fullmatch(r"/(index.html|style.css|app.js|community.js|strings.js|[\w-]+\.webp)?", self.path.partition("?")[0]):
            self.send_error(404)
            return
        return super().send_head()

    def do_GET(self):
        if self.path in ("/api", "/api/community"):
            self.community()
        else:
            super().do_GET()

    def do_POST(self):
        if self.path not in ("/api", "/api/community") or self.headers.get_content_type() != "application/json":
            return self.send_error(400)
        try:
            length = int(self.headers["Content-Length"])
            if not 0 < length <= 16000:
                raise ValueError
            data = json.loads(self.rfile.read(length))
            if not isinstance(data, dict):
                raise ValueError
            self.community(data)
        except (ValueError, AttributeError, KeyError, TypeError, OverflowError):
            self.send_error(400)

    def community(self, data=None):
        cookie = SimpleCookie(self.headers.get("Cookie", "")).get("balegh")
        user = cookie.value if cookie else ""
        with sqlite3.connect(DB) as db:
            db.execute("BEGIN IMMEDIATE" if data is not None else "BEGIN")
            if not db.execute("SELECT 1 FROM profiles WHERE token=?", (user,)).fetchone():
                # A guest cookie only checks browser support. Allocate the real
                # token in the transaction that records the first contribution.
                if data is None:
                    user = "guest"
                elif user == "guest":
                    user = secrets.token_hex(32)
                    db.execute("INSERT INTO profiles(token) VALUES (?)", (user,))
                else:
                    return self.send_error(401)
            if data is not None:
                change(db, user, data)
            payload = snapshot(db, user)
            if self.path == "/api/community":
                name, avatar = db.execute(
                    "SELECT name, avatar FROM profiles WHERE token=?", (user,)
                ).fetchone() or ("", 0)
                payload = dict(entries=payload, profile=dict(name=name, avatar=avatar))
            result = json.dumps(payload).encode()
        self.send_response(200)
        if user != "guest" or not cookie or cookie.value != user:
            self.send_header("Set-Cookie", f"balegh={user}; HttpOnly; SameSite=Lax; Path=/; Max-Age=31536000")
        self.send_header("Cache-Control", "no-store")
        self.send_header("Content-Type", "application/json")
        self.send_header("Content-Length", str(len(result)))
        self.end_headers()
        self.wfile.write(result)


def ensure_ui():
    bundle = ROOT / "community.js"
    sources = [ROOT / "package.json", ROOT / "package-lock.json", *ROOT.glob("ui/*.jsx")]
    if bundle.exists() and all(source.stat().st_mtime <= bundle.stat().st_mtime for source in sources):
        return
    npm = shutil.which("npm")
    if not npm:
        raise SystemExit("Install Node.js with npm to build the Balegh UI, then run python server.py again.")
    subprocess.run([npm, "ci"], check=True)
    subprocess.run([npm, "run", "build"], check=True)


if __name__ == "__main__":
    os.chdir(ROOT)
    ensure_ui()
    with sqlite3.connect(DB) as connection:
        initialize(connection)
    ThreadingHTTPServer(("127.0.0.1", int(os.getenv("PORT", 5187))), Handler).serve_forever()
