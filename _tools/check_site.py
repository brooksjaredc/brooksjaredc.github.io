"""Check local HTML links, fragments and assets. Run with python3 _tools/check_site.py."""

from html.parser import HTMLParser
from pathlib import Path
from urllib.parse import unquote, urljoin, urlsplit


class Page(HTMLParser):
    def __init__(self, path):
        super().__init__()
        self.anchors = set()
        self.links = []
        self.feed(path.read_text(encoding="utf-8"))
        self.close()

    def handle_starttag(self, tag, attrs):
        for name, value in attrs:
            if not value:
                continue
            if name == "id" or (tag == "a" and name == "name"):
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
    for name, page in pages.items():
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

    print(f"{len(pages)} pages, {checked} local references, {errors} errors")
    return int(errors > 0)


if __name__ == "__main__":
    raise SystemExit(check(Path(__file__).resolve().parents[1]))
