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
import hashlib, json, re, sys
from pathlib import Path

us_path, ext_dir = Path(sys.argv[1]), Path(sys.argv[2])
us_bytes = us_path.read_bytes()
cs_bytes = (ext_dir / "content.js").read_bytes()
assert us_bytes == cs_bytes, "Parity error: userscript != extension/content.js"

us_text = us_bytes.decode("utf-8")
m_ver = re.search(r"//\s*@version\s+([0-9.]+)", us_text)
assert m_ver, "Missing @version header in userscript"
ver = m_ver.group(1)

manifest = json.loads((ext_dir / "manifest.json").read_text(encoding="utf-8"))
assert manifest.get("manifest_version") == 3, f"Expected MV3, got {manifest.get('manifest_version')}"
assert manifest["version"] == ver, f"Version mismatch: manifest={manifest['version']} vs userscript={ver}"
assert manifest.get("permissions") == ["storage"], f"Unexpected permissions: {manifest.get('permissions')}"
assert "background" not in manifest, "Unexpected background entry in manifest"
assert "host_permissions" not in manifest, "Unexpected host_permissions entry in manifest"
gecko = manifest.get("browser_specific_settings", {}).get("gecko", {})
assert gecko.get("id") == "{199632b5-8dd2-4205-899d-0b1f5ad03239}", f"Unexpected Gecko ID: {gecko.get('id')}"
assert gecko.get("data_collection_permissions", {}).get("required") == ["none"], (
    f"Unexpected data_collection_permissions: {gecko.get('data_collection_permissions')}"
)

refs = set()
for icon_map in (manifest.get("icons"), manifest.get("action", {}).get("default_icon")):
    if isinstance(icon_map, dict):
        refs.update(icon_map.values())
for p in (manifest.get("action", {}).get("default_popup"), manifest.get("options_ui", {}).get("page")):
    if isinstance(p, str):
        refs.add(p)
for cs in manifest.get("content_scripts", []):
    refs.update(cs.get("js", []))
    refs.update(cs.get("css", []))
for rel in sorted(refs):
    assert (ext_dir / rel).is_file(), f"Missing manifest-referenced file: {rel}"

forbidden = re.compile(
    r"innerHTML|outerHTML|insertAdjacentHTML|document\.write|\beval\(|new Function"
    r"|setTimeout\s*\(\s*['\"`]|setInterval\s*\(\s*['\"`]|console\.|window\.VSC"
    r"|eyeOff|👁|backdrop-filter\s*:"
)
for fp in sorted(ext_dir.iterdir()):
    if fp.is_file() and fp.suffix in (".js", ".html"):
        hits = forbidden.findall(fp.read_text(encoding="utf-8"))
        assert not hits, f"Forbidden token(s) in {fp.name}: {hits}"

print(f"Audit OK: v{ver} | SHA-256={hashlib.sha256(us_bytes).hexdigest()[:16]} | permissions=['storage'] | clean")
EOF

VERSION="$(grep -m1 -oE '@version[[:space:]]+[0-9.]+' "$USERSCRIPT" | awk '{print $2}')"
mkdir -p "$DIST_DIR"
OUT_ZIP="$DIST_DIR/open-video-controller-${VERSION}.zip"
rm -f "$OUT_ZIP"

echo "[4/5] Packaging reproducible $OUT_ZIP..."
python3 - "$EXT_DIR" "$OUT_ZIP" <<'EOF'
import sys, zipfile
from pathlib import Path

ext_dir, out_zip = Path(sys.argv[1]), Path(sys.argv[2])
SKIP_SUFFIXES = (".bak", ".swp", ".tmp")
with zipfile.ZipFile(out_zip, "w", compression=zipfile.ZIP_DEFLATED, compresslevel=9) as z:
    for fp in sorted(ext_dir.iterdir(), key=lambda p: p.name):
        if not fp.is_file() or fp.name.startswith(".") or fp.suffix in SKIP_SUFFIXES:
            continue
        info = zipfile.ZipInfo(fp.name, date_time=(2026, 1, 1, 0, 0, 0))
        info.compress_type = zipfile.ZIP_DEFLATED
        info.external_attr = 0o644 << 16
        z.writestr(info, fp.read_bytes())
EOF

echo "[5/5] Verifying 3-way SHA-256 parity (userscript === content.js === zip/content.js)..."
python3 - "$USERSCRIPT" "$EXT_DIR/content.js" "$OUT_ZIP" <<'EOF'
import hashlib, sys, zipfile
from pathlib import Path

sha = lambda b: hashlib.sha256(b).hexdigest()
us_p, cs_p, zip_p = Path(sys.argv[1]), Path(sys.argv[2]), Path(sys.argv[3])
a = sha(us_p.read_bytes())
b = sha(cs_p.read_bytes())
with zipfile.ZipFile(zip_p) as z:
    c = sha(z.read("content.js"))
assert a == b == c, f"3-way SHA mismatch: {a} vs {b} vs {c}"
zip_bytes = zip_p.read_bytes()
print(f"Build complete: {zip_p} ({len(zip_bytes)} bytes | zip SHA-256={sha(zip_bytes)[:16]} | 3-way parity={a[:16]})")
EOF
