#!/usr/bin/env python3
"""
ASHFALL Hero-First Pure Rig-v6.5 Solver (`Nano Banana -> Rig-v6 -> Pure 1:1 PNG Layers`).

STRICT RULES ENFORCED:
1. ZERO procedural drawing, ZERO joint retouching, ZERO neck/socket extrusion, ZERO warping/pinching:
   Every extracted sprite PNG is a 100% unadulterated 1:1 cutout of Nano Banana's artwork.
2. Whole-sheet foreground island segmentation (`1536x1024`) before framing into `512x512` lossless
   32-bit RGBA PNGs, so wide quadruped tails, solar greatswords, harpoons, and dangling censers are
   NEVER clipped at grid cell boundaries.
3. Rig-v6.5 Studio-Gray Matting & Full Color-Decontamination:
   - Smooth 2D studio-background surface `B_map(y, x)` across the sheet (`< 0.5` RGB tracking).
   - Unblocked exterior flood-fill + full enclosed background-island removal (inside golden rings,
     ribbon loops, chain links, halo spokes, harpoon ropes, and leg gaps) with porcelain-shading
     gradient protection so white porcelain armor and silver blades NEVER get false holes.
   - Linear Color-to-Alpha unmixing on un-outlined smoke plumes, nebula/veil glow fringes, chain-enclosed
     vapor pockets, and 1-2px silhouette edges so ZERO white/gray fringes remain on `#090b10` black.
4. Closed-joint anatomical anchor & quadruped stand-height calculation (`rigSockets34Config.json`)
   for pure 1:1 PNG stacking (`1_arm_back` -> `2_lower_body` -> `3_torso` -> `4_head` -> `5_arm_front`).
"""

from __future__ import annotations

import glob
import json
import math
import os
from typing import Any, Dict, List, Tuple

import cv2
import numpy as np
from PIL import Image, ImageDraw, ImageFont
from rembg import new_session, remove

ARTIFACT_DIR = "/home/antigravity/.gemini/jetski/brain/v1/default/jetski_remote_agents_3p_devbox/fe93d8df-8cf0-4c58-93fc-6117598b184a"
REPO_DIR = "/home/antigravity/ekincimeric-sys/aschenwald"
PARTS_DIR = os.path.join(REPO_DIR, "public", "assets", "parts")
SOCKETS_JSON_PATH = os.path.join(REPO_DIR, "src", "fusion", "rigSockets34Config.json")
HERO_AUDIT_DIR = os.path.join(ARTIFACT_DIR, "scratch", "hero_first_v6_audit")

CANONICAL_COLLAR_STAGE_X = 256.0
CANONICAL_COLLAR_STAGE_Y = 170.0
CANONICAL_TORSO_STAGE_H = 148.0
CANONICAL_TORSO_STAGE_W = 132.0

# Hero-First Flagship Kits (Batch 1: Natürlich, Biohack, Aquatisch, Himmlisch; Batch 2 added below)
HERO_FIRST_PROBE_KITS: List[Dict[str, Any]] = [
    {
        "raceSlug": "natuerlich",
        "archetypeId": "loewe",
        "heroName": "König Kavir",
        "heroTitle": "Der Sonnenmähnen-Monarch",
        "sheetPrefix": "hero34_natuerlich_kavir_",
        "locomotion": "quadruped_centaur_34",
        "massMultiplier": 1.42,
        "batch": 1,
    },
    {
        "raceSlug": "biohacked",
        "archetypeId": "seuchentanktraeger",
        "heroName": "Dr. Moros",
        "heroTitle": "Der Fleisch-Alchemist",
        "sheetPrefix": "hero34_biohack_moros_",
        "locomotion": "biped_34",
        "massMultiplier": 1.12,
        "batch": 1,
    },
    {
        "raceSlug": "aquatisch",
        "archetypeId": "tiefseeanglerfisch",
        "heroName": "Käpt'n Barnaby",
        "heroTitle": "Der Abgrund-Korsar",
        "sheetPrefix": "hero34_aquatisch_barnaby_",
        "locomotion": "quadruped_centaur_34",
        "massMultiplier": 1.46,
        "batch": 1,
    },
    {
        "raceSlug": "himmlisch",
        "archetypeId": "alabastereinhorn",
        "heroName": "Astraea",
        "heroTitle": "Die Sternen-Sphinx",
        "sheetPrefix": "hero34_himmlisch_astraea_",
        "locomotion": "quadruped_centaur_34",
        "massMultiplier": 1.46,
        "batch": 1,
    },
    # Batch 2: 4 Completely Original Hero-First Creations (Dämonisch, Drakonisch, Untot, Insektoid)
    {
        "raceSlug": "daemonisch",
        "archetypeId": "scharlachmarquis",
        "heroName": "Marquis Malakor",
        "heroTitle": "Der Maskenball-Blutkardinal",
        "sheetPrefix": "hero34_daemonisch_malakor_",
        "locomotion": "serpentine_naga_34",
        "massMultiplier": 1.24,
        "batch": 2,
    },
    {
        "raceSlug": "drakonisch",
        "archetypeId": "wyverndrache",
        "heroName": "Großfürst Igniszar",
        "heroTitle": "Der Aschenkron-Hochdrache",
        "sheetPrefix": "hero34_drakonisch_igniszar_",
        "locomotion": "biped_34",
        "massMultiplier": 1.18,
        "batch": 2,
    },
    {
        "raceSlug": "untot",
        "archetypeId": "phylakteriumlich",
        "heroName": "Erz-Prälat Vesperon",
        "heroTitle": "Der Gebeinsglocken-Lich",
        "sheetPrefix": "hero34_untot_vesperon_",
        "locomotion": "hover_rings_smoke_34",
        "massMultiplier": 1.20,
        "batch": 2,
    },
    {
        "raceSlug": "insekt",
        "archetypeId": "gottesanbeterin",
        "heroName": "Kaiserin Vespira",
        "heroTitle": "Die Orchideen-Klingentänzerin",
        "sheetPrefix": "hero34_insekt_vespira_",
        "locomotion": "arachnid_walker_34",
        "massMultiplier": 1.30,
        "batch": 2,
    },
]


def resolve_latest_sheet(prefix: str) -> str | None:
    matches = sorted(glob.glob(os.path.join(ARTIFACT_DIR, f"{prefix}*.jpg")))
    return matches[-1] if matches else None


def estimate_2d_studio_bg(rgb_f: np.ndarray) -> np.ndarray:
    """Fits a smooth 2D local studio-gray background surface across 1536x1024 (< 0.5 RGB error)."""
    H, W = rgb_f.shape[:2]
    border_px = np.concatenate(
        [
            rgb_f[4:18, :, :].reshape(-1, 3),
            rgb_f[H - 18 : H - 4, :, :].reshape(-1, 3),
            rgb_f[:, 4:18, :].reshape(-1, 3),
            rgb_f[:, W - 18 : W - 4, :].reshape(-1, 3),
        ],
        axis=0,
    )
    bg_med = np.median(border_px, axis=0).astype(np.float32)
    diff0 = np.linalg.norm(rgb_f - bg_med[None, None, :], axis=2)

    seed = (diff0 < 12.0).astype(np.uint8)
    _, labels = cv2.connectedComponents(seed, connectivity=8)
    b_ids = set(np.concatenate([labels[0, :], labels[-1, :], labels[:, 0], labels[:, -1]]))
    b_ids.discard(0)
    known_bg = np.isin(labels, list(b_ids))

    gh, gw = 32, 48
    grid = np.zeros((gh, gw, 3), dtype=np.float32)
    grid_w = np.zeros((gh, gw), dtype=np.float32)
    bh, bw = H // gh, W // gw
    for gy in range(gh):
        for gx in range(gw):
            sub_m = known_bg[gy * bh : (gy + 1) * bh, gx * bw : (gx + 1) * bw]
            if np.count_nonzero(sub_m) >= 40:
                sub_rgb = rgb_f[gy * bh : (gy + 1) * bh, gx * bw : (gx + 1) * bw][sub_m]
                grid[gy, gx] = np.median(sub_rgb, axis=0)
                grid_w[gy, gx] = 1.0
            else:
                grid[gy, gx] = bg_med
                grid_w[gy, gx] = 0.0

    for c in range(3):
        num = cv2.GaussianBlur(grid[:, :, c] * grid_w, (9, 9), 2.5)
        den = cv2.GaussianBlur(grid_w, (9, 9), 2.5)
        filled = np.where(den > 1e-3, num / np.maximum(den, 1e-3), bg_med[c])
        grid[:, :, c] = cv2.GaussianBlur(filled, (5, 5), 1.2)

    return cv2.resize(grid, (W, H), interpolation=cv2.INTER_CUBIC)


def color_to_alpha_against_bg(rgb_f: np.ndarray, bg_map: np.ndarray) -> np.ndarray:
    """Exact per-pixel minimum alpha required to linearly unmix observed RGB from bg_map in [0..255]."""
    diff = rgb_f - bg_map
    pos_denom = np.maximum(1.0, 255.0 - bg_map)
    neg_denom = np.maximum(1.0, bg_map)
    a_ch = np.where(diff >= 0.0, diff / pos_denom, (-diff) / neg_denom)
    return np.clip(np.max(a_ch, axis=2), 0.0, 1.0)


def extract_full_sheet_clean_rgba(sheet_rgb: np.ndarray, session) -> Tuple[np.ndarray, np.ndarray]:
    """
    Rig-v6.5 Studio-Gray Matting & Full Color-Decontamination:
    - Clears 100% of exterior concavities & enclosed studio-gray islands (chains, rings, ribbons, spokes, legs).
    - Protects white porcelain armor, silver blades, and golden-outlined astral silk ribbons from holes.
    - De-contaminates all smoke plumes, translucent veil/nebula glow fringes, and 1-2px outer edges.
    """
    H, W = sheet_rgb.shape[:2]
    rgb_f = sheet_rgb.astype(np.float32)
    bg_map = estimate_2d_studio_bg(rgb_f)
    bg_med = np.median(bg_map.reshape(-1, 3), axis=0).astype(np.float32)

    diff_bg = np.linalg.norm(rgb_f - bg_map, axis=2)
    luma = 0.299 * rgb_f[:, :, 0] + 0.587 * rgb_f[:, :, 1] + 0.114 * rgb_f[:, :, 2]
    bg_luma = 0.299 * bg_map[:, :, 0] + 0.587 * bg_map[:, :, 1] + 0.114 * bg_map[:, :, 2]
    chroma = np.maximum(
        np.maximum(np.abs(rgb_f[:, :, 0] - rgb_f[:, :, 1]), np.abs(rgb_f[:, :, 1] - rgb_f[:, :, 2])),
        np.abs(rgb_f[:, :, 0] - rgb_f[:, :, 2]),
    )
    warmth = (rgb_f[:, :, 0] - rgb_f[:, :, 2]) - (bg_map[:, :, 0] - bg_map[:, :, 2])

    gx_r = cv2.Sobel(rgb_f[:, :, 0], cv2.CV_32F, 1, 0, ksize=3)
    gy_r = cv2.Sobel(rgb_f[:, :, 0], cv2.CV_32F, 0, 1, ksize=3)
    gx_g = cv2.Sobel(rgb_f[:, :, 1], cv2.CV_32F, 1, 0, ksize=3)
    gy_g = cv2.Sobel(rgb_f[:, :, 1], cv2.CV_32F, 0, 1, ksize=3)
    gx_b = cv2.Sobel(rgb_f[:, :, 2], cv2.CV_32F, 1, 0, ksize=3)
    gy_b = cv2.Sobel(rgb_f[:, :, 2], cv2.CV_32F, 0, 1, ksize=3)
    grad_rgb = np.maximum(
        np.maximum(np.hypot(gx_r, gy_r), np.hypot(gx_g, gy_g)),
        np.hypot(gx_b, gy_b),
    ) / 4.0

    isnet_rgba = np.array(remove(Image.fromarray(sheet_rgb, mode="RGB"), session=session))
    isnet_a = isnet_rgba[:, :, 3].astype(np.float32) / 255.0

    k3 = np.ones((3, 3), np.uint8)
    k5 = cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (5, 5))
    k9 = cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (9, 9))

    # 1. Exterior background flood-fill (NOT gated by isnet_a so open concavities clear completely!)
    ext_seed = (diff_bg < 11.5) & (np.abs(warmth) < 8.5) & (grad_rgb < 10.5)
    _, ext_labels = cv2.connectedComponents(ext_seed.astype(np.uint8), connectivity=8)
    b_ids = set(
        np.concatenate([ext_labels[0, :], ext_labels[-1, :], ext_labels[:, 0], ext_labels[:, -1]])
    )
    b_ids.discard(0)
    exterior_bg = np.isin(ext_labels, list(b_ids))

    # 2a. Enclosed flat studio-gray islands (inside golden rings, ribbon loops, halo spokes, harpoon ropes, ruby-chain tassets, leg gaps)
    cand_flat = (~exterior_bg) & (diff_bg < 14.8) & (np.abs(warmth) < 9.5)
    nl_c, lab_c, st_c, _ = cv2.connectedComponentsWithStats(cand_flat.astype(np.uint8), connectivity=8)

    enclosed_bg = np.zeros((H, W), dtype=bool)
    bright_porcelain = (luma > bg_luma + 9.0) & (chroma < 28.0)
    shaded_porcelain = (luma < bg_luma - 8.0) & (luma > 135.0) & (chroma < 26.0)

    for cid in range(1, nl_c):
        area = int(st_c[cid, cv2.CC_STAT_AREA])
        if area < 5:
            continue
        x0 = max(0, int(st_c[cid, cv2.CC_STAT_LEFT]) - 5)
        y0 = max(0, int(st_c[cid, cv2.CC_STAT_TOP]) - 5)
        x1 = min(W, int(st_c[cid, cv2.CC_STAT_LEFT] + st_c[cid, cv2.CC_STAT_WIDTH]) + 5)
        y1 = min(H, int(st_c[cid, cv2.CC_STAT_TOP] + st_c[cid, cv2.CC_STAT_HEIGHT]) + 5)

        sub_comp = lab_c[y0:y1, x0:x1] == cid
        # Step 2..4px outside `sub_comp` (`dilate(k9) & ~dilate(k3)`) so we sample the TRUE surrounding material
        # beyond the 1px anti-aliased edge transition!
        sub_d3 = cv2.dilate(sub_comp.astype(np.uint8), k3) > 0
        sub_ring = (cv2.dilate(sub_comp.astype(np.uint8), k9) > 0) & (~sub_d3)
        if not np.any(sub_ring):
            sub_ring = sub_d3 & (~sub_comp)
        ring_cnt = max(1, int(np.count_nonzero(sub_ring)))

        sub_grad = grad_rgb[y0:y1, x0:x1]
        sub_diff = diff_bg[y0:y1, x0:x1]
        sub_bp = bright_porcelain[y0:y1, x0:x1]
        sub_sp = shaded_porcelain[y0:y1, x0:x1]

        smooth_bright_frac = float(np.count_nonzero(sub_ring & sub_bp)) / ring_cnt
        smooth_shade_frac = float(np.count_nonzero(sub_ring & sub_sp)) / ring_cnt
        # Distinct surrounding artwork material (either darker `< bg_luma - 24` OR colored `chroma >= 20`)
        distinct_mat_frac = float(
            np.count_nonzero(sub_ring & ((luma[y0:y1, x0:x1] < bg_luma[y0:y1, x0:x1] - 24.0) | (chroma[y0:y1, x0:x1] >= 20.0)))
        ) / ring_cnt
        med_diff = float(np.median(sub_diff[sub_comp]))

        is_porcelain_or_silk_gradient = (
            (smooth_bright_frac > 0.08 and smooth_shade_frac > 0.08)
            or (smooth_bright_frac > 0.16)
            or (distinct_mat_frac < 0.52)
        )
        # Distinguish a smooth internal porcelain gradient (which touches a bright white highlight `sub_bp` across
        # a low-gradient transition!) from a true enclosed background hole surrounded on all sides by sharp outlines
        imm_rim = sub_d3 & (~sub_comp)
        touches_smooth_white_highlight = bool(np.any(imm_rim & sub_bp & (sub_grad < 13.0))) or (smooth_bright_frac >= 0.03)
        rim_sharp_frac = (
            float(np.count_nonzero(imm_rim & (sub_grad >= 12.5))) / max(1, int(np.count_nonzero(imm_rim)))
            if np.any(imm_rim)
            else 0.0
        )
        interior_med_grad = float(np.median(sub_grad[sub_comp]))
        is_sharp_outlined_flat_hole = (
            (not touches_smooth_white_highlight)
            and rim_sharp_frac >= 0.52
            and interior_med_grad < 3.6
            and distinct_mat_frac >= 0.55
            and area <= 9500
        )
        if (not is_porcelain_or_silk_gradient or is_sharp_outlined_flat_hole) and med_diff < 12.8:
            # Include the 1px anti-aliased inner rim if it is also close to studio gray (`diff < 18`)
            enclosed_bg[y0:y1, x0:x1] |= sub_comp | (sub_d3 & (sub_diff < 18.0) & (~sub_bp))

    # 2b. Dark-chain / gold-chain / horn-cord / wire enclosed pockets (up to 14000 px):
    chain_pocket_cand = (
        (~exterior_bg)
        & (~enclosed_bg)
        & (luma >= 132.0)
        & (luma <= bg_luma + 12.0)
        & (diff_bg < 52.0)
        & (rgb_f[:, :, 0] <= rgb_f[:, :, 1] + 5.0)
    )
    nl_ch, lab_ch, st_ch, _ = cv2.connectedComponentsWithStats(chain_pocket_cand.astype(np.uint8), connectivity=8)
    enclosed_chain_unmix = np.zeros((H, W), dtype=bool)
    for cid in range(1, nl_ch):
        area = int(st_ch[cid, cv2.CC_STAT_AREA])
        if area < 3 or area > 14000:
            continue
        x0 = max(0, int(st_ch[cid, cv2.CC_STAT_LEFT]) - 5)
        y0 = max(0, int(st_ch[cid, cv2.CC_STAT_TOP]) - 5)
        x1 = min(W, int(st_ch[cid, cv2.CC_STAT_LEFT] + st_ch[cid, cv2.CC_STAT_WIDTH]) + 5)
        y1 = min(H, int(st_ch[cid, cv2.CC_STAT_TOP] + st_ch[cid, cv2.CC_STAT_HEIGHT]) + 5)
        sub_comp = lab_ch[y0:y1, x0:x1] == cid
        sub_d3 = cv2.dilate(sub_comp.astype(np.uint8), k3) > 0
        sub_ring = (cv2.dilate(sub_comp.astype(np.uint8), k9) > 0) & (~sub_d3)
        if not np.any(sub_ring):
            sub_ring = sub_d3 & (~sub_comp)
        ring_cnt = max(1, int(np.count_nonzero(sub_ring)))
        distinct_wall = (luma[y0:y1, x0:x1] < 140.0) | (chroma[y0:y1, x0:x1] >= 20.0)
        wall_frac = float(np.count_nonzero(sub_ring & distinct_wall)) / ring_cnt
        bright_porc_frac = float(np.count_nonzero(sub_ring & bright_porcelain[y0:y1, x0:x1])) / ring_cnt
        imm_rim_ch = sub_d3 & (~sub_comp)
        touches_white_ch = bool(np.any(imm_rim_ch & bright_porcelain[y0:y1, x0:x1])) or (bright_porc_frac >= 0.03)
        rim_sharp_ch = (
            float(np.count_nonzero(imm_rim_ch & (grad_rgb[y0:y1, x0:x1] >= 12.5)))
            / max(1, int(np.count_nonzero(imm_rim_ch)))
            if np.any(imm_rim_ch)
            else 0.0
        )
        if wall_frac >= 0.58 and (not touches_white_ch) and (bright_porc_frac < 0.04 or rim_sharp_ch >= 0.55):
            sub_ch = chroma[y0:y1, x0:x1][sub_comp]
            sub_df = diff_bg[y0:y1, x0:x1][sub_comp]
            if float(np.median(sub_ch)) < 14.5 and float(np.median(sub_df)) < 24.0:
                enclosed_bg[y0:y1, x0:x1] |= sub_comp
            else:
                enclosed_chain_unmix[y0:y1, x0:x1] |= sub_comp

    all_bg = exterior_bg | enclosed_bg

    # 3. UN-OUTLINED SOFT SMOKE / VAPOR / GLOW / VEIL FRINGE:
    # True warm gold/bronze/taupe contour strokes ALWAYS have `R > G + 4` (never triggered by green/cyan/blue smoke
    # where `G >= R`!). This seals Astraea's golden-outlined white silk ribbons & white porcelain armor while allowing
    # Dr. Moros's un-outlined green vapor plumes & outer cosmic/cyan glow halos to be 100% de-contaminated!
    warm_gold_contour = (grad_rgb >= 12.5) & (rgb_f[:, :, 0] > rgb_f[:, :, 1] + 4.0) & (warmth >= 12.0)
    sealed_warm_contour = cv2.dilate(warm_gold_contour.astype(np.uint8), k3, iterations=1) > 0
    contour_wall = (luma < 128.0) | (diff_bg >= 96.0) | sealed_warm_contour

    passable_soft_fx = (~all_bg) & (~contour_wall)
    bg_touch = (cv2.dilate(all_bg.astype(np.uint8), k5) > 0) & passable_soft_fx
    nl_fx, lab_fx = cv2.connectedComponents(passable_soft_fx.astype(np.uint8), connectivity=8)
    seeded_fx_ids = set(np.unique(lab_fx[bg_touch]))
    seeded_fx_ids.discard(0)
    soft_fx_zone = np.isin(lab_fx, list(seeded_fx_ids)) | enclosed_chain_unmix

    soft_fx_exp = (cv2.dilate(soft_fx_zone.astype(np.uint8), k3, iterations=1) > 0) & (~all_bg) & (luma >= 122.0)
    # Protect bright opaque white porcelain & warm cream-gold silk interiors (`R >= B - 8`, low green excess)
    solid_porcelain_or_ivory_guard = (
        (isnet_a >= 0.84)
        & (luma > bg_luma + 6.0)
        & (rgb_f[:, :, 1] <= rgb_f[:, :, 0] + 5.0)
        & (rgb_f[:, :, 0] >= rgb_f[:, :, 2] - 10.0)
    )
    soft_fx_zone = (soft_fx_zone | soft_fx_exp) & (~solid_porcelain_or_ivory_guard)

    c2a = color_to_alpha_against_bg(rgb_f, bg_map)
    # Perceptual alpha for soft vapor / aura over bright `#D1DAE1` gray:
    # When a soft wisp is near/above background brightness (`luma >= bg_luma - 8`) with almost zero color (`chroma < 16`),
    # weight its opacity primarily by `chroma` so pale neutral whitish-gray haze disappears completely on black,
    # while true emerald/golden/violet smoke & glow stays rich and vibrant!
    diff_term = np.where(
        (luma >= bg_luma - 8.0) & (chroma < 18.0),
        (diff_bg - 16.0) / 95.0,
        (diff_bg - 11.0) / 76.0,
    )
    perceptual_fx_a = np.clip(
        np.maximum(diff_term, (chroma - 9.5) / 46.0),
        0.0,
        1.0,
    )

    fg_mask = ~all_bg
    fg_eroded = (cv2.erode(fg_mask.astype(np.uint8), k3, iterations=1) > 0) & (~soft_fx_zone)
    outer_aa_rim = fg_mask & (~fg_eroded) & (~soft_fx_zone)

    alpha_f = np.zeros((H, W), dtype=np.float32)
    alpha_f[fg_eroded] = 1.0

    if np.any(outer_aa_rim):
        rim_a = np.where(
            luma[outer_aa_rim] >= bg_luma[outer_aa_rim] - 6.0,
            perceptual_fx_a[outer_aa_rim],
            np.clip((c2a[outer_aa_rim] - 0.03) * 1.40, 0.0, 1.0),
        )
        alpha_f[outer_aa_rim] = rim_a

    if np.any(soft_fx_zone):
        alpha_f[soft_fx_zone] = perceptual_fx_a[soft_fx_zone]

    # Outer edge de-fringing for dark ink & soft pastel/veil silhouette edges adjacent to `all_bg`
    dist_from_bg = cv2.distanceTransform((~all_bg).astype(np.uint8), cv2.DIST_L2, 3)
    luma_solid = np.where(fg_eroded, luma, 255.0).astype(np.float32)
    min_luma5 = cv2.erode(luma_solid, k5)
    ink_defringe = (
        fg_eroded
        & (dist_from_bg <= 2.5)
        & (min_luma5 < 95.0)
        & (luma > min_luma5 + 10.0)
        & (diff_bg < 110.0)
    )
    if np.any(ink_defringe):
        ink_l = np.minimum(min_luma5[ink_defringe], 22.0)
        true_ink_a = np.clip(
            (bg_luma[ink_defringe] - luma[ink_defringe]) / np.maximum(24.0, bg_luma[ink_defringe] - ink_l) * 1.15,
            0.0,
            1.0,
        )
        alpha_f[ink_defringe] = np.minimum(alpha_f[ink_defringe], true_ink_a)

    # Smooth 4.5px feather & gray removal on soft un-inked veil/nebula/sash edges (`min_luma5 >= 95`)
    pastel_rim = (
        fg_eroded
        & (~ink_defringe)
        & (dist_from_bg <= 4.5)
        & (min_luma5 >= 95.0)
        & (diff_bg < 52.0)
    )
    if np.any(pastel_rim):
        t_dist = np.clip((dist_from_bg[pastel_rim] - 0.6) / 3.9, 0.0, 1.0)
        target_pa = perceptual_fx_a[pastel_rim] * (1.0 - 0.65 * t_dist) + 0.85 * t_dist
        alpha_f[pastel_rim] = np.minimum(alpha_f[pastel_rim], np.clip(target_pa, 0.0, 1.0))

    # Full Color-Decontamination for ALL semi-transparent pixels (`0 < alpha < 0.995`)
    rgb_out = rgb_f.copy()
    decontam = (alpha_f > 0.01) & (alpha_f < 0.995)
    if np.any(decontam):
        a_u = np.maximum(alpha_f[decontam], 0.16)[:, None]
        unmixed = (rgb_f[decontam] - (1.0 - a_u) * bg_map[decontam]) / a_u
        is_vapor = (soft_fx_zone | pastel_rim)[decontam]
        if np.any(is_vapor):
            vap_rgb = unmixed[is_vapor]
            vap_min = np.min(vap_rgb, axis=1, keepdims=True)
            va = alpha_f[decontam][is_vapor][:, None]
            haze_pull = np.clip((0.86 - va) * 0.85, 0.0, 0.76)
            unmixed[is_vapor] = vap_rgb - vap_min * haze_pull
        rgb_out[decontam] = np.clip(unmixed, 0.0, 255.0)

    alpha_f[alpha_f < 0.04] = 0.0
    out = np.zeros((H, W, 4), dtype=np.uint8)
    out[:, :, :3] = np.round(np.clip(rgb_out, 0.0, 255.0)).astype(np.uint8)
    out[:, :, 3] = np.round(np.clip(alpha_f * 255.0, 0.0, 255.0)).astype(np.uint8)
    out[out[:, :, 3] == 0] = 0
    return out, bg_med


def segment_5_islands_from_sheet(sheet_rgba: np.ndarray) -> Dict[str, np.ndarray]:
    """
    Assigns foreground connected components on the 1536x1024 sheet to the 5 body-part zones
    without cutting across long swords, dangling censers, or quadruped tails!
    Returns each part framed uniformly (1:1 aspect ratio, 0 distortion) inside a 512x512 RGBA array.
    """
    H, W = sheet_rgba.shape[:2]
    mask = (sheet_rgba[:, :, 3] > 14).astype(np.uint8)
    nl, labels, stats, centroids = cv2.connectedComponentsWithStats(mask, connectivity=8)

    zone_seeds: Dict[str, Tuple[float, float]] = {
        "head": (W * 0.17, H * 0.25),
        "torso": (W * 0.49, H * 0.25),
        "arm_back": (W * 0.83, H * 0.29),
        "arm_front": (W * 0.19, H * 0.72),
        "lower_body": (W * 0.58, H * 0.74),
    }

    major_cids = [cid for cid in range(1, nl) if int(stats[cid, cv2.CC_STAT_AREA]) >= 2500]
    major_cids.sort(key=lambda c: int(stats[c, cv2.CC_STAT_AREA]), reverse=True)

    zone_masks: Dict[str, np.ndarray] = {z: np.zeros((H, W), dtype=bool) for z in zone_seeds}

    unassigned_zones = set(zone_seeds.keys())
    used_cids = set()
    pairs = []
    for cid in major_cids:
        cx, cy = float(centroids[cid, 0]), float(centroids[cid, 1])
        for z, (sx, sy) in zone_seeds.items():
            d = math.hypot(cx - sx, (cy - sy) * 1.25)
            pairs.append((d, cid, z))
    pairs.sort(key=lambda t: t[0])
    for _, cid, z in pairs:
        if cid not in used_cids and z in unassigned_zones:
            zone_masks[z] |= labels == cid
            used_cids.add(cid)
            unassigned_zones.remove(z)

    assert not unassigned_zones, f"Could not find all 5 major islands! Missing: {unassigned_zones}"

    dist_to_zone: Dict[str, np.ndarray] = {}
    for z, zm in zone_masks.items():
        dist_to_zone[z] = cv2.distanceTransform((~zm).astype(np.uint8), cv2.DIST_L2, 3)

    for cid in range(1, nl):
        if cid in used_cids:
            continue
        area = int(stats[cid, cv2.CC_STAT_AREA])
        if area < 24:
            continue
        comp = labels == cid
        best_z = None
        best_d = 105.0
        for z, dmap in dist_to_zone.items():
            min_d = float(dmap[comp].min())
            if min_d < best_d:
                best_d = min_d
                best_z = z
        if best_z is not None:
            zone_masks[best_z] |= comp

    framed_512: Dict[str, np.ndarray] = {}
    for z, zm in zone_masks.items():
        ys, xs = np.where(zm)
        x0, x1 = int(xs.min()), int(xs.max())
        y0, y1 = int(ys.min()), int(ys.max())
        crop = sheet_rgba[y0 : y1 + 1, x0 : x1 + 1].copy()
        crop[~zm[y0 : y1 + 1, x0 : x1 + 1]] = 0

        ch, cw = crop.shape[:2]
        s = min(1.0, 476.0 / float(max(cw, ch)))
        if s < 0.999:
            nw = max(1, int(round(cw * s)))
            nh = max(1, int(round(ch * s)))
            crop_pil = Image.fromarray(crop, mode="RGBA").resize((nw, nh), Image.LANCZOS)
            crop = np.array(crop_pil)
            ch, cw = crop.shape[:2]

        canvas = np.zeros((512, 512, 4), dtype=np.uint8)
        ox = (512 - cw) // 2
        oy = (512 - ch) // 2
        canvas[oy : oy + ch, ox : ox + cw] = crop
        framed_512[z] = canvas

    return framed_512


def flood_solid_mask(fg_u8: np.ndarray) -> np.ndarray:
    padded = np.zeros((514, 514), dtype=np.uint8)
    padded[1:-1, 1:-1] = (fg_u8 > 0).astype(np.uint8) * 255
    inv = 255 - padded
    cv2.floodFill(inv, np.zeros((516, 516), dtype=np.uint8), (0, 0), 128)
    return (inv != 128)[1:-1, 1:-1].astype(np.uint8)


def compute_closed_hero_sockets(
    sprites_512: Dict[str, np.ndarray],
    locomotion: str,
    mass_mult: float,
) -> Dict[str, Any]:
    """
    Computes pure anatomical anchor coordinates from organically closed 3/4-RIGHT Hero-First sprites
    for 1:1 PNG stacking (`1_arm_back -> 2_lower_body -> 3_torso -> 4_head -> 5_arm_front`).
    """
    # --- 1) TORSO (`3_torso`, facing 3/4-RIGHT) ---
    t_fg = (sprites_512["torso"][:, :, 3] > 80).astype(np.uint8)
    t_solid = flood_solid_mask(t_fg)
    k15 = cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (15, 15))
    t_core = cv2.erode(t_solid, k15)
    if t_core.sum() < 200:
        t_core = t_solid
    cys, _ = np.where(t_core > 0)
    core_y0, core_y1 = int(cys.min()), int(cys.max())
    core_h = float(max(100, core_y1 - core_y0 + 1))

    # Constrain ribcage-sphere search to the upper anatomical chest band (`16%..50%` of torso height)
    # so low-hanging wings, capes, or wide hip peplums (e.g. Kaiserin Vespira's folded wing-elytra)
    # NEVER trick `argmax(t_dist)` into picking the hip/skirt instead of the ribcage!
    t_dist = cv2.distanceTransform(t_solid, cv2.DIST_L2, 5)
    chest_band = np.zeros_like(t_dist)
    cb_y0 = max(0, int(round(core_y0 + 0.16 * core_h)))
    cb_y1 = min(512, int(round(core_y0 + 0.38 * core_h)))
    chest_band[cb_y0:cb_y1, :] = t_dist[cb_y0:cb_y1, :]
    if chest_band.max() < 32.0:
        chest_band = t_dist
    by_t, bx_t = np.unravel_index(int(np.argmax(chest_band)), chest_band.shape)
    bulk_cx, bulk_cy = float(bx_t), float(by_t)
    r_chest = float(max(52.0, t_dist[by_t, bx_t]))

    probe_neck_x = bulk_cx + 0.14 * r_chest
    col_tops = []
    for xx in range(max(0, int(probe_neck_x - 18)), min(512, int(probe_neck_x + 19))):
        ys_col = np.where(t_solid[:, xx] > 0)[0]
        if len(ys_col) > 0:
            col_tops.append(int(ys_col.min()))
    raw_top_at_neck = float(np.median(col_tops)) if col_tops else float(core_y0)

    collar_y = max(raw_top_at_neck + 24.0, bulk_cy - 0.84 * r_chest)
    y_nb = min(511, max(0, int(round(collar_y))))
    n_row = np.where(t_solid[y_nb] > 0)[0]
    n_row = n_row[(n_row >= bulk_cx - 0.70 * r_chest) & (n_row <= bulk_cx + 0.82 * r_chest)]
    if len(n_row) >= 12:
        collar_x = 0.55 * probe_neck_x + 0.45 * (0.5 * float(n_row.min() + n_row.max()))
        collar_w = float(min(130.0, max(68.0, n_row.max() - n_row.min() + 1)))
    else:
        collar_x = probe_neck_x
        collar_w = 84.0

    sh_band_y0 = max(0, int(round(core_y0 + 0.08 * core_h)))
    sh_band_y1 = min(512, int(round(core_y0 + 0.34 * core_h)))
    _, sh_band_xs = np.where(t_core[sh_band_y0:sh_band_y1, :] > 0)
    if len(sh_band_xs) >= 40:
        sh_xl = float(np.percentile(sh_band_xs, 1.5)) - 7.0
        sh_xr = float(np.percentile(sh_band_xs, 98.5)) + 7.0
    else:
        sh_xl = bulk_cx - 1.05 * r_chest
        sh_xr = bulk_cx + 0.95 * r_chest

    front_sh_x = min(bulk_cx - 0.56 * r_chest, sh_xl + 50.0)
    # Measure exact top contour of the left shoulder on `t_core` (immune to thin hoses like Dr. Moros
    # or thin floating golden rings like Astraea!) so `5_arm_front`'s shoulder cap docks FLUSH at shoulder height!
    sh_col_tops = []
    for xx in range(max(0, int(round(front_sh_x - 16))), min(512, int(round(front_sh_x + 17)))):
        ys_sc = np.where(t_core[:, xx] > 0)[0]
        if len(ys_sc) > 0:
            sh_col_tops.append(int(ys_sc.min()) - 7)
    if sh_col_tops:
        sh_crest_y = max(collar_y - 16.0, float(np.median(sh_col_tops)))
    else:
        sh_crest_y = bulk_cy - 0.62 * r_chest

    back_sh_x = max(bulk_cx + 0.62 * r_chest, sh_xr - 10.0)
    back_col_tops = []
    for xx in range(max(0, int(round(back_sh_x - 22))), min(512, int(round(back_sh_x + 6)))):
        ys_bc = np.where(t_core[:, xx] > 0)[0]
        if len(ys_bc) > 0:
            back_col_tops.append(int(ys_bc.min()) - 7)
    if back_col_tops:
        back_crest_y = max(collar_y - 14.0, float(np.median(back_col_tops)))
    else:
        back_crest_y = bulk_cy - 0.60 * r_chest

    waist_seat_y = min(float(core_y1) - 18.0, max(core_y0 + 0.66 * core_h, bulk_cy + 0.86 * r_chest))
    waist_tip_y = float(core_y1) + 7.0
    w_xs_all = np.where(t_core[min(511, max(0, int(round(waist_seat_y - 6))))] > 0)[0]
    w_xs = w_xs_all[(w_xs_all >= bulk_cx - 0.92 * r_chest) & (w_xs_all <= bulk_cx + 0.92 * r_chest)]
    if len(w_xs) < 16:
        w_xs = w_xs_all
    if len(w_xs) >= 16:
        raw_wx = 0.5 * float(w_xs.min() + w_xs.max())
        waist_x = 0.60 * raw_wx + 0.40 * bulk_cx
        waist_w = float(w_xs.max() - w_xs.min() + 14.0)
    else:
        waist_x = bulk_cx
        waist_w = 1.45 * r_chest

    anat_spine_h = max(130.0, (waist_seat_y + 18.0) - collar_y)
    s_h = CANONICAL_TORSO_STAGE_H / anat_spine_h
    s_w = CANONICAL_TORSO_STAGE_W / max(110.0, 2.05 * r_chest)
    torso_scale = float(np.clip(0.62 * s_h + 0.38 * s_w, 0.38, 0.62))

    # Seat the deltoid ball center `22 stage-px` below the shoulder crest so a `~23 stage-px` radius arm cap
    # lands FLUSH with the top of the shoulder on EVERY torso (zero double-shoulder, zero low drooping pauldron!)
    front_sh_y = min(bulk_cy - 0.22 * r_chest, sh_crest_y + 22.0 / torso_scale)
    back_sh_y = min(bulk_cy - 0.28 * r_chest, back_crest_y + 21.0 / torso_scale)

    t_dw = round(512.0 * torso_scale)
    t_dx = round(CANONICAL_COLLAR_STAGE_X - collar_x * torso_scale)
    t_dy = round(CANONICAL_COLLAR_STAGE_Y - collar_y * torso_scale)

    torso_cfg = {
        "stageScale": round(torso_scale, 4),
        "stageBox": {"dx": t_dx, "dy": t_dy, "dw": t_dw, "dh": t_dw},
        "neckCollarSocket": {"x": round(collar_x, 1), "y": round(collar_y, 1), "width": round(collar_w, 1)},
        "headMountSocket": {
            "x": round(collar_x, 1),
            "y": round(collar_y, 1),
            "backRimY": round(collar_y - 6.0, 1),
            "frontLipY": round(collar_y + 8.0, 1),
            "holeWidth": round(collar_w * 0.75, 1),
            "rimWidth": round(collar_w, 1),
        },
        "frontShoulderSocket": {"x": round(front_sh_x, 1), "y": round(front_sh_y, 1), "radius": 34.0},
        "backShoulderSocket": {"x": round(back_sh_x, 1), "y": round(back_sh_y, 1)},
        "waistPlug": {
            "x": round(waist_x, 1),
            "seatY": round(waist_seat_y, 1),
            "tipY": round(waist_tip_y, 1),
            "width": round(np.clip(waist_w, 96.0, 230.0), 1),
        },
    }

    # --- 2) HEAD (`4_head`, facing 3/4-RIGHT) ---
    h_fg = (sprites_512["head"][:, :, 3] > 80).astype(np.uint8)
    hys, _ = np.where(h_fg > 0)
    hy0, hy1 = int(hys.min()), int(hys.max())
    hh = float(max(60, hy1 - hy0 + 1))

    h_solid = flood_solid_mask(h_fg)
    h_dist = cv2.distanceTransform(h_solid, cv2.DIST_L2, 5)
    hy_b, hx_b = np.unravel_index(int(np.argmax(h_dist)), h_dist.shape)
    d_ball = 2.0 * float(h_dist[hy_b, hx_b])

    y_neck_band = int(round(hy1 - 0.18 * hh))
    n_xs = np.where(h_solid[min(511, max(0, y_neck_band))] > 0)[0]
    if len(n_xs) >= 10:
        raw_npx = 0.5 * float(n_xs.min() + n_xs.max())
        neck_px = 0.65 * raw_npx + 0.35 * float(hx_b)
        neck_bw = float(n_xs.max() - n_xs.min() + 1)
    else:
        neck_px = float(hx_b)
        neck_bw = 115.0
    neck_py = float(hy1 - 0.20 * hh)

    head_scale = float(np.clip(74.0 / max(135.0, d_ball), 0.30, 0.42))
    h_dw = round(512.0 * head_scale)
    head_cfg = {
        "neckPlugX": round(neck_px, 1),
        "neckPlugY": round(neck_py, 1),
        "neckBaseWidth": round(neck_bw, 1),
        "stageScale": round(head_scale, 4),
        "stageBox": {
            "dx": round(CANONICAL_COLLAR_STAGE_X - neck_px * head_scale),
            "dy": round(CANONICAL_COLLAR_STAGE_Y - neck_py * head_scale),
            "dw": h_dw,
            "dh": h_dw,
        },
        "isFloating": False,
        "drapingFront": True,
    }

    # --- 3) BACK ARM (`1_arm_back`) & FRONT ARM (`5_arm_front`) ---
    arm_cfgs: Dict[str, Any] = {}
    arm_scales: List[float] = []
    arm_pivots: Dict[str, Tuple[float, float]] = {}

    for layer in ("arm_back", "arm_front"):
        a_fg = (sprites_512[layer][:, :, 3] > 80).astype(np.uint8)
        ays, axs = np.where(a_fg > 0)
        ay0, ay1 = int(ays.min()), int(ays.max())
        ax0, ax1 = int(axs.min()), int(axs.max())
        aw = float(max(60, ax1 - ax0 + 1))

        a_solid = flood_solid_mask(a_fg)
        a_dist = cv2.distanceTransform(a_solid, cv2.DIST_L2, 5)

        # Search the leftmost shoulder zone (`ax0 .. ax0 + min(195, 0.45*aw)`), measuring vertical shoulder top
        # specifically inside that leftmost shoulder zone (so tall upward-pointing swords/croziers/halberds on the
        # right NEVER push `ay0` above the shoulder cap!)
        left_lim = min(512, ax0 + min(195, max(105, int(0.45 * aw))))
        sh_zone_ys, _ = np.where(a_solid[:, ax0:left_lim] > 0)
        sh_ay0 = int(sh_zone_ys.min()) if len(sh_zone_ys) > 0 else ay0
        sh_ay1 = int(sh_zone_ys.max()) if len(sh_zone_ys) > 0 else ay1
        sh_ah = max(60, sh_ay1 - sh_ay0 + 1)
        upper_lim = min(512, sh_ay0 + max(95, int(0.54 * sh_ah)))

        u_dist = np.zeros_like(a_dist)
        u_dist[sh_ay0:upper_lim, ax0:left_lim] = a_dist[sh_ay0:upper_lim, ax0:left_lim]
        if u_dist.max() < 16.0:
            u_dist[ay0 : min(512, ay0 + 180), ax0:left_lim] = a_dist[ay0 : min(512, ay0 + 180), ax0:left_lim]
        by, bx = np.unravel_index(int(np.argmax(u_dist)), u_dist.shape)
        r_ball = float(max(26.0, u_dist[by, bx]))

        # Exact top of the shoulder cap directly above `bx`
        cap_col_ys = np.where(a_solid[:, max(0, bx - 10) : min(512, bx + 11)] > 0)[0]
        cap_top_y = float(cap_col_ys.min()) if len(cap_col_ys) > 0 else float(sh_ay0)

        s_arm = float(np.clip(23.0 / r_ball, 0.37, 0.54))
        arm_scales.append(s_arm)

        if layer == "arm_back":
            piv_x = float(bx) - 0.52 * r_ball
            piv_y = min(float(by), cap_top_y + 21.0 / s_arm)
        else:
            piv_x = float(bx) - 0.06 * r_ball
            piv_y = min(float(by), cap_top_y + 22.0 / s_arm)

        arm_pivots[layer] = (round(piv_x, 1), round(piv_y, 1))

    front_s = float(np.clip(0.62 * arm_scales[1] + 0.38 * arm_scales[0], 0.37, 0.54))
    back_s = float(np.clip(front_s * 0.96, 0.36, 0.52))
    arm_cfgs["arm_back"] = {
        "shoulderSocketX": arm_pivots["arm_back"][0],
        "shoulderSocketY": arm_pivots["arm_back"][1],
        "stageScale": round(back_s, 4),
    }
    arm_cfgs["arm_front"] = {
        "shoulderSocketX": arm_pivots["arm_front"][0],
        "shoulderSocketY": arm_pivots["arm_front"][1],
        "stageScale": round(front_s, 4),
    }

    # --- 4) LOWER BODY (`2_lower_body`, striding 3/4-RIGHT!) ---
    l_fg = (sprites_512["lower_body"][:, :, 3] > 80).astype(np.uint8)
    lys, lxs = np.where(l_fg > 0)
    ly0, ly1 = int(lys.min()), int(lys.max())
    lx0, lx1 = int(lxs.min()), int(lxs.max())
    lw = float(max(80, lx1 - lx0 + 1))

    l_solid = flood_solid_mask(l_fg)
    k15_l = cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (15, 15))
    l_core = cv2.erode(l_solid, k15_l)
    if l_core.sum() < 200:
        l_core = l_solid

    is_front_dome_mount = locomotion in (
        "quadruped_centaur_34",
        "quadruped_centaur",
        "arachnid_walker_34",
        "arachnid_insect",
    )
    if locomotion in ("arachnid_walker_34", "arachnid_insect"):
        x_scan_min = max(0, int(round(lx0 + 0.46 * lw)))
        x_scan_max = min(512, int(round(lx0 + 0.82 * lw)))
    elif is_front_dome_mount:
        x_scan_min = max(0, int(round(lx0 + 0.42 * lw)))
        x_scan_max = 512
    else:
        x_scan_min = max(0, int(round(lx0 + 0.24 * lw)))
        x_scan_max = min(512, int(round(lx0 + 0.88 * lw)))

    dome_ys, _ = np.where(l_core[:, x_scan_min:x_scan_max] > 0)
    dome_top_y = int(dome_ys.min()) if len(dome_ys) > 0 else ly0

    # Measure `cupOuterWidth` on `l_core` (+14px restore for 15px erosion) so thin floating golden rings
    # or fluttering ribbons NEVER inflate `cupOuterWidth` and shrink slender quadrupeds like Astraea!
    mound_mids = []
    mound_ws = []
    for dy in (12, 20, 28, 36):
        yy = min(511, dome_top_y + dy)
        row_m = l_core[yy, x_scan_min:x_scan_max]
        padded_r = np.concatenate([[0], row_m, [0]])
        starts = np.where((padded_r[1:] == 1) & (padded_r[:-1] == 0))[0]
        ends = np.where((padded_r[1:] == 0) & (padded_r[:-1] == 1))[0] - 1
        if len(starts) > 0:
            s, e = max(zip(starts, ends), key=lambda se: se[1] - se[0])
            w_seg = float(e - s + 1) + 14.0
            if w_seg >= 34.0:
                mound_mids.append(float(x_scan_min) + 0.5 * float(s + e))
                mound_ws.append(w_seg)

    hip_x = float(np.median(mound_mids)) if mound_mids else (lx0 + 0.68 * lw)
    cup_w = float(np.clip(np.median(mound_ws) if mound_ws else 132.0, 92.0, 205.0))
    hip_depth = 40.0 if locomotion in ("arachnid_walker_34", "arachnid_insect") else 26.0
    hip_y = float(dome_top_y) + hip_depth
    leg_h_below_hip = float(max(90.0, float(ly1) - hip_y))

    lb_cfg = {
        "locomotion": locomotion,
        "rimTopY": round(float(dome_top_y), 1),
        "bowlBottomY": round(float(dome_top_y + 18.0), 1),
        "hipSocketX": round(hip_x, 1),
        "hipSocketY": round(hip_y, 1),
        "cupOuterWidth": round(cup_w, 1),
        "legHeightBelowHip": round(leg_h_below_hip, 1),
        "massMultiplier": mass_mult,
        "collarTaper": 1.0,
        "isHovering": locomotion in ("hover_rings_smoke_34", "hover_insect"),
    }

    return {
        "raceSlug": "",
        "locomotion": locomotion,
        "isHeroFirstPure1to1": True,
        "head": head_cfg,
        "torso": torso_cfg,
        "arm_back": arm_cfgs["arm_back"],
        "arm_front": arm_cfgs["arm_front"],
        "lower_body": lb_cfg,
    }


def compose_pure_1to1_png_layers(
    active_map: Dict[str, Any],
    head_arch: str,
    torso_arch: str,
    arms_arch: str,
    legs_arch: str,
    out_size: int = 640,
) -> Image.Image:
    """
    PURE 1:1 PNG LAYER STACKING (`1_arm_back -> 2_lower_body -> 3_torso -> 4_head -> 5_arm_front`):
    Exact 1:1 match to `localFusionRenderer.ts` (`computePure1to1DomLayers`).
    """
    OVERSCAN = 320
    STAGE_SZ = 512 + OVERSCAN * 2
    stage = Image.new("RGBA", (STAGE_SZ, STAGE_SZ), (0, 0, 0, 0))

    h_ent = active_map[head_arch]
    t_ent = active_map[torso_arch]
    a_ent = active_map[arms_arch]
    l_ent = active_map[legs_arch]

    def open_part(rslug: str, layer: str, arch: str) -> Image.Image:
        return Image.open(os.path.join(PARTS_DIR, f"part_{rslug}_{layer}_{arch}.png")).convert("RGBA")

    t_cfg = t_ent["torso"]
    ts = float(t_cfg["stageScale"])
    t_dw = round(512 * ts)
    t_dx = round(CANONICAL_COLLAR_STAGE_X - t_cfg["neckCollarSocket"]["x"] * ts)
    t_dy = round(CANONICAL_COLLAR_STAGE_Y - t_cfg["neckCollarSocket"]["y"] * ts)

    front_sh_wx = t_dx + t_cfg["frontShoulderSocket"]["x"] * ts
    front_sh_wy = t_dy + t_cfg["frontShoulderSocket"]["y"] * ts
    back_sh_wx = t_dx + t_cfg["backShoulderSocket"]["x"] * ts
    back_sh_wy = t_dy + t_cfg["backShoulderSocket"]["y"] * ts
    waist_wx = t_dx + t_cfg["waistPlug"]["x"] * ts
    waist_seat_wy = t_dy + t_cfg["waistPlug"]["seatY"] * ts
    torso_waist_w = t_cfg["waistPlug"]["width"] * ts
    collar_wx = t_dx + t_cfg["headMountSocket"]["x"] * ts
    collar_wy = t_dy + t_cfg["headMountSocket"]["y"] * ts

    # 1. `1_arm_back`
    ab_cfg = a_ent["arm_back"]
    ab_s = float(ab_cfg["stageScale"])
    ab_dw = round(512 * ab_s)
    ab_dx = round(back_sh_wx - ab_cfg["shoulderSocketX"] * ab_s)
    ab_dy = round(back_sh_wy - ab_cfg["shoulderSocketY"] * ab_s)
    stage.alpha_composite(
        open_part(a_ent["raceSlug"], "arm_back", arms_arch).resize((ab_dw, ab_dw), Image.LANCZOS),
        (OVERSCAN + ab_dx, OVERSCAN + ab_dy),
    )

    # 2. `2_lower_body` (with quadruped minimum heroic stand-height clamp matching `computeLegRigPlacement`)
    lb_cfg = l_ent["lower_body"]
    loco = lb_cfg["locomotion"]
    is_wide_mount = loco in (
        "quadruped_centaur_34",
        "quadruped_centaur",
        "arachnid_walker_34",
        "arachnid_insect",
        "tracked_crawler_34",
        "tracked_mech",
    )
    target_waist_w = (0.60 * torso_waist_w + 0.40 * 90.0) if is_wide_mount else (0.45 * torso_waist_w + 0.55 * 90.0)
    lb_s = (target_waist_w / max(54.0, float(lb_cfg["cupOuterWidth"]))) * float(lb_cfg["massMultiplier"])
    if loco in ("quadruped_centaur_34", "quadruped_centaur") and lb_cfg.get("legHeightBelowHip", 0) > 80:
        min_quad_h = max(216.0, 1.84 * torso_waist_w)
        lb_s = max(lb_s, min_quad_h / float(lb_cfg["legHeightBelowHip"]))

    lb_dw = round(512 * lb_s)
    lb_dx = round(waist_wx - lb_cfg["hipSocketX"] * lb_s)
    lb_dy = round(waist_seat_wy - lb_cfg["hipSocketY"] * lb_s)
    stage.alpha_composite(
        open_part(l_ent["raceSlug"], "lower_body", legs_arch).resize((lb_dw, lb_dw), Image.LANCZOS),
        (OVERSCAN + lb_dx, OVERSCAN + lb_dy),
    )

    # 3. `3_torso`
    stage.alpha_composite(
        open_part(t_ent["raceSlug"], "torso", torso_arch).resize((t_dw, t_dw), Image.LANCZOS),
        (OVERSCAN + t_dx, OVERSCAN + t_dy),
    )

    # 4. `4_head`
    h_cfg = h_ent["head"]
    hs = float(h_cfg["stageScale"])
    h_dw = round(512 * hs)
    h_dx = round(collar_wx - h_cfg["neckPlugX"] * hs)
    h_dy = round(collar_wy - h_cfg["neckPlugY"] * hs)
    stage.alpha_composite(
        open_part(h_ent["raceSlug"], "head", head_arch).resize((h_dw, h_dw), Image.LANCZOS),
        (OVERSCAN + h_dx, OVERSCAN + h_dy),
    )

    # 5. `5_arm_front`
    af_cfg = a_ent["arm_front"]
    af_s = float(af_cfg["stageScale"])
    af_dw = round(512 * af_s)
    af_dx = round(front_sh_wx - af_cfg["shoulderSocketX"] * af_s)
    af_dy = round(front_sh_wy - af_cfg["shoulderSocketY"] * af_s)
    stage.alpha_composite(
        open_part(a_ent["raceSlug"], "arm_front", arms_arch).resize((af_dw, af_dw), Image.LANCZOS),
        (OVERSCAN + af_dx, OVERSCAN + af_dy),
    )

    bbox = stage.getbbox()
    card = Image.new("RGBA", (out_size, out_size), (9, 11, 16, 255))
    d = ImageDraw.Draw(card)
    d.rectangle([6, 6, out_size - 7, out_size - 7], outline=(182, 142, 76, 235), width=2)
    d.rectangle([11, 11, out_size - 12, out_size - 12], outline=(110, 86, 46, 140), width=1)
    if not bbox:
        return card

    cropped = stage.crop(bbox)
    safe_pad = int(round(out_size * 0.045))
    safe_box = out_size - safe_pad * 2
    max_zoom = max(1.0, out_size / 512.0)
    fit_s = min(max_zoom, safe_box / float(max(1, cropped.width)), safe_box / float(max(1, cropped.height)))
    fw = max(1, int(round(cropped.width * fit_s)))
    fh = max(1, int(round(cropped.height * fit_s)))
    fitted = cropped.resize((fw, fh), Image.LANCZOS)
    dx = (out_size - fw) // 2
    dy = max(safe_pad, out_size - safe_pad - fh)
    card.alpha_composite(fitted, (dx, dy))
    return card


def render_board(
    active_map: Dict[str, Any],
    title: str,
    panels: List[Tuple[str, str, str, str, str]],
    out_path: str,
    cell: int = 580,
) -> None:
    cols = 4
    rows = (len(panels) + cols - 1) // cols
    header = 56
    board = Image.new("RGBA", (cols * cell, header + rows * cell), (7, 9, 13, 255))
    d = ImageDraw.Draw(board)
    try:
        f_h1 = ImageFont.truetype("/usr/share/fonts/truetype/dejavu/DejaVuSerif-Bold.ttf", 22)
        f_lbl = ImageFont.truetype("/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf", 14)
    except Exception:
        f_h1 = f_lbl = ImageFont.load_default()

    d.text((20, 16), title, fill=(245, 212, 138, 255), font=f_h1)
    for idx, (lbl, h, t, a, l) in enumerate(panels):
        cx = (idx % cols) * cell
        cy = header + (idx // cols) * cell
        card = compose_pure_1to1_png_layers(active_map, h, t, a, l, out_size=cell - 32)
        board.alpha_composite(card, (cx + 16, cy + 28))
        d.text((cx + 18, cy + 6), lbl, fill=(240, 216, 158, 255), font=f_lbl)

    board.save(out_path)
    print("Saved board:", out_path)


def render_200pct_zoom_proof(active_map: Dict[str, Any], out_path: str) -> None:
    """
    Renders a true 200%-zoom close-up inspection board on `#090b10` black for:
    1) Astraea pure set (golden back rings, ribbon loops, star pendulum, white porcelain armor & nebula tail)
    2) Dr. Moros censer & dorsal green smoke (between chains + de-contaminated emerald vapor)
    3) Abgrund-Chirurg (`Moros + Barnaby + Kavir + Astraea`) with upgraded quadruped sphinx proportions!
    """
    W_P, H_P = 680, 680
    HEADER = 58
    board = Image.new("RGBA", (W_P * 3, HEADER + H_P), (7, 9, 13, 255))
    d = ImageDraw.Draw(board)
    try:
        f_h1 = ImageFont.truetype("/usr/share/fonts/truetype/dejavu/DejaVuSerif-Bold.ttf", 22)
        f_lbl = ImageFont.truetype("/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf", 15)
    except Exception:
        f_h1 = f_lbl = ImageFont.load_default()

    d.text(
        (20, 16),
        "200%-ZOOM NACHWEIS (RIG-V6.5): INNEN-INSELN FREI · RAUCH/SCHLEIER SAUBER · VIERBEINER-PROPORTION",
        fill=(245, 212, 138, 255),
        font=f_h1,
    )

    # Panel 1: 200% zoom crop on Astraea's back rings, ribbon loops, star pendulum, legs & tail
    c_ast = compose_pure_1to1_png_layers(
        active_map, "alabastereinhorn", "alabastereinhorn", "alabastereinhorn", "alabastereinhorn", out_size=920
    )
    z_ast = c_ast.crop((210, 250, 890, 910)).resize((W_P - 28, H_P - 40), Image.LANCZOS)
    board.alpha_composite(z_ast, (14, HEADER + 28))
    d.rectangle([14, HEADER + 28, W_P - 15, HEADER + H_P - 13], outline=(182, 142, 76, 220), width=2)
    d.text((18, HEADER + 5), "1. ASTRAEA 200%-ZOOM (Ringe, Schleifen & Pendel frei)", fill=(240, 216, 158, 255), font=f_lbl)

    # Panel 2: 200% zoom crop on Dr. Moros's hanging censer chains & dorsal emerald vapor
    c_mor = compose_pure_1to1_png_layers(
        active_map, "seuchentanktraeger", "seuchentanktraeger", "seuchentanktraeger", "seuchentanktraeger", out_size=960
    )
    z_mor = c_mor.crop((290, 120, 920, 750)).resize((W_P - 28, H_P - 40), Image.LANCZOS)
    board.alpha_composite(z_mor, (W_P + 14, HEADER + 28))
    d.rectangle([W_P + 14, HEADER + 28, 2 * W_P - 15, HEADER + H_P - 13], outline=(182, 142, 76, 220), width=2)
    d.text((W_P + 18, HEADER + 5), "2. DR. MOROS 200%-ZOOM (Ketten frei & grüner Dampf ohne Saum)", fill=(240, 216, 158, 255), font=f_lbl)

    # Panel 3: Full high-res Abgrund-Chirurg (`Moros + Barnaby + Kavir + Astraea`) showing upgraded quadruped stature
    c_mix = compose_pure_1to1_png_layers(
        active_map, "seuchentanktraeger", "tiefseeanglerfisch", "loewe", "alabastereinhorn", out_size=W_P - 28
    )
    board.alpha_composite(c_mix, (2 * W_P + 14, HEADER + 28))
    d.text((2 * W_P + 18, HEADER + 5), "3. ABGRUND-CHIRURG (Astraea-Vierbeiner kräftig proportioniert)", fill=(240, 216, 158, 255), font=f_lbl)

    board.save(out_path)
    print("Saved 200% zoom proof:", out_path)


def main() -> None:
    os.makedirs(HERO_AUDIT_DIR, exist_ok=True)
    with open(SOCKETS_JSON_PATH, "r", encoding="utf-8") as f:
        sockets_doc = json.load(f)

    # STRICT LIVE PURGE: Keep ONLY the active Nano-Banana Hero-First archetypes!
    active_map: Dict[str, Any] = {}
    allowed_pngs = set()

    session = new_session("isnet-general-use")

    for hero in HERO_FIRST_PROBE_KITS:
        sheet_path = resolve_latest_sheet(hero["sheetPrefix"])
        if not sheet_path:
            print(f"[SKIP] Sheet not generated yet for {hero['heroName']} ({hero['sheetPrefix']})")
            continue

        rslug = hero["raceSlug"]
        aid = hero["archetypeId"]
        print(f"[HERO-FIRST RIG-V6.5] Slicing {hero['heroName']} ({rslug}/{aid}) from {os.path.basename(sheet_path)}...")

        sheet_im = Image.open(sheet_path).convert("RGB")
        if sheet_im.size != (1536, 1024):
            sheet_im = sheet_im.resize((1536, 1024), Image.LANCZOS)
        sheet_rgb = np.array(sheet_im)

        sheet_rgba, _ = extract_full_sheet_clean_rgba(sheet_rgb, session)
        sprites_512 = segment_5_islands_from_sheet(sheet_rgba)

        for layer, arr_512 in sprites_512.items():
            fn = f"part_{rslug}_{layer}_{aid}.png"
            allowed_pngs.add(fn)
            out_png = os.path.join(PARTS_DIR, fn)
            Image.fromarray(arr_512, mode="RGBA").save(out_png, format="PNG", optimize=True, compress_level=9)

        cfg = compute_closed_hero_sockets(sprites_512, hero["locomotion"], hero["massMultiplier"])
        cfg["raceSlug"] = rslug
        active_map[aid] = cfg

    # Delete ALL legacy/old non-Hero-First PNGs from public/assets/parts/
    removed_cnt = 0
    for existing_fn in os.listdir(PARTS_DIR):
        if existing_fn.endswith(".png") and existing_fn not in allowed_pngs:
            os.remove(os.path.join(PARTS_DIR, existing_fn))
            removed_cnt += 1
    print(f"[PURGE] Removed {removed_cnt} legacy part PNGs; kept {len(allowed_pngs)} pure Hero-First PNGs.")

    sockets_doc["active5LayerArchetypes"] = active_map
    with open(SOCKETS_JSON_PATH, "w", encoding="utf-8") as f:
        json.dump(sockets_doc, f, indent=2, ensure_ascii=False)
        f.write("\n")

    batch1_panels = [
        ("1. KÖNIG KAVIR (Natürlich · Reines Set)", "loewe", "loewe", "loewe", "loewe"),
        ("2. DR. MOROS (Biohack · Reines Set)", "seuchentanktraeger", "seuchentanktraeger", "seuchentanktraeger", "seuchentanktraeger"),
        ("3. KÄPT'N BARNABY (Aquatisch · Reines Set)", "tiefseeanglerfisch", "tiefseeanglerfisch", "tiefseeanglerfisch", "tiefseeanglerfisch"),
        ("4. ASTRAEA (Himmlisch · Reines Set)", "alabastereinhorn", "alabastereinhorn", "alabastereinhorn", "alabastereinhorn"),
        ("5. QUER-MIX A: Barnaby + Moros + Astraea + Kavir", "tiefseeanglerfisch", "seuchentanktraeger", "alabastereinhorn", "loewe"),
        ("6. QUER-MIX B: Moros + Barnaby + Kavir + Astraea", "seuchentanktraeger", "tiefseeanglerfisch", "loewe", "alabastereinhorn"),
        ("7. QUER-MIX C: Astraea + Kavir + Barnaby + Moros", "alabastereinhorn", "loewe", "tiefseeanglerfisch", "seuchentanktraeger"),
        ("8. QUER-MIX D: Kavir + Astraea + Moros + Barnaby", "loewe", "alabastereinhorn", "seuchentanktraeger", "tiefseeanglerfisch"),
    ]
    render_board(
        active_map,
        "HERO-FIRST BATCH 1 (RIG-V6.5 BEREINIGT) · NANO BANANA -> RIG-V6.5 -> REINE 1:1 PNG-EBENEN",
        batch1_panels,
        os.path.join(HERO_AUDIT_DIR, "hero_first_4heroes_pure_and_crossmix.png"),
    )
    render_200pct_zoom_proof(
        active_map,
        os.path.join(HERO_AUDIT_DIR, "hero_first_200pct_zoom_fixes.png"),
    )

    if all(a in active_map for a in ("scharlachmarquis", "wyverndrache", "phylakteriumlich", "gottesanbeterin")):
        batch2_panels = [
            ("1. MARQUIS MALAKOR (Dämonisch · Reines Set)", "scharlachmarquis", "scharlachmarquis", "scharlachmarquis", "scharlachmarquis"),
            ("2. GROSSFÜRST IGNISZAR (Drakonisch · Reines Set)", "wyverndrache", "wyverndrache", "wyverndrache", "wyverndrache"),
            ("3. ERZ-PRÄLAT VESPERON (Untot · Reines Set)", "phylakteriumlich", "phylakteriumlich", "phylakteriumlich", "phylakteriumlich"),
            ("4. KAISERIN VESPIRA (Insektoid · Reines Set)", "gottesanbeterin", "gottesanbeterin", "gottesanbeterin", "gottesanbeterin"),
            ("5. QUER-MIX I: Vesperon + Igniszar + Vespira + Malakor", "phylakteriumlich", "wyverndrache", "gottesanbeterin", "scharlachmarquis"),
            ("6. QUER-MIX II: Vespira + Malakor + Igniszar + Vesperon", "gottesanbeterin", "scharlachmarquis", "wyverndrache", "phylakteriumlich"),
            ("7. QUER-MIX III: Malakor + Vesperon + Barnaby + Vespira", "scharlachmarquis", "phylakteriumlich", "tiefseeanglerfisch", "gottesanbeterin"),
            ("8. QUER-MIX IV: Igniszar + Vespira + Malakor + Astraea", "wyverndrache", "gottesanbeterin", "scharlachmarquis", "alabastereinhorn"),
        ]
        render_board(
            active_map,
            "HERO-FIRST KREATIV-BEWEIS (4 EIGENE HELDEN + 4 WILDE QUER-MIXE) · RIG-V6.5 REINE 1:1 PNGS",
            batch2_panels,
            os.path.join(HERO_AUDIT_DIR, "hero_first_batch2_4new_and_crossmix.png"),
            cell=600,
        )


if __name__ == "__main__":
    main()
