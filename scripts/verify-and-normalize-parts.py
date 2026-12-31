#!/usr/bin/env python3
"""
Aschenwald — Asset-Prüf- & Freistellungs-Skript für public/assets/parts/

Prüft alle 256 Körperteil-PNGs auf:
  1. Vollständigkeit gegenüber public/assets/spielstand-daten.json (partFiles)
  2. Einheitliche Bildmaße (512 × 512 px)
  3. Echte Transparenz (RGBA Alpha-Kanal, transparente Ecken & Außenränder)
  4. Vorhandene sichtbare Silhouette (keine leeren/korrupten Bilder)

Falls einzelne PNGs noch einen opaken Kartenhintergrund oder Rahmen besitzen
oder falsche Abmessungen haben, können sie mit `--normalize` automatisch
freigestellt und auf 512 × 512 RGBA normiert werden.
"""

from __future__ import annotations

import argparse
from collections import deque
import glob
import json
import os
import sys
from typing import Dict, List, Tuple

from PIL import Image

TARGET_SIZE = 512
MIN_TRANSPARENT_RATIO = 0.025
MAX_CORNER_ALPHA = 215.0
MAX_BORDER_OPAQUE_RATIO = 0.15


def analyze_png(path: str) -> Dict[str, object]:
    with Image.open(path) as img:
        orig_size = img.size
        orig_mode = img.mode
        rgba = img.convert("RGBA")
        w, h = rgba.size
        alpha = rgba.getchannel("A")
        hist = alpha.histogram()
        total = w * h
        trans_ratio = sum(hist[:235]) / total

        px = rgba.load()
        corner_coords = [
            (1, 1),
            (w - 2, 1),
            (1, h - 2),
            (w - 2, h - 2),
            (8, 8),
            (w - 9, 8),
            (8, h - 9),
            (w - 9, h - 9),
        ]
        corner_alpha_avg = sum(px[x, y][3] for x, y in corner_coords) / len(
            corner_coords
        )

        # Check outer 4px frame for residual opaque card borders
        border_total = 0
        border_opaque = 0
        for y in list(range(4)) + list(range(h - 4, h)):
            for x in range(w):
                border_total += 1
                if px[x, y][3] > 200:
                    border_opaque += 1
        for y in range(4, h - 4):
            for x in list(range(4)) + list(range(w - 4, w)):
                border_total += 1
                if px[x, y][3] > 200:
                    border_opaque += 1
        border_opaque_ratio = border_opaque / max(1, border_total)

        bbox = alpha.getbbox()
        has_real_alpha = (
            trans_ratio >= MIN_TRANSPARENT_RATIO or corner_alpha_avg < MAX_CORNER_ALPHA
        )
        has_card_border = border_opaque_ratio > MAX_BORDER_OPAQUE_RATIO
        size_ok = orig_size == (TARGET_SIZE, TARGET_SIZE)
        mode_ok = orig_mode == "RGBA"
        bbox_ok = bbox is not None and (bbox[2] - bbox[0]) >= 32 and (bbox[3] - bbox[1]) >= 32

        needs_cutout = (not has_real_alpha) or has_card_border
        needs_resize = (not size_ok) or (not mode_ok)

        return {
            "file": os.path.basename(path),
            "size": orig_size,
            "mode": orig_mode,
            "trans_ratio": trans_ratio,
            "corner_alpha_avg": corner_alpha_avg,
            "border_opaque_ratio": border_opaque_ratio,
            "bbox": bbox,
            "has_real_alpha": has_real_alpha,
            "has_card_border": has_card_border,
            "size_ok": size_ok,
            "mode_ok": mode_ok,
            "bbox_ok": bbox_ok,
            "needs_cutout": needs_cutout,
            "needs_resize": needs_resize,
        }


def cutout_and_normalize_png(path: str, apply_cutout: bool) -> None:
    """Freistellung (BFS Flood-Fill ab Rahmen/Ecken) + Normierung auf 512x512 RGBA."""
    with Image.open(path) as src:
        rgba = src.convert("RGBA")

    # Fit centered into 512x512 canvas preserving aspect ratio
    if rgba.size != (TARGET_SIZE, TARGET_SIZE):
        w, h = rgba.size
        scale = min(TARGET_SIZE / max(1, w), TARGET_SIZE / max(1, h))
        nw = max(1, round(w * scale))
        nh = max(1, round(h * scale))
        resized = rgba.resize((nw, nh), Image.Resampling.LANCZOS)
        canvas = Image.new("RGBA", (TARGET_SIZE, TARGET_SIZE), (0, 0, 0, 0))
        canvas.paste(resized, ((TARGET_SIZE - nw) // 2, (TARGET_SIZE - nh) // 2))
        rgba = canvas

    if apply_cutout:
        w, h = rgba.size
        px = rgba.load()
        inset_a = round(w * 0.038)
        inset_b = round(w * 0.055)
        anchors: List[Tuple[int, int, int]] = []
        for ins in (inset_a, inset_b):
            for ax, ay in (
                (ins, ins),
                (w - 1 - ins, ins),
                (ins, h - 1 - ins),
                (w - 1 - ins, h - 1 - ins),
                (w // 4, ins),
                ((3 * w) // 4, ins),
                (ins, h // 4),
                (w - 1 - ins, h // 4),
            ):
                r, g, b, _ = px[ax, ay]
                anchors.append((r, g, b))

        palette: List[Tuple[int, int, int]] = []
        for r, g, b in anchors:
            if not any(
                (r - pr) ** 2 + (g - pg) ** 2 + (b - pb) ** 2 < 18 * 18
                for pr, pg, pb in palette
            ):
                palette.append((r, g, b))

        avg_lum = (
            sum(0.299 * r + 0.587 * g + 0.114 * b for r, g, b in palette)
            / max(1, len(palette))
        )
        is_light_bg = avg_lum >= 165
        dist_sq_limit = 52 * 52 if is_light_bg else 43 * 43
        step_sq_limit = 18 * 18
        frame_margin = 2 if is_light_bg else max(8, round(w * 0.026))

        def matches_bg(r: int, g: int, b: int, x: int, y: int) -> bool:
            if is_light_bg and min(r, g, b) >= 216 and (max(r, g, b) - min(r, g, b)) <= 30:
                return True
            nx = (x - w * 0.5) / (w * 0.5)
            ny = (y - h * 0.5) / (h * 0.5)
            radial = min(1.2, (nx * nx + ny * ny) ** 0.5)
            factor = 0.58 if radial < 0.58 else (0.82 if radial < 0.78 else 1.0)
            limit = dist_sq_limit * factor
            if not is_light_bg and (max(r, g, b) - min(r, g, b)) > 56 and max(r, g, b) > 95 and radial < 0.86:
                return False
            return any(
                (r - pr) ** 2 + (g - pg) ** 2 + (b - pb) ** 2 <= limit
                for pr, pg, pb in palette
            )

        visited = bytearray(w * h)
        removed = bytearray(w * h)
        queue: deque[Tuple[int, int]] = deque()

        for y in range(h):
            for x in range(w):
                if (
                    x < frame_margin
                    or x >= w - frame_margin
                    or y < frame_margin
                    or y >= h - frame_margin
                ):
                    idx = y * w + x
                    visited[idx] = 1
                    removed[idx] = 1
                    queue.append((x, y))

        while queue:
            cx, cy = queue.popleft()
            cr, cg, cb, _ = px[cx, cy]
            for nx, ny in ((cx - 1, cy), (cx + 1, cy), (cx, cy - 1), (cx, cy + 1)):
                if 0 <= nx < w and 0 <= ny < h:
                    nidx = ny * w + nx
                    if visited[nidx]:
                        continue
                    nr, ng, nb, na = px[nx, ny]
                    if na < 20:
                        visited[nidx] = 1
                        removed[nidx] = 1
                        queue.append((nx, ny))
                        continue
                    step_sq = (nr - cr) ** 2 + (ng - cg) ** 2 + (nb - cb) ** 2
                    if step_sq <= step_sq_limit and matches_bg(nr, ng, nb, nx, ny):
                        visited[nidx] = 1
                        removed[nidx] = 1
                        queue.append((nx, ny))

        for y in range(h):
            for x in range(w):
                idx = y * w + x
                if removed[idx]:
                    px[x, y] = (0, 0, 0, 0)
                else:
                    rem_n = 0
                    for oy in (-1, 0, 1):
                        ny = y + oy
                        if ny < 0 or ny >= h:
                            continue
                        for ox in (-1, 0, 1):
                            if ox == 0 and oy == 0:
                                continue
                            nx = x + ox
                            if 0 <= nx < w and removed[ny * w + nx]:
                                rem_n += 1
                    if rem_n >= 5:
                        r, g, b, a = px[x, y]
                        px[x, y] = (r, g, b, min(a, 95))
                    elif rem_n >= 3:
                        r, g, b, a = px[x, y]
                        px[x, y] = (r, g, b, min(a, 165))
                    elif rem_n >= 1:
                        r, g, b, a = px[x, y]
                        px[x, y] = (r, g, b, min(a, 222))

    rgba.save(path, format="PNG", optimize=True)


def main() -> int:
    parser = argparse.ArgumentParser(
        description="Prüft und normiert alle 256 Teile-PNGs in public/assets/parts/."
    )
    parser.add_argument(
        "--normalize",
        action="store_true",
        help="Stellt erkannte opake/nicht-normierte PNGs automatisch frei und speichert sie als 512x512 RGBA.",
    )
    args = parser.parse_args()

    repo_root = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
    parts_dir = os.path.join(repo_root, "public", "assets", "parts")
    save_json_path = os.path.join(repo_root, "public", "assets", "spielstand-daten.json")

    with open(save_json_path, "r", encoding="utf-8") as fh:
        save_doc = json.load(fh)
    manifest_parts = save_doc.get("partFiles", {})

    png_paths = sorted(glob.glob(os.path.join(parts_dir, "*.png")))
    disk_filenames = {os.path.basename(p) for p in png_paths}

    missing_files = [
        (pid, info["file"])
        for pid, info in manifest_parts.items()
        if os.path.basename(info["file"]) not in disk_filenames
    ]

    results = [analyze_png(p) for p in png_paths]
    need_cutout = [r for r in results if r["needs_cutout"]]
    need_resize = [r for r in results if r["needs_resize"]]
    bad_bbox = [r for r in results if not r["bbox_ok"]]

    if args.normalize and (need_cutout or need_resize):
        fixed = 0
        for p, r in zip(png_paths, results):
            if r["needs_cutout"] or r["needs_resize"]:
                cutout_and_normalize_png(p, apply_cutout=bool(r["needs_cutout"]))
                fixed += 1
        print(f"Normierung angewendet auf {fixed} Dateien. Prüfe erneut…")
        results = [analyze_png(p) for p in png_paths]
        need_cutout = [r for r in results if r["needs_cutout"]]
        need_resize = [r for r in results if r["needs_resize"]]
        bad_bbox = [r for r in results if not r["bbox_ok"]]

    trans_ratios = sorted(float(r["trans_ratio"]) for r in results)
    sizes_summary: Dict[Tuple[int, int], int] = {}
    modes_summary: Dict[str, int] = {}
    for r in results:
        sz = r["size"]
        md = str(r["mode"])
        sizes_summary[sz] = sizes_summary.get(sz, 0) + 1
        modes_summary[md] = modes_summary.get(md, 0) + 1

    print("=== Aschenwald Asset-Prüfbericht (public/assets/parts/) ===")
    print(f"Manifest-Teile (spielstand-daten.json): {len(manifest_parts)}")
    print(f"Gefundene PNGs auf Festplatte:          {len(png_paths)}")
    print(f"Fehlende Dateien:                       {len(missing_files)}")
    print(f"Bildmaße:                               {sizes_summary}")
    print(f"Farbmodi (Alpha-Kanal):                 {modes_summary}")
    print(
        f"Transparenz-Anteil (Min/Median/Max):    "
        f"{trans_ratios[0]*100:.1f}% / {trans_ratios[len(trans_ratios)//2]*100:.1f}% / {trans_ratios[-1]*100:.1f}%"
    )
    print(f"Opake Karten/Rahmen erkannt:            {len(need_cutout)}")
    print(f"Abweichende Maße/Modi:                  {len(need_resize)}")
    print(f"Leere/fehlerhafte Silhouetten:          {len(bad_bbox)}")

    ok = (
        len(missing_files) == 0
        and len(need_cutout) == 0
        and len(need_resize) == 0
        and len(bad_bbox) == 0
        and len(png_paths) == len(manifest_parts)
    )
    print(f"Ergebnis: {'PASS (256/256 bereit für 2D-Layer-Fusion)' if ok else 'FAIL'}")
    return 0 if ok else 1


if __name__ == "__main__":
    sys.exit(main())
