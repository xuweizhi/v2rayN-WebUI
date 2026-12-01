"""Local v2rayN egress switch. systemd supplies one Unix listening socket."""
import http.client
import json
import logging
import os
from pathlib import Path
import pwd
import re
import socket
import socketserver
import subprocess
from http.server import BaseHTTPRequestHandler

ENDPOINT = "/api/host/v2raya-bypass"
TABLE = "v2rayn_egress"
OWNER = "Managed by v2rayN-WebUI"
PREFERENCE = Path("/var/lib/v2rayn-egress/enabled")


class Conflict(Exception):
    """The reserved table exists but its contents are not ours."""


def nft(*args, batch=None):
    return subprocess.run(["/usr/sbin/nft", *args], input=batch, text=True,
                          capture_output=True, check=True, timeout=5).stdout


def live_handle():
    """Only recognize our exact rule. Never replace a pre-existing foreign table."""
    tables = json.loads(nft("-j", "list", "tables", "inet"))["nftables"]
    if not any(item.get("table", {}).get("name") == TABLE for item in tables):
        return None
    objects = json.loads(nft("-jsn", "list", "table", "inet", TABLE))["nftables"]
    entries = [item for item in objects if "metainfo" not in item]
    if len(entries) != 3:
        raise Conflict()
    table, chain, rule = (item.get(key, {}) for item, key in zip(entries, ("table", "chain", "rule")))
    uid = pwd.getpwnam("v2rayn").pw_uid
    mark = {"meta": {"key": "mark"}}
    expressions = [
        {"match": {"op": "==", "left": {"meta": {"key": "skuid"}}, "right": uid}},
        {"counter": None},
        {"mangle": {"key": mark, "value": {"|": [mark, 128]}}},
    ]
    if (table.get("comment") != OWNER or chain.get("name") != "output"
            or chain.get("type") != "route" or chain.get("hook") != "output"
            or chain.get("prio") != -150 or chain.get("policy") != "accept"
            or rule.get("chain") != "output" or rule.get("expr") != expressions):
        raise Conflict()
    return int(table["handle"])


def apply(enabled):
    handle = live_handle()
    if enabled and handle is None:
        uid = pwd.getpwnam("v2rayn").pw_uid
        nft("-f", "-", batch=(
            f'create table inet {TABLE} {{ comment "{OWNER}"; }}\n'
            f'add chain inet {TABLE} output {{ type route hook output priority mangle; policy accept; }}\n'
            f'add rule inet {TABLE} output meta skuid {uid} counter meta mark set meta mark | 0x80\n'
        ))
    elif not enabled and handle is not None:
        nft("delete", "table", "inet", "handle", str(handle))
    if (live_handle() is not None) != enabled:
        raise RuntimeError("Rule verification failed")


def set_enabled(enabled):
    previous = PREFERENCE.exists()
    apply(enabled)
    try:
        if enabled:
            PREFERENCE.touch(mode=0o600, exist_ok=True)
        else:
            PREFERENCE.unlink(missing_ok=True)
    except OSError:
        apply(previous)
        raise


def auth_status(header):
    if not re.fullmatch(r"Bearer [A-Za-z0-9._~+/=-]{1,512}", header, re.I):
        return 401
    conn = http.client.HTTPConnection("127.0.0.1", 5080, timeout=4)
    try:
        conn.request("GET", "/api/operations", headers={"Authorization": header})
        response = conn.getresponse()
        if response.status in (401, 403):
            return response.status
        if response.status == 200 and json.loads(response.read(16384)).get("success") is True:
            return 200
        return 503
    finally:
        conn.close()


class Handler(BaseHTTPRequestHandler):
    def log_message(self, *args):
        pass  # Request lines and headers may contain credentials.

    def reply(self, status, **fields):
        data = json.dumps({"success": status == 200, **fields}).encode()
        self.send_response(status)
        self.send_header("Content-Type", "application/json")
        self.send_header("Cache-Control", "no-store")
        self.send_header("Content-Length", str(len(data)))
        self.end_headers()
        self.wfile.write(data)

    def handle_switch(self):
        if self.path != ENDPOINT:
            return self.reply(404)
        try:
            origin = self.headers.get("Origin")
            if origin and origin not in ("http://" + self.headers.get("Host", ""), "https://" + self.headers.get("Host", "")):
                return self.reply(403)
            status = auth_status(self.headers.get("Authorization", ""))
            if status != 200:
                return self.reply(status)
            if self.command == "PUT":
                length = self.headers.get("Content-Length", "")
                if (self.headers.get_content_type() != "application/json" or not length.isdecimal()
                        or len(length) > 3 or not 0 < int(length) <= 256):
                    return self.reply(400)
                try:
                    body = json.loads(self.rfile.read(int(length)))
                except (ValueError, UnicodeError):
                    return self.reply(400)
                if not isinstance(body, dict) or set(body) != {"enabled"} or type(body["enabled"]) is not bool:
                    return self.reply(400)
                set_enabled(body["enabled"])
            return self.reply(200, data={"enabled": live_handle() is not None})
        except Conflict:
            return self.reply(409, messageKey="settings.bypassConflict")
        except (OSError, ValueError, RuntimeError, subprocess.SubprocessError, http.client.HTTPException, KeyError):
            logging.exception("Egress operation failed")
            return self.reply(503, messageKey="settings.bypassUnavailable")

    do_GET = do_PUT = handle_switch


class Server(socketserver.UnixStreamServer):
    def get_request(self):
        conn, addr = super().get_request()
        conn.settimeout(6)
        return conn, addr


if __name__ == "__main__":
    if os.environ.get("LISTEN_PID") != str(os.getpid()) or os.environ.get("LISTEN_FDS") != "1":
        raise SystemExit("Requires the v2rayn-egress systemd socket")
    try:
        apply(PREFERENCE.exists())
    except Conflict:
        logging.warning("Reserved table has external rules; leaving it untouched")
    with Server("", Handler, bind_and_activate=False) as server:
        server.socket.close()
        server.socket = socket.socket(fileno=3)
        # Sequential request handling serializes rule and preference updates.
        server.serve_forever()
