#!/usr/bin/env python3
"""
ASHFALL Modular 3x2 (5-Layer 3/4-Right) Sprite Kit Slicer, Gray-Studio De-Spiller,
Socket Calibrator & Slim RGBA Compressor.

Slices 1536x1024 (3x2 square 512x512 cells) sprite sheets generated on flat #C8D0D8
into canonical 512x512 RGBA PNGs in `public/assets/parts/`:
  - `part_<race>_head_<arch>.png`       (Cell 0,0 -> Layer 4)
  - `part_<race>_torso_<arch>.png`      (Cell 1,0 -> Layer 3)
  - `part_<race>_arm_back_<arch>.png`   (Cell 2,0 -> Layer 1)
  - `part_<race>_arm_front_<arch>.png`  (Cell 0,1 -> Layer 5)
  - `part_<race>_lower_body_<arch>.png` (Cell 1,1 -> Layer 2)

Automatically updates `src/fusion/rigSockets34Config.json` with measured socket anchors.
"""

from __future__ import annotations

import glob
import json
import os
from typing import Any, Dict, List, Set, Tuple

import cv2
import numpy as np
from PIL import Image
from rembg import new_session, remove

ARTIFACT_DIR = "/home/antigravity/.gemini/jetski/brain/v1/default/jetski_remote_agents_3p_devbox/fe93d8df-8cf0-4c58-93fc-6117598b184a"
OUT_PARTS = "public/assets/parts"
OUT_CREATURES = "public/assets/creatures"
SOCKETS_JSON_PATH = "src/fusion/rigSockets34Config.json"
MANIFEST_CACHE_PATH = os.path.join(ARTIFACT_DIR, "scratch", "sliced_5layer_cache.json")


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


def punch_enclosed_slate_holes(rgba: np.ndarray, bg_med: np.ndarray) -> np.ndarray:
    """Punches out enclosed neutral #C8D0D8 background islands trapped inside claws, wheels, or root loops."""
    arr = rgba.copy().astype(np.int16)
    r, g, b, a = arr[:, :, 0], arr[:, :, 1], arr[:, :, 2], arr[:, :, 3]
    dist = np.sqrt(
        (r - float(bg_med[0])) ** 2
        + (g - float(bg_med[1])) ** 2
        + (b - float(bg_med[2])) ** 2
    )
    chroma = np.maximum(np.maximum(np.abs(r - g), np.abs(g - b)), np.abs(r - b))
    trapped = (a > 80) & (dist < 16.5) & (chroma < 16)
    if int(trapped.sum()) > 18:
        rgba = rgba.copy()
        rgba[trapped, 3] = 0
        rgba[trapped, :3] = 0
    return rgba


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


def main_body_mask(rgba: np.ndarray, min_area: int = 500) -> np.ndarray:
    """Returns solid foreground mask containing only substantial anatomical components."""
    raw = rgba[:, :, 3] > 80
    num_l, labels, stats, _ = cv2.connectedComponentsWithStats(
        raw.astype(np.uint8), connectivity=8
    )
    out = np.zeros_like(raw)
    for i in range(1, num_l):
        if stats[i, cv2.CC_STAT_AREA] >= min_area:
            out |= labels == i
    keep_zone = (
        cv2.dilate(out.astype(np.uint8), np.ones((7, 7), np.uint8), iterations=1) > 0
    )
    rgba[~keep_zone] = 0
    return out


def rig_head_quadrant(rgba: np.ndarray, head_mode: str = "standard") -> np.ndarray:
    """
    Pins Head so neck plug bottom is at exact (x=256, y=440), normalizing scale by the
    eroded solid cranium/face core (excluding thin horns, antlers, antennae, or ear tips).
    For `draping_front` (e.g. Elefant trunk, Dornen-Eiche moss beard), detects the dark neutral
    cylindrical neck-plug directly so the plug seats at (256, 434) while trunk/beard drapes below!
    """
    mask = main_body_mask(rgba, min_area=180)
    ys, xs = np.where(mask)
    if len(ys) == 0:
        return rgba
    y_min, y_max = float(ys.min()), float(ys.max())

    if head_mode == "draping_front":
        r = rgba[:, :, 0].astype(np.int16)
        g = rgba[:, :, 1].astype(np.int16)
        b = rgba[:, :, 2].astype(np.int16)
        chroma = np.maximum(np.maximum(np.abs(r - g), np.abs(g - b)), np.abs(r - b))
        luma = 0.299 * r + 0.587 * g + 0.114 * b
        # Cylindrical dark iron-gray neck plug lies in lower half, low chroma, moderate-dark luma
        plug_cand = (
            mask
            & (np.arange(512)[:, None] > int(y_min + 0.52 * (y_max - y_min)))
            & (chroma < 22)
            & (luma < 125)
        )
        nl, plabels, pstats, _ = cv2.connectedComponentsWithStats(
            plug_cand.astype(np.uint8)
        )
        best_plug = None
        best_area = 0
        for i in range(1, nl):
            area = int(pstats[i, cv2.CC_STAT_AREA])
            pw = int(pstats[i, cv2.CC_STAT_WIDTH])
            ph = int(pstats[i, cv2.CC_STAT_HEIGHT])
            if 260 <= area <= 6500 and 24 <= pw <= 115 and ph >= 18:
                if area > best_area:
                    best_area = area
                    best_plug = plabels == i
        if best_plug is not None:
            pys, pxs = np.where(best_plug)
            cx = 0.5 * (float(np.percentile(pxs, 5)) + float(np.percentile(pxs, 95)))
            plug_bottom = float(np.percentile(pys, 98))
            total_w = float(np.percentile(xs, 98) - np.percentile(xs, 2))
            s = float(np.clip(275.0 / max(175.0, total_w), 0.72, 0.94))
            tx = 250.0 - cx * s
            ty = 428.0 - plug_bottom * s
            return warp_rgba_to_512(rgba, s, s, tx, ty)

        cx = 0.5 * (float(np.percentile(xs, 5)) + float(np.percentile(xs, 95)))
        total_w = float(xs.max() - xs.min())
        s = float(np.clip(290.0 / max(180.0, total_w), 0.72, 0.92))
        tx = 256.0 - cx * s
        ty = 472.0 - y_max * s
        return warp_rgba_to_512(rgba, s, s, tx, ty)

    if head_mode == "floating":
        cx = 0.5 * (float(np.percentile(xs, 5)) + float(np.percentile(xs, 95)))
        span = max(float(xs.max() - xs.min()), float(y_max - y_min))
        s = float(np.clip(248.0 / max(150.0, span), 0.76, 1.05))
        tx = 256.0 - cx * s
        ty = 404.0 - y_max * s
        return warp_rgba_to_512(rgba, s, s, tx, ty)

    neck_band = mask[max(0, int(y_max) - 36) : int(y_max) - 6, :]
    _, nxs = np.where(neck_band)
    if len(nxs) > 20:
        cx = 0.5 * (float(np.percentile(nxs, 5)) + float(np.percentile(nxs, 95)))
        neck_w = float(np.percentile(nxs, 97) - np.percentile(nxs, 3))
    else:
        cx = 0.5 * (float(xs.min()) + float(xs.max()))
        neck_w = 78.0

    eroded_skull = cv2.erode(
        mask.astype(np.uint8), cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (15, 15))
    )
    skull_only = (eroded_skull > 0) & (np.arange(512)[:, None] < int(y_max) - 44)
    _, sxs_arr = np.where(skull_only)
    if len(sxs_arr) > 80:
        skull_w = float(np.percentile(sxs_arr, 97) - np.percentile(sxs_arr, 3)) + 14.0
        s_skull = 152.0 / max(110.0, skull_w)
    else:
        s_skull = 1.0

    s_neck = 76.0 / max(48.0, neck_w)
    s = float(np.clip(0.65 * s_skull + 0.35 * s_neck, 0.76, 1.06))
    if 440.0 - (y_max - y_min) * s < 12.0:
        s = min(s, (440.0 - 12.0) / max(1.0, y_max - y_min))

    tx = 256.0 - cx * s
    ty = 440.0 - y_max * s
    return warp_rgba_to_512(rgba, s, s, tx, ty)


def rig_torso_quadrant(rgba: np.ndarray) -> np.ndarray:
    """Pins Torso so collar top is at y=88, waist codpiece bottom is at y=483 (h=395), centered at x=256."""
    mask = main_body_mask(rgba, min_area=250)
    ys, xs = np.where(mask)
    if len(ys) == 0:
        return rgba
    y_min, y_max = float(ys.min()), float(ys.max())
    core_band = mask[int(y_min + 20) : int(y_min + 140), :]
    _, cxs = np.where(core_band)
    cx = (
        0.5 * (float(cxs.min()) + float(cxs.max()))
        if len(cxs) > 20
        else 0.5 * (float(xs.min()) + float(xs.max()))
    )
    sy = float(np.clip(395.0 / max(200.0, y_max - y_min), 0.85, 1.18))
    sx = sy
    tx = 256.0 - cx * sx
    ty = 88.0 - y_min * sy
    return warp_rgba_to_512(rgba, sx, sy, tx, ty)


def rig_single_34_arm_cell(rgba: np.ndarray, layer: str) -> Tuple[np.ndarray, float, float]:
    """
    Normalizes an isolated single 3/4-right arm cell (`arm_back` or `arm_front`) onto 512x512
    and pins its upper shoulder ball-joint center to canonical 3/4 coordinates:
    - `arm_back`:  shoulder pivot at (182.0, 144.0)
    - `arm_front`: shoulder pivot at (226.0, 144.0)
    """
    mask = main_body_mask(rgba, min_area=220)
    ys, xs = np.where(mask)
    if len(ys) == 0:
        return (rgba, 200.0, 144.0)

    y_min, y_max = float(ys.min()), float(ys.max())
    top_band = mask & (np.arange(512)[:, None] < int(y_min) + 92)
    full_bys, full_bxs = np.where(top_band)
    if len(full_bxs) > 20:
        bx = float(np.percentile(full_bxs, 38 if layer == "arm_back" else 54))
        by = float(np.percentile(full_bys, 52))
    else:
        bx = 0.5 * (float(xs.min()) + float(xs.max()))
        by = y_min + 44.0

    target_x = 182.0 if layer == "arm_back" else 226.0
    target_y = 144.0
    span_h = max(180.0, y_max - y_min)
    s = float(np.clip(336.0 / span_h, 0.84, 1.14))
    tx = target_x - bx * s
    ty = target_y - by * s
    warped = warp_rgba_to_512(rgba, s, s, tx, ty)
    return (warped, target_x, target_y)


def rig_legs_quadrant(rgba: np.ndarray, leg_mode: str = "biped") -> np.ndarray:
    """
    For `biped`: pins Pelvis Cup top to (x=256, y=63) and Feet baseline to y=460 (h=397).
    For `non_biped` (3/4 centaurs, serpents, arachnids, roots, tentacles, tracked, hovering):
    preserves natural 512x512 quadrant proportions so explicit outer-collar hipSocketX/Y anchors dock cleanly!
    """
    mask = main_body_mask(rgba, min_area=240)
    if leg_mode != "biped":
        return rgba
    ys, xs = np.where(mask)
    if len(ys) == 0:
        return rgba
    y_min, y_max = float(ys.min()), float(ys.max())
    pelvis_band = mask[int(y_min) : min(512, int(y_min + (y_max - y_min) * 0.18)), :]
    _, pxs = np.where(pelvis_band)
    cx = (
        0.5 * (float(pxs.min()) + float(pxs.max()))
        if len(pxs) > 20
        else 0.5 * (float(xs.min()) + float(xs.max()))
    )
    sy = float(np.clip(397.0 / max(220.0, y_max - y_min), 0.85, 1.18))
    sx = sy
    tx = 256.0 - cx * sx
    ty = 63.0 - y_min * sy
    return warp_rgba_to_512(rgba, sx, sy, tx, ty)


def measure_collar_socket(
    rgba: np.ndarray, locomotion: str = "biped_34"
) -> Tuple[float, float, float]:
    """
    Measures `(hipSocketX, hipSocketY, cupOuterWidth)` by scanning from top downward for the
    first horizontal contiguous collar rim (`64..225 px` wide) overlapping the pelvic axis.
    Immune to high scorpion tails AND immune to pitch-black lower bodies.
    """
    alpha = (rgba[:, :, 3] > 128).astype(np.uint8)
    probe_x = 305 if locomotion == "quadruped_centaur_34" else 260
    alt_probes = [probe_x, probe_x - 16, probe_x + 16, 256, 280, 325]

    y_rim = None
    rim_xl, rim_xr = 190.0, 322.0
    for y in range(36, 310):
        row = alpha[y]
        if row.sum() < 55:
            continue
        padded = np.concatenate([[0], row, [0]])
        starts = np.where((padded[1:] == 1) & (padded[:-1] == 0))[0]
        ends = np.where((padded[1:] == 0) & (padded[:-1] == 1))[0] - 1
        for s, e in zip(starts, ends):
            w = e - s + 1
            if 64 <= w <= 225 and any(s + 8 <= px <= e - 8 for px in alt_probes):
                sub = alpha[min(511, y + 12)]
                if sub[s : e + 1].sum() >= 50:
                    y_rim = y
                    y_m = min(511, y + 16)
                    p2 = np.concatenate([[0], alpha[y_m], [0]])
                    s2 = np.where((p2[1:] == 1) & (p2[:-1] == 0))[0]
                    e2 = np.where((p2[1:] == 0) & (p2[:-1] == 1))[0] - 1
                    if len(s2) > 0:
                        mid_prev = 0.5 * (s + e)
                        best_seg = min(
                            zip(s2, e2),
                            key=lambda se: abs(0.5 * (se[0] + se[1]) - mid_prev),
                        )
                        if 64 <= (best_seg[1] - best_seg[0] + 1) <= 235:
                            rim_xl, rim_xr = float(best_seg[0]), float(best_seg[1])
                        else:
                            rim_xl, rim_xr = float(s), float(e)
                    else:
                        rim_xl, rim_xr = float(s), float(e)
                    break
        if y_rim is not None:
            break

    if y_rim is None:
        ys, _ = np.where(alpha > 0)
        if len(ys) == 0:
            return (256.0, 120.0, 140.0)
        y_rim = int(ys.min())

    cup_w = round(max(92.0, rim_xr - rim_xl), 1)
    hip_x = round(0.5 * (rim_xl + rim_xr), 1)
    hip_y = round(float(y_rim) + min(52.0, max(34.0, 0.31 * cup_w)), 1)
    return (hip_x, hip_y, cup_w)


LOCOMOTION_META: Dict[str, Tuple[str, float, float, bool]] = {
    # profile_name: (leg_mode, massMultiplier, collarTaper, isHovering)
    "biped_34": ("biped", 1.0, 1.04, False),
    "tracked_crawler_34": ("non_biped", 1.34, 1.22, False),
    "quadruped_centaur_34": ("non_biped", 1.35, 1.24, False),
    "serpentine_naga_34": ("non_biped", 1.28, 1.20, False),
    "root_canopy_34": ("non_biped", 1.32, 1.22, False),
    "arachnid_walker_34": ("non_biped", 1.34, 1.24, False),
    "tentacle_mantle_34": ("non_biped", 1.30, 1.22, False),
    "hover_rings_smoke_34": ("non_biped", 1.14, 1.08, True),
}


def remove_tiny_disconnected_islands(rgba: np.ndarray, min_keep_area: int = 450) -> np.ndarray:
    mask = (rgba[:, :, 3] > 20).astype(np.uint8)
    nl, labels, stats, _ = cv2.connectedComponentsWithStats(mask, connectivity=8)
    if nl > 2:
        max_area = int(stats[1:, cv2.CC_STAT_AREA].max())
        out = rgba.copy()
        for i in range(1, nl):
            area = int(stats[i, cv2.CC_STAT_AREA])
            if area < min_keep_area and area < max_area * 0.05:
                out[labels == i] = 0
        return out
    return rgba


def slice_and_rig_5layer_34_kit(
    sheet_path: str,
    race_slug: str,
    archetype_id: str,
    out_dir: str,
    session,
    head_mode: str = "standard",
    locomotion: str = "biped_34",
) -> Tuple[Dict[str, str], Dict[str, Any]]:
    leg_mode, mass_mult, collar_taper, is_hover = LOCOMOTION_META[locomotion]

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

    cells = {
        "head": arr[:512, :512].copy(),
        "torso": arr[:512, 512:1024].copy(),
        "arm_back": arr[:512, 1024:1536].copy(),
        "arm_front": arr[512:1024, :512].copy(),
        "lower_body": arr[512:1024, 512:1024].copy(),
    }

    os.makedirs(out_dir, exist_ok=True)
    saved: Dict[str, str] = {}
    hx, hy, cw = 254.0, 114.0, 188.0

    for layer, cell_rgb in cells.items():
        # Erase any faint 1-2px 3x2 grid divider lines near cell boundaries
        cell_rgb[:6, :] = bg_u8
        cell_rgb[-6:, :] = bg_u8
        cell_rgb[:, :6] = bg_u8
        cell_rgb[:, -6:] = bg_u8

        part_file = f"part_{race_slug}_{layer}_{archetype_id}.png"
        out_path = os.path.join(out_dir, part_file)

        clean_rgba = extract_clean_alpha_from_studio_gray(cell_rgb, bg_med, session)
        clean_rgba = punch_enclosed_slate_holes(clean_rgba, bg_med)

        if layer == "head":
            rigged_rgba = rig_head_quadrant(clean_rgba, head_mode=head_mode)
        elif layer == "torso":
            rigged_rgba = rig_torso_quadrant(clean_rgba)
        elif layer in ("arm_back", "arm_front"):
            rigged_rgba, _, _ = rig_single_34_arm_cell(clean_rgba, layer)
        else:
            rigged_rgba = rig_legs_quadrant(clean_rgba, leg_mode=leg_mode)
            hx, hy, cw = measure_collar_socket(rigged_rgba, locomotion=locomotion)

        rigged_rgba = remove_tiny_disconnected_islands(
            rigged_rgba, min_keep_area=110 if layer == "head" else 450
        )
        save_slim_rgba_png(rigged_rgba, out_path)
        saved[layer] = out_path

    if locomotion == "biped_34":
        hx_clamped = float(np.clip(hx, 238.0, 274.0))
        hy_clamped = float(np.clip(hy, 102.0, 126.0))
        lower_cfg = {
            "locomotion": "biped_34",
            "hipSocketX": hx_clamped,
            "hipSocketY": hy_clamped,
            "cupOuterWidth": 192.0,
            "massMultiplier": 1.0,
            "collarTaper": 1.0,
            "isHovering": False,
        }
    else:
        lower_cfg = {
            "locomotion": locomotion,
            "hipSocketX": hx,
            "hipSocketY": hy,
            "cupOuterWidth": cw,
            "massMultiplier": mass_mult,
            "collarTaper": collar_taper,
            "isHovering": is_hover,
        }

    socket_entry: Dict[str, Any] = {
        "raceSlug": race_slug,
        "locomotion": locomotion,
        "head": {
            "neckPlugX": 238.0,
            "neckPlugY": 398.0,
            "stageBox": {"dx": 170, "dy": 36, "dw": 192, "dh": 192},
            "isFloating": head_mode == "floating",
        },
        "torso": {
            "stageBox": {"dx": 136, "dy": 128, "dw": 240, "dh": 240},
        },
        "arm_back": {
            "shoulderSocketX": 156.0,
            "shoulderSocketY": 138.0,
            "stageScale": 0.44,
        },
        "arm_front": {
            "shoulderSocketX": 248.0,
            "shoulderSocketY": 148.0,
            "stageScale": 0.46,
        },
        "lower_body": lower_cfg,
    }
    return saved, socket_entry


# ============================================================================
# ACTIVE ASHFALL 5-LAYER 3/4-RIGHT REGISTRY — ALL 10 FACTIONS (80/80 KITS)
# (race_slug, archetype_id, jpg_prefix_or_filename, head_mode, locomotion)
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

    cache: Dict[str, Any] = {}
    if os.path.exists(MANIFEST_CACHE_PATH):
        try:
            with open(MANIFEST_CACHE_PATH, "r", encoding="utf-8") as f:
                cache = json.load(f)
        except Exception:
            cache = {}

    session = None
    valid_paths: Set[str] = set()
    active_map: Dict[str, Any] = sockets_doc.get("active5LayerArchetypes", {})

    for race_slug, arch_id, sheet_ref, h_mode, loco in ASHFALL_5LAYER_34_KITS:
        sheet_path = resolve_sheet_file(sheet_ref)
        sheet_key = f"{os.path.basename(sheet_path)}|{h_mode}|{loco}"
        expected_files = [
            os.path.join(OUT_PARTS, f"part_{race_slug}_{layer}_{arch_id}.png")
            for layer in ("head", "torso", "arm_back", "arm_front", "lower_body")
        ]

        if (
            arch_id == "kettenpanzerlaeufer"
            and all(os.path.exists(p) for p in expected_files)
            and arch_id in active_map
        ):
            for p in expected_files:
                valid_paths.add(os.path.abspath(p))
            continue

        if (
            cache.get(arch_id, {}).get("key") == sheet_key
            and all(os.path.exists(p) for p in expected_files)
            and arch_id in active_map
        ):
            for p in expected_files:
                valid_paths.add(os.path.abspath(p))
            continue

        if session is None:
            session = new_session("isnet-general-use")

        print(f"[SLICE 3/4] {race_slug}/{arch_id} ({loco}, head={h_mode}) <- {os.path.basename(sheet_path)}")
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
        cache[arch_id] = {"key": sheet_key}
        lb = socket_entry["lower_body"]
        print(
            f"  -> Lower socket: hip=({lb['hipSocketX']}, {lb['hipSocketY']}), cupW={lb['cupOuterWidth']}"
        )
        for p in saved.values():
            valid_paths.add(os.path.abspath(p))

    sockets_doc["active5LayerArchetypes"] = active_map
    with open(SOCKETS_JSON_PATH, "w", encoding="utf-8") as f:
        json.dump(sockets_doc, f, indent=2, ensure_ascii=False)
        f.write("\n")

    os.makedirs(os.path.dirname(MANIFEST_CACHE_PATH), exist_ok=True)
    with open(MANIFEST_CACHE_PATH, "w", encoding="utf-8") as f:
        json.dump(cache, f, indent=2)

    for existing in glob.glob(os.path.join(OUT_PARTS, "*.png")):
        if os.path.abspath(existing) not in valid_paths:
            os.remove(existing)

    for old_c in glob.glob(os.path.join(OUT_CREATURES, "*.png")):
        os.remove(old_c)

    total_kb = sum(os.path.getsize(p) for p in valid_paths) // 1024
    print(
        f"\nDONE! Active Ashfall 5-Layer 3/4 sprites: {len(valid_paths)} ({len(active_map)} archetypes, {total_kb} KB total, avg {total_kb // max(1, len(valid_paths))} KB/layer)."
    )


if __name__ == "__main__":
    main()
