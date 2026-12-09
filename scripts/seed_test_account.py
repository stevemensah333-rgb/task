"""Create (or reuse) a demo account and fill it with sample lists for judges.

Usage (reads VITE_SUPABASE_URL / VITE_SUPABASE_ANON_KEY from .env):
    set -a; . ./.env; set +a; python3 scripts/seed_test_account.py you@example.com

The password is asked for interactively and never printed or stored.
Re-running adds the sample lists again, so run it once.
"""
import getpass
import json
import os
import sys
import urllib.error
import urllib.request
from datetime import date, timedelta

URL = os.environ["VITE_SUPABASE_URL"]
KEY = os.environ["VITE_SUPABASE_ANON_KEY"]


def req(method, path, token=None, body=None):
    headers = {"apikey": KEY, "Content-Type": "application/json", "Prefer": "return=representation"}
    if token:
        headers["Authorization"] = "Bearer " + token
    data = json.dumps(body).encode() if body is not None else None
    r = urllib.request.Request(URL + path, method=method, headers=headers, data=data)
    try:
        with urllib.request.urlopen(r) as resp:
            text = resp.read().decode()
            return resp.status, json.loads(text) if text else None
    except urllib.error.HTTPError as e:
        text = e.read().decode()
        try:
            return e.code, json.loads(text)
        except ValueError:
            return e.code, text


def main():
    if len(sys.argv) != 2:
        sys.exit(__doc__)
    email = sys.argv[1].strip()
    password = getpass.getpass(f"Password for {email}: ")

    status, data = req("POST", "/auth/v1/token?grant_type=password", body={"email": email, "password": password})
    if status != 200:
        status, data = req("POST", "/auth/v1/signup", body={"email": email, "password": password})
        if status != 200 or not data.get("access_token"):
            sys.exit(f"Could not log in or sign up (HTTP {status}): {data.get('msg') or data.get('error_description') or data}")
        print("Created account.")
    else:
        print("Logged in to existing account.")
    token = data["access_token"]

    today = date.today()
    lists = {
        "Weekend groceries": [
            ("Milk", True, None),
            ("Eggs", True, None),
            ("Wholegrain bread", False, None),
            ("Tomatoes", False, today.isoformat()),
            ("Coffee beans", False, None),
        ],
        "Hackathon prep": [
            ("Book meeting room", True, (today - timedelta(days=3)).isoformat()),
            ("Write project README", False, (today - timedelta(days=1)).isoformat()),
            ("Record 3-minute demo video", False, (today + timedelta(days=2)).isoformat()),
            ("Share repo with judges", False, (today + timedelta(days=3)).isoformat()),
        ],
    }
    for name, items in lists.items():
        status, rows = req("POST", "/rest/v1/lists", token, {"name": name})
        if status != 201:
            sys.exit(f"Could not create list {name!r} (HTTP {status}): {rows}")
        list_id = rows[0]["id"]
        for text, done, due in items:
            status, out = req("POST", "/rest/v1/items", token, {"list_id": list_id, "text": text, "done": done, "due_date": due})
            if status != 201:
                sys.exit(f"Could not add {text!r} (HTTP {status}): {out}")
        open_count = sum(1 for _, d, _ in items if not d)
        print(f"  {name}: {len(items)} items ({open_count} open, {len(items) - open_count} done)")
    print("Done. Log in on the live site to check.")


if __name__ == "__main__":
    main()
