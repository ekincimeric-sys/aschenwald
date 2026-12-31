#!/usr/bin/env python3
"""
Offline 256-Part Alpha Cutout & De-Fringing Pipeline for Aschenwald.

Processes all 256 PNGs in `public/assets/parts/`:
1. Automatically detects & preserves already-crisp artist cutouts (only pruning
   detached micro-dust < 25px).
2. For legacy auto-cutout cards with residual crimson/burnt-orange card glow,
   floating ember sparks, and punched-out dark interior shadows:
   - Surgically removes smooth crimson/ember card backdrops + their 2-4px red rim
     wires (without touching golden fur, warm armor, or textured red scales).
   - Removes detached floating ember sparks & card-floor glow fragments.
   - Bridges narrow interior punched-out shadow crevices with dark ink (#140f0c)
     so armor plates and fur collars stay cohesive (separate L/R halves for arms).
   - Runs `rembg` (`isnet-general-use`) neural foreground segmentation on the
     restored dark-studio composite while union-protecting substantial non-ember
     body/limb/armor components so nothing anatomical is lost.
   - Applies crisp 1px edge anti-aliasing and zeros transparent RGB channels for
     lossless PNG optimization and zero color-fringe bleed.
"""

from __future__ import annotations

import argparse
import glob
import os
import sys
import time
from typing import Tuple

import cv2
import numpy as np
from PIL import Image
from rembg import new_session, remove
from scipy import ndimage


def detect_crimson_ember_backdrop(
    rgb: np.ndarray, a_u8: np.ndarray
) -> Tuple[np.ndarray, np.ndarray]:
    """Detect smooth crimson/burnt-orange volcanic card backdrop blobs + thin red rim wires."""
    opaque = a_u8 > 15
    hsv = cv2.cvtColor(rgb, cv2.COLOR_RGB2HSV)
    h, s, v = cv2.split(hsv)
    gray = cv2.cvtColor(rgb, cv2.COLOR_RGB2GRAY)
    gx = cv2.Sobel(gray, cv2.CV_32F, 1, 0, ksize=3)
    gy = cv2.Sobel(gray, cv2.CV_32F, 0, 1, ksize=3)
    grad_mag = cv2.GaussianBlur(np.sqrt(gx * gx + gy * gy), (7, 7), 0)

    r = rgb[:, :, 0].astype(np.float32)
    g = rgb[:, :, 1].astype(np.float32)
    b = rgb[:, :, 2].astype(np.float32)

    # Strict crimson/burnt-orange studio ember (R >> G and R >> B; never matches gold/tan fur)
    is_crimson = (
        ((h <= 14) | (h >= 168))
        & (s >= 85)
        & (r >= 62)
        & (r > g * 1.62 + 12.0)
        & (r > b * 2.0 + 14.0)
        & (g < 125.0)
    )
    ember_core = opaque & is_crimson & (grad_mag < 32.0)

    # Keep only sizable smooth ember blobs (>= 65px) so tiny red eyes/gems inside sprites are untouched
    num_l, labels, stats, _ = cv2.connectedComponentsWithStats(
        ember_core.astype(np.uint8), connectivity=8
    )
    big_ember = np.zeros_like(ember_core)
    for i in range(1, num_l):
        if stats[i, cv2.CC_STAT_AREA] >= 65:
            big_ember |= labels == i

    # Region-grow 5px into adjacent reddish rim pixels to erase 2-3px crimson halo contour wires
    ember_mask = big_ember.copy()
    k3 = np.ones((3, 3), np.uint8)
    is_rim_red = (
        ((h <= 18) | (h >= 164))
        & (s >= 55)
        & (r > g * 1.32 + 8.0)
        & (r > b * 1.45 + 8.0)
    )
    for _ in range(5):
        dil = cv2.dilate(ember_mask.astype(np.uint8), k3, iterations=1) > 0
        ember_mask |= dil & opaque & is_rim_red

    # Final 2px cleanup of dark brown/gray fringe immediately touching erased ember
    dil2 = (
        cv2.dilate(ember_mask.astype(np.uint8), np.ones((5, 5), np.uint8), iterations=1)
        > 0
    )
    ember_mask |= dil2 & opaque & (v < 85) & (r >= g)

    return ember_mask, is_crimson


def is_already_clean_cutout(rgba: np.ndarray) -> bool:
    """Return True if the sprite is already a clean artist cutout with crisp edges."""
    a = rgba[:, :, 3]
    opaque = a > 20
    if opaque.sum() < 400:
        return False
    num_labels, _, stats, _ = cv2.connectedComponentsWithStats(
        opaque.astype(np.uint8), connectivity=8
    )
    small_islands = sum(
        1 for i in range(1, num_labels) if stats[i, cv2.CC_STAT_AREA] < 300
    )
    ember_mask, _ = detect_crimson_ember_backdrop(rgba[:, :, :3], a)
    ember_ratio = ember_mask.sum() / max(1, int(opaque.sum()))
    return (num_labels - 1) <= 18 and small_islands <= 14 and ember_ratio < 0.02


def process_part_rgba(
    pil_rgba: Image.Image, session, filename: str
) -> Tuple[Image.Image, str]:
    arr = np.array(pil_rgba.convert("RGBA"))
    h_img, w_img = arr.shape[:2]

    if is_already_clean_cutout(arr):
        a = arr[:, :, 3].copy()
        num_l, labels, stats, _ = cv2.connectedComponentsWithStats(
            (a > 15).astype(np.uint8), connectivity=8
        )
        if num_l > 2:
            keep = np.zeros_like(a, dtype=bool)
            for i in range(1, num_l):
                if stats[i, cv2.CC_STAT_AREA] >= 25:
                    keep |= labels == i
            a = np.where(keep, a, 0)
        arr[:, :, 3] = a
        arr[a == 0, :3] = 0
        return Image.fromarray(arr, mode="RGBA"), "preserved"

    rgb = arr[:, :, :3]
    a_u8 = arr[:, :, 3]
    opaque = a_u8 > 15
    ember_mask, is_crimson = detect_crimson_ember_backdrop(rgb, a_u8)

    is_arms = "_arms_" in filename
    is_legs = "_legs_" in filename

    # Remove floating ember sparks, card-floor glow bars, and tiny detached wire fragments
    non_ember = opaque & (~ember_mask)
    num_l, labels, stats, centroids = cv2.connectedComponentsWithStats(
        non_ember.astype(np.uint8), connectivity=8
    )
    spark_mask = np.zeros_like(opaque)
    for i in range(1, num_l):
        area = stats[i, cv2.CC_STAT_AREA]
        cy = centroids[i][1]
        c_mask = labels == i
        # Bottom card-floor orange ember crack (y > 445) on non-leg pieces
        if (not is_legs) and cy >= h_img * 0.86 and area < 2600:
            if is_crimson[c_mask].mean() > 0.22:
                spark_mask |= c_mask
                continue
        if area < 240:
            contours, _ = cv2.findContours(
                c_mask.astype(np.uint8), cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_NONE
            )
            perim = sum(cv2.arcLength(c, True) for c in contours) if contours else 1.0
            thickness = area / max(1.0, perim)
            if (
                area < 55
                or is_crimson[c_mask].mean() > 0.35
                or (thickness < 1.85 and area < 200)
            ):
                spark_mask |= c_mask

    clean_src_fg = non_ember & (~spark_mask)

    # Safety check: never empty out a sprite (e.g. bright red flame/rose creature)
    if clean_src_fg.sum() < 900:
        # Fallback: relax ember removal, keep non-spark original artwork
        ember_mask = np.zeros_like(opaque)
        clean_src_fg = opaque & (~spark_mask)

    # Bridge punched-out dark interior shadow gaps cleanly (keep left/right arms separate!)
    close_k = cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (19, 19))
    if is_arms:
        mid = w_img // 2
        closed = np.zeros_like(clean_src_fg, dtype=np.uint8)
        closed[:, :mid] = cv2.morphologyEx(
            clean_src_fg[:, :mid].astype(np.uint8), cv2.MORPH_CLOSE, close_k
        )
        closed[:, mid:] = cv2.morphologyEx(
            clean_src_fg[:, mid:].astype(np.uint8), cv2.MORPH_CLOSE, close_k
        )
        bridged = closed > 0
    elif is_legs:
        leg_k = cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (13, 13))
        bridged = (
            cv2.morphologyEx(clean_src_fg.astype(np.uint8), cv2.MORPH_CLOSE, leg_k) > 0
        )
    else:
        bridged = (
            cv2.morphologyEx(clean_src_fg.astype(np.uint8), cv2.MORPH_CLOSE, close_k)
            > 0
        )

    filled = ndimage.binary_fill_holes(bridged) & (~ember_mask)

    # Composite onto dark ink studio neutral (#140f0c) so punched-out shadows become solid dark ink
    a_f = np.where(clean_src_fg, a_u8.astype(np.float32) / 255.0, 0.0)
    bg_studio = np.array([20.0, 15.0, 12.0], dtype=np.float32)
    comp_rgb = (
        rgb.astype(np.float32) * a_f[:, :, None]
        + bg_studio[None, None, :] * (1.0 - a_f[:, :, None])
    ).clip(0, 255).astype(np.uint8)

    # Run IS-Net neural salient-object segmentation
    out_pil = remove(
        Image.fromarray(comp_rgb, mode="RGB"), session=session, post_process_mask=True
    )
    isnet_a = np.array(out_pil)[:, :, 3]
    isnet_bin = isnet_a > 45

    dist_from_isnet = (
        ndimage.distance_transform_edt(~isnet_bin)
        if isnet_bin.any()
        else np.zeros_like(isnet_a, dtype=np.float32)
    )

    final_mask = isnet_bin.copy()
    # Union-protect substantial genuine non-ember body/limb/armor pieces (e.g. abs, collar, both L/R arms/legs)
    num_l2, labels2, stats2, centroids2 = cv2.connectedComponentsWithStats(
        filled.astype(np.uint8), connectivity=8
    )
    max_dist = 160.0 if (is_arms or is_legs) else 42.0
    for i in range(1, num_l2):
        area = stats2[i, cv2.CC_STAT_AREA]
        c_mask = labels2 == i
        cy = centroids2[i][1]
        is_substantial_limb = (is_arms or is_legs) and area >= 140 and cy < h_img * 0.87
        if (area >= 220 and dist_from_isnet[c_mask].min() <= max_dist) or is_substantial_limb:
            # Skip low bottom reddish floor chunks on arms/torso/head
            if (not is_legs) and cy >= h_img * 0.86 and is_crimson[c_mask].mean() > 0.22:
                continue
            if not is_arms or stats2[i, cv2.CC_STAT_WIDTH] < int(w_img * 0.82):
                final_mask |= c_mask

    final_mask &= (~ember_mask) & (~spark_mask)
    final_mask = ndimage.binary_fill_holes(final_mask) & (~ember_mask)

    # Prune tiny detached noise islands & thin wire remnants
    num_l3, labels3, stats3, _ = cv2.connectedComponentsWithStats(
        final_mask.astype(np.uint8), connectivity=8
    )
    pruned = np.zeros_like(final_mask)
    if num_l3 > 1:
        max_a = max(stats3[i, cv2.CC_STAT_AREA] for i in range(1, num_l3))
        min_keep = max(110, int(max_a * 0.006))
        for i in range(1, num_l3):
            area = stats3[i, cv2.CC_STAT_AREA]
            if area >= min_keep:
                c_mask = labels3 == i
                contours, _ = cv2.findContours(
                    c_mask.astype(np.uint8), cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_NONE
                )
                perim = (
                    sum(cv2.arcLength(c, True) for c in contours) if contours else 1.0
                )
                if area / max(1.0, perim) >= 1.85 or area >= 550:
                    pruned |= c_mask

    # Fallback safety: if pruning somehow reduced sprite below 35% of clean_src_fg, keep clean_src_fg union
    if pruned.sum() < max(800, int(clean_src_fg.sum() * 0.35)):
        pruned |= filled & (~ember_mask) & (~spark_mask)

    # Crisp 1px anti-aliased edge polish (preserves razor-sharp silhouette, zero fog halo)
    eroded = (
        cv2.erode(pruned.astype(np.uint8), np.ones((3, 3), np.uint8), iterations=1) > 0
    )
    edge_band = pruned & (~eroded)
    final_a = np.zeros_like(a_u8)
    final_a[eroded] = 255
    soft_mask = cv2.GaussianBlur(pruned.astype(np.float32) * 255.0, (3, 3), 0.7)
    final_a[edge_band] = (
        np.maximum(isnet_a[edge_band], soft_mask[edge_band]).clip(0, 255).astype(np.uint8)
    )
    orig_edge = edge_band & clean_src_fg & (a_u8 < 245)
    final_a[orig_edge] = np.minimum(final_a[orig_edge], a_u8[orig_edge])

    out_rgba = np.zeros_like(arr)
    out_rgba[:, :, :3] = comp_rgb
    out_rgba[:, :, 3] = final_a
    out_rgba[final_a == 0, :3] = 0
    return Image.fromarray(out_rgba, mode="RGBA"), "isnet-cleaned"


def main() -> int:
    parser = argparse.ArgumentParser(
        description="Cleanly cut out & de-fringe all 256 Aschenwald part PNGs."
    )
    parser.add_argument(
        "--parts-dir",
        default="public/assets/parts",
        help="Directory containing part_*.png files",
    )
    args = parser.parse_args()

    files = sorted(glob.glob(os.path.join(args.parts_dir, "*.png")))
    if not files:
        print(f"No PNG files found in {args.parts_dir}", file=sys.stderr)
        return 1

    t0 = time.time()
    session = new_session("isnet-general-use")
    preserved = 0
    cleaned = 0
    bytes_before = 0
    bytes_after = 0

    for idx, path in enumerate(files, start=1):
        name = os.path.basename(path)
        bytes_before += os.path.getsize(path)
        with Image.open(path) as im:
            out_im, mode = process_part_rgba(im, session, name)
        out_im.save(path, format="PNG", optimize=True, compress_level=9)
        bytes_after += os.path.getsize(path)
        if mode == "preserved":
            preserved += 1
        else:
            cleaned += 1
        if idx % 32 == 0 or idx == len(files):
            elapsed = time.time() - t0
            print(
                f"[{idx:3d}/{len(files)}] preserved={preserved} isnet_cleaned={cleaned} ({elapsed:.1f}s)"
            )

    print(
        f"Done! {len(files)} parts processed: {preserved} preserved, {cleaned} IS-Net cleaned."
    )
    print(
        f"Size: {bytes_before / 1024 / 1024:.2f} MB -> {bytes_after / 1024 / 1024:.2f} MB"
    )
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
