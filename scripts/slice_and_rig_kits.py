#!/usr/bin/env python3
"""
Aschenwald Modular 2x2 Sprite Kit Slicer, Gray-Studio De-Spiller, Master-Rig v2 Aligner & Slim RGBA Compressor.

1. Purges all legacy non-Master-Rig PNGs from `public/assets/parts/` and `public/assets/creatures/`.
2. Slices 1024x1024 2x2 modular creature sprite sheets generated on flat cool-gray (#C8D0D8)
   into canonical 512x512 RGBA PNGs in `public/assets/parts/part_<race>_<zone>_<archetype>.png`.
3. Compresses every output sprite as a slim 256-color paletted RGBA PNG (~30-45 KB) for instant mobile loading.
4. Measures exact outer V-collar edges & V-notch socket depth for all non-bipedal 3/4-front lower bodies.
"""

from __future__ import annotations

import glob
import os
from typing import Dict, List, Set, Tuple

import cv2
import numpy as np
from PIL import Image
from rembg import new_session, remove


def extract_clean_alpha_from_studio_gray(
    quad_rgb: np.ndarray, bg_color: np.ndarray, session
) -> np.ndarray:
    """
    Combines `rembg` (IS-Net) with exact studio-gray color distance matting and
    un-premultiplies `#C8D0D8` studio gray from semi-transparent black-ink edge pixels.
    """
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
    """Saves 512x512 RGBA as an optimized 8-bit paletted RGBA PNG (~30-45 KB, 4.5x smaller for mobile)."""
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
    For `draping_trunk` (e.g. Elefant), anchors the skull/jaw so the curled trunk & tusks
    drape below y=395 in front of the Torso chest!
    """
    mask = main_body_mask(rgba)
    ys, xs = np.where(mask)
    if len(ys) == 0:
        return rgba
    y_min, y_max = float(ys.min()), float(ys.max())

    if head_mode == "draping_trunk":
        cx = 0.5 * (float(np.percentile(xs, 3)) + float(np.percentile(xs, 97)))
        total_w = float(xs.max() - xs.min())
        s = float(np.clip(320.0 / max(180.0, total_w), 0.72, 0.92))
        tx = 256.0 - cx * s
        # Seat skull/ears around y=115..385 while curled trunk extends down to y=492 over upper chest
        ty = 492.0 - y_max * s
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
    s = float(np.clip(0.65 * s_skull + 0.35 * s_neck, 0.78, 1.06))
    if 440.0 - (y_max - y_min) * s < 12.0:
        s = min(s, (440.0 - 12.0) / max(1.0, y_max - y_min))

    tx = 256.0 - cx * s
    ty = 440.0 - y_max * s
    return warp_rgba_to_512(rgba, s, s, tx, ty)


def rig_torso_quadrant(rgba: np.ndarray) -> np.ndarray:
    """Pins Torso so collar top is at y=88, waist codpiece bottom is at y=483 (h=395), centered at x=256."""
    mask = main_body_mask(rgba)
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


def rig_arms_quadrant(rgba: np.ndarray) -> np.ndarray:
    """
    Splits Left Arm (x < 256) and Right Arm (x >= 256) and pins their upper-inner
    Shoulder Ball centers to exact canonical Master-Rig sockets: L=(118,120), R=(394,120).
    """
    out = np.zeros((512, 512, 4), dtype=np.uint8)
    for side in ("left", "right"):
        half = rgba.copy()
        if side == "left":
            half[:, 256:, :] = 0
            target_bx, target_by = 118.0, 120.0
        else:
            half[:, :256, :] = 0
            target_bx, target_by = 394.0, 120.0

        mask = main_body_mask(half, min_area=300)
        ys, xs = np.where(mask)
        if len(ys) == 0:
            continue
        y_min, y_max = float(ys.min()), float(ys.max())
        ball_band = mask[int(y_min) : min(512, int(y_min) + 86), :]
        bys, bxs = np.where(ball_band)
        if len(bxs) > 20:
            # Weight slightly toward the inner socket side so spiked outer pauldrons don't pull ball outward
            if side == "left":
                bx = 0.35 * float(bxs.min()) + 0.65 * float(bxs.max()) - 14.0
            else:
                bx = 0.65 * float(bxs.min()) + 0.35 * float(bxs.max()) + 14.0
            by = 0.5 * (float(bys.min()) + float(bys.max()))
        else:
            bx = 0.5 * (float(xs.min()) + float(xs.max()))
            by = y_min + 42.0

        s = float(np.clip(354.0 / max(200.0, y_max - y_min), 0.86, 1.14))
        tx = target_bx - bx * s
        ty = target_by - by * s
        warped_half = warp_rgba_to_512(half, s, s, tx, ty)

        ha = warped_half[:, :, 3:4].astype(np.float32) / 255.0
        oa = out[:, :, 3:4].astype(np.float32) / 255.0
        comb_a = ha + oa * (1.0 - ha)
        safe_a = np.maximum(comb_a, 1e-4)
        comb_rgb = (
            warped_half[:, :, :3].astype(np.float32) * ha
            + out[:, :, :3].astype(np.float32) * oa * (1.0 - ha)
        ) / safe_a
        out[:, :, :3] = np.clip(np.round(comb_rgb), 0, 255).astype(np.uint8)
        out[:, :, 3] = np.clip(np.round(comb_a[:, :, 0] * 255.0), 0, 255).astype(
            np.uint8
        )
    return out


def rig_legs_quadrant(rgba: np.ndarray, leg_mode: str = "biped") -> np.ndarray:
    """
    For `biped`: pins Pelvis Cup top to (x=256, y=63) and Feet baseline to y=460 (h=397).
    For `non_biped` (3/4 centaurs, serpents, arachnids, hovering abdomens): preserves natural
    512x512 quadrant proportions so explicit outer-collar hipSocketX/Y anchors dock cleanly!
    """
    mask = main_body_mask(rgba, min_area=350)
    if leg_mode != "biped":
        return rgba
    ys, xs = np.where(mask)
    if len(ys) == 0:
        return rgba
    y_min, y_max = float(ys.min()), float(ys.max())
    # Use ONLY top 18% pelvis rim for X centering so bushy fox/lion tails never pull hips sideways!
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


def measure_non_biped_collar_socket(rgba: np.ndarray) -> Tuple[float, float, float]:
    """
    Measures `(hipSocketX, hipSocketY, cupOuterWidth)` from the OUTER V-collar rim & dark bowl
    at the top of a 3/4-front centaur/arachnid/serpent/hover lower-body sprite.
    """
    alpha = rgba[:, :, 3] > 128
    ys, _ = np.where(alpha)
    if len(ys) == 0:
        return (256.0, 130.0, 140.0)
    y_top = int(ys.min())

    # Measure outer collar span across y = y_top + 14 .. y_top + 36 (restricting to top contiguous collar component)
    top_slice = alpha[y_top : min(512, y_top + 42), :]
    nl, labels, stats, _ = cv2.connectedComponentsWithStats(top_slice.astype(np.uint8))
    if nl > 1:
        best_c = 1 + int(np.argmax(stats[1:, cv2.CC_STAT_AREA]))
        collar_xs = np.where(labels[min(28, top_slice.shape[0] - 1), :] == best_c)[0]
        if len(collar_xs) < 20:
            _, collar_xs = np.where(labels == best_c)
    else:
        _, collar_xs = np.where(top_slice)

    xl, xr = float(collar_xs.min()), float(collar_xs.max())
    hip_x = round(0.5 * (xl + xr), 1)
    cup_w = round(max(95.0, xr - xl), 1)

    # Measure dark socket interior depth along column int(hip_x)
    cx_i = int(np.clip(round(hip_x), 0, 511))
    eroded = cv2.erode(alpha.astype(np.uint8), np.ones((11, 11), np.uint8)) > 0
    luma = (
        0.299 * rgba[:, :, 0]
        + 0.587 * rgba[:, :, 1]
        + 0.114 * rgba[:, :, 2]
    )
    band_dark = (
        eroded[y_top : min(512, y_top + 82), max(0, cx_i - 28) : min(512, cx_i + 29)]
        & (
            luma[
                y_top : min(512, y_top + 82), max(0, cx_i - 28) : min(512, cx_i + 29)
            ]
            < 30
        )
    )
    dys, _ = np.where(band_dark)
    if len(dys) > 10:
        hip_y = round(float(y_top + np.percentile(dys, 94)), 1)
    else:
        hip_y = round(float(y_top + 44.0), 1)

    return (hip_x, hip_y, cup_w)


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


def rig_single_34_arm_cell(rgba: np.ndarray, layer: str) -> Tuple[np.ndarray, float, float]:
    """
    Normalizes an isolated single 3/4-right arm cell (`arm_back` or `arm_front`) onto 512x512
    and pins its upper shoulder ball-joint center to canonical 3/4 coordinates:
    - `arm_back`:  shoulder pivot at (182.0, 144.0)
    - `arm_front`: shoulder pivot at (226.0, 144.0)
    """
    mask = main_body_mask(rgba, min_area=300)
    ys, xs = np.where(mask)
    if len(ys) == 0:
        return (rgba, 200.0, 144.0)

    y_min, y_max = float(ys.min()), float(ys.max())
    top_band = mask[int(y_min) : min(512, int(y_min) + 92), :]
    bys, bxs = np.where(top_band)
    if len(bxs) > 20:
        if layer == "arm_back":
            # Shoulder peg/ball sits on the upper-left side of arm_back
            bx = float(np.percentile(bxs, 36))
        else:
            # Shoulder ball sits under the pauldron cap on arm_front
            bx = float(np.percentile(bxs, 54))
        by = float(np.percentile(bys, 50)) + y_min if bys.max() < 100 and y_min > 0 else float(np.median(np.where(mask)[0][:200]))
        # Use direct row coordinate inside full 512 mask:
        full_bys, full_bxs = np.where(
            mask & (np.arange(512)[:, None] < int(y_min) + 92)
        )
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


def slice_and_rig_5layer_34_kit(
    sheet_path: str,
    race_slug: str,
    archetype_id: str,
    out_dir: str,
    session,
    head_mode: str = "standard",
    leg_mode: str = "biped",
) -> Dict[str, str]:
    """
    Slices a 1536x1024 (3x2 square cells) Ashfall 5-Layer 3/4-Right kit sheet into:
      - `part_<race>_head_<arch>.png`       (Cell 0,0)
      - `part_<race>_torso_<arch>.png`      (Cell 1,0)
      - `part_<race>_arm_back_<arch>.png`   (Cell 2,0)
      - `part_<race>_arm_front_<arch>.png`  (Cell 0,1)
      - `part_<race>_lower_body_<arch>.png` (Cell 1,1)
    """
    im = Image.open(sheet_path).convert("RGB")
    if im.size != (1536, 1024):
        im = im.resize((1536, 1024), Image.LANCZOS)
    arr = np.array(im)

    # Sample background directly from border + empty calibration cell (2,1)
    empty_cell = arr[540:990, 1060:1500].reshape(-1, 3)
    border = np.concatenate(
        [arr[0, :], arr[-1, :], arr[:, 0], arr[:, -1], empty_cell[::16]],
        axis=0,
    )
    bg_med = np.median(border, axis=0).astype(np.float32)

    cells = {
        "head": arr[:512, :512],
        "torso": arr[:512, 512:1024],
        "arm_back": arr[:512, 1024:1536],
        "arm_front": arr[512:1024, :512],
        "lower_body": arr[512:1024, 512:1024],
    }

    os.makedirs(out_dir, exist_ok=True)
    saved: Dict[str, str] = {}

    for layer, cell_rgb in cells.items():
        part_file = f"part_{race_slug}_{layer}_{archetype_id}.png"
        out_path = os.path.join(out_dir, part_file)

        clean_rgba = extract_clean_alpha_from_studio_gray(cell_rgb, bg_med, session)
        clean_rgba = punch_enclosed_slate_holes(clean_rgba, bg_med)

        if layer == "head":
            rigged_rgba = rig_head_quadrant(clean_rgba, head_mode=head_mode)
        elif layer == "torso":
            rigged_rgba = rig_torso_quadrant(clean_rgba)
        elif layer in ("arm_back", "arm_front"):
            rigged_rgba, sx, sy = rig_single_34_arm_cell(clean_rgba, layer)
            print(
                f"  [ARM-SOCKET]     {archetype_id}/{layer:10s}: shoulderSocket=({sx}, {sy})"
            )
        else:
            rigged_rgba = rig_legs_quadrant(clean_rgba, leg_mode=leg_mode)
            hx, hy, cw = measure_non_biped_collar_socket(rigged_rgba)
            print(
                f"  [PELVIS-SOCKET]  {archetype_id}/lower_body: hipSocketX={hx}, hipSocketY={hy}, cupOuterW={cw}"
            )

        save_slim_rgba_png(rigged_rgba, out_path)
        saved[layer] = out_path

    return saved


if __name__ == "__main__":
    session = new_session("isnet-general-use")
    ARTIFACT_DIR = "/home/antigravity/.gemini/jetski/brain/v1/default/jetski_remote_agents_3p_devbox/fe93d8df-8cf0-4c58-93fc-6117598b184a"
    OUT_PARTS = "public/assets/parts"
    OUT_CREATURES = "public/assets/creatures"

    # === ASHFALL 5-LAYER 3/4-RIGHT ROLLOUT — SCHRITT 2: 1-KIT SMOKE-TEST ===
    # (race_slug, archetype_id, jpg_filename, head_mode, leg_mode)
    ashfall_5layer_34_kits: List[Tuple[str, str, str, str, str]] = [
        (
            "mechanisch",
            "kettenpanzerlaeufer",
            "kit34_mechanisch_salvagebot_1798724579268.jpg",
            "standard",
            "non_biped",
        ),
    ]

    valid_paths: Set[str] = set()

    for race_slug, arch_id, fname, h_mode, l_mode in ashfall_5layer_34_kits:
        kit_path = os.path.join(ARTIFACT_DIR, fname)
        assert os.path.exists(kit_path), f"Missing 5-layer 3/4 kit sheet: {kit_path}"
        res = slice_and_rig_5layer_34_kit(
            kit_path,
            race_slug,
            arch_id,
            OUT_PARTS,
            session,
            head_mode=h_mode,
            leg_mode=l_mode,
        )
        for layer, p in res.items():
            valid_paths.add(os.path.abspath(p))
            print(f"  -> Saved {os.path.basename(p)} ({os.path.getsize(p) // 1024} KB)")

    for existing in glob.glob(os.path.join(OUT_PARTS, "*.png")):
        if os.path.abspath(existing) not in valid_paths:
            os.remove(existing)

    for old_c in glob.glob(os.path.join(OUT_CREATURES, "*.png")):
        os.remove(old_c)

    total_kb = sum(os.path.getsize(p) for p in valid_paths) // 1024
    print(
        f"\nDONE! Active Ashfall 5-Layer 3/4 sprites: {len(valid_paths)} ({total_kb} KB total, avg {total_kb // max(1, len(valid_paths))} KB/layer)."
    )


