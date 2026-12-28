import json
import os
import tempfile
import unittest
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path
from unittest.mock import patch

import httpx
from fastapi.testclient import TestClient

from app import DAY, HOUR, SANDBOX_AVATAR, TOKEN_URL, create_app, reserve

ORIGIN = "https://rvalelabs.io"
PATH = "/api/liveavatar/token"


class BrokerTests(unittest.TestCase):
    def setUp(self):
        temp = tempfile.TemporaryDirectory()
        self.addCleanup(temp.cleanup)
        self.db = Path(temp.name) / "quota.sqlite3"
        env = patch.dict(os.environ, {
            "LIVEAVATAR_API_KEY": "test-only-placeholder", "LIVEAVATAR_QUOTA_DB": str(self.db),
            "LIVEAVATAR_SESSIONS_PER_IP_HOUR": "2", "LIVEAVATAR_DAILY_SESSION_CAP": "3",
        }, clear=True)
        env.start()
        self.addCleanup(env.stop)
        self.requests = []
        self.now = DAY * 10 + 100
        self.upstream = httpx.Response(200, json={"code": 100, "data": {"session_id": "example", "session_token": "mock-token"}})

    def client(self, ip="192.0.2.1"):
        def upstream(request):
            self.requests.append(request)
            return self.upstream
        app = create_app(httpx.MockTransport(upstream), lambda: self.now)
        client = TestClient(app, client=(ip, 12345), headers={"Origin": ORIGIN})
        self.addCleanup(client.close)
        return client

    def test_sandbox_contract_no_store_and_no_account_required(self):
        got = self.client().post(PATH)
        self.assertEqual(got.status_code, 200)
        self.assertEqual(got.json(), {"sessionToken": "mock-token", "maxDurationSeconds": 60})
        self.assertEqual(got.headers["cache-control"], "no-store")
        self.assertEqual(got.headers["access-control-allow-origin"], ORIGIN)
        req = self.requests[0]
        self.assertEqual((req.method, str(req.url)), ("POST", TOKEN_URL))
        self.assertEqual(req.headers["x-api-key"], "test-only-placeholder")
        payload = json.loads(req.content)
        self.assertEqual(payload, {"mode": "FULL", "is_sandbox": True, "avatar_id": SANDBOX_AVATAR,
                                   "vision": False, "max_session_duration": 60, "avatar_persona": {"language": "en"}})

    def test_non_sandbox_requires_context_and_caps_duration(self):
        os.environ.update({"LIVEAVATAR_SANDBOX": "false", "LIVEAVATAR_AVATAR_ID": SANDBOX_AVATAR})
        with self.assertRaises(ValueError):
            self.client()
        os.environ["LIVEAVATAR_CONTEXT_ID"] = "11111111-2222-4333-8444-555555555555"
        self.assertEqual(self.client().post(PATH).json()["maxDurationSeconds"], 120)
        payload = json.loads(self.requests[0].content)
        self.assertFalse(payload["is_sandbox"])
        self.assertEqual(payload["avatar_persona"]["context_id"], os.environ["LIVEAVATAR_CONTEXT_ID"])
        os.environ["LIVEAVATAR_MAX_SECONDS"] = "121"
        with self.assertRaises(ValueError):
            self.client()

    def test_disallowed_origins_never_call_provider(self):
        client = self.client()
        self.assertEqual(client.post(PATH, headers={"Origin": "https://other.example"}).status_code, 403)
        del client.headers["origin"]
        self.assertEqual(client.post(PATH).status_code, 403)
        self.assertEqual(self.requests, [])

    def test_persisted_per_ip_and_daily_caps_ignore_forged_headers(self):
        first = self.client("2001:db8::1")
        second = self.client("2001:db8::2222")  # same /64, new app instance
        third = self.client("192.0.2.5")
        self.assertEqual(first.post(PATH).status_code, 200)
        self.assertEqual(second.post(PATH).status_code, 200)
        denied = second.post(PATH, headers={"X-Forwarded-For": "192.0.2.99"})
        self.assertEqual(denied.status_code, 429)
        self.assertEqual(int(denied.headers["retry-after"]), HOUR)
        self.assertEqual(third.post(PATH).status_code, 200)
        self.assertEqual(self.client("192.0.2.6").post(PATH).status_code, 429)
        self.assertEqual(len(self.requests), 3)
        self.now += DAY
        self.assertEqual(first.post(PATH).status_code, 200)

    def test_upstream_error_is_generic_and_costs_a_reservation(self):
        self.upstream = httpx.Response(503, text="internal provider body")
        client = self.client()
        got = client.post(PATH)
        self.assertEqual(got.status_code, 502)
        self.assertNotIn("internal provider body", got.text)
        self.assertEqual(client.post(PATH).status_code, 502)
        self.assertEqual(client.post(PATH).status_code, 429)

    def test_atomic_daily_limit_under_concurrency(self):
        self.client()
        with ThreadPoolExecutor(max_workers=8) as workers:
            got = list(workers.map(lambda i: reserve(self.db, f"test-client-{i}", self.now, 2, 3), range(16)))
        self.assertEqual(got.count(0), 3)


if __name__ == "__main__":
    unittest.main()
