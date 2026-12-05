"""Copy the latest posts from The Overthinker's Manual (Substack RSS) into index.html.

Runs twice a day on GitHub Actions (.github/workflows/writing.yml), so visitors never
connect to Substack: the posts are plain HTML in the page. Only the part between
<!-- WRITING:START --> and <!-- WRITING:END --> is rewritten.

Usage: python scripts/update-writing.py [path/to/index.html]
"""
import html
import re
import sys
import time
import urllib.error
import urllib.request
import xml.etree.ElementTree as ET
from email.utils import parsedate_to_datetime

FEED = "https://theoverthinkersmanual.substack.com/feed"
COUNT = 3
SKIP = ("invite your friends",)  # housekeeping posts that are not writing
START, END = "<!-- WRITING:START -->", "<!-- WRITING:END -->"


UA = "Mozilla/5.0 (compatible; portfolio-newsletter-sync; +https://gulsahkreutzfeldt.com)"
HEADERS = {
    "User-Agent": UA,
    "Accept": "application/rss+xml, application/xml;q=0.9, */*;q=0.8",
    "Accept-Language": "en;q=0.9, de;q=0.8",
}
# Substack sometimes answers 403 or 429 to GitHub's runners for a while, so wait
# and try again before giving up. Waits in seconds between the attempts.
WAITS = (15, 60, 180)
RETRY_CODES = {403, 408, 425, 429, 500, 502, 503, 504}


def fetch(url, waits=WAITS, sleep=time.sleep):
    last = None
    for attempt in range(len(waits) + 1):
        if attempt:
            wait = waits[attempt - 1]
            print("attempt %d failed (%r), trying again in %ds" % (attempt, last, wait))
            sleep(wait)
        req = urllib.request.Request(url, headers=HEADERS)
        try:
            with urllib.request.urlopen(req, timeout=30) as r:
                return r.read()
        except urllib.error.HTTPError as e:
            last = e
            if e.code not in RETRY_CODES:
                break
        except (urllib.error.URLError, TimeoutError, ConnectionError) as e:
            last = e
    # shown as a GitHub annotation, readable without signing in
    print("::error::could not read the feed after %d attempts: %r" % (attempt + 1, last))
    sys.exit(1)


def clean(text):
    return " ".join(html.unescape(text or "").split())


def items(xml_bytes):
    root = ET.fromstring(xml_bytes)
    out = []
    for it in root.iter("item"):
        title = clean(it.findtext("title"))
        if not title or title.lower().startswith(SKIP):
            continue
        link = (it.findtext("link") or "").strip()
        if not link.startswith("https://"):
            continue
        sub = clean(it.findtext("description"))
        when = parsedate_to_datetime(it.findtext("pubDate"))
        out.append((when, title, sub, link))
    out.sort(key=lambda x: x[0], reverse=True)
    return out[:COUNT]


def render(posts):
    rows = []
    for when, title, sub, link in posts:
        date = f"{when.day} {when.strftime('%b %Y')}"
        rows.append(
            '        <li><a class="post" href="%s" rel="noopener">'
            '<time datetime="%s">%s</time>'
            '<span class="post-title">%s</span>'
            '<span class="post-sub">%s</span></a></li>'
            % (html.escape(link), when.strftime("%Y-%m-%d"), date, html.escape(title), html.escape(sub))
        )
    return START + "\n" + "\n".join(rows) + "\n        " + END


def main():
    path = sys.argv[1] if len(sys.argv) > 1 else "index.html"
    page = open(path, encoding="utf-8").read()
    if START not in page or END not in page:
        sys.exit("markers not found in " + path)
    posts = items(fetch(FEED))
    if not posts:
        sys.exit("feed returned no posts, leaving the page unchanged")
    new = re.sub(re.escape(START) + r".*?" + re.escape(END), lambda m: render(posts), page, count=1, flags=re.S)
    if new != page:
        open(path, "w", encoding="utf-8", newline="\n").write(new)
        print("updated", path)
    else:
        print("no change")


if __name__ == "__main__":
    main()
