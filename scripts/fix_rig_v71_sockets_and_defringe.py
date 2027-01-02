#!/usr/bin/env python3
"""
ASHFALL Rig-v7.1+ Teil 1 Solver Upgrade:
1. True Anatomical Waist/Neck Stump Coordinates (`waistSocketX`, `waistSocketY`, `waistSocketWidth`)
   for all 36 active `lower_body` parts — eliminating bbox-center / raised-tail / saddle / backpack offsets.
2. Proportional Centaur & Quadruped Scaling via `waistSocketWidth` + upper-arm-span mass coupling.
3. Offline Stump-Cap Flattening & Under-Torso Grimdark AO Shadow (`recess_and_darken_stump_cap_hidpi`)
   so bright rounded "sausage caps" never peek out under narrower or tattered coats.
4. Automated Alpha-Defringing & Grimdark Black-Ink Outer Contour Hardening (`apply_grimdark_ink_defringe_hidpi`)
   across all 180 HiDPI `1024x1024` `.webp` cutouts + all 180 `160x160` `_thumb.webp` thumbnails.
5. Renders 6x6 socket verification sheet + Pure-Black `#000000` Cross-Rig Stress-Test Board.
"""

import json
import math
import os
import subprocess
from typing import Any, Dict, List, Optional, Tuple

import cv2
import numpy as np
from PIL import Image, ImageDraw, ImageFilter

REPO_ROOT = "/home/antigravity/ekincimeric-sys/aschenwald"
PARTS_DIR = os.path.join(REPO_ROOT, "public/assets/parts")
SOCKETS_JSON_PATH = os.path.join(REPO_ROOT, "src/fusion/rigSockets34Config.json")
ART_DIR = "/home/antigravity/.gemini/jetski/brain/v1/default/jetski_remote_agents_3p_devbox/fe93d8df-8cf0-4c58-93fc-6117598b184a"

CANONICAL_COLLAR_STAGE_X = 256.0
CANONICAL_COLLAR_STAGE_Y = 174.0
BASE_PELVIS_COLLAR_STAGE_W = 90.0
THUMB_SIZE = 160

# Verified anatomical 512-space attachment sockets for all 36 active lower_body archetypes:
# (waistSocketX, waistSocketY, waistSocketWidth, capFlattenTopY, colMinX512, colMaxX512, massMultiplier)
WAIST_SOCKET_34_CATALOG: Dict[str, Tuple[float, float, float, float, float, float, float]] = {
    # Faction 1: Natürlich (8)
    "loewe":                 (408.0, 168.0, 106.0, 144.0, 352.0, 470.0, 1.38),
    "elefant":               (379.0, 138.0, 112.0, 110.0, 322.0, 444.0, 1.38),
    "nashorn":               (260.0, 106.0, 182.0,  54.0, 160.0, 360.0, 1.18),
    "fuchs":                 (363.0, 134.0, 112.0, 110.0, 300.0, 426.0, 1.24),
    "schlange":              (241.0,  98.0, 124.0,  72.0, 174.0, 308.0, 1.26),
    "gorilla":               (255.0, 138.0, 182.0,  82.0, 150.0, 362.0, 1.18),
    "zebra":                 (398.0, 124.0, 106.0,  96.0, 348.0, 456.0, 1.36),
    "giraffe":               (288.0,  84.0, 138.0,  46.0, 214.0, 362.0, 1.18),
    # Faction 2: Biohack (8)
    "seuchentanktraeger":    (307.0, 126.0, 154.0,  82.0, 224.0, 390.0, 1.16),
    "aetzgiftmutant":        (352.0, 172.0, 116.0, 138.0, 298.0, 414.0, 1.34),
    "knochenklingensubjekt": (282.0, 190.0,  92.0, 164.0, 240.0, 326.0, 1.34),
    "elektrohirnexperiment": (295.0,  58.0, 132.0,  34.0, 224.0, 368.0, 1.18),
    "saeurebluthybride":     (282.0, 114.0, 126.0,  90.0, 214.0, 350.0, 1.24),
    "fleischamalgam":        (251.0, 124.0, 164.0,  80.0, 164.0, 340.0, 1.15),
    "vielaugenhomunkulus":   (273.0, 120.0, 116.0,  98.0, 210.0, 338.0, 1.32),
    "stimmberserker":        (337.0, 148.0, 144.0, 110.0, 260.0, 414.0, 1.18),
    # Faction 3: Aquatisch (8)
    "tiefseeanglerfisch":    (369.0, 184.0, 108.0, 158.0, 316.0, 426.0, 1.42),
    "muraene":               (239.0, 112.0, 126.0,  88.0, 172.0, 308.0, 1.26),
    "qualle":                (328.0, 102.0, 131.0,  80.0, 258.0, 398.0, 1.24),
    "axolotl":               (338.0, 148.0, 142.0, 110.0, 262.0, 414.0, 1.18),
    "panzerschildkroete":    (267.0, 108.0, 182.0,  58.0, 168.0, 366.0, 1.18),
    "koenigskrabbe":         (284.0, 164.0, 100.0, 142.0, 234.0, 336.0, 1.34),
    "riesenkrake":           (266.0, 146.0, 114.0, 122.0, 204.0, 328.0, 1.34),
    "weisserhai":            (333.0, 146.0, 146.0, 106.0, 256.0, 410.0, 1.18),
    # Faction 4: Himmlisch (8)
    "alabastereinhorn":      (409.0, 180.0,  96.0, 156.0, 364.0, 464.0, 1.40),
    "ophanimseraph":         (270.0,  82.0, 148.0,  52.0, 186.0, 356.0, 1.22),
    "glockenwaechter":       (256.0, 104.0, 182.0,  56.0, 158.0, 354.0, 1.18),
    "lichthirsch":           (378.0, 128.0, 108.0,  98.0, 324.0, 442.0, 1.38),
    "porzellaneule":         (290.0, 116.0, 166.0,  68.0, 204.0, 378.0, 1.18),
    "marmorkoloss":          (264.0, 108.0, 182.0,  58.0, 166.0, 362.0, 1.16),
    "sonnenphoenix":         (310.0, 142.0, 158.0,  98.0, 226.0, 394.0, 1.20),
    "erzengelmonarch":       (304.0, 134.0, 108.0, 110.0, 250.0, 360.0, 1.34),
    # Batch 2 Champions (4)
    "scharlachmarquis":      (282.0, 114.0, 122.0,  90.0, 216.0, 348.0, 1.24),
    "wyverndrache":          (305.0, 132.0, 156.0,  88.0, 224.0, 386.0, 1.18),
    "phylakteriumlich":      (339.0,  64.0, 131.0,  40.0, 264.0, 416.0, 1.16),
    "gottesanbeterin":       (284.0, 198.0,  90.0, 170.0, 244.0, 328.0, 1.34),
}


def measure_opaque_bounds_512_from_hidpi(arr_1024: np.ndarray) -> Dict[str, int]:
    a = arr_1024[:, :, 3]
    ys, xs = np.where(a > 20)
    if len(xs) == 0:
        return {"sx": 18, "sy": 18, "sw": 476, "sh": 476}
    sx = int(math.floor(int(xs.min()) / 2.0))
    sy = int(math.floor(int(ys.min()) / 2.0))
    ex = int(math.ceil((int(xs.max()) + 1) / 2.0))
    ey = int(math.ceil((int(ys.max()) + 1) / 2.0))
    return {
        "sx": max(0, sx),
        "sy": max(0, sy),
        "sw": min(512 - max(0, sx), max(1, ex - sx)),
        "sh": min(512 - max(0, sy), max(1, ey - sy)),
    }


def recess_and_darken_stump_cap_hidpi(
    arr_1024: np.ndarray,
    sock_x512: float,
    sock_y512: float,
    sock_w512: float,
    cap_top512: float,
    col_min512: float,
    col_max512: float,
) -> np.ndarray:
    """
    Flattens protruding rounded bright 'sausage caps' within the anatomical attachment column
    `[col_min512..col_max512]` and applies a hand-inked dark rim + smooth Grimdark under-torso
    contact-occlusion shadow down to `sock_y512 + 10`, leaving adjacent tails/wings/shells untouched.
    """
    out = arr_1024.copy()
    H, W = out.shape[:2]
    U = 2.0  # 1024 / 512

    cx = sock_x512 * U
    sy = sock_y512 * U
    cap_y = cap_top512 * U
    x0 = max(0, int(round(col_min512 * U)))
    x1 = min(W, int(round(col_max512 * U)))
    if x1 <= x0 + 8:
        return out

    half_col = max(16.0, 0.5 * (x1 - x0))
    xs = np.arange(x0, x1, dtype=np.float32)
    nx = (xs - cx) / half_col  # -1 .. +1 across stump column

    # Gentle downward shoulder chamfer (+14px at column edges) shaves off rounded dome corners
    y_cut_col = cap_y + 14.0 * np.clip(nx * nx, 0.0, 1.2)

    sub = out[:, x0:x1, :].copy()
    rgb = sub[:, :, :3].astype(np.float32)
    alpha = sub[:, :, 3].astype(np.float32)
    yy = np.arange(H, dtype=np.float32)[:, None]
    y_cut = y_cut_col[None, :]

    # Lateral feather near col_min / col_max so asymmetric neighbors (backpacks/saddles) blend seamlessly
    lat_w = np.clip(1.0 - np.maximum(0.0, (np.abs(nx) - 0.78) / 0.24), 0.0, 1.0)[None, :]

    # 1. Shave protruding cap dome above y_cut inside core column (`|nx| <= 0.90`)
    trim_zone = (yy < y_cut) & (np.abs(nx)[None, :] <= 0.90) & (alpha > 0)
    if np.any(trim_zone):
        # 3px anti-aliased transition right at y_cut
        aa = np.clip((yy - (y_cut - 2.5)) / 2.5, 0.0, 1.0)
        alpha = np.where(trim_zone, alpha * aa, alpha)

    # 2. Crisp dark Grimdark charcoal ink rim (`#131117`) along the newly recessed socket top (0..6px below y_cut)
    ink_band = (yy >= y_cut - 1.5) & (yy <= y_cut + 6.0) & (alpha > 18.0) & (np.abs(nx)[None, :] <= 0.90)
    if np.any(ink_band):
        t_ink = np.clip(1.0 - np.abs(yy - (y_cut + 1.5)) / 5.0, 0.0, 1.0) * lat_w
        ink_rgb = np.array([18.0, 16.0, 22.0], dtype=np.float32)[None, None, :]
        rgb = rgb * (1.0 - 0.86 * t_ink[:, :, None]) + ink_rgb * (0.86 * t_ink[:, :, None])

    # 3. Under-torso Grimdark Ambient Occlusion shadow from `y_cut` down to `sy + 18px`
    ao_bot = sy + 18.0
    if ao_bot > cap_y + 4.0:
        t_vert = np.clip((ao_bot - yy) / max(12.0, ao_bot - cap_y), 0.0, 1.0)
        # Smooth cubic falloff: darkest at top of stump (0.24x brightness), 1.0x below waist seam
        ao_strength = (t_vert * t_vert * (3.0 - 2.0 * t_vert)) * lat_w
        shade_zone = (yy >= y_cut - 2.0) & (yy <= ao_bot) & (alpha > 10.0)
        if np.any(shade_zone):
            # Pull bright white/pink/green skin caps down even more strongly so 0 bright cap ever flashes
            luma = 0.299 * rgb[:, :, 0] + 0.587 * rgb[:, :, 1] + 0.114 * rgb[:, :, 2]
            bright_boost = np.clip((luma - 120.0) / 120.0, 0.0, 1.0)
            eff_ao = np.clip(ao_strength * (0.74 + 0.16 * bright_boost), 0.0, 0.84)
            dark_tint = np.array([22.0, 20.0, 27.0], dtype=np.float32)[None, None, :]
            rgb = np.where(
                shade_zone[:, :, None],
                rgb * (1.0 - eff_ao[:, :, None]) + dark_tint * (eff_ao[:, :, None] * 0.45),
                rgb,
            )

    sub[:, :, :3] = np.round(np.clip(rgb, 0.0, 255.0)).astype(np.uint8)
    sub[:, :, 3] = np.round(np.clip(alpha, 0.0, 255.0)).astype(np.uint8)
    sub[sub[:, :, 3] < 8] = 0
    out[:, x0:x1, :] = sub
    return out


def purge_enclosed_gray_ring_holes_hidpi(arr: np.ndarray) -> np.ndarray:
    """Clears enclosed flat studio-gray islands inside chains, rings, loops, and handles while protecting white fur/porcelain."""
    out = arr.copy()
    rgb = out[:, :, :3].astype(np.float32)
    alpha = out[:, :, 3]
    luma = 0.299 * rgb[:, :, 0] + 0.587 * rgb[:, :, 1] + 0.114 * rgb[:, :, 2]
    chroma = np.max(rgb, axis=2) - np.min(rgb, axis=2)

    gx = cv2.Sobel(luma, cv2.CV_32F, 1, 0, ksize=3)
    gy = cv2.Sobel(luma, cv2.CV_32F, 0, 1, ksize=3)
    grad = np.sqrt(gx * gx + gy * gy) / 4.0

    k3 = cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (3, 3))
    k5 = cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (5, 5))
    k9 = cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (9, 9))

    studio_gray = (
        (alpha > 15)
        & (luma >= 204.0)
        & (luma <= 231.0)
        & (chroma <= 16.0)
        & (rgb[:, :, 1] >= rgb[:, :, 0] - 2.5)
    )
    nl, lab, st, _ = cv2.connectedComponentsWithStats(studio_gray.astype(np.uint8), connectivity=8)

    total_cleared = np.zeros(alpha.shape, dtype=bool)
    for cid in range(1, nl):
        area = int(st[cid, cv2.CC_STAT_AREA])
        if area < 28 or area > 36000:
            continue
        comp = lab == cid
        comp_lumas = luma[comp]
        luma_span = float(np.percentile(comp_lumas, 92) - np.percentile(comp_lumas, 8))
        if luma_span >= 7.5:
            continue

        imm2 = (cv2.dilate(comp.astype(np.uint8), k5) > 0) & (~comp) & (alpha > 170)
        smooth_white_or_shade = imm2 & (grad < 11.5) & (chroma <= 26.0) & (
            (luma > 231.0) | ((luma >= 142.0) & (luma < 203.5))
        )
        if int(np.count_nonzero(smooth_white_or_shade)) >= 5:
            continue

        ring9_3 = (cv2.dilate(comp.astype(np.uint8), k9) > 0) & (~(cv2.dilate(comp.astype(np.uint8), k3) > 0))
        op_9_3 = ring9_3 & (alpha > 170)
        op9_n = max(1, int(np.count_nonzero(op_9_3)))
        enclosing_wall_frac = float(
            np.count_nonzero(op_9_3 & ((luma < 158.0) | (chroma >= 19.5)))
        ) / op9_n
        bright_white_neighbor = float(np.count_nonzero(op_9_3 & (luma > 233.0) & (chroma < 20.0))) / op9_n

        if enclosing_wall_frac >= 0.70 and bright_white_neighbor < 0.08:
            clear_mask = comp | (
                (cv2.dilate(comp.astype(np.uint8), k3) > 0)
                & (luma >= 188.0)
                & (luma <= 232.0)
                & (chroma <= 19.5)
            )
            total_cleared |= clear_mask

    if np.any(total_cleared):
        out[:, :, 3][total_cleared] = 0
        out[out[:, :, 3] == 0] = 0
    return out


def apply_grimdark_ink_defringe_hidpi(arr_1024: np.ndarray) -> np.ndarray:
    """
    Universal offline outer-boundary alpha-defringing + darkened Grimdark black-ink contour pass:
    1. Strictly protects all interior opaque surfaces (100% preserving translucent ribbons, white fur & porcelain).
    2. Strips pale neutral studio-gray semi-transparent outer fringes (`0` gray halo on `#000000`).
    3. Color-decontaminates semi-transparent outer AA pixels against `#CAD2DB` studio gray.
    4. Pulls inked silhouette borders (`dist <= 2.8px` from transparency, excluding un-inked bright magic/vapor FX)
       into a crisp, dark Grimdark charcoal-ink contour (`#121017`).
    """
    out = arr_1024.copy()
    rgb = out[:, :, :3].astype(np.float32)
    alpha = out[:, :, 3].astype(np.float32)
    fg = alpha > 0

    if not np.any(fg):
        return out

    k7 = cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (7, 7))
    k9 = cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (9, 9))

    # 1. Strip pale gray outer fuzz (`dist <= 2.5px`, neutral studio-gray tint)
    dist = cv2.distanceTransform(fg.astype(np.uint8), cv2.DIST_L2, 3)
    luma = 0.299 * rgb[:, :, 0] + 0.587 * rgb[:, :, 1] + 0.114 * rgb[:, :, 2]
    chroma = np.max(rgb, axis=2) - np.min(rgb, axis=2)

    pale_gray_fringe = (
        fg
        & (dist <= 2.5)
        & (luma >= 152.0)
        & (chroma <= 24.0)
        & (alpha < 238.0)
    )
    if np.any(pale_gray_fringe):
        tight_a = np.where(
            dist[pale_gray_fringe] <= 1.45,
            np.clip((alpha[pale_gray_fringe] - 185.0) * 1.8, 0.0, 255.0),
            np.clip((alpha[pale_gray_fringe] - 110.0) * 1.45, 0.0, 255.0),
        )
        alpha[pale_gray_fringe] = tight_a

    alpha[alpha < 14.0] = 0.0
    fg = alpha > 0
    if not np.any(fg):
        out[:] = 0
        return out

    dist = cv2.distanceTransform(fg.astype(np.uint8), cv2.DIST_L2, 3)
    core_solid = (alpha >= 245.0) & (dist >= 2.2)

    luma_core = np.where(core_solid, luma, 255.0).astype(np.float32)
    min_luma7 = cv2.erode(luma_core, k7)
    rgb_core = np.where(core_solid[:, :, None], rgb, 255.0).astype(np.float32)
    min_rgb7 = cv2.erode(rgb_core, k7)
    max_chroma9 = cv2.dilate(np.where(fg, chroma, 0.0).astype(np.float32), k9)

    is_glow_or_vapor = (
        ((min_luma7 > 132.0) & (max_chroma9 > 52.0))
        | ((alpha < 185.0) & (dist > 2.6))
    )

    bg_studio = np.array([202.0, 210.0, 219.0], dtype=np.float32)[None, None, :]
    semi_edge = fg & (alpha < 252.0) & (dist <= 4.2)
    if np.any(semi_edge):
        a01 = np.clip(alpha[semi_edge] / 255.0, 0.20, 1.0)[:, None]
        unmixed = (rgb[semi_edge] - (1.0 - a01) * bg_studio[0, 0][None, :]) / a01
        min_c = np.min(np.clip(unmixed, 0.0, 255.0), axis=1, keepdims=True)
        haze_pull = np.clip((0.88 - a01) * 0.78, 0.0, 0.72)
        unmixed = unmixed - min_c * haze_pull
        rgb[semi_edge] = np.clip(unmixed, 0.0, 255.0)

    ink_rim = fg & (~is_glow_or_vapor) & (dist <= 2.8)
    if np.any(ink_rim):
        clamped_to_inner = np.minimum(rgb[ink_rim], min_rgb7[ink_rim] + 10.0)
        d_rim = dist[ink_rim][:, None]
        ink_pull = np.clip((2.8 - d_rim) / 1.9, 0.0, 1.0) * 0.62
        ink_target = np.array([16.0, 15.0, 21.0], dtype=np.float32)[None, :]
        rgb[ink_rim] = np.clip(
            clamped_to_inner * (1.0 - ink_pull) + ink_target * ink_pull,
            0.0,
            255.0,
        )
        boost_a = np.where(
            (dist[ink_rim] <= 1.8) & (alpha[ink_rim] >= 85.0),
            np.minimum(255.0, alpha[ink_rim] * 1.18),
            alpha[ink_rim],
        )
        alpha[ink_rim] = boost_a

    out[:, :, :3] = np.round(np.clip(rgb, 0.0, 255.0)).astype(np.uint8)
    out[:, :, 3] = np.round(np.clip(alpha, 0.0, 255.0)).astype(np.uint8)
    out[out[:, :, 3] == 0] = 0
    return out


def compute_clamped_head_scale_v71(hc: Dict[str, Any], tc: Dict[str, Any], base_ts: float) -> float:
    base_spine_h = max(
        88.0,
        float(tc.get("anatomicalSpineH512", tc["waistPlug"]["seatY"] - tc["neckCollarSocket"]["y"])) * base_ts,
    )
    base_core_sh_w = max(84.0, float(tc.get("coreShoulderWidth512", 240.0)) * base_ts)
    skull_h = max(85.0, float(hc.get("skullCoreH512", 160.0)))
    skull_w = max(80.0, float(hc.get("skullCoreW512", 150.0)))

    min_hs = (0.38 * base_spine_h) / skull_h
    max_hs_h = (0.445 * base_spine_h) / skull_h
    max_hs_w = (0.61 * base_core_sh_w) / skull_w
    max_hs = max(min_hs, min(max_hs_h, max_hs_w))
    return float(np.clip(float(hc["stageScale"]), min_hs, max_hs))


def compute_hip_coupled_upper_scale_v71(tc: Dict[str, Any], lc: Dict[str, Any], base_ts: float) -> float:
    base_torso_waist_w = max(52.0, float(tc["waistPlug"]["width"]) * base_ts)
    leg_nat_hip_w = float(lc.get("naturalHipStageWidth", BASE_PELVIS_COLLAR_STAGE_W))
    return float(np.clip((leg_nat_hip_w / base_torso_waist_w) ** 0.65, 0.88, 1.15))


def compose_hidpi_1024_stage_v71_fixed(
    active_map: Dict[str, Any],
    head_arch: str,
    torso_arch: str,
    arms_arch: str,
    legs_arch: str,
    parts_dir: str = PARTS_DIR,
    bg_mode: str = "pure_black",
) -> Image.Image:
    """Exact 1:1 HiDPI mirror of `localFusionRenderer.ts` (`resolvePure1to1StageAssembly`)."""
    STAGE = 1024
    U = 2.0

    h_e = active_map[head_arch]
    t_e = active_map[torso_arch]
    a_e = active_map[arms_arch]
    l_e = active_map[legs_arch]

    def load_webp(e_obj: Dict[str, Any], layer: str, aid: str) -> Image.Image:
        custom_dir = e_obj.get("_customPartsDir", parts_dir)
        p = os.path.join(custom_dir, f"part_{e_obj['raceSlug']}_{layer}_{aid}.webp")
        return Image.open(p).convert("RGBA")

    im_ab = load_webp(a_e, "arm_back", arms_arch)
    im_lb = load_webp(l_e, "lower_body", legs_arch)
    im_to = load_webp(t_e, "torso", torso_arch)
    im_hd = load_webp(h_e, "head", head_arch)
    im_af = load_webp(a_e, "arm_front", arms_arch)

    tc = t_e["torso"]
    lc = l_e["lower_body"]
    hc = h_e["head"]
    afc = a_e["arm_front"]
    abc = a_e["arm_back"]

    base_ts = float(tc["stageScale"])
    upper_scale = compute_hip_coupled_upper_scale_v71(tc, lc, base_ts)
    ts = base_ts * upper_scale

    t_dw = round(512.0 * ts)
    t_dx = round(CANONICAL_COLLAR_STAGE_X - tc["neckCollarSocket"]["x"] * ts)
    t_dy = round(CANONICAL_COLLAR_STAGE_Y - tc["neckCollarSocket"]["y"] * ts)

    hm = tc.get("headMountSocket")
    collar_wx = t_dx + (hm["x"] if hm else tc["neckCollarSocket"]["x"]) * ts
    collar_wy = t_dy + (hm["y"] if hm else tc["neckCollarSocket"]["y"]) * ts
    front_sh_wx = t_dx + tc["frontShoulderSocket"]["x"] * ts
    front_sh_wy = t_dy + tc["frontShoulderSocket"]["y"] * ts
    back_sh_wx = t_dx + tc["backShoulderSocket"]["x"] * ts
    back_sh_wy = t_dy + tc["backShoulderSocket"]["y"] * ts
    waist_wx = t_dx + tc["waistPlug"]["x"] * ts
    waist_wy = t_dy + tc["waistPlug"]["seatY"] * ts
    waist_ww = tc["waistPlug"]["width"] * ts

    afs = float(afc["stageScale"]) * upper_scale
    af_dw = round(512.0 * afs)
    af_dx = round(front_sh_wx - afc["shoulderSocketX"] * afs)
    af_dy = round(front_sh_wy - afc["shoulderSocketY"] * afs)

    abs_s = float(abc["stageScale"]) * upper_scale
    ab_dw = round(512.0 * abs_s)
    ab_dx = round(back_sh_wx - abc["shoulderSocketX"] * abs_s)
    ab_dy = round(back_sh_wy - abc["shoulderSocketY"] * abs_s)

    af_ob = afc["opaqueBounds512"]
    ab_ob = abc["opaqueBounds512"]
    af_s = af_dw / 512.0
    ab_s = ab_dw / 512.0
    arm_left = min(af_dx + af_ob["sx"] * af_s, ab_dx + ab_ob["sx"] * ab_s)
    arm_right = max(
        af_dx + (af_ob["sx"] + af_ob["sw"]) * af_s,
        ab_dx + (ab_ob["sx"] + ab_ob["sw"]) * ab_s,
    )
    upper_arm_span_w = arm_right - arm_left

    is_centaur_quad = lc["locomotion"] in ("quadruped_centaur_34", "quadruped_centaur")
    is_quad_or_wide = is_centaur_quad or lc["locomotion"] in (
        "arachnid_walker_34",
        "arachnid_insect",
        "tracked_crawler_34",
        "tracked_mech",
    )
    sock_w = max(54.0, float(lc.get("waistSocketWidth", lc["cupOuterWidth"])))
    target_ww = (
        0.62 * waist_ww + 0.38 * BASE_PELVIS_COLLAR_STAGE_W
        if is_quad_or_wide
        else 0.45 * waist_ww + 0.55 * BASE_PELVIS_COLLAR_STAGE_W
    )
    if is_quad_or_wide and upper_arm_span_w > 235.0:
        arm_boost = float(np.clip((upper_arm_span_w / 235.0) ** 0.42, 1.0, 1.15))
        target_ww *= arm_boost

    l_scale = (target_ww / sock_w) * float(lc["massMultiplier"])
    if is_centaur_quad and float(lc.get("legHeightBelowHip", 0)) > 80.0:
        min_qh = max(244.0, 2.12 * target_ww)
        max_qh = 372.0
        leg_h = float(lc["legHeightBelowHip"])
        l_scale = max(l_scale, min(min_qh / leg_h, l_scale * 1.34))
        l_scale = min(l_scale, max_qh / leg_h)

    sock_x = float(lc.get("waistSocketX", lc["hipSocketX"]))
    sock_y = float(lc.get("waistSocketY", lc["hipSocketY"]))
    l_dw = round(512.0 * l_scale)
    l_dx = round(waist_wx - sock_x * l_scale)
    l_dy = round((waist_wy + 3.5) - sock_y * l_scale)

    base_hs = compute_clamped_head_scale_v71(hc, tc, base_ts)
    hs = base_hs * upper_scale
    h_dw = round(512.0 * hs)
    h_dx = round(collar_wx - hc["neckPlugX"] * hs)
    h_dy = round(collar_wy - hc["neckPlugY"] * hs)

    layers = [
        ("lower_body", im_lb, l_dx, l_dy, l_dw, lc["opaqueBounds512"]),
        ("arm_back", im_ab, ab_dx, ab_dy, ab_dw, ab_ob),
        ("torso", im_to, t_dx, t_dy, t_dw, tc["opaqueBounds512"]),
        ("head", im_hd, h_dx, h_dy, h_dw, hc["opaqueBounds512"]),
        ("arm_front", im_af, af_dx, af_dy, af_dw, af_ob),
    ]

    min_l, min_t, max_r, max_b = 1e9, 1e9, -1e9, -1e9
    for _, _, dx, dy, dw, ob in layers:
        s = dw / 512.0
        min_l = min(min_l, dx + ob["sx"] * s)
        min_t = min(min_t, dy + ob["sy"] * s)
        max_r = max(max_r, dx + (ob["sx"] + ob["sw"]) * s)
        max_b = max(max_b, dy + (ob["sy"] + ob["sh"]) * s)

    safe_l, safe_r, safe_t = 16.0, 496.0, 18.0
    safe_b = 456.0 if lc.get("isHovering") else 488.0
    uw = max(80.0, max_r - min_l)
    uh = max(80.0, max_b - min_t)
    fit_s = min(1.0, (safe_r - safe_l) / uw, (safe_b - safe_t) / uh)

    sil_mid_x = 0.5 * (min_l + max_r)
    off_x = 256.0 - sil_mid_x * fit_s
    if min_l * fit_s + off_x < safe_l:
        off_x = safe_l - min_l * fit_s
    elif max_r * fit_s + off_x > safe_r:
        off_x = safe_r - max_r * fit_s

    off_y = safe_b - max_b * fit_s
    if min_t * fit_s + off_y < safe_t:
        off_y = safe_t - min_t * fit_s

    if bg_mode == "spotlight":
        yy, xx = np.mgrid[0:STAGE, 0:STAGE].astype(np.float32)
        rr = np.sqrt(((xx - STAGE * 0.50) / (STAGE * 0.56)) ** 2 + ((yy - STAGE * 0.48) / (STAGE * 0.54)) ** 2)
        t_rad = np.clip(rr, 0.0, 1.0)[:, :, None]
        c_mid = np.array([30.0, 35.0, 45.0], dtype=np.float32)
        c_edge = np.array([7.0, 8.0, 11.0], dtype=np.float32)
        bg_rgb = np.round(c_mid * (1.0 - t_rad) + c_edge * t_rad).astype(np.uint8)
        bg_rgba = np.dstack([bg_rgb, np.full((STAGE, STAGE), 255, dtype=np.uint8)])
        stage = Image.fromarray(bg_rgba, mode="RGBA")
    else:
        stage = Image.new("RGBA", (STAGE, STAGE), (0, 0, 0, 255))

    for lid, im, dx, dy, dw, _ in layers:
        fdx = int(round((dx * fit_s + off_x) * U))
        fdy = int(round((dy * fit_s + off_y) * U))
        fdw = max(8, int(round(dw * fit_s * U)))
        part_im = im.resize((fdw, fdw), Image.LANCZOS)

        if lid == "arm_back":
            arr_p = np.array(part_im)
            arr_p[:, :, :3] = np.round(arr_p[:, :, :3].astype(np.float32) * 0.88).astype(np.uint8)
            part_im = Image.fromarray(arr_p, mode="RGBA")

        p_alpha = np.array(part_im)[:, :, 3]
        sh_im = Image.fromarray(p_alpha, mode="L").filter(ImageFilter.GaussianBlur(radius=5))
        sh_rgba = np.zeros((fdw, fdw, 4), dtype=np.uint8)
        sh_rgba[:, :, 3] = np.round(np.array(sh_im).astype(np.float32) * 0.50).astype(np.uint8)
        stage.alpha_composite(Image.fromarray(sh_rgba, mode="RGBA"), dest=(fdx, fdy + 5))
        stage.alpha_composite(part_im, dest=(fdx, fdy))

    return stage


def _load_font(size: int):
    from PIL import ImageFont
    for fp in (
        "/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf",
        "/usr/share/fonts/truetype/liberation/LiberationSans-Bold.ttf",
    ):
        if os.path.exists(fp):
            return ImageFont.truetype(fp, size)
    return ImageFont.load_default()


def render_lower_body_diag_sheet(active_map: Dict[str, Any], out_path: str) -> None:
    cols, rows = 6, 6
    cell = 340
    sheet = Image.new("RGB", (cols * cell, rows * cell), (0, 0, 0))
    draw = ImageDraw.Draw(sheet)
    font = _load_font(12)

    for idx, (aid, entry) in enumerate(active_map.items()):
        r, c = divmod(idx, cols)
        ox, oy = c * cell, r * cell
        p = os.path.join(PARTS_DIR, f"part_{entry['raceSlug']}_lower_body_{aid}.webp")
        im = Image.open(p).convert("RGBA").resize((300, 300), Image.LANCZOS)
        tile = Image.new("RGBA", (300, 300), (0, 0, 0, 255))
        tile.alpha_composite(im)
        sheet.paste(tile.convert("RGB"), (ox + 20, oy + 28))

        lb = entry["lower_body"]
        sx = ox + 20 + lb["waistSocketX"] * (300.0 / 512.0)
        sy = oy + 28 + lb["waistSocketY"] * (300.0 / 512.0)
        hw = 0.5 * lb["waistSocketWidth"] * (300.0 / 512.0)
        draw.line([(sx - hw, sy), (sx + hw, sy)], fill=(0, 255, 140), width=2)
        draw.ellipse([sx - 4, sy - 4, sx + 4, sy + 4], fill=(255, 220, 40))
        draw.text(
            (ox + 8, oy + 6),
            f"{idx+1}.{aid[:15]} ({lb['waistSocketX']:.0f},{lb['waistSocketY']:.0f}) w={lb['waistSocketWidth']:.0f}",
            fill=(230, 222, 200),
            font=font,
        )

    os.makedirs(os.path.dirname(out_path), exist_ok=True)
    sheet.save(out_path, format="PNG", optimize=True)
    print(f"Saved fixed socket diagnostic sheet: {out_path}")


def render_stresstest_board_pureblack(active_map: Dict[str, Any], out_path: str) -> None:
    panels = [
        ("1. HÄRTETEST: Cortex + Barnaby + Silberrücken + MEISTERIN AKIKO (Fuchs)", "elektrohirnexperiment", "tiefseeanglerfisch", "gorilla", "fuchs"),
        ("2. HÄRTETEST: Cortex + Barnaby + Silberrücken + ASTRAEA (Sphinx)", "elektrohirnexperiment", "tiefseeanglerfisch", "gorilla", "alabastereinhorn"),
        ("3. HÄRTETEST: Cortex + Barnaby + Silberrücken + STERNENHIRSCH (Zentaur)", "elektrohirnexperiment", "tiefseeanglerfisch", "gorilla", "lichthirsch"),
        ("4. HÄRTETEST: Cortex + Barnaby + Silberrücken + MAHARADSCHA (Elefant)", "elektrohirnexperiment", "tiefseeanglerfisch", "gorilla", "elefant"),
        ("5. HÄRTETEST: Cortex + Barnaby + Silberrücken + BUFONIDAS (Kröte)", "elektrohirnexperiment", "tiefseeanglerfisch", "gorilla", "aetzgiftmutant"),
        ("6. BONUS-TEST: Cortex + Barnaby + Silberrücken + ZAFIRA (Zebra-Zentaur)", "elektrohirnexperiment", "tiefseeanglerfisch", "gorilla", "zebra"),
        ("7. BONUS-TEST: Cortex + Barnaby + Silberrücken + OPHANIEL (Seraph-Ring)", "elektrohirnexperiment", "tiefseeanglerfisch", "gorilla", "ophanimseraph"),
        ("8. BONUS-TEST: Cortex + Barnaby + Silberrücken + NAJA-KALI (Kobra-Naga)", "elektrohirnexperiment", "tiefseeanglerfisch", "gorilla", "schlange"),
    ]
    cols = 4
    cell = 660
    rows = math.ceil(len(panels) / cols)
    board = Image.new("RGB", (cols * cell, rows * (cell + 48) + 70), (0, 0, 0))
    draw = ImageDraw.Draw(board)
    title_font = _load_font(20)
    lbl_font = _load_font(13)
    draw.text(
        (24, 20),
        "ASHFALL RIG-V7.1+ CROSS-RIG HÄRTETEST AUF REINSCHWARZ (#000000) — ECHTE STUMPF-SOCKETS, ZENTAUREN-SKALIERUNG & GRIMDARK-DEFRINGE",
        fill=(242, 209, 132),
        font=title_font,
    )

    for idx, (lbl, ha, ta, aa, la) in enumerate(panels):
        r, c = divmod(idx, cols)
        ox = c * cell + 14
        oy = r * (cell + 48) + 64
        st = compose_hidpi_1024_stage_v71_fixed(
            active_map, ha, ta, aa, la, parts_dir=PARTS_DIR, bg_mode="pure_black"
        ).resize((cell - 28, cell - 28), Image.LANCZOS)
        board.paste(st.convert("RGB"), (ox, oy + 26))
        draw.rectangle([ox, oy + 26, ox + cell - 28, oy + 26 + cell - 28], outline=(176, 138, 72), width=2)
        draw.text((ox + 4, oy + 4), lbl, fill=(234, 224, 202), font=lbl_font)

    board.save(out_path, format="PNG", optimize=True)
    print(f"Saved pure-black Cross-Rig Stress-Test board: {out_path}")


def _process_one_archetype_worker(args: Tuple[str, str, Tuple[float, float, float, float, float, float, float]]) -> Tuple[str, Dict[str, Dict[str, int]]]:
    aid, rslug, sock_tuple = args
    wx, wy, ww, cap_top, cmin, cmax, _ = sock_tuple
    layers_5 = ("head", "torso", "arm_front", "arm_back", "lower_body")
    bounds_out: Dict[str, Dict[str, int]] = {}
    for lid in layers_5:
        webp_path = os.path.join(PARTS_DIR, f"part_{rslug}_{lid}_{aid}.webp")
        thumb_path = os.path.join(PARTS_DIR, f"part_{rslug}_{lid}_{aid}_thumb.webp")
        arr = np.array(Image.open(webp_path).convert("RGBA"))
        if lid == "lower_body":
            arr = recess_and_darken_stump_cap_hidpi(arr, wx, wy, ww, cap_top, cmin, cmax)
        arr = apply_grimdark_ink_defringe_hidpi(arr)
        im_out = Image.fromarray(arr, mode="RGBA")
        im_out.save(webp_path, format="WEBP", quality=94, method=4)
        im_thumb = im_out.resize((THUMB_SIZE, THUMB_SIZE), Image.LANCZOS)
        im_thumb.save(thumb_path, format="WEBP", quality=86, method=4)
        bounds_out[lid] = measure_opaque_bounds_512_from_hidpi(arr)
    return aid, bounds_out


def main() -> None:
    from concurrent.futures import ProcessPoolExecutor

    print("Restoring clean baseline WebPs from HEAD for idempotent offline processing...")
    subprocess.run(["git", "checkout", "HEAD", "--", "public/assets/parts/"], cwd=REPO_ROOT, check=True)

    with open(SOCKETS_JSON_PATH, "r", encoding="utf-8") as f:
        cfg = json.load(f)

    active_map: Dict[str, Any] = cfg["active5LayerArchetypes"]
    assert len(active_map) == 36, f"Expected 36 archetypes, got {len(active_map)}"

    tasks = [
        (aid, entry["raceSlug"], WAIST_SOCKET_34_CATALOG[aid])
        for aid, entry in active_map.items()
    ]

    with ProcessPoolExecutor(max_workers=8) as pool:
        results = dict(pool.map(_process_one_archetype_worker, tasks))

    for aid, entry in active_map.items():
        wx, wy, ww, cap_top, _, _, mass_m = WAIST_SOCKET_34_CATALOG[aid]
        bmap = results[aid]
        for lid, ob512 in bmap.items():
            entry[lid]["opaqueBounds512"] = ob512

        lb = entry["lower_body"]
        ob_lb = lb["opaqueBounds512"]
        ly1 = float(ob_lb["sy"] + ob_lb["sh"])
        leg_h_below = round(max(95.0, ly1 - wy), 1)
        is_quad = lb["locomotion"] in (
            "quadruped_centaur_34",
            "quadruped_centaur",
            "arachnid_walker_34",
            "arachnid_insect",
        )
        nat_hip_w = round(
            float(np.clip(ww * (0.86 if is_quad else 0.54), 78.0, 99.0)),
            1,
        )

        lb["waistSocketX"] = round(wx, 1)
        lb["waistSocketY"] = round(wy, 1)
        lb["waistSocketWidth"] = round(ww, 1)
        lb["hipSocketX"] = round(wx, 1)
        lb["hipSocketY"] = round(wy, 1)
        lb["cupOuterWidth"] = round(ww, 1)
        lb["rimTopY"] = round(cap_top, 1)
        lb["bowlBottomY"] = round(wy + 6.0, 1)
        lb["legHeightBelowHip"] = leg_h_below
        lb["naturalHipStageWidth"] = nat_hip_w
        lb["massMultiplier"] = round(mass_m, 2)

    cfg["version"] = "7.1.2"
    with open(SOCKETS_JSON_PATH, "w", encoding="utf-8") as f:
        json.dump(cfg, f, indent=2, ensure_ascii=False)
        f.write("\n")

    print("Processed 180 HiDPI WebPs + 180 thumbnails across 8 workers and updated rigSockets34Config.json!")

    diag_out = os.path.join(ART_DIR, "scratch/all36_lower_bodies_FIXED_sockets_diag.png")
    render_lower_body_diag_sheet(active_map, diag_out)

    stress_out = os.path.join(ART_DIR, "rig_v71_cross_rig_stresstest_pureblack.png")
    render_stresstest_board_pureblack(active_map, stress_out)


if __name__ == "__main__":
    main()
