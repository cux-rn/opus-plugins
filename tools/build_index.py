"""Regenerates index.json from plugins/<id>/ (run from the repository root before committing).

Every file of a plugin is listed with its raw.githubusercontent.com URL and SHA-256; Opus refuses a
file whose hash does not match, so run this after every change to a plugin.
"""
import hashlib
import json
from pathlib import Path

REPO_RAW = "https://raw.githubusercontent.com/cux-rn/opus-plugins/main"
ALLOWED = {".json", ".js", ".mjs", ".md", ".txt", ".png", ".svg", ".jpg", ".webp"}

root = Path(__file__).resolve().parent.parent
plugins = []
for folder in sorted((root / "plugins").iterdir()):
    manifest_path = folder / "manifest.json"
    if not folder.is_dir() or not manifest_path.exists():
        continue
    manifest = json.loads(manifest_path.read_text(encoding="utf-8"))
    if manifest["id"] != folder.name:
        raise SystemExit(f"{folder.name}: manifest id is {manifest['id']!r}")
    files = []
    for path in sorted(p for p in folder.rglob("*") if p.is_file()):
        rel = path.relative_to(folder).as_posix()
        if path.suffix.lower() not in ALLOWED or rel == "storage.json":
            raise SystemExit(f"{folder.name}/{rel}: not allowed in a plugin")
        files.append({
            "path": rel,
            "url": f"{REPO_RAW}/plugins/{folder.name}/{rel}",
            "sha256": hashlib.sha256(path.read_bytes()).hexdigest(),
        })
    plugins.append({
        "id": manifest["id"],
        "name": manifest.get("name", manifest["id"]),
        "version": manifest["version"],
        "description": manifest.get("description", ""),
        "author": manifest.get("author", ""),
        "homepage": f"https://github.com/cux-rn/opus-plugins/tree/main/plugins/{folder.name}",
        "permissions": manifest.get("permissions", []),
        "files": files,
    })

index = {"name": "Opus official plugins", "plugins": plugins}
(root / "index.json").write_text(json.dumps(index, ensure_ascii=False, indent=2) + "\n", encoding="utf-8", newline="\n")
print(f"index.json: {len(plugins)} plugins")
