"""Local v2rayN egress switch (iptables/ip6tables backend). systemd supplies one Unix listening socket."""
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
CHAIN = "V2RAYN_EGRESS"
OWNER = "Managed by v2rayN-WebUI"
PREFERENCE = Path("/var/lib/v2rayn-egress/enabled")
TOOLS = ("/usr/sbin/iptables", "/usr/sbin/ip6tables")


class Conflict(Exception):
    """The reserved chain exists but its contents are not ours."""


def ipt(tool, *args, check=True):
    return subprocess.run(
        [tool, "-w", "5", "-t", "mangle", *args],
        text=True,
        capture_output=True,
        check=check,
        timeout=8,
    )


def chain_state(tool, uid):
    res = ipt(tool, "-S", CHAIN, check=False)
    if res.returncode != 0:
        if "No chain/target/match" in res.stderr or "does a matching rule exist" in res.stderr:
            out = ipt(tool, "-S", "OUTPUT").stdout.splitlines()
            if any(line.endswith(f"-j {CHAIN}") for line in out):
                raise Conflict()
            return False
        raise subprocess.CalledProcessError(res.returncode, res.args, res.stdout, res.stderr)

    lines = [line.strip() for line in res.stdout.splitlines() if line.strip()]
    expected = [
        f"-N {CHAIN}",
        f'-A {CHAIN} -m owner --uid-owner {uid} -m comment --comment "{OWNER}" -j MARK --set-xmark 0x80/0x80',
    ]
    if lines != expected:
        raise Conflict()

    out = [line.strip() for line in ipt(tool, "-S", "OUTPUT").stdout.splitlines() if line.strip()]
    jumps = [line for line in out if line == f"-A OUTPUT -j {CHAIN}"]
    if len(jumps) != 1:
        raise Conflict()
    return True


def is_live():
    uid = pwd.getpwnam("v2rayn").pw_uid
    states = [chain_state(tool, uid) for tool in TOOLS]
    if all(states):
        return True
    if not any(states):
        return False
    raise Conflict()


def enable_tool(tool, uid):
    ipt(tool, "-N", CHAIN)
    ipt(tool, "-A", CHAIN, "-m", "owner", "--uid-owner", str(uid),
        "-m", "comment", "--comment", OWNER, "-j", "MARK", "--or-mark", "0x80")
    ipt(tool, "-I", "OUTPUT", "1", "-j", CHAIN)


def disable_tool(tool):
    ipt(tool, "-D", "OUTPUT", "-j", CHAIN, check=False)
    ipt(tool, "-F", CHAIN, check=False)
    ipt(tool, "-X", CHAIN, check=False)


def apply(enabled):
    live = is_live()
    uid = pwd.getpwnam("v2rayn").pw_uid
    if enabled and not live:
        applied = []
        try:
            for tool in TOOLS:
                enable_tool(tool, uid)
                applied.append(tool)
        except Exception:
            for tool in applied:
                disable_tool(tool)
            raise
    elif not enabled and live:
        for tool in TOOLS:
            disable_tool(tool)
    if is_live() != enabled:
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
            return self.reply(200, data={"enabled": is_live()})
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
        logging.warning("Reserved chain has external rules; leaving it untouched")
    with Server("", Handler, bind_and_activate=False) as server:
        server.socket.close()
        server.socket = socket.socket(fileno=3)
        # Sequential request handling serializes rule and preference updates.
        server.serve_forever()
