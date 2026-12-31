#!/usr/bin/env python3
"""
Aschenwald Modular 2x2 Sprite Kit Slicer, Gray-Studio De-Spiller & Master-Rig Aligner.

Takes 1024x1024 2x2 modular creature sprite sheets generated on flat neutral cool-gray
studio backdrop (#C8D0D8) and produces 4 canonical 512x512 RGBA PNGs per creature in
`public/assets/parts/part_<race>_<zone>_<archetype>.png`:
  - Top-Left     -> `head`  (pinned: cx=256, neck_bottom_y=440, headroom preserved)
  - Top-Right    -> `torso` (pinned: cx=256, collar_top_y=88, waist_bottom_y=483)
  - Bottom-Left  -> `arms`  (split L/R & pinned: L shoulder ball=(124,120), R=(388,120))
  - Bottom-Right -> `legs`  (pinned: pelvis_cx=256, pelvis_top_y=63, feet_bottom_y=460)

Also performs exact mathematical background color un-mixing on anti-aliased black-ink
contours so zero light-gray fringe ever appears against dark Aschenwald stages.
"""

from __future__ import annotations

import os
from typing import Dict, Tuple

import cv2
import numpy as np
from PIL import Image
from rembg import new_session, remove
from scipy import ndimage


def extract_clean_alpha_from_studio_gray(
    quad_rgb: np.ndarray, bg_color: np.ndarray, session
) -> np.ndarray:
    """
    Combines `rembg` (IS-Net) with exact studio-gray color distance matting and
    un-premultiplies `#C8D0D8` studio gray from semi-transparent black-ink edge pixels.
    """
    h, w = quad_rgb.shape[:2]
    rgb_f = quad_rgb.astype(np.float32)

    # 1. Color distance from flat uniform #C8D0D8 studio backdrop
    diff = np.linalg.norm(rgb_f - bg_color[None, None, :], axis=2)

    # Run IS-Net first so gentle studio-gray corner lighting gradients (diff ~ 20..35, isnet_a == 0)
    # are recognized immediately as background while crisp dark-ink outlines (diff > 150) stay razor-sharp!
    isnet_rgba = np.array(
        remove(Image.fromarray(quad_rgb, mode="RGB"), session=session)
    )
    isnet_a = isnet_rgba[:, :, 3].astype(np.float32) / 255.0

    # Flood-fill exterior studio background from all 4 quadrant borders
    is_bg_seed = (diff < 38.0) & (isnet_a < 0.10)
    num_l, labels = cv2.connectedComponents(is_bg_seed.astype(np.uint8), connectivity=8)
    border_labels = set(
        np.concatenate([labels[0, :], labels[-1, :], labels[:, 0], labels[:, -1]])
    )
    border_labels.discard(0)
    exterior_bg = np.isin(labels, list(border_labels))

    # Interior enclosed pockets (e.g. between antlers, thorns, or twigs)
    lap = np.abs(
        cv2.Laplacian(cv2.cvtColor(quad_rgb, cv2.COLOR_RGB2GRAY), cv2.CV_32F)
    )
    flat_gray_hole = (diff < 11.0) & (lap < 4.5)

    # Pixel is foreground if NOT exterior studio gray AND NOT an enclosed flat studio-gray hole
    fg_solid = (~exterior_bg) & (~flat_gray_hole) & (
        (isnet_a >= 0.12) | (diff >= 58.0)
    )

    # Prune tiny dust specks < 220px so stray specks never skew rig scale normalization
    num_fg, fg_labels, stats, _ = cv2.connectedComponentsWithStats(
        fg_solid.astype(np.uint8), connectivity=8
    )
    clean_fg = np.zeros_like(fg_solid)
    for i in range(1, num_fg):
        if stats[i, cv2.CC_STAT_AREA] >= 220:
            clean_fg |= fg_labels == i

    # Fill tiny enclosed pinholes (< 32px) ONLY if they do NOT match studio gray
    inv = (~clean_fg) & (~flat_gray_hole)
    num_bg, bg_labels, bg_stats, _ = cv2.connectedComponentsWithStats(
        inv.astype(np.uint8), connectivity=8
    )
    for i in range(1, num_bg):
        if bg_stats[i, cv2.CC_STAT_AREA] < 32:
            clean_fg |= bg_labels == i

    # Compute smooth anti-aliased alpha along the 2px outer contour directly from color distance!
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

    # Mathematical De-Spill / Color Un-Mixing on semi-transparent boundary (`0 < alpha < 0.99`)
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


def warp_rgba_to_512(
    src_rgba: np.ndarray, scale_x: float, scale_y: float, tx: float, ty: float
) -> np.ndarray:
    """High-quality premultiplied-alpha Lanczos/Cubic affine warp onto 512x512 RGBA."""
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
    # Zero out any stray semi-transparent pixels far from main body
    keep_zone = (
        cv2.dilate(out.astype(np.uint8), np.ones((7, 7), np.uint8), iterations=1) > 0
    )
    rgba[~keep_zone] = 0
    return out


def rig_head_quadrant(rgba: np.ndarray) -> np.ndarray:
    """
    Pins Head so neck plug bottom is at exact (x=256, y=440), normalizing scale by the
    eroded solid cranium/face core (excluding thin horns, antlers, antennae, or ear tips)
    so hornless humanoid skulls (e.g. Vampirfuerst) match monster skull proportions!
    """
    mask = main_body_mask(rgba)
    ys, xs = np.where(mask)
    if len(ys) == 0:
        return rgba
    y_min, y_max = float(ys.min()), float(ys.max())

    # Measure neck center & width in bottom 36px of neck plug
    neck_band = mask[max(0, int(y_max) - 36) : int(y_max) - 6, :]
    _, nxs = np.where(neck_band)
    if len(nxs) > 20:
        cx = 0.5 * (float(np.percentile(nxs, 5)) + float(np.percentile(nxs, 95)))
        neck_w = float(np.percentile(nxs, 97) - np.percentile(nxs, 3))
    else:
        cx = 0.5 * (float(xs.min()) + float(xs.max()))
        neck_w = 78.0

    # Erode by 7px to strip thin antennae/antlers/ear-spikes and measure true solid skull core
    eroded_skull = cv2.erode(
        mask.astype(np.uint8), cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (15, 15))
    )
    skull_only = (eroded_skull > 0) & (np.arange(512)[:, None] < int(y_max) - 44)
    sys_arr, sxs_arr = np.where(skull_only)
    if len(sxs_arr) > 80:
        skull_w = float(np.percentile(sxs_arr, 97) - np.percentile(sxs_arr, 3)) + 14.0
        # Target solid cranium width ~ 152px (tames bulky humanoid hair/skulls cleanly!)
        s_skull = 152.0 / max(110.0, skull_w)
    else:
        s_skull = 1.0

    s_neck = 76.0 / max(48.0, neck_w)
    s = float(np.clip(0.65 * s_skull + 0.35 * s_neck, 0.80, 1.06))
    if 440.0 - (y_max - y_min) * s < 12.0:
        s = min(s, (440.0 - 12.0) / max(1.0, y_max - y_min))

    tx = 256.0 - cx * s
    ty = 440.0 - y_max * s
    return warp_rgba_to_512(rgba, s, s, tx, ty)


def rig_torso_quadrant(rgba: np.ndarray) -> np.ndarray:
    """
    Pins Torso so collar top is at y=88, waist codpiece bottom is at y=483 (h=395), centered at x=256.
    """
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
    Shoulder Ball centers to exact canonical Master-Rig sockets:
      - Left Shoulder Ball  -> (x=118, y=120)
      - Right Shoulder Ball -> (x=394, y=120)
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
            bx = 0.5 * (float(bxs.min()) + float(bxs.max()))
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


def rig_legs_quadrant(rgba: np.ndarray) -> np.ndarray:
    """
    Pins Legs so Pelvis Cup top is at (x=256, y=63) and Clawed Feet baseline is at y=460 (h=397).
    Centers X using ONLY the upper pelvis girdle (top 30%) so side tails never shift hip alignment!
    """
    mask = main_body_mask(rgba)
    ys, xs = np.where(mask)
    if len(ys) == 0:
        return rgba
    y_min, y_max = float(ys.min()), float(ys.max())
    pelvis_band = mask[int(y_min) : min(512, int(y_min + (y_max - y_min) * 0.30)), :]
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


def slice_and_rig_kit(
    sheet_path: str,
    race_slug: str,
    archetype_id: str,
    out_dir: str,
    session,
) -> Dict[str, str]:
    """Slices a 1024x1024 2x2 kit sheet and writes 4 rigged 512x512 PNGs to `out_dir`."""
    im = Image.open(sheet_path).convert("RGB")
    if im.size != (1024, 1024):
        im = im.resize((1024, 1024), Image.LANCZOS)
    arr = np.array(im)

    # Sample background median from outer border + dead-center crosshair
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

    riggers = {
        "head": rig_head_quadrant,
        "torso": rig_torso_quadrant,
        "arms": rig_arms_quadrant,
        "legs": rig_legs_quadrant,
    }

    os.makedirs(out_dir, exist_ok=True)
    saved: Dict[str, str] = {}
    for zone, q_rgb in raw_quads.items():
        clean_rgba = extract_clean_alpha_from_studio_gray(q_rgb, bg_med, session)
        rigged_rgba = riggers[zone](clean_rgba)
        part_id = f"part_{race_slug}_{zone}_{archetype_id}"
        out_path = os.path.join(out_dir, f"{part_id}.png")
        Image.fromarray(rigged_rgba, mode="RGBA").save(
            out_path, format="PNG", optimize=True, compress_level=9
        )
        saved[zone] = out_path
    return saved


def process_standalone_leg_sprite(
    img_path: str,
    race_slug: str,
    archetype_id: str,
    out_dir: str,
    session,
) -> str:
    """Cuts out a standalone 1:1 3/4-front centaur/arachnid/hover/tracked lower-body sprite onto 512x512 RGBA."""
    im = Image.open(img_path).convert("RGB").resize((512, 512), Image.LANCZOS)
    arr = np.array(im)
    border = np.concatenate([arr[0, :], arr[-1, :], arr[:, 0], arr[:, -1]], axis=0)
    bg_med = np.median(border, axis=0).astype(np.float32)
    clean_rgba = extract_clean_alpha_from_studio_gray(arr, bg_med, session)
    main_body_mask(clean_rgba, min_area=350)
    os.makedirs(out_dir, exist_ok=True)
    out_path = os.path.join(out_dir, f"part_{race_slug}_legs_{archetype_id}.png")
    Image.fromarray(clean_rgba, mode="RGBA").save(
        out_path, format="PNG", optimize=True, compress_level=9
    )
    return out_path


if __name__ == "__main__":
    session = new_session("isnet-general-use")
    ARTIFACT_DIR = "/home/antigravity/.gemini/jetski/brain/v1/default/jetski_remote_agents_3p_devbox/fe93d8df-8cf0-4c58-93fc-6117598b184a"
    OUT_PARTS = "public/assets/parts"

    prototype_kits: Tuple[Tuple[str, str, str], ...] = (
        ("insekt", "gottesanbeterin", os.path.join(ARTIFACT_DIR, "kit_insekt_gottesanbeterin_1798682547250.jpg")),
        ("pflanzlich", "dorneneiche", os.path.join(ARTIFACT_DIR, "kit_pflanzlich_dorneneiche_1798682604842.jpg")),
        ("untot", "vampirfuerst", os.path.join(ARTIFACT_DIR, "kit_untot_vampirfuerst_1798682611673.jpg")),
        ("drakonisch", "wyverndrache", os.path.join(ARTIFACT_DIR, "kit_drakonisch_wyverndrache_1798682609362.jpg")),
    )

    for race_slug, arch_id, kit_path in prototype_kits:
        if os.path.exists(kit_path):
            res = slice_and_rig_kit(kit_path, race_slug, arch_id, OUT_PARTS, session)
            print(f"Rigged 4 parts for {race_slug}/{arch_id}:")
            for z, p in res.items():
                print(f"  {z:6s} -> {p} ({os.path.getsize(p)//1024} KB)")

    special_leg_sprites: Tuple[Tuple[str, str, str], ...] = (
        ("insekt", "skorpion", os.path.join(ARTIFACT_DIR, "legs_insekt_skorpion_1798714955201.jpg")),
        ("insekt", "hornisse", os.path.join(ARTIFACT_DIR, "legs_insekt_hornisse_1798715181266.jpg")),
        ("natuerlich", "elefant", os.path.join(ARTIFACT_DIR, "legs_natuerlich_elefant_1798715171947.jpg")),
        ("mechanisch", "kettenpanzerlaeufer", os.path.join(ARTIFACT_DIR, "legs_mechanisch_kettenpanzer_1798715171824.jpg")),
    )

    for race_slug, arch_id, leg_path in special_leg_sprites:
        if os.path.exists(leg_path):
            p = process_standalone_leg_sprite(leg_path, race_slug, arch_id, OUT_PARTS, session)
            print(f"Rigged standalone 3/4-front legs for {race_slug}/{arch_id} -> {p} ({os.path.getsize(p)//1024} KB)")
