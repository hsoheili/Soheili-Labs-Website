#!/usr/bin/env python3
"""Fail if .htaccess loses its HSTS header or its HTTP->HTTPS redirect, or if
the HSTS policy grows includeSubDomains or preload.

The subdomains (ai., rpg., recruithelper.) are served from another server and
set their own policy; includeSubDomains here would force HTTPS on all of them
for a year, and preload would bake that into browsers in a way that takes
months to undo. Run by the deploy workflow before anything is uploaded.

usage: python3 .github/scripts/check-htaccess.py [path/to/.htaccess]
"""
import re
import sys

EXPECTED = "max-age=31536000"


def active_lines(text):
    for n, raw in enumerate(text.splitlines(), 1):
        line = raw.strip()
        if line and not line.startswith("#"):
            yield n, line


def check(text):
    problems = []
    lines = list(active_lines(text))

    for n, line in lines:
        for word in ("includesubdomains", "preload"):
            if word in line.lower():
                problems.append(f"line {n}: {word} is not allowed: {line}")

    hsts = [(n, l) for n, l in lines
            if re.match(r"(?i)header\s+.*\bstrict-transport-security\b", l)]
    if not hsts:
        problems.append("no active Header line sets Strict-Transport-Security")
    for n, line in hsts:
        m = re.match(r'(?i)header\s+always\s+set\s+strict-transport-security\s+"([^"]*)"\s*$', line)
        if not m:
            problems.append(f'line {n}: expected: Header always set Strict-Transport-Security "{EXPECTED}"; got: {line}')
        elif m.group(1).strip() != EXPECTED:
            problems.append(f'line {n}: HSTS value is "{m.group(1)}", expected "{EXPECTED}"')
    if len(hsts) > 1:
        problems.append(f"{len(hsts)} Strict-Transport-Security lines; expected one")

    redirect = any(re.match(r"(?i)rewriterule\s+\S+\s+https://%\{HTTP_HOST\}", l) for _, l in lines)
    https_cond = any(re.match(r"(?i)rewritecond\s+%\{HTTPS\}\s+!=?on\b", l) for _, l in lines)
    if not (redirect and https_cond):
        problems.append("no HTTP->HTTPS redirect (RewriteCond %{HTTPS} !=on + RewriteRule to https://%{HTTP_HOST})")

    return problems


def main(path):
    with open(path, encoding="utf-8") as f:
        problems = check(f.read())
    for p in problems:
        print(f"{path}: {p}")
    print(f"{path}: {'FAIL' if problems else 'OK'}")
    return 1 if problems else 0


if __name__ == "__main__":
    sys.exit(main(sys.argv[1] if len(sys.argv) > 1 else ".htaccess"))
