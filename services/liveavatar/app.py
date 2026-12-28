"""Anonymous, quota-limited broker for first-party LiveAvatar FULL sessions."""

import ipaddress
import os
import sqlite3
import time
from contextlib import closing
from pathlib import Path
from uuid import UUID

import httpx
from fastapi import FastAPI, HTTPException, Request, Response
from fastapi.middleware.cors import CORSMiddleware

TOKEN_URL = "https://api.liveavatar.com/v1/sessions/token"
SANDBOX_AVATAR = "dd73ea75-1218-4ef3-92ce-606d5f7fbc0a"
HOUR = 3600
DAY = 86400
NO_STORE = {"Cache-Control": "no-store"}


def bounded(name, default, maximum):
    value = int(os.getenv(name, str(default)))
    if not 1 <= value <= maximum:
        raise ValueError(f"{name} is outside its allowed range")
    return value


def config_id(name, default="", required=False):
    value = os.getenv(name, default).strip()
    if value or required:
        return str(UUID(value))
    return ""


def client_bucket(host):
    address = ipaddress.ip_address(host)
    if isinstance(address, ipaddress.IPv6Address):
        if address.ipv4_mapped is not None:
            return str(address.ipv4_mapped)
        return str(ipaddress.ip_network((address, 64), strict=False))
    return str(address)


def reserve(db, bucket, now, hourly, daily):
    # Use one SQLite write transaction across workers. Reserve before calling the
    # provider and do not refund failures: a timeout may have minted a token.
    with closing(sqlite3.connect(db, timeout=3)) as conn, conn:
        conn.execute("BEGIN IMMEDIATE")
        day_start = now - now % DAY
        conn.execute("DELETE FROM reservations WHERE at <= ?", (min(day_start - 1, now - HOUR),))
        total = conn.execute("SELECT count(*) FROM reservations WHERE at >= ?", (day_start,)).fetchone()[0]
        if total >= daily:
            return DAY - now % DAY
        count, oldest = conn.execute(
            "SELECT count(*), min(at) FROM reservations WHERE ip = ? AND at > ?", (bucket, now - HOUR)
        ).fetchone()
        if count >= hourly:
            return max(1, oldest + HOUR - now)
        conn.execute("INSERT INTO reservations (ip, at) VALUES (?, ?)", (bucket, now))
    return 0


def create_app(transport=None, clock=time.time):
    key = os.getenv("LIVEAVATAR_API_KEY", "").strip()
    if not key:
        raise ValueError("A server-side LIVEAVATAR_API_KEY is required")
    sandbox_flag = os.getenv("LIVEAVATAR_SANDBOX", "true").strip().lower()
    if sandbox_flag not in ("true", "false"):
        raise ValueError("LIVEAVATAR_SANDBOX must be true or false")
    sandbox = sandbox_flag == "true"
    avatar = SANDBOX_AVATAR if sandbox else config_id("LIVEAVATAR_AVATAR_ID", required=True)
    context = config_id("LIVEAVATAR_CONTEXT_ID", required=not sandbox)
    voice = config_id("LIVEAVATAR_VOICE_ID")
    duration = bounded("LIVEAVATAR_MAX_SECONDS", 120, 120)
    if sandbox:
        duration = min(duration, 60)
    hourly = bounded("LIVEAVATAR_SESSIONS_PER_IP_HOUR", 3, 10)
    daily = bounded("LIVEAVATAR_DAILY_SESSION_CAP", 24, 100)
    origins = [x.strip() for x in os.getenv("LIVEAVATAR_ALLOWED_ORIGINS", "https://rvalelabs.io").split(",") if x.strip()]
    if not origins or "*" in origins or "null" in origins:
        raise ValueError("Configure specific frontend origins")
    db = Path(os.getenv("LIVEAVATAR_QUOTA_DB", "./data/quota.sqlite3"))
    db.parent.mkdir(mode=0o700, parents=True, exist_ok=True)
    with closing(sqlite3.connect(db, timeout=3)) as conn, conn:
        conn.execute("CREATE TABLE IF NOT EXISTS reservations (ip TEXT NOT NULL, at INTEGER NOT NULL)")
        conn.execute("CREATE INDEX IF NOT EXISTS reservation_at ON reservations (at)")

    avatar_persona = {"language": "en"}
    if context:
        avatar_persona["context_id"] = context
    if voice:
        avatar_persona["voice_id"] = voice
    payload = {
        "mode": "FULL", "is_sandbox": sandbox, "avatar_id": avatar,
        "max_session_duration": duration, "vision": False, "avatar_persona": avatar_persona,
    }
    app = FastAPI(docs_url=None, redoc_url=None, openapi_url=None)
    app.add_middleware(CORSMiddleware, allow_origins=origins, allow_methods=["POST"], allow_credentials=False)

    @app.get("/health")
    def health():
        return {"status": "ok"}

    @app.post("/api/liveavatar/token")
    def mint(request: Request, response: Response):
        # A browser Origin check is not authentication. The limiter and global
        # budget guard against non-browser clients setting Origin themselves.
        if request.headers.get("origin") not in origins:
            raise HTTPException(403, "Origin is not allowed", headers=NO_STORE)
        try:
            bucket = client_bucket(request.client.host if request.client else "")
        except ValueError:
            raise HTTPException(403, "Client address is unavailable", headers=NO_STORE) from None
        try:
            retry = reserve(db, bucket, int(clock()), hourly, daily)
        except sqlite3.Error:
            raise HTTPException(503, "Live avatar is unavailable", headers=NO_STORE) from None
        if retry:
            raise HTTPException(429, "Live avatar session limit reached", headers={**NO_STORE, "Retry-After": str(retry)})
        try:
            with httpx.Client(timeout=8.0, follow_redirects=False, trust_env=False, transport=transport) as client:
                result = client.post(TOKEN_URL, json=payload, headers={"X-API-KEY": key, "Accept": "application/json"})
                result.raise_for_status()
                body = result.json()
                token = body["data"]["session_token"]
                if not isinstance(token, str) or not token.strip():
                    raise ValueError("Invalid session token envelope")
        except (httpx.HTTPError, ValueError, TypeError, KeyError):
            # Never return upstream bodies, headers, or exception text.
            raise HTTPException(502, "Live avatar provider is unavailable", headers=NO_STORE) from None
        response.headers.update(NO_STORE)
        return {"sessionToken": token, "maxDurationSeconds": duration}

    return app
