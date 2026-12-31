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


def slice_and_rig_kit(
    sheet_path: str,
    race_slug: str,
    archetype_id: str,
    out_dir: str,
    session,
    head_mode: str = "standard",
    leg_mode: str = "biped",
    skip_legs: bool = False,
) -> Dict[str, str]:
    """Slices a 1024x1024 2x2 kit sheet and writes slim rigged 512x512 RGBA PNGs to `out_dir`."""
    im = Image.open(sheet_path).convert("RGB")
    if im.size != (1024, 1024):
        im = im.resize((1024, 1024), Image.LANCZOS)
    arr = np.array(im)

    border = np.concatenate(
        [arr[0, :], arr[-1, :], arr[:, 0], arr[:, -1], arr[510:514, :].reshape(-1, 3)],
        axis=0,
    )
    bg_med = np.median(border, axis=0).astype(np.float32)

    raw_quads = {
        "head": arr[:512, :512],
        "torso": arr[:512, 512:],
        "arms": arr[512:, :512],
        "legs": arr[512:, 512:],
    }

    os.makedirs(out_dir, exist_ok=True)
    saved: Dict[str, str] = {}
    for zone, q_rgb in raw_quads.items():
        if zone == "legs" and skip_legs:
            continue
        part_id = f"part_{race_slug}_{zone}_{archetype_id}"
        out_path = os.path.join(out_dir, f"{part_id}.png")
        if os.path.exists(out_path) and os.path.getsize(out_path) < 75000:
            saved[zone] = out_path
            continue

        clean_rgba = extract_clean_alpha_from_studio_gray(q_rgb, bg_med, session)
        if zone == "head":
            rigged_rgba = rig_head_quadrant(clean_rgba, head_mode=head_mode)
        elif zone == "torso":
            rigged_rgba = rig_torso_quadrant(clean_rgba)
        elif zone == "arms":
            rigged_rgba = rig_arms_quadrant(clean_rgba)
        else:
            rigged_rgba = rig_legs_quadrant(clean_rgba, leg_mode=leg_mode)
            if leg_mode != "biped":
                hx, hy, cw = measure_non_biped_collar_socket(rigged_rgba)
                print(
                    f"  [SOCKET-MEASURE] {archetype_id:20s}: hipSocketX={hx}, hipSocketY={hy}, cupOuterW={cw}"
                )

        save_slim_rgba_png(rigged_rgba, out_path)
        saved[zone] = out_path
    return saved


def process_standalone_leg_sprite(
    img_path: str,
    race_slug: str,
    archetype_id: str,
    out_dir: str,
    session,
) -> str:
    """Cuts out & slim-compresses a standalone 1:1 3/4-front lower-body sprite onto 512x512 RGBA."""
    os.makedirs(out_dir, exist_ok=True)
    out_path = os.path.join(out_dir, f"part_{race_slug}_legs_{archetype_id}.png")
    if os.path.exists(out_path) and os.path.getsize(out_path) < 75000:
        return out_path
    im = Image.open(img_path).convert("RGB").resize((512, 512), Image.LANCZOS)
    arr = np.array(im)
    border = np.concatenate([arr[0, :], arr[-1, :], arr[:, 0], arr[:, -1]], axis=0)
    bg_med = np.median(border, axis=0).astype(np.float32)
    clean_rgba = extract_clean_alpha_from_studio_gray(arr, bg_med, session)
    main_body_mask(clean_rgba, min_area=350)
    save_slim_rgba_png(clean_rgba, out_path)
    return out_path


if __name__ == "__main__":
    session = new_session("isnet-general-use")
    ARTIFACT_DIR = "/home/antigravity/.gemini/jetski/brain/v1/default/jetski_remote_agents_3p_devbox/fe93d8df-8cf0-4c58-93fc-6117598b184a"
    OUT_PARTS = "public/assets/parts"
    OUT_CREATURES = "public/assets/creatures"

    # (race_slug, archetype_id, jpg_filename, head_mode, leg_mode, skip_legs)
    master_rig_v2_kits: List[Tuple[str, str, str, str, str, bool]] = [
        # === FRAKTION 1: NATÜRLICH (8/8 COMPLETE = 32 PARTS) ===
        ("natuerlich", "fuchs", "kit_natuerlich_fuchs_1798718335503.jpg", "standard", "biped", False),
        ("natuerlich", "zebra", "kit_natuerlich_zebra_1798718342881.jpg", "standard", "non_biped", False),
        ("natuerlich", "giraffe", "kit_natuerlich_giraffe_1798718345614.jpg", "standard", "non_biped", False),
        ("natuerlich", "schlange", "kit_natuerlich_schlange_1798718351760.jpg", "standard", "non_biped", False),
        ("natuerlich", "nashorn", "kit_natuerlich_nashorn_1798718366779.jpg", "standard", "non_biped", False),
        ("natuerlich", "gorilla", "kit_natuerlich_gorilla_1798718360155.jpg", "standard", "biped", False),
        ("natuerlich", "loewe", "kit_natuerlich_loewe_1798718366075.jpg", "standard", "biped", False),
        ("natuerlich", "elefant", "kit_natuerlich_elefant_1798718372679.jpg", "draping_trunk", "biped", True),
        # === FRAKTION 2: INSEKT (8/8 COMPLETE = 32 PARTS) ===
        ("insekt", "nachtmotte", "kit_insekt_nachtmotte_1798718424107.jpg", "standard", "non_biped", False),
        ("insekt", "ameisenloewe", "kit_insekt_ameisenloewe_1798718430375.jpg", "standard", "non_biped", False),
        ("insekt", "tausendfuessler", "kit_insekt_tausendfuessler_1798718430409.jpg", "standard", "non_biped", False),
        ("insekt", "hornisse", "kit_insekt_hornisse_1798718446366.jpg", "standard", "biped", True),
        ("insekt", "hirschkaefer", "kit_insekt_hirschkaefer_1798718446310.jpg", "standard", "non_biped", False),
        ("insekt", "vogelspinne", "kit_insekt_vogelspinne_1798718448087.jpg", "standard", "non_biped", False),
        ("insekt", "gottesanbeterin", "kit_insekt_gottesanbeterin_1798682547250.jpg", "standard", "biped", False),
        ("insekt", "skorpion", "kit_insekt_skorpion_1798718447933.jpg", "standard", "biped", True),
        # === FRAKTION 3: PFLANZLICH (8/8 COMPLETE = 32 PARTS) ===
        ("pflanzlich", "sporenpilz", "kit_pflanzlich_sporenpilz_1798720436643.jpg", "standard", "biped", False),
        ("pflanzlich", "wuestenkaktus", "kit_pflanzlich_wuestenkaktus_1798720443365.jpg", "standard", "biped", False),
        ("pflanzlich", "wurzeldorn", "kit_pflanzlich_wurzeldorn_1798720447386.jpg", "standard", "non_biped", False),
        ("pflanzlich", "trauerweide", "kit_pflanzlich_trauerweide_1798720454548.jpg", "standard", "non_biped", False),
        ("pflanzlich", "lianenwuerger", "kit_pflanzlich_lianenwuerger_1798720459133.jpg", "standard", "non_biped", False),
        ("pflanzlich", "blutrose", "kit_pflanzlich_blutrose_1798720462264.jpg", "standard", "biped", False),
        ("pflanzlich", "venusfliegenfalle", "kit_pflanzlich_venusfliegenfalle_1798720464386.jpg", "standard", "biped", False),
        ("pflanzlich", "dorneneiche", "kit_pflanzlich_dorneneiche_1798682604842.jpg", "standard", "biped", False),
        # === FRAKTION 4: MECHANISCH (8/8 COMPLETE = 32 PARTS) ===
        ("mechanisch", "schweissbrennerdrohne", "kit_mechanisch_schweissbrennerdrohne_1798720533992.jpg", "standard", "non_biped", False),
        ("mechanisch", "kettenpanzerlaeufer", "kit_mechanisch_kettenpanzerlaeufer_1798720543745.jpg", "standard", "biped", True),
        ("mechanisch", "uhrwerkassassine", "kit_mechanisch_uhrwerkassassine_1798720543058.jpg", "standard", "biped", False),
        ("mechanisch", "kreissaegenautomaton", "kit_mechanisch_kreissaegenautomaton_1798720548035.jpg", "standard", "biped", False),
        ("mechanisch", "geschuetzzenturio", "kit_mechanisch_geschuetzzenturio_1798720552954.jpg", "standard", "biped", False),
        ("mechanisch", "lichtbogenwaechter", "kit_mechanisch_lichtbogenwaechter_1798720561104.jpg", "standard", "biped", False),
        ("mechanisch", "dampfkolbenkoloss", "kit_mechanisch_dampfkolbenkoloss_1798720566865.jpg", "standard", "non_biped", False),
        ("mechanisch", "hochofengolem", "kit_mechanisch_hochofengolem_1798720564615.jpg", "standard", "biped", False),
        # === VORAB-FLAGGSCHIFFE AUS FRAKTIONEN 6 & 8 (8 PARTS) ===
        ("untot", "vampirfuerst", "kit_untot_vampirfuerst_1798682611673.jpg", "standard", "biped", False),
        ("drakonisch", "wyverndrache", "kit_drakonisch_wyverndrache_1798682609362.jpg", "standard", "biped", False),
    ]

    standalone_leg_sprites: List[Tuple[str, str, str]] = [
        ("natuerlich", "elefant", "legs_natuerlich_elefant_1798715171947.jpg"),
        ("insekt", "skorpion", "legs_insekt_skorpion_1798714955201.jpg"),
        ("insekt", "hornisse", "legs_insekt_hornisse_1798715181266.jpg"),
        ("mechanisch", "kettenpanzerlaeufer", "legs_mechanisch_kettenpanzer_1798715171824.jpg"),
    ]

    valid_v2_paths: Set[str] = set()

    for race_slug, arch_id, fname, h_mode, l_mode, skip_l in master_rig_v2_kits:
        kit_path = os.path.join(ARTIFACT_DIR, fname)
        assert os.path.exists(kit_path), f"Missing kit sheet: {kit_path}"
        res = slice_and_rig_kit(
            kit_path,
            race_slug,
            arch_id,
            OUT_PARTS,
            session,
            head_mode=h_mode,
            leg_mode=l_mode,
            skip_legs=skip_l,
        )
        for z, p in res.items():
            valid_v2_paths.add(os.path.abspath(p))
        print(f"Verified/Rigged {len(res)} parts for {race_slug}/{arch_id}")

    for race_slug, arch_id, fname in standalone_leg_sprites:
        leg_path = os.path.join(ARTIFACT_DIR, fname)
        assert os.path.exists(leg_path), f"Missing standalone leg sheet: {leg_path}"
        p = process_standalone_leg_sprite(leg_path, race_slug, arch_id, OUT_PARTS, session)
        valid_v2_paths.add(os.path.abspath(p))
        print(f"Verified/Rigged standalone legs for {race_slug}/{arch_id} ({os.path.getsize(p)//1024} KB)")

    removed_parts = 0
    for existing in glob.glob(os.path.join(OUT_PARTS, "*.png")):
        if os.path.abspath(existing) not in valid_v2_paths:
            os.remove(existing)
            removed_parts += 1

    removed_creatures = 0
    for old_c in glob.glob(os.path.join(OUT_CREATURES, "*.png")):
        os.remove(old_c)
        removed_creatures += 1

    total_kb = sum(os.path.getsize(p) for p in valid_v2_paths) // 1024
    print(
        f"\nDONE! Active Master-Rig v2 sprites: {len(valid_v2_paths)} ({total_kb} KB total, avg {total_kb // max(1, len(valid_v2_paths))} KB/part)."
    )

