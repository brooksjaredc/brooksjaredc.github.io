"""Check local HTML links, fragments and assets. Run with python3 _tools/check_site.py."""

from html.parser import HTMLParser
from pathlib import Path
from urllib.parse import unquote, urljoin, urlsplit
from xml.etree import ElementTree


ORIGIN = "https://brooksjaredc.github.io"


class Page(HTMLParser):
    def __init__(self, path):
        super().__init__()
        self.anchors = set()
        self.duplicates = set()
        self.canonicals = []
        self.links = []
        self.papers = {}
        self.feed(path.read_text(encoding="utf-8"))
        self.close()

    def handle_starttag(self, tag, attrs):
        attributes = dict(attrs)
        if tag == "details" and "data-paper" in attributes:
            self.papers[attributes["data-paper"]] = int(attributes["data-pages"])
        if tag == "link" and attributes.get("rel") == "canonical":
            self.canonicals.append(attributes.get("href"))
        for name, value in attrs:
            if not value:
                continue
            if name == "id" or (tag == "a" and name == "name"):
                if value in self.anchors:
                    self.duplicates.add(value)
                self.anchors.add(value)
            if name in ("href", "src", "poster"):
                self.links.append((self.getpos()[0], value))


def check(root):
    # Use exact relative paths so a case-insensitive Mac catches errors on Pages.
    files = {
        path.relative_to(root).as_posix()
        for path in root.rglob("*")
        if path.is_file()
        and not any(part.startswith((".", "_")) or part == "node_modules"
                    for part in path.relative_to(root).parts)
    }
    pages = {name: Page(root / name) for name in sorted(files) if name.endswith(".html")}
    if "index.html" not in pages:
        print("Missing root index.html")
        return 1

    errors = checked = 0
    expected_urls = set()
    for name, page in pages.items():
        for duplicate in sorted(page.duplicates):
            print(f"{name}: duplicate anchor {duplicate}")
            errors += 1
        if name.endswith("index.html"):
            canonical = ORIGIN + "/" + name[:-len("index.html")]
            expected_urls.add(canonical)
            if page.canonicals != [canonical]:
                print(f"{name}: expected one canonical URL matching {canonical}")
                errors += 1
        # The gallery and full-screen reader construct these URLs on demand.
        for paper, count in page.papers.items():
            assets = [f"figures/{paper}-thumb.png"]
            for n in range(1, count + 1):
                assets.extend([f"papers/{paper}/page{n}.jpg", f"papers/{paper}/read{n}.webp"])
            page.links.extend(("reader", asset) for asset in assets)
        for line, link in page.links:
            url = urlsplit(urljoin("/" + name, link))
            if url.scheme or url.netloc:
                continue
            checked += 1
            target = unquote(url.path).lstrip("/")
            index = target.rstrip("/") + "/index.html" if target else "index.html"
            if target not in files and index in files:
                target = index
            if target not in files:
                reason = "missing file"
            elif target in pages and url.fragment and unquote(url.fragment) not in pages[target].anchors:
                reason = "missing anchor"
            else:
                continue
            errors += 1
            print(f"{name}:{line}: {reason}: {link}")

    sitemap = ElementTree.parse(root / "sitemap.xml")
    locations = [entry.text for entry in sitemap.findall(".//{*}loc")]
    if set(locations) != expected_urls or len(locations) != len(expected_urls):
        print("Sitemap must list each canonical page exactly once")
        errors += 1
    print(f"{len(pages)} pages, {checked} local references, {errors} errors")
    return int(errors > 0)


if __name__ == "__main__":
    raise SystemExit(check(Path(__file__).resolve().parents[1]))
