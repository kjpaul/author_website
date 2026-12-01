#!/usr/bin/env python3
"""Check the live site after a deploy: python tools/check_live.py

Sends requests that cannot write anything (each one lacks the verification
token, or carries a link that cannot be valid) and reads a few pages. It prints
PASS or FAIL for each check and exits with 1 if any failed.

The first check decides whether the server is the current code. If it is not,
the script stops there, because one later request would be accepted as a real
sign-up by the server code of before 24 November 2026.
"""
import json
import sys
import time
import urllib.error
import urllib.request

SITE = "https://pauldejong.com"
UA = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) pauldejong.com deploy check"
failed = 0


def post(path, body):
    req = urllib.request.Request(
        SITE + path, data=json.dumps(body).encode(), method="POST",
        headers={"Content-Type": "application/json", "User-Agent": UA, "Origin": SITE})
    try:
        with urllib.request.urlopen(req, timeout=30) as r:
            return r.status, json.loads(r.read().decode() or "{}")
    except urllib.error.HTTPError as e:
        try:
            return e.code, json.loads(e.read().decode() or "{}")
        except ValueError:
            return e.code, {}


def get(path):
    req = urllib.request.Request(f"{SITE}{path}?check={int(time.time())}", headers={"User-Agent": UA})
    try:
        with urllib.request.urlopen(req, timeout=30) as r:
            return r.status, r.read().decode("utf-8", "replace")
    except urllib.error.HTTPError as e:
        return e.code, ""


def report(ok, label, detail=""):
    global failed
    if not ok:
        failed += 1
    print(("PASS  " if ok else "FAIL  ") + label + (f"  ({detail})" if detail and not ok else ""))
    return ok


def expect(label, path, body, status, error):
    s, j = post(path, body)
    return report(s == status and j.get("error") == error, label, f"got {s} {j}, wanted {status} {error}")


# 1. Is the server the current code?
if not expect("server code is current (lists handler answers)", "/api/subscribe",
              {"kind": "lists_get", "email": "x@example.com", "t": "x"}, 403, "bad_link"):
    print("\nThe live functions are not the current code. Deploy the functions, then run this again.")
    sys.exit(1)

# 2. Each form's server path refuses a request without the verification token.
expect("sign-up needs the verification check", "/api/subscribe", {"email": "x@example.com", "groups": ["vol1"]}, 400, "captcha_missing")
expect("advance-copy form needs the verification check", "/api/arc", {"kind": "arc", "name": "check", "email": "x@example.com"}, 400, "captcha_missing")
expect("errata form needs the verification check", "/api/submit-errata", {"book": "check", "page": "1", "quote": "q", "description": "d"}, 400, "captcha_missing")
expect("lists link request needs the verification check", "/api/subscribe", {"kind": "lists_request", "email": "x@example.com"}, 400, "captcha_missing")

# 3. The pages are there and carry what their scripts need.
for path, marker, what in (
    ("/", 'name="lists"', "home page has the sign-up tick boxes"),
    ("/", "cf-turnstile", "home page has the verification check"),
    ("/arc", 'id="arc-form"', "advance-copy form is on its page"),
    ("/errata", 'id="errata-form"', "errata form is on its page"),
    ("/lists", "/js/lists.js", "manage email lists page loads its script"),
    ("/preorder", "preorder-page", "pre-order page is there"),
    ("/thanks", 'href="/lists/"', "confirmation page links to manage email lists"),
    ("/js/main.js", "turnstileToken", "sign-up script sends the verification token"),
):
    s, text = get(path)
    report(s == 200 and marker in text, what, f"status {s}, marker {'found' if marker in text else 'missing'}")

print("\n" + ("All checks passed." if not failed else f"{failed} check(s) failed."))
sys.exit(1 if failed else 0)
