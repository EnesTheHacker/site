#!/usr/bin/env python3
"""Copy the notebook page into the APK's assets, with Google Fonts replaced by inlined font files.

Usage: make_assets.py <page.html> <fonts dir> <assets dir>
"""
import base64
import pathlib
import re
import shutil
import sys

page, fonts, out = map(pathlib.Path, sys.argv[1:4])
LATIN = ("U+0000-00FF,U+0131,U+0152-0153,U+02BB-02BC,U+02C6,U+02DA,U+02DC,U+0304,U+0308,U+0329,"
         "U+2000-206F,U+20AC,U+2122,U+2191,U+2193,U+2212,U+2215,U+FEFF,U+FFFD")
EXT = ("U+0100-02BA,U+02BD-02C5,U+02C7-02CC,U+02CE-02D7,U+02DD-02FF,U+0304,U+0308,U+0329,U+1D00-1DBF,"
       "U+1E00-1E9F,U+1EF2-1EFF,U+2020,U+20A0-20AB,U+20AD-20C0,U+2113,U+2C60-2C7F,U+A720-A7FF")


def face(family, file, weight, unicode_range):
    data = base64.b64encode((fonts / file).read_bytes()).decode()
    return ('@font-face{font-family:"%s";font-style:normal;font-display:swap;font-weight:%s;'
            'src:url(data:font/woff2;base64,%s) format("woff2");unicode-range:%s}'
            % (family, weight, data, unicode_range))


css = "".join([
    face("DM Serif Display", "dm-serif-display-latin-ext-400-normal.woff2", "400", EXT),
    face("DM Serif Display", "dm-serif-display-latin-400-normal.woff2", "400", LATIN),
    face("Figtree", "figtree-latin-ext-wght-normal.woff2", "300 900", EXT),
    face("Figtree", "figtree-latin-wght-normal.woff2", "300 900", LATIN),
])
html = page.read_text(encoding="utf-8")
html, n = re.subn(r'<link rel="preconnect"[^>]*>\s*<link rel="preconnect"[^>]*>\s*'
                  r'<link href="https://fonts\.googleapis\.com/[^"]*" rel="stylesheet">',
                  lambda m: "<style>" + css + "</style>", html)
if n != 1:
    sys.exit("make_assets: the Google Fonts links were not found in the page")
(out / "fonts").mkdir(parents=True, exist_ok=True)
(out / "index.html").write_text(html, encoding="utf-8")
for lic in fonts.glob("OFL-*.txt"):
    shutil.copy(lic, out / "fonts" / lic.name)
print("assets:", out / "index.html", len(html) // 1024, "KB")
