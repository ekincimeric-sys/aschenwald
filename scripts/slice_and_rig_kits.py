#!/usr/bin/env python3
"""
ASHFALL Modular 3x2 (5-Layer 3/4-Right) Sprite Kit Slicer, Gray-Studio De-Spiller,
Universal Dynamic Socket-to-Socket Calibrator (Rig v4.2) & Slim RGBA Compressor.

Slices 1536x1024 (3x2 square 512x512 cells) sprite sheets generated on flat #C8D0D8
into canonical 512x512 RGBA PNGs in `public/assets/parts/`:
  - `part_<race>_head_<arch>.png`       (Cell 0,0 -> Layer 4)
  - `part_<race>_torso_<arch>.png`      (Cell 1,0 -> Layer 3)
  - `part_<race>_arm_back_<arch>.png`   (Cell 2,0 -> Layer 1)
  - `part_<race>_arm_front_<arch>.png`  (Cell 0,1 -> Layer 5)
  - `part_<race>_lower_body_<arch>.png` (Cell 1,1 -> Layer 2)

Key Universal Rig v4.2 Capabilities:
- Heals accidental pinholes on white fur / marble / silver chrome while cleanly punching
  enclosed #C8D0D8 studio-gray & cool-slate floor-shadow loops inside comic-ink borders.
- Strips artificial dark-iron cylindrical mounting pegs & lateral dummy hip spheres
  while preserving natural beards, trunks, tentacles, feathers, and comic-ink outlines.
- Normalizes `3_torso` by its anatomical core spine (`neckCollarSocket` -> `waistPlug`),
  immune to tall wings, dorsal syringes, fins, or low-hanging capes.
- Normalizes `4_head` by flood-filled inscribed cranium ball + morphological core mass
  for consistent heroic Dark-Fantasy proportions (no Bobbleheads).
- Normalizes `1_arm_back` & `5_arm_front` by spherical shoulder-ball radius + blade-stripped
  limb reach (so long swords/rapiers never shrink the arm!) and updates
  `src/fusion/rigSockets34Config.json` for dynamic socket-to-socket docking.
"""

from __future__ import annotations

import glob
import json
import math
import os
from typing import Any, Dict, List, Optional, Set, Tuple

import cv2
import numpy as np
from PIL import Image
from rembg import new_session, remove

ARTIFACT_DIR = "/home/antigravity/.gemini/jetski/brain/v1/default/jetski_remote_agents_3p_devbox/fe93d8df-8cf0-4c58-93fc-6117598b184a"
OUT_PARTS = "public/assets/parts"
OUT_CREATURES = "public/assets/creatures"
SOCKETS_JSON_PATH = "src/fusion/rigSockets34Config.json"
RAW_CACHE_DIR = os.path.join(ARTIFACT_DIR, "scratch", "raw_cutouts_512")
MANIFEST_CACHE_PATH = os.path.join(ARTIFACT_DIR, "scratch", "sliced_5layer_v4_cache.json")

CANONICAL_COLLAR_STAGE_X = 256.0
CANONICAL_COLLAR_STAGE_Y = 174.0
CANONICAL_SPINE_STAGE_H = 160.0
CANONICAL_CHEST_STAGE_W = 108.0
TARGET_STAGE_CRANIUM_METRIC = 55.5
TARGET_STAGE_ARM_BALL_R = 18.8
BASE_STAGE_WAIST_W = 90.0

LOCOMOTION_PARAMS: Dict[str, Tuple[float, float, bool]] = {
    "biped_34": (1.02, 1.16, False),
    "tracked_crawler_34": (1.34, 1.24, False),
    "quadruped_centaur_34": (1.35, 1.26, False),
    "serpentine_naga_34": (1.28, 1.22, False),
    "root_canopy_34": (1.32, 1.24, False),
    "arachnid_walker_34": (1.34, 1.26, False),
    "tentacle_mantle_34": (1.30, 1.24, False),
    "hover_rings_smoke_34": (1.14, 1.16, True),
}


def extract_clean_alpha_from_studio_gray(
    quad_rgb: np.ndarray, bg_color: np.ndarray, session
) -> np.ndarray:
    """Combines `rembg` (IS-Net) with exact #C8D0D8 studio-gray matting & edge de-spill."""
    h, w = quad_rgb.shape[:2]
    rgb_f = quad_rgb.astype(np.float32)

    diff = np.linalg.norm(rgb_f - bg_color[None, None, :], axis=2)
    isnet_rgba = np.array(
        remove(Image.fromarray(quad_rgb, mode="RGB"), session=session)
    )
    isnet_a = isnet_rgba[:, :, 3].astype(np.float32) / 255.0

    is_bg_seed = (diff < 38.0) & (isnet_a < 0.10)
    _, labels = cv2.connectedComponents(is_bg_seed.astype(np.uint8), connectivity=8)
    border_labels = set(
        np.concatenate([labels[0, :], labels[-1, :], labels[:, 0], labels[:, -1]])
    )
    border_labels.discard(0)
    exterior_bg = np.isin(labels, list(border_labels))

    lap = np.abs(
        cv2.Laplacian(cv2.cvtColor(quad_rgb, cv2.COLOR_RGB2GRAY), cv2.CV_32F)
    )
    flat_gray_hole = (diff < 11.0) & (lap < 4.5)

    fg_solid = (~exterior_bg) & (~flat_gray_hole) & (
        (isnet_a >= 0.12) | (diff >= 58.0)
    )

    num_fg, fg_labels, stats, _ = cv2.connectedComponentsWithStats(
        fg_solid.astype(np.uint8), connectivity=8
    )
    clean_fg = np.zeros_like(fg_solid)
    for i in range(1, num_fg):
        if stats[i, cv2.CC_STAT_AREA] >= 220:
            clean_fg |= fg_labels == i

    inv = (~clean_fg) & (~flat_gray_hole)
    num_bg, bg_labels, bg_stats, _ = cv2.connectedComponentsWithStats(
        inv.astype(np.uint8), connectivity=8
    )
    for i in range(1, num_bg):
        if bg_stats[i, cv2.CC_STAT_AREA] < 32:
            clean_fg |= bg_labels == i

    eroded = (
        cv2.erode(clean_fg.astype(np.uint8), np.ones((3, 3), np.uint8), iterations=1)
        > 0
    )
    dilated = (
        cv2.dilate(clean_fg.astype(np.uint8), np.ones((3, 3), np.uint8), iterations=1)
        > 0
    )
    rim = dilated & (~eroded)

    alpha = np.zeros((h, w), dtype=np.float32)
    alpha[eroded] = 1.0
    rim_alpha = np.clip((diff - 10.0) / 38.0, 0.0, 1.0)
    alpha[rim] = rim_alpha[rim]
    alpha[alpha < 0.05] = 0.0

    edge = (alpha > 0.0) & (alpha < 0.99)
    a_safe = np.maximum(alpha[edge], 0.14)[:, None]
    unmixed = (rgb_f[edge] - (1.0 - alpha[edge][:, None]) * bg_color[None, :]) / a_safe
    rgb_out = rgb_f.copy()
    rgb_out[edge] = np.clip(unmixed, 0.0, 255.0)

    outer_fringe = (alpha > 0.0) & (alpha < 0.68)
    dark_ink = np.array([16.0, 12.0, 10.0], dtype=np.float32)
    rgb_out[outer_fringe] = np.minimum(rgb_out[outer_fringe], dark_ink[None, :] * 1.5)

    out = np.zeros((h, w, 4), dtype=np.uint8)
    out[:, :, :3] = np.clip(np.round(rgb_out), 0, 255).astype(np.uint8)
    out[:, :, 3] = np.clip(np.round(alpha * 255.0), 0, 255).astype(np.uint8)
    out[out[:, :, 3] == 0, :3] = 0
    return out


def save_slim_rgba_png(rgba: np.ndarray, out_path: str) -> None:
    """Saves 512x512 RGBA as an optimized 8-bit paletted RGBA PNG (~22-42 KB)."""
    rgba_clean = rgba.copy()
    rgba_clean[rgba_clean[:, :, 3] < 6] = 0
    pil_im = Image.fromarray(rgba_clean, mode="RGBA")
    quant = pil_im.quantize(
        colors=256,
        method=Image.Quantize.FASTOCTREE,
        dither=Image.Dither.FLOYDSTEINBERG,
    )
    quant.save(out_path, format="PNG", optimize=True, compress_level=9)


def warp_rgba_to_512(
    src_rgba: np.ndarray, scale_x: float, scale_y: float, tx: float, ty: float
) -> np.ndarray:
    """High-quality premultiplied-alpha Cubic affine warp onto 512x512 RGBA."""
    src_f = src_rgba.astype(np.float32)
    a = src_f[:, :, 3:4] / 255.0
    premult = np.concatenate([src_f[:, :, :3] * a, src_f[:, :, 3:4]], axis=2)

    M = np.array([[scale_x, 0.0, tx], [0.0, scale_y, ty]], dtype=np.float32)
    warped = cv2.warpAffine(
        premult,
        M,
        (512, 512),
        flags=cv2.INTER_CUBIC,
        borderMode=cv2.BORDER_CONSTANT,
        borderValue=(0, 0, 0, 0),
    )

    wa = np.clip(warped[:, :, 3:4], 0.0, 255.0)
    wa_norm = np.maximum(wa / 255.0, 1e-4)
    rgb = np.clip(warped[:, :, :3] / wa_norm, 0.0, 255.0)

    out = np.zeros((512, 512, 4), dtype=np.uint8)
    mask = wa[:, :, 0] >= 4.0
    out[mask, :3] = np.round(rgb[mask]).astype(np.uint8)
    out[mask, 3] = np.round(wa[mask, 0]).astype(np.uint8)
    return out


def heal_pinholes_and_punch_ink_enclosed_bg(
    raw_rgba: np.ndarray, orig_rgb: np.ndarray, bg_med: np.ndarray
) -> np.ndarray:
    rgba = raw_rgba.copy()
    fg = (rgba[:, :, 3] >= 180).astype(np.uint8)
    inv = (1 - fg).astype(np.uint8)
    nl, labels, stats, _ = cv2.connectedComponentsWithStats(inv, connectivity=8)
    border_ids = set(
        np.concatenate([labels[0, :], labels[-1, :], labels[:, 0], labels[:, -1]])
    )
    border_ids.discard(0)

    orig_f = orig_rgb.astype(np.float32)
    orig_luma = 0.299 * orig_f[:, :, 0] + 0.587 * orig_f[:, :, 1] + 0.114 * orig_f[:, :, 2]
    orig_diff = np.linalg.norm(orig_f - bg_med[None, None, :], axis=2)
    kernel3 = np.ones((3, 3), np.uint8)

    for cid in range(1, nl):
        if cid in border_ids:
            continue
        hole = labels == cid
        area = int(stats[cid, cv2.CC_STAT_AREA])
        dil = (cv2.dilate(hole.astype(np.uint8), kernel3, iterations=2) > 0) & (~hole) & (fg > 0)
        if dil.sum() == 0:
            continue
        med_border_luma = float(np.median(orig_luma[dil]))
        med_hole_diff = float(np.median(orig_diff[hole]))
        if med_border_luma >= 78.0 or med_hole_diff >= 16.5 or area < 65:
            rgba[hole, :3] = orig_rgb[hole]
            rgba[hole, 3] = 255

    r = rgba[:, :, 0].astype(np.float32)
    g = rgba[:, :, 1].astype(np.float32)
    b = rgba[:, :, 2].astype(np.float32)
    a = rgba[:, :, 3]
    chroma = np.maximum(np.maximum(np.abs(r - g), np.abs(g - b)), np.abs(r - b))
    is_cool_slate = (orig_f[:, :, 2] >= orig_f[:, :, 0] + 2.0) & (chroma < 15.0)
    lap = np.abs(cv2.Laplacian(cv2.cvtColor(orig_rgb, cv2.COLOR_RGB2GRAY), cv2.CV_32F))
    cand_bg = (
        (a > 60)
        & (orig_diff < 56.0)
        & (orig_luma > 132.0)
        & (chroma < 14.5)
        & (lap < 4.8)
    )
    nl2, lab2, st2, _ = cv2.connectedComponentsWithStats(cand_bg.astype(np.uint8), connectivity=8)
    for cid in range(1, nl2):
        area = int(st2[cid, cv2.CC_STAT_AREA])
        if area < 95:
            continue
        isl = lab2 == cid
        ring = (cv2.dilate(isl.astype(np.uint8), kernel3, iterations=2) > 0) & (~isl) & (a > 120)
        if ring.sum() < 12:
            continue
        med_d = float(np.median(orig_diff[isl]))
        ink_ratio = float((orig_luma[ring] < 78.0).mean())
        cool_ratio = float(is_cool_slate[isl].mean())
        if (
            (med_d < 14.5 and ink_ratio >= 0.60)
            or (med_d < 55.0 and cool_ratio >= 0.75 and ink_ratio >= 0.72 and area >= 135)
        ):
            rgba[isl] = 0

    return rgba


def clean_disconnected_islands(
    rgba: np.ndarray, keep_near_px: int = 28, min_sub_area: int = 95
) -> np.ndarray:
    out = rgba.copy()
    mask = (out[:, :, 3] > 24).astype(np.uint8)
    nl, labels, stats, _ = cv2.connectedComponentsWithStats(mask, connectivity=8)
    if nl <= 1:
        return out
    areas = stats[1:, cv2.CC_STAT_AREA]
    main_id = 1 + int(np.argmax(areas))
    main_mask = (labels == main_id).astype(np.uint8)
    near_zone = (
        cv2.dilate(
            main_mask,
            cv2.getStructuringElement(
                cv2.MORPH_ELLIPSE, (keep_near_px * 2 + 1, keep_near_px * 2 + 1)
            ),
        )
        > 0
    )

    keep = main_mask > 0
    for cid in range(1, nl):
        if cid == main_id:
            continue
        area = int(stats[cid, cv2.CC_STAT_AREA])
        comp = labels == cid
        if area >= min_sub_area and np.any(comp & near_zone):
            keep |= comp
        elif area >= int(areas.max() * 0.14):
            keep |= comp

    out[~keep] = 0
    return out


def flood_filled_solid_mask(alpha_mask: np.ndarray) -> np.ndarray:
    h, w = alpha_mask.shape
    padded = np.zeros((h + 2, w + 2), dtype=np.uint8)
    padded[1:-1, 1:-1] = (alpha_mask > 0).astype(np.uint8) * 255
    inv = 255 - padded
    ff_mask = np.zeros((h + 4, w + 4), dtype=np.uint8)
    cv2.floodFill(inv, ff_mask, (0, 0), 128)
    solid = (inv != 128)[1:-1, 1:-1]
    return solid.astype(np.uint8)


def bevel_cut_edge_to_dark_ink(rgba: np.ndarray, erased_mask: np.ndarray) -> None:
    if not np.any(erased_mask):
        return
    k3 = np.ones((3, 3), np.uint8)
    seam = (cv2.dilate(erased_mask.astype(np.uint8), k3, iterations=2) > 0) & (
        rgba[:, :, 3] > 60
    )
    rgba[seam, 0] = (rgba[seam, 0].astype(np.float32) * 0.28).astype(np.uint8)
    rgba[seam, 1] = (rgba[seam, 1].astype(np.float32) * 0.25).astype(np.uint8)
    rgba[seam, 2] = (rgba[seam, 2].astype(np.float32) * 0.25).astype(np.uint8)


def contiguous_segment_containing_x(
    row_mask: np.ndarray, target_x: float
) -> Optional[Tuple[int, int]]:
    padded = np.concatenate([[0], row_mask.astype(np.uint8), [0]])
    starts = np.where((padded[1:] == 1) & (padded[:-1] == 0))[0]
    ends = np.where((padded[1:] == 0) & (padded[:-1] == 1))[0] - 1
    if len(starts) == 0:
        return None
    for s, e in zip(starts, ends):
        if s - 6 <= target_x <= e + 6:
            return (int(s), int(e))
    best = min(zip(starts, ends), key=lambda se: abs(0.5 * (se[0] + se[1]) - target_x))
    return (int(best[0]), int(best[1]))


def process_head_layer(
    raw_rgba: np.ndarray,
    orig_rgb: np.ndarray,
    bg_med: np.ndarray,
    arch_id: str,
    head_mode: str,
) -> Tuple[np.ndarray, Dict[str, Any]]:
    rgba = heal_pinholes_and_punch_ink_enclosed_bg(raw_rgba, orig_rgb, bg_med)
    rgba = clean_disconnected_islands(rgba, keep_near_px=34, min_sub_area=80)

    fg = rgba[:, :, 3] > 80
    ys, xs = np.where(fg)
    if len(ys) == 0:
        return rgba, {
            "neckPlugX": 256.0,
            "neckPlugY": 380.0,
            "stageScale": 0.36,
            "isFloating": False,
        }

    y_min, y_max = int(ys.min()), int(ys.max())
    span_h = max(1, y_max - y_min)
    is_floating = arch_id in ("ophanimseraph", "glockenwaechter")

    r = rgba[:, :, 0].astype(np.float32)
    g = rgba[:, :, 1].astype(np.float32)
    b = rgba[:, :, 2].astype(np.float32)
    chroma = np.maximum(np.maximum(np.abs(r - g), np.abs(g - b)), np.abs(r - b))
    luma = 0.299 * r + 0.587 * g + 0.114 * b

    erased = np.zeros(fg.shape, dtype=bool)
    neck_pivot_x = float(0.5 * (np.percentile(xs, 10) + np.percentile(xs, 90)))
    neck_pivot_y = float(y_max - 14)

    if head_mode == "draping_front":
        y_search_top = int(y_min + 0.48 * span_h)
        peg_runs: List[Tuple[int, int, int]] = []
        for y in range(y_search_top, y_max + 1):
            row_fg = fg[y]
            if not np.any(row_fg):
                continue
            is_gray_cyl = row_fg & (chroma[y] < 27.0) & (luma[y] < 142.0)
            padded = np.concatenate([[0], is_gray_cyl.astype(np.uint8), [0]])
            starts = np.where((padded[1:] == 1) & (padded[:-1] == 0))[0]
            ends = np.where((padded[1:] == 0) & (padded[:-1] == 1))[0] - 1
            for s, e in zip(starts, ends):
                rw = e - s + 1
                if 20 <= rw <= 72:
                    peg_runs.append((y, int(s), int(e)))

        if len(peg_runs) >= 14:
            cxs = np.array([0.5 * (s + e) for (_, s, e) in peg_runs])
            med_cx = float(np.median(cxs))
            col_runs = [
                (y, s, e) for (y, s, e) in peg_runs if abs(0.5 * (s + e) - med_cx) <= 26.0
            ]
            if len(col_runs) >= 12:
                ys_col = [r0[0] for r0 in col_runs]
                y_peg_top = int(min(ys_col))
                y_peg_bot = int(max(ys_col))
                x0_med = int(np.percentile([r0[1] for r0 in col_runs], 10)) - 4
                x1_med = int(np.percentile([r0[2] for r0 in col_runs], 90)) + 4
                neck_pivot_x = float(0.5 * (x0_med + x1_med))
                neck_pivot_y = float(y_peg_top + 2)
                for y in range(y_peg_top + 6, min(512, y_peg_bot + 5)):
                    sl = slice(max(0, x0_med), min(512, x1_med + 1))
                    kill = fg[y, sl] & (chroma[y, sl] < 32.0) & (luma[y, sl] < 150.0)
                    kill_dil = (
                        cv2.dilate(
                            kill[None, :].astype(np.uint8), np.ones((1, 7), np.uint8)
                        ).ravel()
                        > 0
                    )
                    kill_final = kill_dil & fg[y, sl] & (chroma[y, sl] < 36.0)
                    erased[y, sl] |= kill_final
                rgba[erased] = 0
                bevel_cut_edge_to_dark_ink(rgba, erased)
    else:
        row_bounds: Dict[int, Tuple[int, int, int, float, float]] = {}
        for y in range(int(y_min + 0.35 * span_h), y_max + 1):
            rxs = np.where(fg[y])[0]
            if len(rxs) < 6:
                continue
            x0, x1 = int(rxs.min()), int(rxs.max())
            rw = x1 - x0 + 1
            rc = float(np.median(chroma[y, rxs]))
            rl = float(np.median(luma[y, rxs]))
            row_bounds[y] = (x0, x1, rw, rc, rl)

        bot_sample_ys = [
            y for y in range(max(y_min, y_max - 22), max(y_min, y_max - 5)) if y in row_bounds
        ]
        if len(bot_sample_ys) >= 5:
            bot_ws = [row_bounds[y][2] for y in bot_sample_ys]
            w_peg = float(np.median(bot_ws))
            c_peg = float(np.median([row_bounds[y][3] for y in bot_sample_ys]))
            l_peg = float(np.median([row_bounds[y][4] for y in bot_sample_ys]))
            cx_peg = float(
                np.median([0.5 * (row_bounds[y][0] + row_bounds[y][1]) for y in bot_sample_ys])
            )
            w_spread = float(np.percentile(bot_ws, 90) - np.percentile(bot_ws, 10))

            if w_peg <= 84.0 and c_peg < 32.0 and l_peg < 142.0 and w_spread <= 18.0:
                y_junction = y_max - 10
                for y in range(y_max - 8, int(y_min + 0.38 * span_h), -1):
                    if y not in row_bounds:
                        break
                    x0, x1, rw, rc, rl = row_bounds[y]
                    rcx = 0.5 * (x0 + x1)
                    if (
                        rw > max(w_peg * 1.23 + 7.0, w_peg + 14.0)
                        or rc > 31.0
                        or rl > 152.0
                        or abs(rcx - cx_peg) > 18.0
                    ):
                        y_junction = y
                        break
                    y_junction = y

                peg_h = y_max - y_junction
                if peg_h >= 10:
                    neck_pivot_x = cx_peg
                    tab_base = 1.0 if is_floating else 10.0
                    tab_arc = 1.5 if is_floating else 6.0
                    for y in range(y_junction + 1, y_max + 1):
                        dx_lim = max(12.0, 0.46 * w_peg)
                        for x in range(
                            max(0, int(cx_peg - dx_lim - 8)),
                            min(512, int(cx_peg + dx_lim + 9)),
                        ):
                            if not fg[y, x]:
                                continue
                            norm_x = (x - cx_peg) / dx_lim
                            curve_y = (y_junction + tab_base) + tab_arc * max(
                                0.0, 1.0 - norm_x * norm_x
                            )
                            if y > curve_y or abs(norm_x) > 0.96:
                                erased[y, x] = True
                            elif not is_floating and y >= y_junction + 2:
                                t_sh = min(1.0, (y - y_junction) / max(1.0, tab_base + tab_arc))
                                mul = 0.42 * (1.0 - 0.58 * t_sh)
                                rgba[y, x, 0] = int(rgba[y, x, 0] * mul)
                                rgba[y, x, 1] = int(rgba[y, x, 1] * mul * 0.92)
                                rgba[y, x, 2] = int(rgba[y, x, 2] * mul * 0.88)
                    rgba[erased] = 0
                    bevel_cut_edge_to_dark_ink(rgba, erased)

                    upper_neck_y = y_junction + 1
                    if (
                        not is_floating
                        and (y_junction - 12) in row_bounds
                        and row_bounds[y_junction - 12][2] < w_peg * 1.72
                    ):
                        upper_neck_y = y_junction - 5
                    neck_pivot_y = float(upper_neck_y)
            else:
                taper_y = max(y_min + int(0.55 * span_h), y_max - 18)
                if taper_y in row_bounds:
                    neck_pivot_x = 0.5 * (row_bounds[taper_y][0] + row_bounds[taper_y][1])
                neck_pivot_y = float(taper_y)

    fg_clean = (rgba[:, :, 3] > 80).astype(np.uint8)
    skull_region = fg_clean.copy()
    skull_region[min(511, int(neck_pivot_y + 4)) :, :] = 0

    solid_skull = flood_filled_solid_mask(skull_region)
    dist_map = cv2.distanceTransform(solid_skull, cv2.DIST_L2, 5)
    d_ball = 2.0 * float(dist_map.max())

    k25 = cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (25, 25))
    opened = cv2.morphologyEx(solid_skull, cv2.MORPH_OPEN, k25)
    oys, oxs = np.where(opened > 0)
    if len(oxs) < 50:
        oys, oxs = np.where(solid_skull > 0)

    if len(oxs) > 20:
        core_w = float(np.percentile(oxs, 96) - np.percentile(oxs, 4))
        core_h = float(np.percentile(oys, 96) - np.percentile(oys, 4))
    else:
        core_w, core_h = max(80.0, d_ball), max(80.0, d_ball)

    cranium_metric = 0.56 * d_ball + 0.28 * core_w + 0.16 * core_h
    stage_scale = TARGET_STAGE_CRANIUM_METRIC / max(95.0, cranium_metric)

    cys, cxs = np.where(fg_clean > 0)
    if len(cxs) > 20:
        full_w = float(cxs.max() - cxs.min() + 1)
        above_neck_h = float(max(40.0, neck_pivot_y - float(cys.min())))
        stage_scale = min(stage_scale, 118.0 / full_w, 128.0 / above_neck_h)

    stage_scale = float(np.clip(stage_scale, 0.22, 0.42))

    if len(cxs) > 0:
        pad_scale = min(
            1.0,
            456.0 / max(100.0, float(max(cxs.max() - cxs.min(), cys.max() - cys.min()))),
        )
    else:
        pad_scale = 1.0
    tx = 256.0 - neck_pivot_x * pad_scale
    ty = 396.0 - neck_pivot_y * pad_scale
    if len(cxs) > 0:
        if cys.min() * pad_scale + ty < 10:
            ty = 10.0 - cys.min() * pad_scale
        if cys.max() * pad_scale + ty > 502:
            ty = 502.0 - cys.max() * pad_scale
        if cxs.min() * pad_scale + tx < 10:
            tx = 10.0 - cxs.min() * pad_scale
        if cxs.max() * pad_scale + tx > 502:
            tx = 502.0 - cxs.max() * pad_scale

    warped = warp_rgba_to_512(rgba, pad_scale, pad_scale, tx, ty)
    final_pivot_x = round(neck_pivot_x * pad_scale + tx, 1)
    final_pivot_y = round(neck_pivot_y * pad_scale + ty, 1)
    final_stage_scale = round(stage_scale / pad_scale, 4)
    h_dw = round(512.0 * final_stage_scale)
    seat_off = 2.0 if is_floating else 8.5

    return warped, {
        "neckPlugX": final_pivot_x,
        "neckPlugY": final_pivot_y,
        "stageScale": final_stage_scale,
        "stageBox": {
            "dx": round(CANONICAL_COLLAR_STAGE_X - final_pivot_x * final_stage_scale),
            "dy": round(
                (CANONICAL_COLLAR_STAGE_Y + seat_off) - final_pivot_y * final_stage_scale
            ),
            "dw": h_dw,
            "dh": h_dw,
        },
        "isFloating": is_floating,
        "drapingFront": head_mode == "draping_front",
    }


def process_torso_layer(
    raw_rgba: np.ndarray, orig_rgb: np.ndarray, bg_med: np.ndarray
) -> Tuple[np.ndarray, Dict[str, Any]]:
    rgba = heal_pinholes_and_punch_ink_enclosed_bg(raw_rgba, orig_rgb, bg_med)
    rgba = clean_disconnected_islands(rgba, keep_near_px=24, min_sub_area=120)

    fg = rgba[:, :, 3] > 80
    ys, xs = np.where(fg)
    if len(ys) == 0:
        return rgba, {}

    y_min_all, y_max_all = int(ys.min()), int(ys.max())
    r = rgba[:, :, 0].astype(np.float32)
    g = rgba[:, :, 1].astype(np.float32)
    b = rgba[:, :, 2].astype(np.float32)
    chroma = np.maximum(np.maximum(np.abs(r - g), np.abs(g - b)), np.abs(r - b))
    luma = 0.299 * r + 0.587 * g + 0.114 * b

    mid_y0 = int(y_min_all + 0.25 * (y_max_all - y_min_all))
    mid_y1 = int(y_min_all + 0.65 * (y_max_all - y_min_all))
    k19 = cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (19, 19))
    eroded_mid = cv2.erode(fg.astype(np.uint8), k19)
    _, mxs = np.where(eroded_mid[mid_y0:mid_y1, :] > 0)
    if len(mxs) > 40:
        core_cx = float(0.5 * (np.percentile(mxs, 15) + np.percentile(mxs, 85)))
    else:
        core_cx = float(0.5 * (np.percentile(xs, 20) + np.percentile(xs, 80)))

    throat_top_ys: List[int] = []
    for x in range(max(0, int(core_cx - 32)), min(512, int(core_cx + 33))):
        col_ys = np.where(fg[:, x])[0]
        if len(col_ys) > 0:
            throat_top_ys.append(int(col_ys.min()))
    y_throat_rim = float(np.percentile(throat_top_ys, 65)) if throat_top_ys else float(y_min_all)

    c_y0 = max(0, int(y_throat_rim - 8))
    c_y1 = min(512, int(y_throat_rim + 66))
    c_x0 = max(0, int(core_cx - 62))
    c_x1 = min(512, int(core_cx + 63))
    dark_collar = np.zeros_like(fg, dtype=np.uint8)
    dark_collar[c_y0:c_y1, c_x0:c_x1] = (
        fg[c_y0:c_y1, c_x0:c_x1]
        & (luma[c_y0:c_y1, c_x0:c_x1] < 64.0)
        & (chroma[c_y0:c_y1, c_x0:c_x1] < 45.0)
    ).astype(np.uint8)
    dark_collar = cv2.morphologyEx(
        dark_collar, cv2.MORPH_OPEN, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (5, 5))
    )

    nl_c, _lab_c, st_c, cent_c = cv2.connectedComponentsWithStats(dark_collar, connectivity=8)
    best_collar = None
    best_score = -1e9
    for cid in range(1, nl_c):
        area = int(st_c[cid, cv2.CC_STAT_AREA])
        cw = int(st_c[cid, cv2.CC_STAT_WIDTH])
        ch = int(st_c[cid, cv2.CC_STAT_HEIGHT])
        ccx, ccy = float(cent_c[cid, 0]), float(cent_c[cid, 1])
        if 70 <= area <= 4200 and 22 <= cw <= 122 and 7 <= ch <= 56:
            score = area - 8.0 * abs(ccx - core_cx) - 4.0 * abs(ccy - (y_throat_rim + 18.0))
            if score > best_score:
                best_score = score
                best_collar = (ccx, ccy, float(cw))

    if best_collar is not None:
        collar_x, collar_y, collar_hole_w = best_collar
    else:
        collar_x = core_cx
        collar_y = y_throat_rim + 16.0
        collar_hole_w = 64.0

    w_x0 = max(0, int(collar_x - 48))
    w_x1 = min(512, int(collar_x + 49))
    central_ys, _ = np.where(fg[:, w_x0:w_x1])
    waist_raw_bot = int(central_ys.max()) if len(central_ys) > 0 else y_max_all

    erased_waist = np.zeros_like(fg, dtype=bool)
    bot_widths: List[Tuple[int, int, int, float]] = []
    for y in range(max(int(collar_y + 120), waist_raw_bot - 52), waist_raw_bot + 1):
        seg = contiguous_segment_containing_x(fg[y], collar_x)
        if seg:
            s0, e0 = seg
            med_c = float(np.median(chroma[y, s0 : e0 + 1]))
            bot_widths.append((y, s0, e0, med_c))

    if len(bot_widths) >= 12:
        last_ws = [e0 - s0 + 1 for (_, s0, e0, _) in bot_widths[-8:]]
        last_cs = [mc for (_, _, _, mc) in bot_widths[-8:]]
        w_tip_med = float(np.median(last_ws))
        if w_tip_med <= 58.0 and float(np.median(last_cs)) < 26.0:
            for y, s0, e0, mc in reversed(bot_widths[:-5]):
                rw = e0 - s0 + 1
                if rw > w_tip_med * 1.32 + 10.0 or mc > 30.0:
                    if 12 <= (waist_raw_bot - y) <= 46:
                        for yy in range(y + 4, waist_raw_bot + 1):
                            seg2 = contiguous_segment_containing_x(fg[yy], collar_x)
                            if seg2 and (seg2[1] - seg2[0] + 1) <= 68:
                                erased_waist[yy, seg2[0] : seg2[1] + 1] = True
                    break

    if np.any(erased_waist):
        rgba[erased_waist] = 0
        bevel_cut_edge_to_dark_ink(rgba, erased_waist)
        fg = rgba[:, :, 3] > 80
        central_ys, _ = np.where(fg[:, w_x0:w_x1])
        waist_raw_bot = int(central_ys.max()) if len(central_ys) > 0 else y_max_all

    waist_tip_y = float(waist_raw_bot)
    spine_h = max(140.0, waist_tip_y - collar_y)

    y_belt = int(round(waist_tip_y - 0.22 * spine_h))
    belt_seg = contiguous_segment_containing_x(fg[min(511, max(0, y_belt))], collar_x)
    if belt_seg:
        belt_xl, belt_xr = float(belt_seg[0]), float(belt_seg[1])
    else:
        belt_xl, belt_xr = collar_x - 68.0, collar_x + 68.0
    waist_x = 0.5 * (belt_xl + belt_xr)
    waist_w = max(84.0, min(225.0, belt_xr - belt_xl + 1.0))

    erased_balls = np.zeros_like(fg, dtype=bool)
    tip_half_w = max(24.0, 0.22 * waist_w)
    for y in range(y_belt + 2, int(waist_tip_y) + 1):
        t = (y - y_belt) / max(1.0, waist_tip_y - y_belt)
        allow_xl = waist_x - ((waist_x - belt_xl) * (1.0 - 0.72 * (t ** 0.85)) + 3.0)
        allow_xr = waist_x + ((belt_xr - waist_x) * (1.0 - 0.72 * (t ** 0.85)) + 3.0)
        allow_xl = min(allow_xl, waist_x - tip_half_w)
        allow_xr = max(allow_xr, waist_x + tip_half_w)
        seg = contiguous_segment_containing_x(fg[y], waist_x)
        if not seg:
            continue
        for x in range(seg[0], seg[1] + 1):
            if x < allow_xl or x > allow_xr:
                if chroma[y, x] < 27.0 and luma[y, x] < 134.0:
                    erased_balls[y, x] = True

    if int(erased_balls.sum()) >= 28:
        erased_balls = (
            cv2.dilate(erased_balls.astype(np.uint8), np.ones((3, 3), np.uint8), iterations=1)
            > 0
        )
        for y in range(y_belt + 2, int(waist_tip_y) + 1):
            t = (y - y_belt) / max(1.0, waist_tip_y - y_belt)
            axl = min(waist_x - tip_half_w, waist_x - ((waist_x - belt_xl) * (1.0 - 0.70 * (t ** 0.85))))
            axr = max(waist_x + tip_half_w, waist_x + ((belt_xr - waist_x) * (1.0 - 0.70 * (t ** 0.85))))
            erased_balls[y, int(axl) : int(axr) + 1] = False
        rgba[erased_balls] = 0
        bevel_cut_edge_to_dark_ink(rgba, erased_balls)
        rgba = clean_disconnected_islands(rgba, keep_near_px=12, min_sub_area=120)
        fg = rgba[:, :, 3] > 80

    y_sh_band = int(round(collar_y + 0.27 * spine_h))
    chest_seg = contiguous_segment_containing_x(eroded_mid[min(511, max(0, y_sh_band))], collar_x)
    if chest_seg:
        chest_left_core = float(chest_seg[0]) - 9.5
        chest_right_core = float(chest_seg[1]) + 9.5
        raw_chest_w = chest_right_core - chest_left_core + 1.0
    else:
        raw_chest_w = max(148.0, waist_w * 1.34)
        chest_left_core = collar_x - 0.52 * raw_chest_w
    chest_core_w = float(np.clip(min(raw_chest_w, waist_w * 1.54), 138.0, 232.0))
    chest_left_core = max(chest_left_core, collar_x - 0.56 * chest_core_w)

    expected_sh_x = max(chest_left_core + 14.0, collar_x - 0.50 * chest_core_w)
    expected_sh_y = collar_y + 0.27 * spine_h

    s_x0 = max(0, int(collar_x - 0.62 * chest_core_w))
    s_x1 = max(s_x0 + 12, int(collar_x - 0.32 * chest_core_w))
    s_y0 = max(0, int(collar_y + 0.08 * spine_h))
    s_y1 = min(512, int(collar_y + 0.43 * spine_h))
    dark_sh = np.zeros_like(fg, dtype=np.uint8)
    dark_sh[s_y0:s_y1, s_x0:s_x1] = (
        fg[s_y0:s_y1, s_x0:s_x1]
        & (luma[s_y0:s_y1, s_x0:s_x1] < 64.0)
        & (chroma[s_y0:s_y1, s_x0:s_x1] < 28.0)
    ).astype(np.uint8)
    dark_sh = cv2.morphologyEx(
        dark_sh, cv2.MORPH_OPEN, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (7, 7))
    )

    nl_s, _lab_s, st_s, cent_s = cv2.connectedComponentsWithStats(dark_sh, connectivity=8)
    best_sh = None
    best_sh_score = -1e9
    for cid in range(1, nl_s):
        area = int(st_s[cid, cv2.CC_STAT_AREA])
        sw = int(st_s[cid, cv2.CC_STAT_WIDTH])
        sh = int(st_s[cid, cv2.CC_STAT_HEIGHT])
        scx, scy = float(cent_s[cid, 0]), float(cent_s[cid, 1])
        if 45 <= area <= 2600 and 7 <= sw <= 54 and 14 <= sh <= 96 and sh >= 0.90 * sw:
            dist_pen = 6.0 * abs(scx - expected_sh_x) + 4.0 * abs(scy - expected_sh_y)
            score = min(area, 700) - dist_pen - 2.0 * scx
            if score > best_sh_score:
                best_sh_score = score
                best_sh = (scx - 4.0, scy, 0.5 * float(max(sw + 12, sh)))

    if best_sh is not None:
        front_sh_x, front_sh_y, front_sh_r = best_sh
    else:
        front_sh_x = expected_sh_x - 3.0
        front_sh_y = expected_sh_y
        front_sh_r = 34.0

    front_sh_x = float(
        np.clip(front_sh_x, collar_x - 0.58 * chest_core_w, collar_x - 0.44 * chest_core_w)
    )

    full_chest_seg = contiguous_segment_containing_x(
        fg[min(511, max(0, int(front_sh_y)))], collar_x
    )
    if full_chest_seg:
        right_reach = min(float(full_chest_seg[1]) - collar_x, 0.52 * chest_core_w)
    else:
        right_reach = 0.45 * chest_core_w
    back_sh_x = collar_x + max(36.0, right_reach - 16.0)
    back_sh_y = front_sh_y - 8.0
    waist_seat_y = waist_tip_y - 0.185 * spine_h

    fys, fxs = np.where(fg)
    full_w = float(fxs.max() - fxs.min() + 1)
    full_h = float(fys.max() - fys.min() + 1)
    pad_s = min(1.0, 476.0 / max(120.0, full_w), 476.0 / max(120.0, full_h))
    mid_all_x = 0.5 * float(fxs.min() + fxs.max())
    mid_all_y = 0.5 * float(fys.min() + fys.max())
    tx = 256.0 - mid_all_x * pad_s
    ty = 256.0 - mid_all_y * pad_s

    warped = warp_rgba_to_512(rgba, pad_s, pad_s, tx, ty)

    def tr_pt(px: float, py: float) -> Tuple[float, float]:
        return (round(px * pad_s + tx, 1), round(py * pad_s + ty, 1))

    w_collar_x, w_collar_y = tr_pt(collar_x, collar_y)
    w_front_x, w_front_y = tr_pt(front_sh_x, front_sh_y)
    w_back_x, w_back_y = tr_pt(back_sh_x, back_sh_y)
    w_waist_x, w_waist_seat_y = tr_pt(waist_x, waist_seat_y)
    _, w_waist_tip_y = tr_pt(waist_x, waist_tip_y)
    w_spine_h = max(90.0, w_waist_tip_y - w_collar_y)
    w_chest_w = chest_core_w * pad_s
    w_waist_w = round(waist_w * pad_s, 1)

    s_spine = CANONICAL_SPINE_STAGE_H / w_spine_h
    s_chest = CANONICAL_CHEST_STAGE_W / max(80.0, w_chest_w)
    torso_stage_scale = float(np.clip(0.74 * s_spine + 0.26 * s_chest, 0.38, 0.76))

    dw = round(512.0 * torso_stage_scale)
    dx = round(CANONICAL_COLLAR_STAGE_X - w_collar_x * torso_stage_scale)
    dy = round(CANONICAL_COLLAR_STAGE_Y - w_collar_y * torso_stage_scale)

    return warped, {
        "stageScale": round(torso_stage_scale, 4),
        "stageBox": {"dx": dx, "dy": dy, "dw": dw, "dh": dw},
        "neckCollarSocket": {
            "x": w_collar_x,
            "y": w_collar_y,
            "width": round(collar_hole_w * pad_s, 1),
        },
        "frontShoulderSocket": {
            "x": w_front_x,
            "y": w_front_y,
            "radius": round(front_sh_r * pad_s, 1),
        },
        "backShoulderSocket": {"x": w_back_x, "y": w_back_y},
        "waistPlug": {
            "x": w_waist_x,
            "seatY": w_waist_seat_y,
            "tipY": w_waist_tip_y,
            "width": w_waist_w,
        },
    }


def process_arm_pair(
    raw_back: np.ndarray,
    orig_back: np.ndarray,
    raw_front: np.ndarray,
    orig_front: np.ndarray,
    bg_med: np.ndarray,
) -> Tuple[np.ndarray, Dict[str, Any], np.ndarray, Dict[str, Any]]:
    results = []
    ball_radii = []
    limb_spans = []

    for layer, raw_rgba, orig_rgb in [
        ("arm_back", raw_back, orig_back),
        ("arm_front", raw_front, orig_front),
    ]:
        rgba = heal_pinholes_and_punch_ink_enclosed_bg(raw_rgba, orig_rgb, bg_med)
        rgba = clean_disconnected_islands(rgba, keep_near_px=24, min_sub_area=95)

        fg = (rgba[:, :, 3] > 80).astype(np.uint8)
        ys, xs = np.where(fg > 0)
        if len(ys) == 0:
            results.append((rgba, 200.0, 144.0, 38.0, 260.0))
            ball_radii.append(38.0)
            limb_spans.append(260.0)
            continue

        y_min, y_max = int(ys.min()), int(ys.max())
        solid = flood_filled_solid_mask(fg)
        dist = cv2.distanceTransform(solid, cv2.DIST_L2, 5)

        y_sh_limit = min(512, y_min + max(95, int(0.44 * (y_max - y_min))))
        upper_dist = np.zeros_like(dist)
        upper_dist[y_min:y_sh_limit, :] = dist[y_min:y_sh_limit, :]
        by_idx, bx_idx = np.unravel_index(int(np.argmax(upper_dist)), upper_dist.shape)
        ball_cx, ball_cy = float(bx_idx), float(by_idx)
        r_ball = float(max(24.0, upper_dist[by_idx, bx_idx]))

        r = rgba[:, :, 0].astype(np.float32)
        g = rgba[:, :, 1].astype(np.float32)
        b = rgba[:, :, 2].astype(np.float32)
        chroma = np.maximum(np.maximum(np.abs(r - g), np.abs(g - b)), np.abs(r - b))
        luma = 0.299 * r + 0.587 * g + 0.114 * b

        yy, xx = np.ogrid[:512, :512]
        rad_sq = (xx - ball_cx) ** 2 + (yy - ball_cy) ** 2
        erased_peg = np.zeros(fg.shape, dtype=bool)
        if layer == "arm_back":
            cand = (
                (fg > 0)
                & (xx < ball_cx - 0.55 * r_ball)
                & (yy < ball_cy + 0.95 * r_ball)
                & (rad_sq > (0.98 * r_ball) ** 2)
                & ((dist < 0.68 * r_ball) | ((chroma < 28.0) & (luma < 148.0)))
                & (chroma < 34.0)
            )
            erased_peg |= cand
        else:
            cand = (
                (fg > 0)
                & (xx > ball_cx + 0.55 * r_ball)
                & (yy < ball_cy + 0.88 * r_ball)
                & (rad_sq > (1.02 * r_ball) ** 2)
                & (dist < 0.62 * r_ball)
                & (chroma < 32.0)
                & (luma < 152.0)
            )
            erased_peg |= cand

        if int(erased_peg.sum()) >= 20:
            rgba[erased_peg] = 0
            bevel_cut_edge_to_dark_ink(rgba, erased_peg)
            rgba = clean_disconnected_islands(rgba, keep_near_px=10, min_sub_area=110)
            fg = (rgba[:, :, 3] > 80).astype(np.uint8)
            solid = flood_filled_solid_mask(fg)
            dist = cv2.distanceTransform(solid, cv2.DIST_L2, 5)

        thick_ys, thick_xs = np.where(dist >= min(12.5, 0.36 * r_ball))
        if len(thick_ys) > 30:
            limb_h = float(np.percentile(thick_ys, 98) - ball_cy) + 14.0
            limb_dx = float(np.percentile(np.abs(thick_xs - ball_cx), 96))
            limb_span = max(165.0, math.hypot(0.55 * limb_dx, max(120.0, limb_h)))
        else:
            limb_span = max(175.0, float(y_max - ball_cy))

        fys, fxs = np.where(fg > 0)
        pad_s = min(
            1.0,
            476.0 / max(100.0, float(fxs.max() - fxs.min() + 1)),
            476.0 / max(100.0, float(fys.max() - fys.min() + 1)),
        )
        mid_x = 0.5 * float(fxs.min() + fxs.max())
        mid_y = 0.5 * float(fys.min() + fys.max())
        tx = 256.0 - mid_x * pad_s
        ty = 256.0 - mid_y * pad_s
        warped = warp_rgba_to_512(rgba, pad_s, pad_s, tx, ty)

        piv_off_x = (0.26 * r_ball) if layer == "arm_front" else (-0.08 * r_ball)
        piv_x = round((ball_cx + piv_off_x) * pad_s + tx, 1)
        piv_y = round((ball_cy + 0.04 * r_ball) * pad_s + ty, 1)

        results.append((warped, piv_x, piv_y, r_ball * pad_s, limb_span * pad_s))
        ball_radii.append(r_ball * pad_s)
        limb_spans.append(limb_span * pad_s)

    scales = []
    for rb, ls in zip(ball_radii, limb_spans):
        s_ball = TARGET_STAGE_ARM_BALL_R / max(24.0, rb)
        s_limb = 112.0 / max(155.0, ls)
        scales.append(0.50 * s_ball + 0.50 * s_limb)

    front_scale = float(np.clip(0.62 * scales[1] + 0.38 * scales[0], 0.34, 0.52))
    ratio_raw = scales[0] / max(0.1, scales[1])
    back_scale = float(np.clip(front_scale * 0.94 * np.clip(ratio_raw, 0.86, 1.14), 0.32, 0.50))

    w_back, bx, by, _, _ = results[0]
    w_front, fx, fy, _, _ = results[1]
    return (
        w_back,
        {"shoulderSocketX": bx, "shoulderSocketY": by, "stageScale": round(back_scale, 4)},
        w_front,
        {"shoulderSocketX": fx, "shoulderSocketY": fy, "stageScale": round(front_scale, 4)},
    )


def process_lower_body_layer(
    raw_rgba: np.ndarray, orig_rgb: np.ndarray, bg_med: np.ndarray, locomotion: str
) -> Tuple[np.ndarray, Dict[str, Any]]:
    rgba = heal_pinholes_and_punch_ink_enclosed_bg(raw_rgba, orig_rgb, bg_med)
    rgba = clean_disconnected_islands(rgba, keep_near_px=26, min_sub_area=120)

    fg = (rgba[:, :, 3] > 80).astype(np.uint8)
    ys, xs = np.where(fg > 0)
    if len(ys) == 0:
        return rgba, {}

    full_w = float(xs.max() - xs.min() + 1)
    full_h = float(ys.max() - ys.min() + 1)
    pad_s = min(1.0, 476.0 / max(120.0, full_w), 476.0 / max(120.0, full_h))
    mid_x = 0.5 * float(xs.min() + xs.max())
    mid_y = 0.5 * float(ys.min() + ys.max())
    tx = 256.0 - mid_x * pad_s
    ty = 256.0 - mid_y * pad_s
    warped = warp_rgba_to_512(rgba, pad_s, pad_s, tx, ty)

    alpha = (warped[:, :, 3] > 110).astype(np.uint8)
    probe_x = 308 if locomotion == "quadruped_centaur_34" else 256
    alt_probes = [probe_x, probe_x - 20, probe_x + 20, 256, 282, 328, 232]

    y_rim = None
    rim_xl, rim_xr = 190.0, 322.0
    for y in range(12, 310):
        row = alpha[y]
        if row.sum() < 48:
            continue
        padded = np.concatenate([[0], row, [0]])
        starts = np.where((padded[1:] == 1) & (padded[:-1] == 0))[0]
        ends = np.where((padded[1:] == 0) & (padded[:-1] == 1))[0] - 1
        for s, e in zip(starts, ends):
            w = e - s + 1
            if 58 <= w <= 248 and any(s + 6 <= px <= e - 6 for px in alt_probes):
                sub = alpha[min(511, y + 12)]
                if sub[s : e + 1].sum() >= 46:
                    y_rim = y
                    y_m = min(511, y + 13)
                    seg_m = contiguous_segment_containing_x(alpha[y_m] > 0, 0.5 * (s + e))
                    if seg_m and 58 <= (seg_m[1] - seg_m[0] + 1) <= 252:
                        rim_xl, rim_xr = float(seg_m[0]), float(seg_m[1])
                    else:
                        rim_xl, rim_xr = float(s), float(e)
                    break
        if y_rim is not None:
            break

    if y_rim is None:
        wys, _ = np.where(alpha > 0)
        y_rim = int(wys.min()) if len(wys) > 0 else 80

    cup_w = float(np.clip(rim_xr - rim_xl + 1.0, 82.0, 244.0))
    hip_x = 0.5 * (rim_xl + rim_xr)

    wr = warped[:, :, 0].astype(np.float32)
    wg = warped[:, :, 1].astype(np.float32)
    wb = warped[:, :, 2].astype(np.float32)
    wluma = 0.299 * wr + 0.587 * wg + 0.114 * wb
    wchroma = np.maximum(np.maximum(np.abs(wr - wg), np.abs(wg - wb)), np.abs(wr - wb))

    bx0 = max(0, int(hip_x - 0.42 * cup_w))
    bx1 = min(512, int(hip_x + 0.42 * cup_w) + 1)
    by0 = max(0, int(y_rim))
    by1 = min(512, int(y_rim + min(92.0, 0.65 * cup_w)))
    bowl_dark = (
        (alpha[by0:by1, bx0:bx1] > 0)
        & (wluma[by0:by1, bx0:bx1] < 62.0)
        & (wchroma[by0:by1, bx0:bx1] < 44.0)
    )
    dys, _ = np.where(bowl_dark)
    if len(dys) >= 25:
        bowl_bot_y = float(by0 + np.percentile(dys, 96))
    else:
        bowl_bot_y = float(y_rim) + 0.28 * cup_w

    hip_y = max(float(y_rim) + min(46.0, max(24.0, 0.24 * cup_w)), bowl_bot_y - 14.0)
    hip_y = min(hip_y, float(y_rim) + 56.0)
    mass_mult, collar_taper, is_hover = LOCOMOTION_PARAMS[locomotion]

    if locomotion == "biped_34":
        wys_all, _ = np.where(alpha > 0)
        leg_h512 = float(wys_all.max()) - hip_y if len(wys_all) > 0 else 340.0
        raw_leg_stage_scale = (BASE_STAGE_WAIST_W / cup_w) * mass_mult
        proj_leg_stage_h = leg_h512 * raw_leg_stage_scale
        if proj_leg_stage_h < 142.0:
            cup_w = cup_w * (proj_leg_stage_h / 142.0)
        elif proj_leg_stage_h > 176.0:
            cup_w = cup_w * (proj_leg_stage_h / 176.0)

    return warped, {
        "locomotion": locomotion,
        "rimTopY": round(float(y_rim), 1),
        "bowlBottomY": round(bowl_bot_y, 1),
        "hipSocketX": round(hip_x, 1),
        "hipSocketY": round(hip_y, 1),
        "cupOuterWidth": round(cup_w, 1),
        "massMultiplier": mass_mult,
        "collarTaper": collar_taper,
        "isHovering": is_hover,
    }


def slice_and_rig_5layer_34_kit(
    sheet_path: str,
    race_slug: str,
    archetype_id: str,
    out_dir: str,
    session,
    head_mode: str = "standard",
    locomotion: str = "biped_34",
) -> Tuple[Dict[str, str], Dict[str, Any]]:
    im = Image.open(sheet_path).convert("RGB")
    if im.size != (1536, 1024):
        im = im.resize((1536, 1024), Image.LANCZOS)
    arr = np.array(im)

    empty_cell = arr[540:990, 1060:1500].reshape(-1, 3)
    border = np.concatenate(
        [arr[10:500, 10], arr[10:500, 1525], empty_cell[::16]],
        axis=0,
    )
    bg_med = np.median(border, axis=0).astype(np.float32)
    bg_u8 = np.clip(np.round(bg_med), 0, 255).astype(np.uint8)

    orig_cells = {
        "head": arr[:512, :512].copy(),
        "torso": arr[:512, 512:1024].copy(),
        "arm_back": arr[:512, 1024:1536].copy(),
        "arm_front": arr[512:1024, :512].copy(),
        "lower_body": arr[512:1024, 512:1024].copy(),
    }

    raw_layers: Dict[str, np.ndarray] = {}
    os.makedirs(RAW_CACHE_DIR, exist_ok=True)
    for layer, cell_rgb in orig_cells.items():
        cache_p = os.path.join(RAW_CACHE_DIR, f"raw_{race_slug}_{layer}_{archetype_id}.png")
        if os.path.exists(cache_p):
            raw_layers[layer] = np.array(Image.open(cache_p).convert("RGBA"))
        else:
            if session is None:
                session = new_session("isnet-general-use")
            c_in = cell_rgb.copy()
            c_in[:2, :] = bg_u8
            c_in[-2:, :] = bg_u8
            c_in[:, :2] = bg_u8
            c_in[:, -2:] = bg_u8
            cut = extract_clean_alpha_from_studio_gray(c_in, bg_med, session)
            Image.fromarray(cut, mode="RGBA").save(cache_p, format="PNG", compress_level=1)
            raw_layers[layer] = cut

    w_head, head_cfg = process_head_layer(
        raw_layers["head"], orig_cells["head"], bg_med, archetype_id, head_mode
    )
    w_torso, torso_cfg = process_torso_layer(
        raw_layers["torso"], orig_cells["torso"], bg_med
    )
    w_ab, ab_cfg, w_af, af_cfg = process_arm_pair(
        raw_layers["arm_back"],
        orig_cells["arm_back"],
        raw_layers["arm_front"],
        orig_cells["arm_front"],
        bg_med,
    )
    w_lb, lb_cfg = process_lower_body_layer(
        raw_layers["lower_body"], orig_cells["lower_body"], bg_med, locomotion
    )

    os.makedirs(out_dir, exist_ok=True)
    saved: Dict[str, str] = {}
    for layer, out_arr in [
        ("head", w_head),
        ("torso", w_torso),
        ("arm_back", w_ab),
        ("arm_front", w_af),
        ("lower_body", w_lb),
    ]:
        out_p = os.path.join(out_dir, f"part_{race_slug}_{layer}_{archetype_id}.png")
        save_slim_rgba_png(out_arr, out_p)
        saved[layer] = out_p

    socket_entry: Dict[str, Any] = {
        "raceSlug": race_slug,
        "locomotion": locomotion,
        "head": head_cfg,
        "torso": torso_cfg,
        "arm_back": ab_cfg,
        "arm_front": af_cfg,
        "lower_body": lb_cfg,
    }
    return saved, socket_entry


# ============================================================================
# ACTIVE ASHFALL 5-LAYER 3/4-RIGHT REGISTRY — ALL 10 FACTIONS (80/80 KITS)
# ============================================================================
ASHFALL_5LAYER_34_KITS: List[Tuple[str, str, str, str, str]] = [
    # --- 1. Natürlich (8/8) ---
    ("natuerlich", "fuchs", "kit34_natuerlich_fuchs_", "standard", "biped_34"),
    ("natuerlich", "zebra", "kit34_natuerlich_zebra_", "standard", "quadruped_centaur_34"),
    ("natuerlich", "giraffe", "kit34_natuerlich_giraffe_", "standard", "quadruped_centaur_34"),
    ("natuerlich", "schlange", "kit34_natuerlich_schlange_", "standard", "serpentine_naga_34"),
    ("natuerlich", "nashorn", "kit34_natuerlich_nashorn_", "standard", "biped_34"),
    ("natuerlich", "gorilla", "kit34_natuerlich_gorilla_", "standard", "biped_34"),
    ("natuerlich", "loewe", "kit34_natuerlich_loewe_", "standard", "biped_34"),
    ("natuerlich", "elefant", "kit34_natuerlich_elefant_", "draping_front", "quadruped_centaur_34"),
    # --- 2. Pflanzlich (8/8) ---
    ("pflanzlich", "sporenpilz", "kit34_pflanzlich_sporenpilz_", "standard", "biped_34"),
    ("pflanzlich", "wuestenkaktus", "kit34_pflanzlich_wuestenkaktus_", "standard", "biped_34"),
    ("pflanzlich", "wurzeldorn", "kit34_pflanzlich_wurzeldorn_", "standard", "biped_34"),
    ("pflanzlich", "trauerweide", "kit34_pflanzlich_trauerweide_", "standard", "root_canopy_34"),
    ("pflanzlich", "lianenwuerger", "kit34_pflanzlich_lianenwuerger_", "standard", "biped_34"),
    ("pflanzlich", "blutrose", "kit34_pflanzlich_blutrose_", "standard", "biped_34"),
    ("pflanzlich", "venusfliegenfalle", "kit34_pflanzlich_venusfliegenfalle_", "standard", "root_canopy_34"),
    ("pflanzlich", "dorneneiche", "kit34_pflanzlich_dorneneiche_", "draping_front", "biped_34"),
    # --- 3. Mechanisch (8/8) ---
    ("mechanisch", "kettenpanzerlaeufer", "kit34_mechanisch_salvagebot_1798724579268.jpg", "standard", "tracked_crawler_34"),
    ("mechanisch", "schweissbrennerdrohne", "kit34_mechanisch_schweissbrennerdrohne_", "standard", "arachnid_walker_34"),
    ("mechanisch", "uhrwerkassassine", "kit34_mechanisch_uhrwerkassassine_", "standard", "biped_34"),
    ("mechanisch", "kreissaegenautomaton", "kit34_mechanisch_kreissaegenautomaton_", "standard", "biped_34"),
    ("mechanisch", "geschuetzzenturio", "kit34_mechanisch_geschuetzzenturio_", "standard", "biped_34"),
    ("mechanisch", "lichtbogenwaechter", "kit34_mechanisch_lichtbogenwaechter_", "standard", "biped_34"),
    ("mechanisch", "dampfkolbenkoloss", "kit34_mechanisch_dampfkolbenkoloss_", "standard", "biped_34"),
    ("mechanisch", "hochofengolem", "kit34_mechanisch_hochofengolem_", "standard", "biped_34"),
    # --- 4. Insekt (8/8) ---
    ("insekt", "nachtmotte", "kit34_insekt_nachtmotte_", "standard", "biped_34"),
    ("insekt", "ameisenloewe", "kit34_insekt_ameisenloewe_", "standard", "arachnid_walker_34"),
    ("insekt", "tausendfuessler", "kit34_insekt_tausendfuessler_", "standard", "serpentine_naga_34"),
    ("insekt", "hornisse", "kit34_insekt_hornisse_", "standard", "hover_rings_smoke_34"),
    ("insekt", "hirschkaefer", "kit34_insekt_hirschkaefer_", "standard", "arachnid_walker_34"),
    ("insekt", "vogelspinne", "kit34_insekt_vogelspinne_", "standard", "arachnid_walker_34"),
    ("insekt", "gottesanbeterin", "kit34_insekt_gottesanbeterin_", "standard", "arachnid_walker_34"),
    ("insekt", "skorpion", "kit34_insekt_skorpion_", "standard", "arachnid_walker_34"),
    # --- 5. Aquatisch (8/8) ---
    ("aquatisch", "muraene", "kit34_aquatisch_muraene_", "standard", "serpentine_naga_34"),
    ("aquatisch", "koenigskrabbe", "kit34_aquatisch_koenigskrabbe_", "standard", "arachnid_walker_34"),
    ("aquatisch", "panzerschildkroete", "kit34_aquatisch_panzerschildkroete_", "standard", "biped_34"),
    ("aquatisch", "hammerhai", "kit34_aquatisch_hammerhai_", "standard", "biped_34"),
    ("aquatisch", "tiefseeanglerfisch", "kit34_aquatisch_tiefseeanglerfisch_", "standard", "biped_34"),
    ("aquatisch", "krokodil", "kit34_aquatisch_krokodil_", "standard", "biped_34"),
    ("aquatisch", "riesenkrake", "kit34_aquatisch_riesenkrake_", "draping_front", "tentacle_mantle_34"),
    ("aquatisch", "weisserhai", "kit34_aquatisch_weisserhai_", "standard", "biped_34"),
    # --- 6. Drakonisch (8/8) ---
    ("drakonisch", "greifadler", "kit34_drakonisch_greifadler_", "standard", "quadruped_centaur_34"),
    ("drakonisch", "sturmkondor", "kit34_drakonisch_sturmkondor_", "standard", "biped_34"),
    ("drakonisch", "nachteule", "kit34_drakonisch_nachteule_", "standard", "biped_34"),
    ("drakonisch", "wyverndrache", "kit34_drakonisch_wyverndrache_", "standard", "biped_34"),
    ("drakonisch", "basilisk", "kit34_drakonisch_basilisk_", "standard", "serpentine_naga_34"),
    ("drakonisch", "vampirfledermaus", "kit34_drakonisch_vampirfledermaus_", "standard", "biped_34"),
    ("drakonisch", "schattenrabe", "kit34_drakonisch_schattenrabe_", "standard", "biped_34"),
    ("drakonisch", "knochengeier", "kit34_drakonisch_knochengeier_", "standard", "biped_34"),
    # --- 7. Biohacked (8/8) ---
    ("biohacked", "seuchentanktraeger", "kit34_biohacked_seuchentanktraeger_", "standard", "biped_34"),
    ("biohacked", "elektrohirnexperiment", "kit34_biohacked_elektrohirnexperiment_", "standard", "hover_rings_smoke_34"),
    ("biohacked", "vielaugenhomunkulus", "kit34_biohacked_vielaugenhomunkulus_", "standard", "biped_34"),
    ("biohacked", "aetzgiftmutant", "kit34_biohacked_aetzgiftmutant_", "standard", "tentacle_mantle_34"),
    ("biohacked", "fleischamalgam", "kit34_biohacked_fleischamalgam_", "standard", "biped_34"),
    ("biohacked", "saeurebluthybride", "kit34_biohacked_saeurebluthybride_", "standard", "biped_34"),
    ("biohacked", "knochenklingensubjekt", "kit34_biohacked_knochenklingensubjekt_", "standard", "biped_34"),
    ("biohacked", "stimmberserker", "kit34_biohacked_stimmberserker_", "standard", "biped_34"),
    # --- 8. Untot (8/8) ---
    ("untot", "vampirfuerst", "kit34_untot_vampirfuerst_", "standard", "biped_34"),
    ("untot", "gruftklingenritter", "kit34_untot_gruftklingenritter_", "standard", "biped_34"),
    ("untot", "bansheegeist", "kit34_untot_bansheegeist_", "standard", "hover_rings_smoke_34"),
    ("untot", "phylakteriumlich", "kit34_untot_phylakteriumlich_", "standard", "hover_rings_smoke_34"),
    ("untot", "mumienpriester", "kit34_untot_mumienpriester_", "standard", "biped_34"),
    ("untot", "henkerwiedergaenger", "kit34_untot_henkerwiedergaenger_", "standard", "biped_34"),
    ("untot", "knochenkoloss", "kit34_untot_knochenkoloss_", "standard", "biped_34"),
    ("untot", "seuchenghul", "kit34_untot_seuchenghul_", "standard", "biped_34"),
    # --- 9. Himmlisch (8/8) ---
    ("himmlisch", "glockenwaechter", "kit34_himmlisch_glockenwaechter_", "standard", "hover_rings_smoke_34"),
    ("himmlisch", "lichthirsch", "kit34_himmlisch_lichthirsch_", "standard", "quadruped_centaur_34"),
    ("himmlisch", "porzellaneule", "kit34_himmlisch_porzellaneule_", "standard", "biped_34"),
    ("himmlisch", "marmorkoloss", "kit34_himmlisch_marmorkoloss_", "standard", "biped_34"),
    ("himmlisch", "sonnenphoenix", "kit34_himmlisch_sonnenphoenix_", "standard", "hover_rings_smoke_34"),
    ("himmlisch", "alabastereinhorn", "kit34_himmlisch_alabastereinhorn_", "standard", "quadruped_centaur_34"),
    ("himmlisch", "ophanimseraph", "kit34_himmlisch_ophanimseraph_", "standard", "hover_rings_smoke_34"),
    ("himmlisch", "erzengelmonarch", "kit34_himmlisch_erzengelmonarch_", "standard", "biped_34"),
    # --- 10. Dämonisch (8/8) ---
    ("daemonisch", "spiegelimp", "kit34_daemonisch_spiegelimp_", "standard", "biped_34"),
    ("daemonisch", "samtspinne", "kit34_daemonisch_samtspinne_", "standard", "arachnid_walker_34"),
    ("daemonisch", "rauchthurifer", "kit34_daemonisch_rauchthurifer_", "standard", "hover_rings_smoke_34"),
    ("daemonisch", "klingenhetzer", "kit34_daemonisch_klingenhetzer_", "standard", "biped_34"),
    ("daemonisch", "schlundfuerst", "kit34_daemonisch_schlundfuerst_", "standard", "biped_34"),
    ("daemonisch", "abgrundviper", "kit34_daemonisch_abgrundviper_", "standard", "serpentine_naga_34"),
    ("daemonisch", "scharlachmarquis", "kit34_daemonisch_scharlachmarquis_", "standard", "biped_34"),
    ("daemonisch", "finsternistyrann", "kit34_daemonisch_finsternistyrann_", "standard", "biped_34"),
]


def resolve_sheet_file(prefix_or_name: str) -> str:
    direct = os.path.join(ARTIFACT_DIR, prefix_or_name)
    if os.path.exists(direct):
        return direct
    matches = sorted(glob.glob(os.path.join(ARTIFACT_DIR, f"{prefix_or_name}*.jpg")))
    assert matches, f"No artifact sheet matching {prefix_or_name} in {ARTIFACT_DIR}"
    return matches[-1]


def main() -> None:
    with open(SOCKETS_JSON_PATH, "r", encoding="utf-8") as f:
        sockets_doc = json.load(f)

    session = None
    valid_paths: Set[str] = set()
    active_map: Dict[str, Any] = {}

    for race_slug, arch_id, sheet_ref, h_mode, loco in ASHFALL_5LAYER_34_KITS:
        sheet_path = resolve_sheet_file(sheet_ref)
        print(f"[RIG v4.2] {race_slug}/{arch_id} ({loco}, head={h_mode})")
        saved, socket_entry = slice_and_rig_5layer_34_kit(
            sheet_path,
            race_slug,
            arch_id,
            OUT_PARTS,
            session,
            head_mode=h_mode,
            locomotion=loco,
        )
        active_map[arch_id] = socket_entry
        for p in saved.values():
            valid_paths.add(os.path.abspath(p))

    sockets_doc["schemaVersion"] = "ashfall-5layer-34-v4-dynamic-sockets"
    sockets_doc["stageReceivers34"]["neckCollar"] = {
        "x": int(CANONICAL_COLLAR_STAGE_X),
        "y": int(CANONICAL_COLLAR_STAGE_Y),
    }
    sockets_doc["active5LayerArchetypes"] = active_map
    with open(SOCKETS_JSON_PATH, "w", encoding="utf-8") as f:
        json.dump(sockets_doc, f, indent=2, ensure_ascii=False)
        f.write("\n")

    for existing in glob.glob(os.path.join(OUT_PARTS, "*.png")):
        if os.path.abspath(existing) not in valid_paths:
            os.remove(existing)

    for old_c in glob.glob(os.path.join(OUT_CREATURES, "*.png")):
        os.remove(old_c)

    total_kb = sum(os.path.getsize(p) for p in valid_paths) // 1024
    print(
        f"\nDONE! Active Ashfall 5-Layer 3/4 v4.2 sprites: {len(valid_paths)} "
        f"({len(active_map)} archetypes, {total_kb} KB total, avg {total_kb // max(1, len(valid_paths))} KB/layer)."
    )


if __name__ == "__main__":
    main()
