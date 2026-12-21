#!/usr/bin/env bash
set -euo pipefail

ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
USERSCRIPT="$ROOT_DIR/userscript/open-video-controller.user.js"
EXT_DIR="$ROOT_DIR/extension"
DIST_DIR="$ROOT_DIR/dist"

echo "[1/5] Syncing userscript -> extension/content.js (single source of truth)..."
cp "$USERSCRIPT" "$EXT_DIR/content.js"

echo "[2/5] Checking JS syntax with node --check..."
for f in "$USERSCRIPT" "$EXT_DIR"/*.js; do
  node --check "$f"
done

echo "[3/5] Running static AMO/security audit & manifest checks..."
python3 - "$USERSCRIPT" "$EXT_DIR" <<'EOF'
import hashlib, json, os, re, sys

us_path, ext_dir = sys.argv[1], sys.argv[2]
us_bytes = open(us_path, "rb").read()
cs_bytes = open(os.path.join(ext_dir, "content.js"), "rb").read()
assert us_bytes == cs_bytes, "Parity error: userscript != extension/content.js"

us_text = us_bytes.decode("utf-8")
m_ver = re.search(r"//\s*@version\s+([0-9.]+)", us_text)
assert m_ver, "Missing @version header in userscript"
ver = m_ver.group(1)

manifest = json.load(open(os.path.join(ext_dir, "manifest.json"), encoding="utf-8"))
assert manifest["version"] == ver, f"Version mismatch: manifest={manifest['version']} vs userscript={ver}"
assert manifest.get("permissions") == ["storage"], f"Unexpected permissions: {manifest.get('permissions')}"
gecko_id = manifest.get("browser_specific_settings", {}).get("gecko", {}).get("id")
assert gecko_id == "{199632b5-8dd2-4205-899d-0b1f5ad03239}", f"Unexpected Gecko ID: {gecko_id}"

forbidden = re.compile(r"innerHTML|outerHTML|\beval\(|new Function|console\.|window\.VSC|eyeOff|👁")
for fn in sorted(os.listdir(ext_dir)):
    if not fn.endswith((".js", ".html")):
        continue
    hits = forbidden.findall(open(os.path.join(ext_dir, fn), encoding="utf-8").read())
    assert not hits, f"Forbidden token(s) in {fn}: {hits}"

print(f"Audit OK: v{ver} | SHA-256={hashlib.sha256(us_bytes).hexdigest()[:16]} | permissions=['storage'] | clean")
EOF

VERSION="$(grep -m1 -oE '@version[[:space:]]+[0-9.]+' "$USERSCRIPT" | awk '{print $2}')"
mkdir -p "$DIST_DIR"
OUT_ZIP="$DIST_DIR/open-video-controller-${VERSION}.zip"
rm -f "$OUT_ZIP"

echo "[4/5] Packaging $OUT_ZIP..."
python3 - "$EXT_DIR" "$OUT_ZIP" <<'EOF'
import os, sys, zipfile
ext_dir, out_zip = sys.argv[1], sys.argv[2]
with zipfile.ZipFile(out_zip, "w", zipfile.ZIP_DEFLATED) as z:
    for fn in sorted(os.listdir(ext_dir)):
        fp = os.path.join(ext_dir, fn)
        if os.path.isfile(fp):
            z.write(fp, fn)
EOF

echo "[5/5] Verifying 3-way SHA-256 parity (userscript === content.js === zip/content.js)..."
python3 - "$USERSCRIPT" "$EXT_DIR/content.js" "$OUT_ZIP" <<'EOF'
import hashlib, sys, zipfile
sha = lambda b: hashlib.sha256(b).hexdigest()
a = sha(open(sys.argv[1], "rb").read())
b = sha(open(sys.argv[2], "rb").read())
c = sha(zipfile.ZipFile(sys.argv[3]).read("content.js"))
assert a == b == c, f"3-way SHA mismatch: {a} vs {b} vs {c}"
print(f"Build complete: {sys.argv[3]} (3-way SHA-256 match: {a[:16]})")
EOF
