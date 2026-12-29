
from pathlib import Path
import re
from urllib.parse import urlsplit


# مكان ملفات HTML بعد نقلها إلى templates
TEMPLATES_DIR = Path("templates")

# مجلدات الملفات الثابتة
STATIC_DIRS = {
    "css",
    "js",
    "fonts",
    "images",
    "pieces",
    "sounds",
}

# أسماء الصفحات ودوال Flask المقابلة لها
# عدّلها حسب أسماء الـ routes الموجودة عندك
PAGE_ROUTES = {
    "index.html": "board_game",
    "opening-explorer.html": "opening_explorer",
    "eval-graph.html": "eval_graph",
    "game-accuracy.html": "game_accuracy",
    "cloud-engine.html": "cloud_engine",
    "setting.html": "setting",
}


ATTRIBUTE_PATTERN = re.compile(
    r'(?P<prefix>\b(?:src|href|poster)\s*=\s*)'
    r'(?P<quote>["\'])'
    r'(?P<url>.*?)'
    r'(?P=quote)',
    re.IGNORECASE
)


def convert_url(url):
    url = url.strip()

    # تجاهل الروابط الخارجية والخاصة
    if (
        not url
        or url.startswith((
            "http://", "https://", "//",
            "#", "data:", "mailto:",
            "tel:", "javascript:", "{{"
        ))
    ):
        return None

    parsed = urlsplit(url)
    path = parsed.path.lstrip("/")

    # إزالة static/ القديمة إن وجدت
    if path.startswith("static/"):
        path = path[len("static/"):]

    parts = Path(path).parts

    if not parts:
        return None

    # روابط الصفحات الداخلية
    if path in PAGE_ROUTES:
        endpoint = PAGE_ROUTES[path]
        return f"{{{{ url_for('{endpoint}') }}}}"

    # تحويل الملفات الثابتة فقط
    if parts[0] not in STATIC_DIRS:
        return None

    # الحفاظ على query string و fragment
    result = (
        "{{ url_for('static', filename='"
        + path.replace("\\", "/")
        + "') }}"
    )

    if parsed.query:
        result += "?" + parsed.query

    if parsed.fragment:
        result += "#" + parsed.fragment

    return result


def process_file(file_path):
    content = file_path.read_text(encoding="utf-8")

    def replace(match):
        old_url = match.group("url")
        new_url = convert_url(old_url)

        if new_url is None:
            return match.group(0)

        print(f"[+] {file_path.name}: {old_url} -> {new_url}")

        return (
            match.group("prefix")
            + match.group("quote")
            + new_url
            + match.group("quote")
        )

    updated = ATTRIBUTE_PATTERN.sub(replace, content)

    if updated != content:
        backup = file_path.with_suffix(
            file_path.suffix + ".bak"
        )

        if not backup.exists():
            backup.write_text(content, encoding="utf-8")

        file_path.write_text(updated, encoding="utf-8")

        return True

    return False


def main():
    if not TEMPLATES_DIR.exists():
        print("Templates directory not found!")
        return

    files = list(TEMPLATES_DIR.rglob("*.html"))
    changed = 0

    for file_path in files:
        if process_file(file_path):
            changed += 1

    print("\n--------------------------")
    print(f"HTML files scanned: {len(files)}")
    print(f"HTML files modified: {changed}")
    print("--------------------------")


if __name__ == "__main__":
    main()
