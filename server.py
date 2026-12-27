# -*- coding: utf-8 -*-
"""
去波江座 · Eridani Digital Exhibition — 独立轻量本地服务与编目引擎
零第三方依赖（仅使用 Python 3 标准库）。

功能：
1. 静态托管 dist/ 前端产物，支持 SPA 路由回退
2. 支持 HTTP Range（206 Partial Content），保障 FLAC/MP3 拖动与大体积 PDF 流式翻页
3. 双模式 manifest：
   - 未挂载本地素材目录时：自动返回 dist/manifest.demo.json（开箱即用演示模式）
   - 通过 --media-root 或环境变量 ERIDANI_MEDIA_ROOT 挂载本地素材目录时：
     自动扫描图片、视频、PDF 与音频并生成实时编目 manifest；若该目录下存在 manifest.json 则优先使用
"""

from __future__ import annotations

import argparse
import json
import mimetypes
import os
import re
import socketserver
import threading
import urllib.parse
import webbrowser
from datetime import datetime
from http import HTTPStatus
from http.server import BaseHTTPRequestHandler, HTTPServer
from pathlib import Path
from typing import Any

ROOT_DIR = Path(__file__).resolve().parent
DIST_DIR = ROOT_DIR / "dist"

IMAGE_EXTS = {".jpg", ".jpeg", ".png", ".webp", ".gif"}
VIDEO_EXTS = {".mp4", ".webm"}
AUDIO_EXTS = {".flac", ".mp3", ".wav", ".ogg", ".m4a"}
PDF_EXTS = {".pdf"}

EXTRA_MIMES = {
    ".flac": "audio/flac",
    ".mp3": "audio/mpeg",
    ".wav": "audio/wav",
    ".ogg": "audio/ogg",
    ".m4a": "audio/mp4",
    ".mp4": "video/mp4",
    ".webm": "video/webm",
    ".webp": "image/webp",
    ".png": "image/png",
    ".jpg": "image/jpeg",
    ".jpeg": "image/jpeg",
    ".gif": "image/gif",
    ".svg": "image/svg+xml",
    ".json": "application/json; charset=utf-8",
    ".js": "application/javascript; charset=utf-8",
    ".mjs": "application/javascript; charset=utf-8",
    ".css": "text/css; charset=utf-8",
    ".html": "text/html; charset=utf-8",
    ".pdf": "application/pdf",
    ".glb": "model/gltf-binary",
    ".gltf": "model/gltf+json",
    ".wasm": "application/wasm",
}

for _ext, _mime in EXTRA_MIMES.items():
    mimetypes.add_type(_mime, _ext)


def human_size(num: int) -> str:
    val = float(num)
    for unit in ("B", "KB", "MB", "GB"):
        if val < 1024 or unit == "GB":
            return f"{val:.1f} {unit}" if unit != "B" else f"{int(val)} B"
        val /= 1024
    return f"{num} B"


def url_quote_rel(rel_posix: str) -> str:
    return "/".join(urllib.parse.quote(part) for part in rel_posix.split("/"))


def classify_wing(rel_posix: str) -> str:
    low = rel_posix.lower()
    if any(k in low for k in ("hail_mary", "hail mary", "phm", "tau_ceti", "erid")):
        return "project-hail-mary"
    if any(k in low for k in ("convergence", "mashup", "fusion", "融合")):
        return "convergence"
    return "outer-wilds"


def scan_media_manifest(media_root: Path, demo_manifest: dict[str, Any]) -> dict[str, Any]:
    """扫描用户挂载的本地素材目录，在演示模板骨架上合并真实展品与音轨。"""
    custom_manifest = media_root / "manifest.json"
    if custom_manifest.is_file():
        return json.loads(custom_manifest.read_text(encoding="utf-8"))

    manifest: dict[str, Any] = json.loads(json.dumps(demo_manifest))
    manifest["generated_at"] = datetime.now().isoformat(timespec="seconds")

    exhibits_by_wing: dict[str, list[dict[str, Any]]] = {
        "outer-wilds": [],
        "project-hail-mary": [],
        "convergence": [],
    }
    tracks_by_wing: dict[str, list[dict[str, Any]]] = {
        "outer-wilds": [],
        "project-hail-mary": [],
        "convergence": [],
    }

    ex_idx = 0
    tr_idx = 0
    for path in sorted(media_root.rglob("*")):
        if not path.is_file():
            continue
        if any(part.startswith(".") for part in path.relative_to(media_root).parts):
            continue

        ext = path.suffix.lower()
        rel_posix = path.relative_to(media_root).as_posix()
        wing_id = classify_wing(rel_posix)
        parent_name = path.parent.name or "Archive"
        media_url = f"/media/{url_quote_rel(rel_posix)}"
        stat = path.stat()

        if ext in IMAGE_EXTS or ext in VIDEO_EXTS or ext in PDF_EXTS:
            ex_idx += 1
            media_kind = (
                "video" if ext in VIDEO_EXTS else "pdf" if ext in PDF_EXTS else "image"
            )
            exhibits_by_wing[wing_id].append(
                {
                    "id": f"local-ex-{ex_idx:04d}",
                    "wing_id": wing_id,
                    "room_id": f"{wing_id}_{re.sub(r'[^a-z0-9]+', '_', parent_name.lower()).strip('_') or 'gallery'}",
                    "room_title": parent_name,
                    "title": path.stem.replace("_", " "),
                    "filename": path.name,
                    "media_kind": media_kind,
                    "is_gif": ext == ".gif",
                    "url": media_url,
                    "format": ext.lstrip(".").upper(),
                    "size_bytes": stat.st_size,
                    "size_str": human_size(stat.st_size),
                    "spoiler_level": "S0",
                }
            )
        elif ext in AUDIO_EXTS:
            tr_idx += 1
            wing_tracks = tracks_by_wing[wing_id]
            wing_tracks.append(
                {
                    "id": f"{wing_id}-local-{len(wing_tracks) + 1:02d}",
                    "track_no": len(wing_tracks) + 1,
                    "title": path.stem.replace("_", " "),
                    "artist": "Local Archive",
                    "album": parent_name,
                    "wing_id": wing_id,
                    "format": ext.lstrip(".").upper(),
                    "size_str": human_size(stat.st_size),
                    "spoiler_level": "S0",
                    "audio_url": media_url,
                    "flac_url": media_url if ext == ".flac" else None,
                    "mp3_url": media_url if ext == ".mp3" else None,
                }
            )

    all_tracks: list[dict[str, Any]] = []
    total_exhibits = 0
    for wing_id in ("outer-wilds", "project-hail-mary", "convergence"):
        exs = exhibits_by_wing[wing_id]
        if exs:
            wing = manifest["wings"][wing_id]
            wing["exhibits"] = exs
            first_img = next((e["url"] for e in exs if e["media_kind"] == "image"), None)
            if first_img:
                wing["hero_image"] = first_img
                wing["cover_url"] = first_img
            if wing_id in ("outer-wilds", "project-hail-mary"):
                room_map: dict[str, dict[str, Any]] = {}
                for e in exs:
                    rid = e["room_id"]
                    if rid not in room_map:
                        room_map[rid] = {
                            "id": rid,
                            "title": e["room_title"],
                            "en": e["room_title"],
                            "accent": wing.get("accent", "#6eb5cc"),
                            "blurb": f"本地挂载目录 {e['room_title']}",
                            "count": 0,
                        }
                    room_map[rid]["count"] += 1
                wing["rooms"] = list(room_map.values())
        total_exhibits += len(manifest["wings"][wing_id]["exhibits"])

        trs = tracks_by_wing[wing_id]
        if trs:
            if wing_id == "convergence":
                manifest["wings"]["convergence"]["mashup_track"] = trs[0]
            else:
                manifest["wings"][wing_id]["tracks"] = trs
            all_tracks.extend(trs)

    if all_tracks:
        manifest["all_tracks"] = all_tracks

    featured = (
        manifest["wings"]["outer-wilds"]["exhibits"][:4]
        + manifest["wings"]["project-hail-mary"]["exhibits"][:3]
    )
    if featured:
        manifest["featured_exhibits"] = [e for e in featured if e["media_kind"] == "image"][:7]

    manifest["museum"]["total_exhibits"] = total_exhibits
    manifest["museum"]["total_tracks"] = len(manifest["all_tracks"])
    manifest["museum"]["total_comments"] = len(manifest["wings"]["convergence"]["comments"])
    return manifest


class ThreadedHTTPServer(socketserver.ThreadingMixIn, HTTPServer):
    daemon_threads = True
    allow_reuse_address = True


def create_handler(dist_dir: Path, media_root: Path | None, manifest_bytes: bytes):
    dist_resolved = dist_dir.resolve()
    media_resolved = media_root.resolve() if media_root else None

    class ExhibitionHandler(BaseHTTPRequestHandler):
        def log_message(self, format: str, *args: Any) -> None:  # noqa: A002
            return

        def do_GET(self) -> None:
            self._dispatch(head_only=False)

        def do_HEAD(self) -> None:
            self._dispatch(head_only=True)

        def _dispatch(self, head_only: bool) -> None:
            parsed = urllib.parse.urlsplit(self.path)
            path = urllib.parse.unquote(parsed.path)

            if path == "/api/manifest":
                self.send_response(HTTPStatus.OK)
                self.send_header("Content-Type", "application/json; charset=utf-8")
                self.send_header("Content-Length", str(len(manifest_bytes)))
                self.send_header("Cache-Control", "no-cache")
                self.send_header("Access-Control-Allow-Origin", "*")
                self.end_headers()
                if not head_only:
                    self.wfile.write(manifest_bytes)
                return

            if path.startswith("/media/"):
                if not media_resolved:
                    self.send_error(HTTPStatus.NOT_FOUND, "No local media root mounted")
                    return
                rel = path[len("/media/") :]
                self._serve_file_safe(media_resolved, rel, head_only, cache="public, max-age=3600")
                return

            rel_str = "index.html" if path in ("", "/") else path.lstrip("/")
            target = (dist_resolved / rel_str).resolve()
            try:
                target.relative_to(dist_resolved)
                exists = target.is_file()
            except ValueError:
                exists = False

            if not exists and "." not in Path(rel_str).name:
                rel_str = "index.html"

            cache = (
                "public, max-age=31536000, immutable"
                if rel_str.startswith("assets/")
                else "no-cache"
            )
            self._serve_file_safe(dist_resolved, rel_str, head_only, cache=cache)

        def _serve_file_safe(
            self, base_dir: Path, rel_str: str, head_only: bool, cache: str
        ) -> None:
            target = (base_dir / rel_str).resolve()
            try:
                target.relative_to(base_dir)
            except ValueError:
                self.send_error(HTTPStatus.FORBIDDEN, "Forbidden")
                return

            if not target.is_file():
                self.send_error(HTTPStatus.NOT_FOUND, "Not Found")
                return

            total = target.stat().st_size
            mime = EXTRA_MIMES.get(target.suffix.lower()) or mimetypes.guess_type(str(target))[0] or "application/octet-stream"
            range_hdr = self.headers.get("Range")

            start = 0
            end = total - 1
            status = HTTPStatus.OK

            if range_hdr:
                m = re.match(r"^bytes=(\d*)-(\d*)$", range_hdr.strip())
                if not m:
                    self.send_response(HTTPStatus.REQUESTED_RANGE_NOT_SATISFIABLE)
                    self.send_header("Content-Range", f"bytes */{total}")
                    self.end_headers()
                    return
                if m.group(1) == "" and m.group(2) != "":
                    start = max(0, total - int(m.group(2)))
                else:
                    start = int(m.group(1) or 0)
                    end = min(total - 1, int(m.group(2))) if m.group(2) else total - 1
                if start > end or start >= total:
                    self.send_response(HTTPStatus.REQUESTED_RANGE_NOT_SATISFIABLE)
                    self.send_header("Content-Range", f"bytes */{total}")
                    self.end_headers()
                    return
                status = HTTPStatus.PARTIAL_CONTENT

            length = max(0, end - start + 1)
            self.send_response(status)
            self.send_header("Content-Type", mime)
            self.send_header("Accept-Ranges", "bytes")
            self.send_header("Cache-Control", cache)
            self.send_header("Access-Control-Allow-Origin", "*")
            self.send_header(
                "Access-Control-Expose-Headers",
                "Accept-Ranges, Content-Encoding, Content-Length, Content-Range",
            )
            if status == HTTPStatus.PARTIAL_CONTENT:
                self.send_header("Content-Range", f"bytes {start}-{end}/{total}")
            self.send_header("Content-Length", str(length))
            self.end_headers()

            if head_only or length == 0:
                return

            with target.open("rb") as f:
                f.seek(start)
                remaining = length
                while remaining > 0:
                    chunk = f.read(min(64 * 1024, remaining))
                    if not chunk:
                        break
                    try:
                        self.wfile.write(chunk)
                    except (BrokenPipeError, ConnectionResetError):
                        break
                    remaining -= len(chunk)

    return ExhibitionHandler


def main() -> None:
    parser = argparse.ArgumentParser(description="去波江座 · Eridani Digital Exhibition 本地服务")
    parser.add_argument("--host", default="127.0.0.1", help="监听地址（默认 127.0.0.1）")
    parser.add_argument("--port", type=int, default=8768, help="监听端口（默认 8768）")
    parser.add_argument(
        "--media-root",
        default=os.environ.get("ERIDANI_MEDIA_ROOT", ""),
        help="可选：挂载本地自有素材库根目录（留空则运行演示模式）",
    )
    parser.add_argument("--no-open", action="store_true", help="启动后不自动打开浏览器")
    args = parser.parse_args()

    if not (DIST_DIR / "index.html").is_file():
        raise SystemExit(
            f"[错误] 未找到构建产物 {DIST_DIR / 'index.html'}，请先运行 `npm install && npm run build`。"
        )

    demo_path = DIST_DIR / "manifest.demo.json"
    if not demo_path.is_file():
        raise SystemExit(f"[错误] 未找到演示编目文件 {demo_path}")
    demo_manifest = json.loads(demo_path.read_text(encoding="utf-8"))

    media_root: Path | None = None
    if args.media_root:
        candidate = Path(args.media_root).expanduser().resolve()
        if candidate.is_dir():
            media_root = candidate
            manifest_data = scan_media_manifest(media_root, demo_manifest)
            mode_label = f"本地素材模式 ({media_root})"
        else:
            print(f"[警告] 指定的素材目录不存在：{candidate}，自动回退为演示模式。")
            manifest_data = demo_manifest
            mode_label = "演示模式 (Demo Fallback)"
    else:
        manifest_data = demo_manifest
        mode_label = "演示模式 (Demo Mode · 零版权素材)"

    manifest_bytes = json.dumps(manifest_data, ensure_ascii=False).encode("utf-8")
    summary = manifest_data["museum"]

    handler = create_handler(DIST_DIR, media_root, manifest_bytes)
    server = ThreadedHTTPServer((args.host, args.port), handler)
    url = f"http://{args.host}:{args.port}"

    print("=" * 68)
    print(f"  {summary['title']} · ERIDANI DIGITAL EXHIBITION")
    print(f"  运行模式: {mode_label}")
    print(
        f"  已编目展品: {summary['total_exhibits']} 件 | "
        f"馆藏音轨: {summary['total_tracks']} 首 | "
        f"共鸣留言: {summary['total_comments']} 条"
    )
    print(f"  访问地址: {url}")
    print("  按 Ctrl+C 闭馆退出")
    print("=" * 68)

    if not args.no_open:
        threading.Timer(0.6, lambda: webbrowser.open(url)).start()

    try:
        server.serve_forever()
    except KeyboardInterrupt:
        print("\n[去波江座] 展馆已关闭。")
    finally:
        server.server_close()


if __name__ == "__main__":
    main()
