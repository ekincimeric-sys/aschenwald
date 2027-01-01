import glob
import json
import math
import os
from typing import Any, Dict, List, Optional, Tuple

import cv2
import numpy as np
from PIL import Image, ImageDraw, ImageFilter
from rembg import new_session, remove

REPO_ROOT = "/home/antigravity/ekincimeric-sys/aschenwald"
PARTS_DIR = os.path.join(REPO_ROOT, "public/assets/parts")
SOCKETS_PATH = os.path.join(REPO_ROOT, "src/fusion/rigSockets34Config.json")
ART_DIR = "/home/antigravity/.gemini/jetski/brain/v1/default/jetski_remote_agents_3p_devbox/fe93d8df-8cf0-4c58-93fc-6117598b184a"

CANONICAL_COLLAR_STAGE_X = 256.0
CANONICAL_COLLAR_STAGE_Y = 174.0
CANONICAL_TORSO_STAGE_H = 114.0
CANONICAL_TORSO_STAGE_W = 110.0
BASE_PELVIS_COLLAR_STAGE_W = 84.0

# Native HiDPI sprite resolution (exact 2.0x of the 512-unit normalized rig stage -> ~1050-1180px assembled hero height!)
HIDPI_SPRITE_SIZE = 1024
HIDPI_MAX_CONTENT = 952
THUMB_SPRITE_SIZE = 160

# Rig-v7.1 Heroic 1:7.5-1:8 Head-to-Body Scale Calibration (-27% to -36% vs Rig-v7!):
# Every humanoid/beast skull/face core sits at ~39-44% of pure torso spine height and <= 58-62% of shoulder width,
# while manes, crowns, horns, halos, and hats overhang naturally beyond the skull core.
# Tuple: (base_stage_scale, neck_py_bottom_fraction_from_hy1, skull_core_h_fraction_of_hh, skull_core_w_fraction_of_hw)
HEAD_CORE_SCALE_OVERRIDES: Dict[str, Tuple[float, float, float, float]] = {
    "loewe": (0.346, 0.25, 0.40, 0.48),               # König Kavir (thick mane surrounds inner lion face)
    "elefant": (0.334, 0.24, 0.30, 0.34),             # Maharadscha Ganeshvara (wide fanned ears + trunk + crown)
    "nashorn": (0.304, 0.22, 0.38, 0.40),             # Kriegshäuptling Rokhar (long front rhino horn overhang)
    "fuchs": (0.294, 0.19, 0.47, 0.48),               # Meisterin Akiko (tall fox ears + shrine hairpins)
    "schlange": (0.298, 0.18, 0.34, 0.42),            # Schamanin Naja-Kali (wide cobra hood tapering to neck torque)
    "gorilla": (0.302, 0.23, 0.36, 0.46),             # Silberrücken Korgath (tall red feather war-bonnet)
    "zebra": (0.288, 0.21, 0.36, 0.40),               # Sternenläuferin Zafira (tall braided roached mane + muzzle)
    "giraffe": (0.288, 0.18, 0.39, 0.44),             # Himmelswächterin Kibo v7.1 (wide ears + astrolabe ossicones)
    "alabastereinhorn": (0.306, 0.20, 0.35, 0.42),    # Astraea (wide golden sunburst halo + veil)
    "tiefseeanglerfisch": (0.304, 0.20, 0.42, 0.44),  # Käpt'n Barnaby (wide tricorn pirate hat + angler lure)
    "scharlachmarquis": (0.294, 0.23, 0.42, 0.46),    # Marquis Malakor (wide curved ram horns + Venetian ruff)
    "phylakteriumlich": (0.316, 0.23, 0.31, 0.64),    # Erz-Prälat Vesperon (tall Gothic mitre + narrow silver face)
    "wyverndrache": (0.298, 0.21, 0.39, 0.50),        # Großfürst Igniszar (tall dragon crown-horns + chin braid)
    "gottesanbeterin": (0.302, 0.20, 0.38, 0.45),     # Kaiserin Vespira (wide antennae + dangling jade pins)
    "seuchentanktraeger": (0.272, 0.16, 0.43, 0.50),  # Dr. Moros v7.1 (tight collar, bald cranium + gas-mask snout)
    "aetzgiftmutant": (0.284, 0.20, 0.54, 0.46),      # Bufonidas (broad amphibian head + right pipe overhang)
    "knochenklingensubjekt": (0.262, 0.18, 0.47, 0.56),  # Madame Vivisectra (geisha hair bun + bone pins)
    "elektrohirnexperiment": (0.256, 0.17, 0.48, 0.62),  # Professor Cortex (tall glass diving-bell dome)
    "saeurebluthybride": (0.266, 0.19, 0.47, 0.58),   # Schwester Seraphina (nun wimple hood + gold mask)
    "fleischamalgam": (0.266, 0.18, 0.54, 0.66),      # Subjekt 09 Goliath-Naht (bare stitched Frankenstein skull)
    "vielaugenhomunkulus": (0.248, 0.16, 0.52, 0.58), # Okulus-Sieben (spherical 7-eyed brass diving helmet)
    "stimmberserker": (0.292, 0.18, 0.45, 0.48),      # Zerberus-Galle v7.1 (compact muzzled werewolf head)
    # --- Aquatisch 2..8 ---
    "muraene": (0.305, 0.19, 0.40, 0.38),             # Kaiserin Nereia (flowing white hair + koi-fin ears + seahorse tiara)
    "qualle": (0.292, 0.17, 0.44, 0.38),              # Orakel Aurelia (wide bioluminescent jellyfish dome + sapphire visor)
    "axolotl": (0.286, 0.18, 0.48, 0.40),             # Ritter Lotl (wide feathery red external gills around axolotl face)
    "panzerschildkroete": (0.278, 0.30, 0.42, 0.56),  # Urahn Morla-Kai (coral crown + braided beard draping below neck ring)
    "koenigskrabbe": (0.296, 0.18, 0.42, 0.42),       # Kastellan Krustallos (wide spiny crab carapace helm + turret shell)
    "riesenkrake": (0.298, 0.28, 0.38, 0.46),         # Abgrundlord Charybdor (tall octopus crown + beard tentacles below collar)
    "weisserhai": (0.288, 0.18, 0.45, 0.46),          # Großadmiral Carcharos (bicorne admiral hat + scarred shark jaws)
    # --- Himmlisch 2..8 ---
    "ophanimseraph": (0.284, 0.08, 0.54, 0.48),       # Thronwächter Ophaniel (full intact rings + compact stem)
    "glockenwaechter": (0.268, 0.18, 0.50, 0.58),     # Kantor Campaniel (engraved Sanctuary cathedral-bell helm)
    "lichthirsch": (0.352, 0.17, 0.32, 0.34),         # Sternenhirsch Aurelion (wide branching golden antlers over white stag face)
    "porzellaneule": (0.266, 0.18, 0.52, 0.56),       # Archivarin Noctua (monocle porcelain barn-owl facial disc)
    "marmorkoloss": (0.262, 0.18, 0.54, 0.64),        # Richter Praetor-Lux (blindfolded Carrara marble statue head)
    "sonnenphoenix": (0.296, 0.17, 0.38, 0.44),       # Seraph Solaria (winged golden phoenix helm + left plume)
    "erzengelmonarch": (0.298, 0.17, 0.40, 0.42),     # Inquisitor Eklipsion (wide golden solar-eclipse halo around obsidian mask)
}

# Explicit torso collar Y overrides (512-space) for torsos with tall central back-crests (e.g. Campaniel's cathedral organ pipes)
TORSO_COLLAR_Y_OVERRIDES: Dict[str, float] = {
    "glockenwaechter": 124.0,
}

# Active Roster: 8 Natürlich + 8 Biohack + 8 Aquatisch + 8 Himmlisch + 4 Vanguards = 36 Heroes (144 Pullable Parts)
HERO_MANIFEST_V7: List[Dict[str, Any]] = [
    # --- FRAKTION 1/10 KOMPLETT: NATÜRLICH (8/8 HERO-FIRST HELDEN) ---
    {
        "heroName": "König Kavir",
        "raceSlug": "natuerlich",
        "archetypeId": "loewe",
        "locomotion": "quadruped_centaur_34",
        "massMultiplier": 1.38,
        "sheet": os.path.join(ART_DIR, "hero34_natuerlich_kavir_1798796794524.jpg"),
    },
    {
        "heroName": "Maharadscha Ganeshvara",
        "raceSlug": "natuerlich",
        "archetypeId": "elefant",
        "locomotion": "quadruped_centaur_34",
        "massMultiplier": 1.38,
        "sheet": os.path.join(ART_DIR, "hero34_natuerlich_elefant_1798814067390.jpg"),
    },
    {
        "heroName": "Kriegshäuptling Rokhar",
        "raceSlug": "natuerlich",
        "archetypeId": "nashorn",
        "locomotion": "biped_34",
        "massMultiplier": 1.18,
        "sheet": os.path.join(ART_DIR, "hero34_natuerlich_nashorn_1798814576519.jpg"),
    },
    {
        "heroName": "Meisterin Akiko",
        "raceSlug": "natuerlich",
        "archetypeId": "fuchs",
        "locomotion": "biped_34",
        "massMultiplier": 1.22,
        "sheet": os.path.join(ART_DIR, "hero34_natuerlich_fuchs_1798814061718.jpg"),
    },
    {
        "heroName": "Schamanin Naja-Kali",
        "raceSlug": "natuerlich",
        "archetypeId": "schlange",
        "locomotion": "serpentine_naga_34",
        "massMultiplier": 1.26,
        "sheet": os.path.join(ART_DIR, "hero34_natuerlich_schlange_1798813992619.jpg"),
    },
    {
        "heroName": "Silberrücken Korgath",
        "raceSlug": "natuerlich",
        "archetypeId": "gorilla",
        "locomotion": "biped_34",
        "massMultiplier": 1.18,
        "sheet": os.path.join(ART_DIR, "hero34_natuerlich_gorilla_1798814595973.jpg"),
    },
    {
        "heroName": "Sternenläuferin Zafira",
        "raceSlug": "natuerlich",
        "archetypeId": "zebra",
        "locomotion": "quadruped_centaur_34",
        "massMultiplier": 1.36,
        "sheet": os.path.join(ART_DIR, "hero34_natuerlich_zebra_1798814123695.jpg"),
    },
    {
        "heroName": "Himmelswächterin Kibo",
        "raceSlug": "natuerlich",
        "archetypeId": "giraffe",
        "locomotion": "biped_34",
        "massMultiplier": 1.18,
        "sheet": os.path.join(ART_DIR, "hero34_natuerlich_giraffe_v72_1798818459100.jpg"),
    },
    # --- FRAKTION 2/10 KOMPLETT: BIOHACK (8/8 HERO-FIRST HELDEN) ---
    {
        "heroName": "Dr. Moros",
        "raceSlug": "biohacked",
        "archetypeId": "seuchentanktraeger",
        "locomotion": "biped_34",
        "massMultiplier": 1.15,
        "sheet": os.path.join(ART_DIR, "hero34_biohack_moros_v71_1798817768632.jpg"),
    },
    {
        "heroName": "Bufonidas",
        "raceSlug": "biohacked",
        "archetypeId": "aetzgiftmutant",
        "locomotion": "quadruped_centaur_34",
        "massMultiplier": 1.26,
        "sheet": os.path.join(ART_DIR, "hero34_biohack_bufonidas_1798808327174.jpg"),
    },
    {
        "heroName": "Madame Vivisectra",
        "raceSlug": "biohacked",
        "archetypeId": "knochenklingensubjekt",
        "locomotion": "arachnid_walker_34",
        "massMultiplier": 1.32,
        "sheet": os.path.join(ART_DIR, "hero34_biohack_vivisectra_1798808595092.jpg"),
    },
    {
        "heroName": "Professor Cortex",
        "raceSlug": "biohacked",
        "archetypeId": "elektrohirnexperiment",
        "locomotion": "hover_rings_smoke_34",
        "massMultiplier": 1.18,
        "sheet": os.path.join(ART_DIR, "hero34_biohack_cortex_1798808182732.jpg"),
    },
    {
        "heroName": "Schwester Seraphina",
        "raceSlug": "biohacked",
        "archetypeId": "saeurebluthybride",
        "locomotion": "serpentine_naga_34",
        "massMultiplier": 1.24,
        "sheet": os.path.join(ART_DIR, "hero34_biohack_seraphina_1798808187981.jpg"),
    },
    {
        "heroName": "Subjekt Nr. 09 Goliath-Naht",
        "raceSlug": "biohacked",
        "archetypeId": "fleischamalgam",
        "locomotion": "biped_34",
        "massMultiplier": 1.14,
        "sheet": os.path.join(ART_DIR, "hero34_biohack_goliath_1798809014254.jpg"),
    },
    {
        "heroName": "Okulus-Sieben",
        "raceSlug": "biohacked",
        "archetypeId": "vielaugenhomunkulus",
        "locomotion": "tentacle_mantle_34",
        "massMultiplier": 1.32,
        "sheet": os.path.join(ART_DIR, "hero34_biohack_okulus_1798809087274.jpg"),
    },
    {
        "heroName": "Zerberus-Galle",
        "raceSlug": "biohacked",
        "archetypeId": "stimmberserker",
        "locomotion": "biped_34",
        "massMultiplier": 1.18,
        "sheet": os.path.join(ART_DIR, "hero34_biohack_zerberus_v72_1798817851147.jpg"),
    },
    # --- FRAKTION 3/10 KOMPLETT: AQUATISCH (8/8 HERO-FIRST HELDEN) ---
    {
        "heroName": "Käpt'n Barnaby",
        "raceSlug": "aquatisch",
        "archetypeId": "tiefseeanglerfisch",
        "locomotion": "quadruped_centaur_34",
        "massMultiplier": 1.42,
        "sheet": os.path.join(ART_DIR, "hero34_aquatisch_barnaby_v7_1798810923197.jpg"),
    },
    {
        "heroName": "Kaiserin Nereia",
        "raceSlug": "aquatisch",
        "archetypeId": "muraene",
        "locomotion": "serpentine_naga_34",
        "massMultiplier": 1.26,
        "sheet": os.path.join(ART_DIR, "hero34_aquatisch_nereia_1798845876377.jpg"),
    },
    {
        "heroName": "Orakel Aurelia",
        "raceSlug": "aquatisch",
        "archetypeId": "qualle",
        "locomotion": "hover_rings_smoke_34",
        "massMultiplier": 1.24,
        "sheet": os.path.join(ART_DIR, "hero34_aquatisch_aurelia_v2_1798845956095.jpg"),
    },
    {
        "heroName": "Ritter Lotl",
        "raceSlug": "aquatisch",
        "archetypeId": "axolotl",
        "locomotion": "biped_34",
        "massMultiplier": 1.18,
        "sheet": os.path.join(ART_DIR, "hero34_aquatisch_lotl_1798845885946.jpg"),
    },
    {
        "heroName": "Urahn Morla-Kai",
        "raceSlug": "aquatisch",
        "archetypeId": "panzerschildkroete",
        "locomotion": "biped_34",
        "massMultiplier": 1.18,
        "sheet": os.path.join(ART_DIR, "hero34_aquatisch_morlakai_1798845888897.jpg"),
    },
    {
        "heroName": "Kastellan Krustallos",
        "raceSlug": "aquatisch",
        "archetypeId": "koenigskrabbe",
        "locomotion": "arachnid_walker_34",
        "massMultiplier": 1.34,
        "sheet": os.path.join(ART_DIR, "hero34_aquatisch_krustallos_v3_1798846048775.jpg"),
    },
    {
        "heroName": "Abgrundlord Charybdor",
        "raceSlug": "aquatisch",
        "archetypeId": "riesenkrake",
        "locomotion": "tentacle_mantle_34",
        "massMultiplier": 1.34,
        "sheet": os.path.join(ART_DIR, "hero34_aquatisch_charybdor_v2_1798845968274.jpg"),
    },
    {
        "heroName": "Großadmiral Carcharos",
        "raceSlug": "aquatisch",
        "archetypeId": "weisserhai",
        "locomotion": "biped_34",
        "massMultiplier": 1.18,
        "sheet": os.path.join(ART_DIR, "hero34_aquatisch_carcharos_1798845901656.jpg"),
    },
    # --- FRAKTION 4/10 KOMPLETT: HIMMLISCH (8/8 HERO-FIRST HELDEN) ---
    {
        "heroName": "Astraea",
        "raceSlug": "himmlisch",
        "archetypeId": "alabastereinhorn",
        "locomotion": "quadruped_centaur_34",
        "massMultiplier": 1.38,
        "sheet": os.path.join(ART_DIR, "hero34_himmlisch_astraea_1798796793599.jpg"),
    },
    {
        "heroName": "Thronwächter Ophaniel",
        "raceSlug": "himmlisch",
        "archetypeId": "ophanimseraph",
        "locomotion": "hover_rings_smoke_34",
        "massMultiplier": 1.22,
        "sheet": os.path.join(ART_DIR, "hero34_himmlisch_ophaniel_1798845973144.jpg"),
    },
    {
        "heroName": "Kantor Campaniel",
        "raceSlug": "himmlisch",
        "archetypeId": "glockenwaechter",
        "locomotion": "biped_34",
        "massMultiplier": 1.18,
        "sheet": os.path.join(ART_DIR, "hero34_himmlisch_campaniel_1798845975479.jpg"),
    },
    {
        "heroName": "Sternenhirsch Aurelion",
        "raceSlug": "himmlisch",
        "archetypeId": "lichthirsch",
        "locomotion": "quadruped_centaur_34",
        "massMultiplier": 1.38,
        "sheet": os.path.join(ART_DIR, "hero34_himmlisch_aurelion_1798845982966.jpg"),
    },
    {
        "heroName": "Archivarin Noctua",
        "raceSlug": "himmlisch",
        "archetypeId": "porzellaneule",
        "locomotion": "biped_34",
        "massMultiplier": 1.18,
        "sheet": os.path.join(ART_DIR, "hero34_himmlisch_noctua_1798845985041.jpg"),
    },
    {
        "heroName": "Richter Praetor-Lux",
        "raceSlug": "himmlisch",
        "archetypeId": "marmorkoloss",
        "locomotion": "biped_34",
        "massMultiplier": 1.16,
        "sheet": os.path.join(ART_DIR, "hero34_himmlisch_praetorlux_1798845993355.jpg"),
    },
    {
        "heroName": "Seraph Solaria",
        "raceSlug": "himmlisch",
        "archetypeId": "sonnenphoenix",
        "locomotion": "biped_34",
        "massMultiplier": 1.20,
        "sheet": os.path.join(ART_DIR, "hero34_himmlisch_solaria_v2_1798846054223.jpg"),
    },
    {
        "heroName": "Inquisitor Eklipsion",
        "raceSlug": "himmlisch",
        "archetypeId": "erzengelmonarch",
        "locomotion": "arachnid_walker_34",
        "massMultiplier": 1.34,
        "sheet": os.path.join(ART_DIR, "hero34_himmlisch_eklipsion_v2_1798846053846.jpg"),
    },
    # --- VANGUARD HEROES OF REMAINING FACTIONS ---
    {
        "heroName": "Marquis Malakor",
        "raceSlug": "daemonisch",
        "archetypeId": "scharlachmarquis",
        "locomotion": "serpentine_naga_34",
        "massMultiplier": 1.24,
        "sheet": os.path.join(ART_DIR, "hero34_daemonisch_malakor_1798803173709.jpg"),
    },
    {
        "heroName": "Großfürst Igniszar",
        "raceSlug": "drakonisch",
        "archetypeId": "wyverndrache",
        "locomotion": "biped_34",
        "massMultiplier": 1.18,
        "sheet": os.path.join(ART_DIR, "hero34_drakonisch_igniszar_1798805101554.jpg"),
    },
    {
        "heroName": "Erz-Prälat Vesperon",
        "raceSlug": "untot",
        "archetypeId": "phylakteriumlich",
        "locomotion": "hover_rings_smoke_34",
        "massMultiplier": 1.16,
        "sheet": os.path.join(ART_DIR, "hero34_untot_vesperon_1798805166391.jpg"),
    },
    {
        "heroName": "Kaiserin Vespira",
        "raceSlug": "insekt",
        "archetypeId": "gottesanbeterin",
        "locomotion": "arachnid_walker_34",
        "massMultiplier": 1.34,
        "sheet": os.path.join(ART_DIR, "hero34_insekt_vespira_1798805437510.jpg"),
    },
]


def estimate_local_bg_field(rgb_f: np.ndarray) -> Tuple[np.ndarray, np.ndarray]:
    H, W = rgb_f.shape[:2]
    b = 18
    border_px = np.concatenate(
        [
            rgb_f[:b, :, :].reshape(-1, 3),
            rgb_f[-b:, :, :].reshape(-1, 3),
            rgb_f[:, :b, :].reshape(-1, 3),
            rgb_f[:, -b:, :].reshape(-1, 3),
        ],
        axis=0,
    )
    bg_med = np.median(border_px, axis=0).astype(np.float32)

    gh, gw = 12, 18
    sh, sw = H // gh, W // gw
    grid = np.zeros((gh, gw, 3), dtype=np.float32)
    for gy in range(gh):
        for gx in range(gw):
            patch = rgb_f[gy * sh : (gy + 1) * sh, gx * sw : (gx + 1) * sw].reshape(-1, 3)
            d = np.linalg.norm(patch - bg_med[None, :], axis=1)
            bg_like = patch[d < 22.0]
            if len(bg_like) >= 60:
                grid[gy, gx] = np.median(bg_like, axis=0)
            else:
                grid[gy, gx] = np.nan

    for _ in range(18):
        nan_mask = np.isnan(grid[:, :, 0])
        if not np.any(nan_mask):
            break
        padded = np.pad(grid, ((1, 1), (1, 1), (0, 0)), mode="edge")
        neighbors = np.stack(
            [
                padded[:-2, 1:-1],
                padded[2:, 1:-1],
                padded[1:-1, :-2],
                padded[1:-1, 2:],
            ],
            axis=0,
        )
        mean_nb = np.nanmean(neighbors, axis=0)
        grid[nan_mask] = mean_nb[nan_mask]

    nan_mask = np.isnan(grid[:, :, 0])
    if np.any(nan_mask):
        grid[nan_mask] = bg_med

    bg_map = cv2.resize(grid, (W, H), interpolation=cv2.INTER_CUBIC)
    return bg_map, bg_med


def color_to_alpha_against_bg(rgb_f: np.ndarray, bg_map: np.ndarray) -> np.ndarray:
    diff = rgb_f - bg_map
    a_hi = np.where(bg_map < 254.0, diff / np.maximum(1.0, 255.0 - bg_map), 0.0)
    a_lo = np.where(bg_map > 1.0, -diff / np.maximum(1.0, bg_map), 0.0)
    a_ch = np.where(diff >= 0.0, a_hi, a_lo)
    return np.clip(np.max(a_ch, axis=2), 0.0, 1.0)


def extract_full_sheet_clean_rgba_v7(rgb_u8: np.ndarray, session: Any) -> np.ndarray:
    """
    Rig-v7 HiDPI Matting & Sharp Edge Color-Decontamination:
    - Clears all exterior & enclosed studio-gray islands (rings, chains, loops, keyrings)
    - Eliminates 100% of the 1px white/gray rim around BOTH black-ink AND warm colored outlines
      (e.g. Vespira's pink petals/golden wings, Moros's flesh arm) WITHOUT blurring black ink!
    """
    H, W = rgb_u8.shape[:2]
    rgb_f = rgb_u8.astype(np.float32)
    bg_map, _ = estimate_local_bg_field(rgb_f)

    pil_rgba = remove(Image.fromarray(rgb_u8), session=session, post_process_mask=True)
    isnet_a = np.array(pil_rgba)[:, :, 3].astype(np.float32) / 255.0

    diff_vec = rgb_f - bg_map
    diff_bg = np.linalg.norm(diff_vec, axis=2)
    luma = 0.299 * rgb_f[:, :, 0] + 0.587 * rgb_f[:, :, 1] + 0.114 * rgb_f[:, :, 2]
    bg_luma = 0.299 * bg_map[:, :, 0] + 0.587 * bg_map[:, :, 1] + 0.114 * bg_map[:, :, 2]
    chroma = np.max(rgb_f, axis=2) - np.min(rgb_f, axis=2)
    warmth = (rgb_f[:, :, 0] - rgb_f[:, :, 2]) - (bg_map[:, :, 0] - bg_map[:, :, 2])

    gx = cv2.Sobel(rgb_f, cv2.CV_32F, 1, 0, ksize=3)
    gy = cv2.Sobel(rgb_f, cv2.CV_32F, 0, 1, ksize=3)
    grad_rgb = np.max(np.sqrt(gx * gx + gy * gy), axis=2) / 4.0

    k3 = cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (3, 3))
    k5 = cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (5, 5))
    k7 = cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (7, 7))
    k9 = cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (9, 9))

    # 1. Exterior background flood-fill (guarded by `isnet_a < 0.80 | diff_bg < 6.8` so exterior gray never leaks
    # across un-inked white fur domes or translucent cosmic veils into high-confidence `isnet_a >= 0.85` body!)
    ext_seed = (
        (diff_bg < 12.2)
        & (np.abs(warmth) < 9.0)
        & (grad_rgb < 11.0)
        & ((isnet_a < 0.80) | (diff_bg < 6.8))
    )
    _, ext_labels = cv2.connectedComponents(ext_seed.astype(np.uint8), connectivity=8)
    b_ids = set(
        np.concatenate([ext_labels[0, :], ext_labels[-1, :], ext_labels[:, 0], ext_labels[:, -1]])
    )
    b_ids.discard(0)
    exterior_bg = np.isin(ext_labels, list(b_ids))

    # 2a. Enclosed flat studio-gray islands (strictly flat backdrop, NEVER cel-shaded white fur/porcelain/scales!)
    cand_flat = (~exterior_bg) & (diff_bg < 15.8) & (np.abs(warmth) < 10.5)
    nl_c, lab_c, st_c, _ = cv2.connectedComponentsWithStats(cand_flat.astype(np.uint8), connectivity=8)

    enclosed_bg = np.zeros((H, W), dtype=bool)
    bright_porcelain = (luma > bg_luma + 3.5) & (chroma < 34.0)
    shaded_porcelain = (luma < bg_luma - 4.5) & (luma > 135.0) & (chroma < 34.0)

    for cid in range(1, nl_c):
        area = int(st_c[cid, cv2.CC_STAT_AREA])
        if area < 6:
            continue
        x0 = max(0, int(st_c[cid, cv2.CC_STAT_LEFT]) - 6)
        y0 = max(0, int(st_c[cid, cv2.CC_STAT_TOP]) - 6)
        x1 = min(W, int(st_c[cid, cv2.CC_STAT_LEFT] + st_c[cid, cv2.CC_STAT_WIDTH]) + 6)
        y1 = min(H, int(st_c[cid, cv2.CC_STAT_TOP] + st_c[cid, cv2.CC_STAT_HEIGHT]) + 6)

        sub_comp = lab_c[y0:y1, x0:x1] == cid
        sub_d3 = cv2.dilate(sub_comp.astype(np.uint8), k3) > 0
        sub_ring = (cv2.dilate(sub_comp.astype(np.uint8), k9) > 0) & (~sub_d3)
        if not np.any(sub_ring):
            sub_ring = sub_d3 & (~sub_comp)
        ring_cnt = max(1, int(np.count_nonzero(sub_ring)))

        sub_grad = grad_rgb[y0:y1, x0:x1]
        sub_diff = diff_bg[y0:y1, x0:x1]
        sub_luma = luma[y0:y1, x0:x1]
        sub_bp = bright_porcelain[y0:y1, x0:x1]
        sub_sp = shaded_porcelain[y0:y1, x0:x1]
        sub_isnet = isnet_a[y0:y1, x0:x1]

        distinct_mat_frac = float(
            np.count_nonzero(
                sub_ring & ((sub_luma < bg_luma[y0:y1, x0:x1] - 24.0) | (chroma[y0:y1, x0:x1] >= 20.0))
            )
        ) / ring_cnt
        med_diff = float(np.median(sub_diff[sub_comp]))
        comp_lumas = sub_luma[sub_comp]
        comp_luma_span = float(np.percentile(comp_lumas, 92) - np.percentile(comp_lumas, 8)) if len(comp_lumas) >= 8 else 0.0

        imm_rim = sub_d3 & (~sub_comp)
        imm_smooth_px = int(np.count_nonzero(imm_rim & (sub_bp | sub_sp) & (sub_grad < 12.2)))
        imm_white_or_shade_smooth = imm_smooth_px >= 3 or (
            np.any(imm_rim) and (float(imm_smooth_px) / max(1, int(np.count_nonzero(imm_rim))) >= 0.04)
        )
        rim_sharp_frac = (
            float(np.count_nonzero(imm_rim & (sub_grad >= 12.0))) / max(1, int(np.count_nonzero(imm_rim)))
            if np.any(imm_rim)
            else 0.0
        )
        interior_med_grad = float(np.median(sub_grad[sub_comp]))
        med_isnet = float(np.median(sub_isnet[sub_comp]))

        is_true_flat_enclosed_hole = (
            (not imm_white_or_shade_smooth)
            and comp_luma_span < 6.8
            and interior_med_grad < 4.0
            and distinct_mat_frac >= 0.60
            and area <= 22000
            and (
                (med_isnet < 0.85 and med_diff < 13.5)
                or (rim_sharp_frac >= 0.76 and med_diff < 9.5)
            )
        )
        if is_true_flat_enclosed_hole:
            enclosed_bg[y0:y1, x0:x1] |= sub_comp | (sub_d3 & (sub_diff < 16.0) & (~sub_bp) & (~sub_sp))

    # 2b. Dark-chain / gold-ring / keyring enclosed pockets (strictly flat backdrop, 0 white-shading holes!)
    chain_pocket_cand = (
        (~exterior_bg)
        & (~enclosed_bg)
        & (luma >= bg_luma - 18.0)
        & (luma <= bg_luma + 8.0)
        & (diff_bg < 22.0)
        & (rgb_f[:, :, 0] <= rgb_f[:, :, 1] + 5.0)
    )
    nl_ch, lab_ch, st_ch, _ = cv2.connectedComponentsWithStats(chain_pocket_cand.astype(np.uint8), connectivity=8)
    enclosed_chain_unmix = np.zeros((H, W), dtype=bool)
    for cid in range(1, nl_ch):
        area = int(st_ch[cid, cv2.CC_STAT_AREA])
        if area < 4 or area > 22000:
            continue
        x0 = max(0, int(st_ch[cid, cv2.CC_STAT_LEFT]) - 6)
        y0 = max(0, int(st_ch[cid, cv2.CC_STAT_TOP]) - 6)
        x1 = min(W, int(st_ch[cid, cv2.CC_STAT_LEFT] + st_ch[cid, cv2.CC_STAT_WIDTH]) + 6)
        y1 = min(H, int(st_ch[cid, cv2.CC_STAT_TOP] + st_ch[cid, cv2.CC_STAT_HEIGHT]) + 6)
        sub_comp = lab_ch[y0:y1, x0:x1] == cid
        sub_d3 = cv2.dilate(sub_comp.astype(np.uint8), k3) > 0
        sub_ring = (cv2.dilate(sub_comp.astype(np.uint8), k9) > 0) & (~sub_d3)
        if not np.any(sub_ring):
            sub_ring = sub_d3 & (~sub_comp)
        ring_cnt = max(1, int(np.count_nonzero(sub_ring)))
        sub_luma_c = luma[y0:y1, x0:x1]
        sub_grad_c = grad_rgb[y0:y1, x0:x1]
        distinct_wall = (sub_luma_c < 150.0) | (chroma[y0:y1, x0:x1] >= 20.0)
        wall_frac = float(np.count_nonzero(sub_ring & distinct_wall)) / ring_cnt
        imm_rim_ch = sub_d3 & (~sub_comp)
        imm_smooth_ch = int(
            np.count_nonzero(
                imm_rim_ch
                & (bright_porcelain[y0:y1, x0:x1] | shaded_porcelain[y0:y1, x0:x1])
                & (sub_grad_c < 11.2)
            )
        )
        rim_sharp_ch = (
            float(np.count_nonzero(imm_rim_ch & (sub_grad_c >= 11.5))) / max(1, int(np.count_nonzero(imm_rim_ch)))
            if np.any(imm_rim_ch)
            else 0.0
        )
        c_lumas = sub_luma_c[sub_comp]
        c_span = float(np.percentile(c_lumas, 92) - np.percentile(c_lumas, 8)) if len(c_lumas) >= 8 else 0.0
        c_isnet = float(np.median(isnet_a[y0:y1, x0:x1][sub_comp]))
        if wall_frac >= 0.68 and imm_smooth_ch <= 2 and c_span < 6.8 and rim_sharp_ch >= 0.72 and (
            c_isnet < 0.84 or float(np.median(diff_bg[y0:y1, x0:x1][sub_comp])) < 9.5
        ):
            sub_ch = chroma[y0:y1, x0:x1][sub_comp]
            sub_df = diff_bg[y0:y1, x0:x1][sub_comp]
            if float(np.median(sub_ch)) < 16.5 and float(np.median(sub_df)) < 15.0:
                enclosed_bg[y0:y1, x0:x1] |= sub_comp
            else:
                enclosed_chain_unmix[y0:y1, x0:x1] |= sub_comp

    all_bg = exterior_bg | enclosed_bg

    # 3. Un-outlined soft smoke / vapor / glow fringe
    warm_gold_contour = (grad_rgb >= 12.5) & (rgb_f[:, :, 0] > rgb_f[:, :, 1] + 4.0) & (warmth >= 12.0)
    sealed_warm_contour = cv2.dilate(warm_gold_contour.astype(np.uint8), k3, iterations=1) > 0
    contour_wall = (luma < 128.0) | (diff_bg >= 96.0) | sealed_warm_contour

    passable_soft_fx = (~all_bg) & (~contour_wall)
    bg_touch = (cv2.dilate(all_bg.astype(np.uint8), k5) > 0) & passable_soft_fx
    _, lab_fx = cv2.connectedComponents(passable_soft_fx.astype(np.uint8), connectivity=8)
    seeded_fx_ids = set(np.unique(lab_fx[bg_touch]))
    seeded_fx_ids.discard(0)
    soft_fx_zone = np.isin(lab_fx, list(seeded_fx_ids)) | enclosed_chain_unmix

    soft_fx_exp = (cv2.dilate(soft_fx_zone.astype(np.uint8), k3, iterations=1) > 0) & (~all_bg) & (luma >= 122.0)
    solid_porcelain_or_ivory_guard = (
        (isnet_a >= 0.84)
        & (luma > bg_luma + 3.5)
        & (rgb_f[:, :, 1] <= rgb_f[:, :, 0] + 6.0)
        & (rgb_f[:, :, 0] >= rgb_f[:, :, 2] - 12.0)
    )
    soft_fx_zone = (soft_fx_zone | soft_fx_exp) & (~solid_porcelain_or_ivory_guard)

    c2a = color_to_alpha_against_bg(rgb_f, bg_map)
    diff_term = np.where(
        (luma >= bg_luma - 8.0) & (chroma < 18.0),
        (diff_bg - 16.0) / 95.0,
        (diff_bg - 11.0) / 76.0,
    )
    perceptual_fx_a = np.clip(np.maximum(diff_term, (chroma - 9.5) / 46.0), 0.0, 1.0)

    fg_mask = ~all_bg
    fg_eroded = (cv2.erode(fg_mask.astype(np.uint8), k3, iterations=1) > 0) & (~soft_fx_zone)
    outer_aa_rim = fg_mask & (~fg_eroded) & (~soft_fx_zone)

    alpha_f = np.zeros((H, W), dtype=np.float32)
    alpha_f[fg_eroded] = 1.0

    if np.any(outer_aa_rim):
        rim_a = np.where(
            luma[outer_aa_rim] >= bg_luma[outer_aa_rim] - 6.0,
            perceptual_fx_a[outer_aa_rim],
            np.clip((c2a[outer_aa_rim] - 0.05) * 1.38, 0.0, 1.0),
        )
        alpha_f[outer_aa_rim] = rim_a

    if np.any(soft_fx_zone):
        alpha_f[soft_fx_zone] = perceptual_fx_a[soft_fx_zone]

    # 4. RIG-V7 SHARP EDGE DE-FRINGING (0 WHITE 1PX RIM ON BOTH BLACK & COLORED OUTLINES, ZERO BLUR!):
    dist_from_bg = cv2.distanceTransform((~all_bg).astype(np.uint8), cv2.DIST_L2, 3)
    luma_solid = np.where(fg_eroded, luma, 255.0).astype(np.float32)
    min_luma7 = cv2.erode(luma_solid, k7)

    rgb_solid_for_min = np.where(fg_eroded[:, :, None], rgb_f, 255.0).astype(np.float32)
    min_rgb7 = cv2.erode(rgb_solid_for_min, k7)

    edge_defringe = (
        (~all_bg)
        & (~soft_fx_zone)
        & (~solid_porcelain_or_ivory_guard)
        & (dist_from_bg <= 3.2)
        & (min_luma7 < 168.0)
        & (luma > min_luma7 + 8.0)
    )
    rgb_out = rgb_f.copy()
    if np.any(edge_defringe):
        denom = np.maximum(22.0, bg_luma[edge_defringe] - min_luma7[edge_defringe])
        raw_edge_a = (bg_luma[edge_defringe] - luma[edge_defringe]) / denom
        crisp_edge_a = np.clip((raw_edge_a - 0.20) / 0.72, 0.0, 1.0)
        alpha_f[edge_defringe] = np.minimum(alpha_f[edge_defringe], crisp_edge_a)
        a_pull = np.clip(crisp_edge_a, 0.22, 1.0)[:, None]
        unmixed_edge = (rgb_f[edge_defringe] - (1.0 - a_pull) * bg_map[edge_defringe]) / a_pull
        rgb_out[edge_defringe] = np.clip(
            np.minimum(unmixed_edge, min_rgb7[edge_defringe] + 18.0),
            0.0,
            255.0,
        )

    pastel_rim = (
        fg_eroded
        & (~edge_defringe)
        & (dist_from_bg <= 4.5)
        & (min_luma7 >= 168.0)
        & (diff_bg < 52.0)
    )
    if np.any(pastel_rim):
        t_dist = np.clip((dist_from_bg[pastel_rim] - 0.6) / 3.9, 0.0, 1.0)
        target_pa = perceptual_fx_a[pastel_rim] * (1.0 - 0.65 * t_dist) + 0.85 * t_dist
        alpha_f[pastel_rim] = np.minimum(alpha_f[pastel_rim], np.clip(target_pa, 0.0, 1.0))

    decontam = (alpha_f > 0.01) & (alpha_f < 0.995) & (~edge_defringe)
    if np.any(decontam):
        a_u = np.maximum(alpha_f[decontam], 0.18)[:, None]
        unmixed = (rgb_f[decontam] - (1.0 - a_u) * bg_map[decontam]) / a_u
        is_vapor = (soft_fx_zone | pastel_rim)[decontam]
        if np.any(is_vapor):
            vap_rgb = unmixed[is_vapor]
            vap_min = np.min(vap_rgb, axis=1, keepdims=True)
            va = alpha_f[decontam][is_vapor][:, None]
            haze_pull = np.clip((0.86 - va) * 0.85, 0.0, 0.76)
            unmixed[is_vapor] = vap_rgb - vap_min * haze_pull
        rgb_out[decontam] = np.clip(unmixed, 0.0, 255.0)

    alpha_f[alpha_f < 0.05] = 0.0
    out = np.zeros((H, W, 4), dtype=np.uint8)
    out[:, :, :3] = np.round(np.clip(rgb_out, 0.0, 255.0)).astype(np.uint8)
    out[:, :, 3] = np.round(np.clip(alpha_f * 255.0, 0.0, 255.0)).astype(np.uint8)
    out[out[:, :, 3] == 0] = 0
    return out


def purge_enclosed_gray_ring_holes_hidpi(arr: np.ndarray) -> np.ndarray:
    """
    Post-pass on framed 1024x1024 HiDPI cutout to guarantee 0 enclosed flat studio-gray islands
    inside rings, chains, scissor finger-loops, carry-handles, trigger guards, goggle bridges,
    and narrow tentacle clefts, while 100% protecting cel-shaded white fur, pearl scales, and porcelain!
    """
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
    k7 = cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (7, 7))
    k15 = cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (15, 15))

    # True studio-gray backdrop (including warm gold-ring-reflected gray like [215, 222, 214])
    studio_gray = (
        (alpha > 15)
        & (luma >= 206.0)
        & (luma <= 230.0)
        & (chroma <= 15.5)
        & (rgb[:, :, 1] >= rgb[:, :, 0] - 2.0)
    )
    nl, lab, st, _ = cv2.connectedComponentsWithStats(studio_gray.astype(np.uint8), connectivity=8)

    total_cleared = np.zeros(alpha.shape, dtype=bool)
    for cid in range(1, nl):
        area = int(st[cid, cv2.CC_STAT_AREA])
        if area < 36 or area > 36000:
            continue
        comp = lab == cid
        comp_lumas = luma[comp]
        luma_span = float(np.percentile(comp_lumas, 92) - np.percentile(comp_lumas, 8))
        # Flat unshaded backdrop never has >7.5 luma shading range across the pocket!
        if luma_span >= 7.5:
            continue

        # Immediate 2px perimeter check: if `comp` smoothly blends (`grad < 11.5`) into brighter white (`luma > 231`)
        # OR softer cel-shadow (`luma in [142, 203.5]`), it is part of a shaded white body surface — NEVER punch!
        imm2 = (cv2.dilate(comp.astype(np.uint8), k5) > 0) & (~comp) & (alpha > 170)
        smooth_white_or_shade = imm2 & (grad < 11.5) & (chroma <= 26.0) & (
            (luma > 231.0) | ((luma >= 142.0) & (luma < 204.0))
        )
        if int(np.count_nonzero(smooth_white_or_shade)) >= 5:
            continue

        k9 = cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (9, 9))
        ring9_3 = (cv2.dilate(comp.astype(np.uint8), k9) > 0) & (~(cv2.dilate(comp.astype(np.uint8), k3) > 0))
        op_9_3 = ring9_3 & (alpha > 170)
        op9_n = max(1, int(np.count_nonzero(op_9_3)))
        enclosing_wall_frac = float(
            np.count_nonzero(op_9_3 & ((luma < 155.0) | (chroma >= 20.0)))
        ) / op9_n
        bright_white_neighbor = float(np.count_nonzero(op_9_3 & (luma > 233.0) & (chroma < 20.0))) / op9_n

        if enclosing_wall_frac >= 0.72 and bright_white_neighbor < 0.08:
            clear_mask = comp | (
                (cv2.dilate(comp.astype(np.uint8), k3) > 0)
                & (luma >= 190.0)
                & (luma <= 231.0)
                & (chroma <= 19.0)
            )
            total_cleared |= clear_mask

    if np.any(total_cleared):
        out[:, :, 3][total_cleared] = 0
        inner_rim = (cv2.dilate(total_cleared.astype(np.uint8), k5) > 0) & (~total_cleared) & (out[:, :, 3] > 0)
        solid_keep = (out[:, :, 3] == 255) & (~inner_rim)
        rgb_solid = np.where(solid_keep[:, :, None], rgb, 255.0).astype(np.float32)
        min_rgb5 = cv2.erode(rgb_solid, k5)
        luma_solid = np.where(solid_keep, luma, 255.0).astype(np.float32)
        min_luma5 = cv2.erode(luma_solid, k5)
        defr = inner_rim & (min_luma5 < 165.0) & (luma > min_luma5 + 8.0)
        if np.any(defr):
            raw_a = (218.0 - luma[defr]) / np.maximum(24.0, 218.0 - min_luma5[defr])
            crisp_a = np.clip((raw_a - 0.18) / 0.74, 0.0, 1.0)
            out[:, :, 3][defr] = np.minimum(out[:, :, 3][defr], np.round(crisp_a * 255.0).astype(np.uint8))
            out[:, :, :3][defr] = np.round(np.minimum(rgb[defr], min_rgb5[defr] + 16.0)).astype(np.uint8)
        out[out[:, :, 3] == 0] = 0
    return out


def crisp_interior_sharpen_rgba(arr: np.ndarray) -> np.ndarray:
    """Applies subtle crisp luminance sharpening strictly to opaque interior pixels (never touching alpha edges!)."""
    out = arr.copy()
    alpha = out[:, :, 3]
    k5 = cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (5, 5))
    interior = cv2.erode((alpha == 255).astype(np.uint8), k5) > 0
    if not np.any(interior):
        return out
    rgb_pil = Image.fromarray(out[:, :, :3], mode="RGB")
    sharp_rgb = np.array(rgb_pil.filter(ImageFilter.UnsharpMask(radius=0.85, percent=48, threshold=3)))
    out[:, :, :3][interior] = sharp_rgb[interior]
    return out


def segment_5_islands_hidpi_1024(sheet_rgba: np.ndarray, archetype_id: str = "") -> Dict[str, np.ndarray]:
    """
    Segments the 5 islands at full HiDPI sheet resolution (1872x1248) and frames each part
    uniformly inside a 1024x1024 RGBA array (exact 2.0x of 512 stage units, ZERO downscaling of native art!).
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

    major_cids = [cid for cid in range(1, nl) if int(stats[cid, cv2.CC_STAT_AREA]) >= 3600]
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
        if area < 32:
            continue
        comp = labels == cid
        best_z = None
        best_d = 145.0
        for z, dmap in dist_to_zone.items():
            min_d = float(dmap[comp].min())
            if min_d < best_d:
                best_d = min_d
                best_z = z
        if best_z is not None:
            zone_masks[best_z] |= comp

    framed_1024: Dict[str, np.ndarray] = {}
    for z, zm in zone_masks.items():
        ys, xs = np.where(zm)
        x0, x1 = int(xs.min()), int(xs.max())
        y0, y1 = int(ys.min()), int(ys.max())
        crop = sheet_rgba[y0 : y1 + 1, x0 : x1 + 1].copy()
        crop[~zm[y0 : y1 + 1, x0 : x1 + 1]] = 0

        # Trim redundant wide lower V-gorget flange off Ophaniel's rings head while keeping 100% of rings intact
        if archetype_id == "ophanimseraph" and z == "head":
            trim_h = int(round(0.83 * crop.shape[0]))
            crop = crop[:trim_h, :]
            ys_c, xs_c = np.where(crop[:, :, 3] > 14)
            if len(ys_c) > 0:
                crop = crop[int(ys_c.min()) : int(ys_c.max()) + 1, int(xs_c.min()) : int(xs_c.max()) + 1]

        ch, cw = crop.shape[:2]
        # Scale up/down uniformly to fill `HIDPI_MAX_CONTENT = 952` inside `1024x1024`
        # (exact 2.0x of `476` inside `512x512`!) so smaller parts like heads/torsos also render at crisp 1024 HiDPI!
        s = float(HIDPI_MAX_CONTENT) / float(max(1, max(cw, ch)))
        # Cap upscale at 1.85x so small parts don't over-magnify, while never losing native pixels
        s = min(s, 1.85)
        if abs(s - 1.0) > 0.005:
            nw = max(1, int(round(cw * s)))
            nh = max(1, int(round(ch * s)))
            crop = np.array(Image.fromarray(crop, mode="RGBA").resize((nw, nh), Image.LANCZOS))
            ch, cw = crop.shape[:2]

        canvas = np.zeros((HIDPI_SPRITE_SIZE, HIDPI_SPRITE_SIZE, 4), dtype=np.uint8)
        ox = (HIDPI_SPRITE_SIZE - cw) // 2
        oy = (HIDPI_SPRITE_SIZE - ch) // 2
        canvas[oy : oy + ch, ox : ox + cw] = crop
        canvas = purge_enclosed_gray_ring_holes_hidpi(canvas)
        canvas = crisp_interior_sharpen_rgba(canvas)
        framed_1024[z] = canvas

    return framed_1024


def build_160_thumbnail_rgba(arr_1024: np.ndarray) -> Image.Image:
    """Builds a crisp, tightly framed 160x160 WebP thumbnail for mobile part cards."""
    ys, xs = np.where(arr_1024[:, :, 3] > 20)
    if len(ys) == 0:
        return Image.fromarray(arr_1024, mode="RGBA").resize((THUMB_SPRITE_SIZE, THUMB_SPRITE_SIZE), Image.LANCZOS)
    x0, x1 = int(xs.min()), int(xs.max())
    y0, y1 = int(ys.min()), int(ys.max())
    crop = arr_1024[y0 : y1 + 1, x0 : x1 + 1]
    ch, cw = crop.shape[:2]
    max_inner = THUMB_SPRITE_SIZE - 16
    s = float(max_inner) / float(max(1, max(cw, ch)))
    nw = max(1, int(round(cw * s)))
    nh = max(1, int(round(ch * s)))
    resized = Image.fromarray(crop, mode="RGBA").resize((nw, nh), Image.LANCZOS)
    thumb = Image.new("RGBA", (THUMB_SPRITE_SIZE, THUMB_SPRITE_SIZE), (0, 0, 0, 0))
    thumb.paste(resized, ((THUMB_SPRITE_SIZE - nw) // 2, (THUMB_SPRITE_SIZE - nh) // 2))
    return thumb


def flood_solid_mask_512(fg_u8: np.ndarray) -> np.ndarray:
    padded = np.zeros((514, 514), dtype=np.uint8)
    padded[1:-1, 1:-1] = (fg_u8 > 0).astype(np.uint8) * 255
    inv = 255 - padded
    cv2.floodFill(inv, np.zeros((516, 516), dtype=np.uint8), (0, 0), 128)
    return (inv != 128)[1:-1, 1:-1].astype(np.uint8)


def measure_opaque_bounds_512(arr_512: np.ndarray) -> Dict[str, int]:
    ys, xs = np.where(arr_512[:, :, 3] > 20)
    if len(ys) == 0:
        return {"sx": 18, "sy": 18, "sw": 476, "sh": 476}
    x0, x1 = int(xs.min()), int(xs.max())
    y0, y1 = int(ys.min()), int(ys.max())
    return {
        "sx": x0,
        "sy": y0,
        "sw": max(8, x1 - x0 + 1),
        "sh": max(8, y1 - y0 + 1),
    }


def compute_hero_sockets_v7(
    sprites_1024: Dict[str, np.ndarray],
    archetype_id: str,
    locomotion: str,
    mass_mult: float,
) -> Dict[str, Any]:
    """
    Rig-v7 Solver (normalized to 512-unit stage coordinates while serving 1024x1024 HiDPI WebP!):
    - Core-Skull Head Scaling (`coreHeadScale`): scales by anatomical skull/face core rather than outer
      mane/hat/halo bounding box (+30% on König Kavir, overhanging manes/crowns/halos).
    - Upper-Center Shoulder Ball Anchor (`shoulderSocket`): locks BOTH `arm_front` and `arm_back`
      dead-center inside the upper anatomical shoulder sphere so zero sleeve stumps ever stick up!
    - Front-Withers Saddle-Cutoff Quadruped Scan: seats torsos seamlessly in front of mid-back saddles.
    """
    sprites_512: Dict[str, np.ndarray] = {
        k: np.array(Image.fromarray(v, mode="RGBA").resize((512, 512), Image.LANCZOS))
        for k, v in sprites_1024.items()
    }
    bounds_512 = {k: measure_opaque_bounds_512(v) for k, v in sprites_512.items()}

    # --- 1) TORSO (`3_torso`, facing 3/4-RIGHT) ---
    t_fg = (sprites_512["torso"][:, :, 3] > 80).astype(np.uint8)
    t_solid = flood_solid_mask_512(t_fg)
    k15 = cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (15, 15))
    t_core = cv2.erode(t_solid, k15)
    if t_core.sum() < 200:
        t_core = t_solid
    cys, _ = np.where(t_core > 0)
    core_y0, core_y1 = int(cys.min()), int(cys.max())
    core_h = float(max(100, core_y1 - core_y0 + 1))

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

    collar_y = TORSO_COLLAR_Y_OVERRIDES.get(
        archetype_id, max(raw_top_at_neck + 24.0, bulk_cy - 0.84 * r_chest)
    )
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

    front_sh_x = min(bulk_cx - 0.50 * r_chest, sh_xl + 54.0)
    sh_col_tops = []
    for xx in range(max(0, int(round(front_sh_x - 16))), min(512, int(round(front_sh_x + 17)))):
        ys_sc = np.where(t_core[:, xx] > 0)[0]
        if len(ys_sc) > 0:
            sh_col_tops.append(int(ys_sc.min()) - 7)
    sh_crest_y = max(collar_y - 16.0, float(np.median(sh_col_tops))) if sh_col_tops else (bulk_cy - 0.62 * r_chest)

    # Position `back_sh_x` 12px inside the torso's right shoulder contour so `1_arm_back`'s upper shoulder ball
    # hides cleanly behind the shoulder while vertical back arms remain clearly visible outside the ribcage!
    back_sh_x = max(bulk_cx + 0.56 * r_chest, sh_xr - 12.0)
    back_col_tops = []
    for xx in range(max(0, int(round(back_sh_x - 22))), min(512, int(round(back_sh_x + 8)))):
        ys_bc = np.where(t_core[:, xx] > 0)[0]
        if len(ys_bc) > 0:
            back_col_tops.append(int(ys_bc.min()) - 7)
    back_crest_y = max(collar_y - 14.0, float(np.median(back_col_tops))) if back_col_tops else (bulk_cy - 0.60 * r_chest)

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

    pure_spine_h512 = float(max(120.0, waist_seat_y - collar_y))
    core_sh_w512 = float(np.clip(sh_xr - sh_xl, 1.75 * r_chest, 2.35 * r_chest))

    anat_spine_h = max(130.0, (waist_seat_y + 18.0) - collar_y)
    s_h = CANONICAL_TORSO_STAGE_H / anat_spine_h
    s_w = CANONICAL_TORSO_STAGE_W / max(110.0, 2.05 * r_chest)
    torso_scale = float(np.clip(0.62 * s_h + 0.38 * s_w, 0.38, 0.50))

    front_sh_y = min(bulk_cy - 0.22 * r_chest, sh_crest_y + 22.0 / torso_scale)
    back_sh_y = min(bulk_cy - 0.22 * r_chest, back_crest_y + 24.0 / torso_scale)

    t_dw = round(512.0 * torso_scale)
    t_dx = round(CANONICAL_COLLAR_STAGE_X - collar_x * torso_scale)
    t_dy = round(CANONICAL_COLLAR_STAGE_Y - collar_y * torso_scale)
    clamped_waist_w512 = float(np.clip(waist_w, 96.0, 230.0))

    torso_cfg = {
        "stageScale": round(torso_scale, 4),
        "stageBox": {"dx": t_dx, "dy": t_dy, "dw": t_dw, "dh": t_dw},
        "opaqueBounds512": bounds_512["torso"],
        "anatomicalSpineH512": round(pure_spine_h512, 1),
        "coreShoulderWidth512": round(core_sh_w512, 1),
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
            "width": round(clamped_waist_w512, 1),
        },
    }

    # --- 2) HEAD (`4_head`, Rig-v7.1 Heroic 1:7.8 Core-Skull Scaling & Torso Clamp Metrics) ---
    h_fg = (sprites_512["head"][:, :, 3] > 80).astype(np.uint8)
    hys, hxs = np.where(h_fg > 0)
    hy0, hy1 = int(hys.min()), int(hys.max())
    hx0, hx1 = int(hxs.min()), int(hxs.max())
    hh = float(max(60, hy1 - hy0 + 1))
    hw = float(max(60, hx1 - hx0 + 1))

    h_solid = flood_solid_mask_512(h_fg)
    h_dist = cv2.distanceTransform(h_solid, cv2.DIST_L2, 5)
    hy_b, hx_b = np.unravel_index(int(np.argmax(h_dist)), h_dist.shape)
    d_ball = 2.0 * float(h_dist[hy_b, hx_b])

    ornament_ratio = max(hw, hh) / max(110.0, d_ball)
    ornament_boost = float(np.clip(1.0 + 0.12 * (ornament_ratio - 1.50), 1.0, 1.18))
    auto_core_scale = float(np.clip((58.0 / max(155.0, d_ball)) * ornament_boost, 0.25, 0.32))

    override_entry = HEAD_CORE_SCALE_OVERRIDES.get(archetype_id)
    if override_entry is not None:
        head_scale, neck_frac, skull_h_frac, skull_w_frac = override_entry
    else:
        head_scale = auto_core_scale
        neck_frac = 0.19
        skull_h_frac = float(np.clip((0.82 * d_ball) / hh, 0.33, 0.56))
        skull_w_frac = float(np.clip((0.80 * d_ball) / hw, 0.36, 0.68))

    skull_core_h512 = float(max(95.0, hh * skull_h_frac))
    skull_core_w512 = float(max(85.0, hw * skull_w_frac))

    # Multi-row neck band scan (`neck_frac - 0.04 .. neck_frac + 0.04`) so lapel/cross clefts never shift `neckPlugX`!
    band_mids: List[float] = []
    band_ws: List[float] = []
    for df in (-0.04, -0.02, 0.0, 0.02, 0.04):
        yy_nb = min(511, max(0, int(round(hy1 - max(0.09, neck_frac + df) * hh))))
        n_xs = np.where(h_solid[yy_nb] > 0)[0]
        if len(n_xs) >= 10:
            band_mids.append(0.5 * float(n_xs.min() + n_xs.max()))
            band_ws.append(float(n_xs.max() - n_xs.min() + 1))

    if band_mids:
        raw_npx = float(np.median(band_mids))
        neck_px = 0.58 * raw_npx + 0.42 * float(hx_b)
        neck_bw = float(np.median(band_ws))
    else:
        neck_px = float(hx_b)
        neck_bw = 110.0
    neck_py = float(hy1 - neck_frac * hh)

    h_dw = round(512.0 * head_scale)
    head_cfg = {
        "neckPlugX": round(neck_px, 1),
        "neckPlugY": round(neck_py, 1),
        "neckBaseWidth": round(neck_bw, 1),
        "skullCoreH512": round(skull_core_h512, 1),
        "skullCoreW512": round(skull_core_w512, 1),
        "coreHeadScale": round(head_scale, 4),
        "stageScale": round(head_scale, 4),
        "opaqueBounds512": bounds_512["head"],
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
    # Upper-center anatomical shoulder sphere anchor (`0` protruding sleeve stumps!)
    arm_cfgs: Dict[str, Any] = {}
    arm_scales: List[float] = []
    arm_pivots: Dict[str, Tuple[float, float]] = {}

    for layer in ("arm_back", "arm_front"):
        a_fg = (sprites_512[layer][:, :, 3] > 80).astype(np.uint8)
        ays, axs = np.where(a_fg > 0)
        ay0, ay1 = int(ays.min()), int(ays.max())
        ax0, ax1 = int(axs.min()), int(axs.max())
        aw = float(max(60, ax1 - ax0 + 1))

        a_solid = flood_solid_mask_512(a_fg)
        a_dist = cv2.distanceTransform(a_solid, cv2.DIST_L2, 5)

        x_lim_frac = 0.62 if layer == "arm_back" else 0.50
        left_lim = min(512, ax0 + min(265, max(115, int(round(x_lim_frac * aw)))))
        sh_zone_ys, _ = np.where(a_solid[:, ax0:left_lim] > 0)
        sh_ay0 = int(sh_zone_ys.min()) if len(sh_zone_ys) > 0 else ay0
        sh_ay1 = int(sh_zone_ys.max()) if len(sh_zone_ys) > 0 else ay1
        sh_ah = max(60, sh_ay1 - sh_ay0 + 1)
        upper_lim = min(512, sh_ay0 + max(88, int(round(0.42 * sh_ah))))

        u_dist = np.zeros_like(a_dist)
        u_dist[sh_ay0:upper_lim, ax0:left_lim] = a_dist[sh_ay0:upper_lim, ax0:left_lim]
        if u_dist.max() < 16.0:
            u_dist[ay0 : min(512, ay0 + 180), ax0:left_lim] = a_dist[ay0 : min(512, ay0 + 180), ax0:left_lim]
        by, bx = np.unravel_index(int(np.argmax(u_dist)), u_dist.shape)
        r_ball = float(max(26.0, u_dist[by, bx]))

        cap_col_ys = np.where(a_solid[:, max(0, bx - 12) : min(512, bx + 13)] > 0)[0]
        cap_top_y = float(cap_col_ys.min()) if len(cap_col_ys) > 0 else float(sh_ay0)

        s_arm = float(np.clip(24.5 / min(57.0, r_ball), 0.43, 0.54))
        arm_scales.append(s_arm)

        piv_x = float(bx) - (0.06 * r_ball if layer == "arm_back" else 0.04 * r_ball)
        piv_y = min(float(by), cap_top_y + 22.0 / s_arm)
        arm_pivots[layer] = (round(piv_x, 1), round(piv_y, 1))

    front_s = float(np.clip(0.62 * arm_scales[1] + 0.38 * arm_scales[0], 0.43, 0.54))
    back_s = float(np.clip(front_s * 0.96, 0.41, 0.52))
    arm_cfgs["arm_back"] = {
        "shoulderSocketX": arm_pivots["arm_back"][0],
        "shoulderSocketY": arm_pivots["arm_back"][1],
        "stageScale": round(back_s, 4),
        "opaqueBounds512": bounds_512["arm_back"],
    }
    arm_cfgs["arm_front"] = {
        "shoulderSocketX": arm_pivots["arm_front"][0],
        "shoulderSocketY": arm_pivots["arm_front"][1],
        "stageScale": round(front_s, 4),
        "opaqueBounds512": bounds_512["arm_front"],
    }

    # --- 4) LOWER BODY (`2_lower_body`, striding 3/4-RIGHT!) ---
    l_fg = (sprites_512["lower_body"][:, :, 3] > 80).astype(np.uint8)
    lys, lxs = np.where(l_fg > 0)
    ly0, ly1 = int(lys.min()), int(lys.max())
    lx0, lx1 = int(lxs.min()), int(lxs.max())
    lw = float(max(80, lx1 - lx0 + 1))

    l_solid = flood_solid_mask_512(l_fg)
    k15_l = cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (15, 15))
    l_core = cv2.erode(l_solid, k15_l)
    if l_core.sum() < 200:
        l_core = l_solid

    if locomotion in ("quadruped_centaur_34", "quadruped_centaur"):
        x_apex_min = max(0, int(round(lx0 + 0.71 * lw)))
        x_apex_max = min(512, int(round(lx0 + 0.96 * lw)))
        dome_ys, dome_xs = np.where(l_core[:, x_apex_min:x_apex_max] > 0)
        if len(dome_ys) > 0:
            dome_top_y = int(dome_ys.min())
            top_band_xs = dome_xs[dome_ys <= dome_top_y + 10] + x_apex_min
            dome_apex_x = int(round(float(np.median(top_band_xs))))
        else:
            dome_top_y = ly0
            dome_apex_x = int(round(lx0 + 0.76 * lw))

        x_chord_min = max(0, dome_apex_x - 115)
        x_chord_max = min(512, dome_apex_x + 115)
        mound_mids = []
        mound_ws = []
        prev_w = None
        for dy in range(10, 56, 4):
            yy = min(511, dome_top_y + dy)
            row_m = l_core[yy, x_chord_min:x_chord_max]
            padded_r = np.concatenate([[0], row_m, [0]])
            starts = np.where((padded_r[1:] == 1) & (padded_r[:-1] == 0))[0]
            ends = np.where((padded_r[1:] == 0) & (padded_r[:-1] == 1))[0] - 1
            if len(starts) == 0:
                continue
            rel_apex = dome_apex_x - x_chord_min
            containing = [se for se in zip(starts, ends) if se[0] - 12 <= rel_apex <= se[1] + 12]
            s, e = max(containing if containing else zip(starts, ends), key=lambda se: se[1] - se[0])
            w_seg = float(e - s + 1) + 14.0
            if w_seg < 34.0:
                continue
            if prev_w is not None and dy >= 18 and w_seg > prev_w + 18.0:
                break
            mound_mids.append(float(x_chord_min) + 0.5 * float(s + e))
            mound_ws.append(w_seg)
            prev_w = w_seg

        hip_x = float(np.median(mound_mids[-4:])) if mound_mids else float(dome_apex_x)
        cup_w = float(np.clip(max(mound_ws) if mound_ws else 142.0, 118.0, 174.0))
        hip_depth = float(np.clip(0.35 * cup_w, 36.0, 60.0))
        hip_y = float(dome_top_y) + hip_depth
    else:
        if locomotion in ("arachnid_walker_34", "arachnid_insect"):
            x_scan_min = max(0, int(round(lx0 + 0.46 * lw)))
            x_scan_max = min(512, int(round(lx0 + 0.82 * lw)))
            dome_ys, _ = np.where(l_core[:, x_scan_min:x_scan_max] > 0)
            raw_top_y = int(dome_ys.min()) if len(dome_ys) > 0 else ly0
            dome_top_y = raw_top_y
            for probe_y in range(raw_top_y, min(511, raw_top_y + 180)):
                row_p = l_core[probe_y, x_scan_min:x_scan_max]
                pad_p = np.concatenate([[0], row_p, [0]])
                st_p = np.where((pad_p[1:] == 1) & (pad_p[:-1] == 0))[0]
                en_p = np.where((pad_p[1:] == 0) & (pad_p[:-1] == 1))[0] - 1
                if len(st_p) > 0 and max(en_p[i] - st_p[i] + 1 for i in range(len(st_p))) >= 40:
                    dome_top_y = max(raw_top_y, probe_y - 10)
                    break
        elif locomotion == "biped_34":
            # Locate upper pelvis dome apex in [0.30*lw .. 0.92*lw] (ignoring low left tails),
            # then scan a symmetric ±135px chord window around `dome_apex_x` so wide-stance
            # symmetric bipeds (Praetor-Lux, Morla-Kai, Campaniel) never clip their left waist dome!
            x_ap_min = max(0, int(round(lx0 + 0.30 * lw)))
            x_ap_max = min(512, int(round(lx0 + 0.92 * lw)))
            dome_ys, dome_xs = np.where(l_core[:, x_ap_min:x_ap_max] > 0)
            if len(dome_ys) > 0:
                dome_top_y = int(dome_ys.min())
                top_band_xs = dome_xs[dome_ys <= dome_top_y + 14] + x_ap_min
                dome_apex_x = int(round(float(np.median(top_band_xs))))
            else:
                dome_top_y = ly0
                dome_apex_x = int(round(lx0 + 0.56 * lw))
            x_scan_min = max(0, dome_apex_x - 135)
            x_scan_max = min(512, dome_apex_x + 135)
        else:
            x_scan_min = max(0, int(round(lx0 + 0.24 * lw)))
            x_scan_max = min(512, int(round(lx0 + 0.88 * lw)))
            dome_ys, _ = np.where(l_core[:, x_scan_min:x_scan_max] > 0)
            raw_top_y = int(dome_ys.min()) if len(dome_ys) > 0 else ly0
            dome_top_y = raw_top_y
            for probe_y in range(raw_top_y, min(511, raw_top_y + 180)):
                row_p = l_core[probe_y, x_scan_min:x_scan_max]
                pad_p = np.concatenate([[0], row_p, [0]])
                st_p = np.where((pad_p[1:] == 1) & (pad_p[:-1] == 0))[0]
                en_p = np.where((pad_p[1:] == 0) & (pad_p[:-1] == 1))[0] - 1
                if len(st_p) > 0 and max(en_p[i] - st_p[i] + 1 for i in range(len(st_p))) >= 40:
                    dome_top_y = max(raw_top_y, probe_y - 10)
                    break

        mound_mids = []
        mound_ws = []
        probe_dys = (12, 20, 28, 36) if locomotion != "biped_34" else (14, 24, 38, 52)
        for dy in probe_dys:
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

        hip_x = float(np.median(mound_mids[:4])) if mound_mids else (lx0 + 0.68 * lw)
        if locomotion in ("arachnid_walker_34", "arachnid_insect"):
            cup_w = float(np.clip(np.median(mound_ws) if mound_ws else 112.0, 92.0, 205.0))
            hip_depth = 40.0
        elif locomotion == "biped_34" and len(mound_ws) >= 3 and (max(mound_ws) - mound_ws[0] >= 16.0):
            cup_w = float(np.clip(np.percentile(mound_ws, 88), 118.0, 184.0))
            hip_depth = float(np.clip(0.47 * cup_w, 48.0, 86.0))
        else:
            cup_w = float(np.clip(np.median(mound_ws[:4]) if mound_ws else 132.0, 96.0, 205.0))
            hip_depth = 30.0
        hip_y = float(dome_top_y) + hip_depth

    leg_h_below_hip = float(max(90.0, float(ly1) - hip_y))
    own_waist_stage_w = clamped_waist_w512 * torso_scale
    mass_hip_w = BASE_PELVIS_COLLAR_STAGE_W * float(np.clip(mass_mult / 1.20, 0.86, 1.16))
    natural_hip_stage_w = float(np.clip(0.50 * own_waist_stage_w + 0.50 * mass_hip_w, 66.0, 98.0))

    lb_cfg = {
        "locomotion": locomotion,
        "rimTopY": round(float(dome_top_y), 1),
        "bowlBottomY": round(float(dome_top_y + 20.0), 1),
        "hipSocketX": round(hip_x, 1),
        "hipSocketY": round(hip_y, 1),
        "cupOuterWidth": round(cup_w, 1),
        "naturalHipStageWidth": round(natural_hip_stage_w, 1),
        "legHeightBelowHip": round(leg_h_below_hip, 1),
        "massMultiplier": mass_mult,
        "collarTaper": 1.0,
        "isHovering": locomotion in ("hover_rings_smoke_34", "hover_insect"),
        "opaqueBounds512": bounds_512["lower_body"],
    }

    return {
        "raceSlug": "",
        "locomotion": locomotion,
        "isHeroFirstPure1to1": True,
        "spriteNativeSize": HIDPI_SPRITE_SIZE,
        "head": head_cfg,
        "torso": torso_cfg,
        "arm_back": arm_cfgs["arm_back"],
        "arm_front": arm_cfgs["arm_front"],
        "lower_body": lb_cfg,
    }


def compute_clamped_head_scale_v71(hc: Dict[str, Any], tc: Dict[str, Any], base_ts: float) -> float:
    """
    Rig-v7.1 Hard 1:7.8 Head-to-Torso Proportion Clamp:
    Ensures the anatomical skull/face core sits strictly within 38%..44.5% of pure torso spine height
    and <= 61% of pure torso shoulder width (without armor wings/smoke), regardless of mix!
    """
    base_spine_h = max(88.0, float(tc.get("anatomicalSpineH512", tc["waistPlug"]["seatY"] - tc["neckCollarSocket"]["y"])) * base_ts)
    base_core_sh_w = max(84.0, float(tc.get("coreShoulderWidth512", 240.0)) * base_ts)
    skull_h = max(85.0, float(hc.get("skullCoreH512", 160.0)))
    skull_w = max(80.0, float(hc.get("skullCoreW512", 150.0)))

    min_hs = (0.38 * base_spine_h) / skull_h
    max_hs_h = (0.445 * base_spine_h) / skull_h
    max_hs_w = (0.61 * base_core_sh_w) / skull_w
    max_hs = max(min_hs, min(max_hs_h, max_hs_w))
    return float(np.clip(float(hc["stageScale"]), min_hs, max_hs))


def compute_hip_coupled_upper_scale_v71(tc: Dict[str, Any], lc: Dict[str, Any], base_ts: float) -> float:
    """
    Rig-v7.1 Harmonious Hip-Coupled upperBodyGroup Scale (0.88x .. 1.15x):
    Scales torso + head + arm_front + arm_back uniformly to match the lower body's natural hip width!
    """
    base_torso_waist_w = max(52.0, float(tc["waistPlug"]["width"]) * base_ts)
    leg_nat_hip_w = float(lc.get("naturalHipStageWidth", BASE_PELVIS_COLLAR_STAGE_W))
    return float(np.clip((leg_nat_hip_w / base_torso_waist_w) ** 0.65, 0.88, 1.15))


def compose_hidpi_1024_stage(
    active_map: Dict[str, Any],
    head_arch: str,
    torso_arch: str,
    arms_arch: str,
    legs_arch: str,
    parts_dir: str = PARTS_DIR,
    with_spotlight: bool = True,
) -> Image.Image:
    """
    Exact 1024x1024 HiDPI mirror of `ChimeraRenderer.tsx` Rig-v7.1 (`2.0x` of the 512-unit stage!)
    for lossless PNG overview boards & 200%-zoom visual self-inspection!
    """
    STAGE = 1024
    U = 2.0  # 1024 / 512

    h_e = active_map[head_arch]
    t_e = active_map[torso_arch]
    a_e = active_map[arms_arch]
    l_e = active_map[legs_arch]

    def load_webp(rslug: str, layer: str, aid: str) -> Image.Image:
        p = os.path.join(parts_dir, f"part_{rslug}_{layer}_{aid}.webp")
        return Image.open(p).convert("RGBA")

    im_ab = load_webp(a_e["raceSlug"], "arm_back", arms_arch)
    im_lb = load_webp(l_e["raceSlug"], "lower_body", legs_arch)
    im_to = load_webp(t_e["raceSlug"], "torso", torso_arch)
    im_hd = load_webp(h_e["raceSlug"], "head", head_arch)
    im_af = load_webp(a_e["raceSlug"], "arm_front", arms_arch)

    tc = t_e["torso"]
    lc = l_e["lower_body"]
    hc = h_e["head"]
    base_ts = float(tc["stageScale"])
    upper_scale = compute_hip_coupled_upper_scale_v71(tc, lc, base_ts)
    ts = base_ts * upper_scale

    t_dw = round(512.0 * ts)
    t_dx = round(CANONICAL_COLLAR_STAGE_X - tc["neckCollarSocket"]["x"] * ts)
    t_dy = round(CANONICAL_COLLAR_STAGE_Y - tc["neckCollarSocket"]["y"] * ts)

    collar_wx = t_dx + tc["neckCollarSocket"]["x"] * ts
    collar_wy = t_dy + tc["neckCollarSocket"]["y"] * ts
    front_sh_wx = t_dx + tc["frontShoulderSocket"]["x"] * ts
    front_sh_wy = t_dy + tc["frontShoulderSocket"]["y"] * ts
    back_sh_wx = t_dx + tc["backShoulderSocket"]["x"] * ts
    back_sh_wy = t_dy + tc["backShoulderSocket"]["y"] * ts
    waist_wx = t_dx + tc["waistPlug"]["x"] * ts
    waist_wy = t_dy + tc["waistPlug"]["seatY"] * ts
    waist_ww = tc["waistPlug"]["width"] * ts

    # Leg placement (512 stage units)
    is_quad = lc["locomotion"] in (
        "quadruped_centaur_34",
        "quadruped_centaur",
        "arachnid_walker_34",
        "arachnid_insect",
        "tracked_crawler_34",
        "tracked_mech",
    )
    target_ww = (
        0.60 * waist_ww + 0.40 * BASE_PELVIS_COLLAR_STAGE_W
        if is_quad
        else 0.45 * waist_ww + 0.55 * BASE_PELVIS_COLLAR_STAGE_W
    )
    l_scale = (target_ww / max(54.0, float(lc["cupOuterWidth"]))) * float(lc["massMultiplier"])
    if lc["locomotion"] in ("quadruped_centaur_34", "quadruped_centaur") and lc.get("legHeightBelowHip", 0) > 80:
        min_qh = max(216.0, 1.84 * waist_ww)
        l_scale = max(l_scale, min_qh / float(lc["legHeightBelowHip"]))

    l_dw = round(512.0 * l_scale)
    l_dx = round(waist_wx - lc["hipSocketX"] * l_scale)
    l_dy = round(waist_wy - lc["hipSocketY"] * l_scale)

    # Head placement (Rig-v7.1 1:7.8 Hard Torso Clamp * Hip-Coupled upperBodyScale!)
    base_hs = compute_clamped_head_scale_v71(hc, tc, base_ts)
    hs = base_hs * upper_scale
    h_dw = round(512.0 * hs)
    h_dx = round(collar_wx - hc["neckPlugX"] * hs)
    h_dy = round(collar_wy - hc["neckPlugY"] * hs)

    # Arms placement (uniformly coupled with upperBodyScale!)
    afc = a_e["arm_front"]
    afs = float(afc["stageScale"]) * upper_scale
    af_dw = round(512.0 * afs)
    af_dx = round(front_sh_wx - afc["shoulderSocketX"] * afs)
    af_dy = round(front_sh_wy - afc["shoulderSocketY"] * afs)

    abc = a_e["arm_back"]
    abs_s = float(abc["stageScale"]) * upper_scale
    ab_dw = round(512.0 * abs_s)
    ab_dx = round(back_sh_wx - abc["shoulderSocketX"] * abs_s)
    ab_dy = round(back_sh_wy - abc["shoulderSocketY"] * abs_s)

    # Paint order mirrors `ChimeraRenderer.tsx` DOM hierarchy:
    # stationary `lower_body` underneath `upperBodyGroup` (`arm_back` -> `torso` -> `head` -> `arm_front`)!
    layers = [
        ("lower_body", im_lb, l_dx, l_dy, l_dw, lc["opaqueBounds512"]),
        ("arm_back", im_ab, ab_dx, ab_dy, ab_dw, abc["opaqueBounds512"]),
        ("torso", im_to, t_dx, t_dy, t_dw, tc["opaqueBounds512"]),
        ("head", im_hd, h_dx, h_dy, h_dw, hc["opaqueBounds512"]),
        ("arm_front", im_af, af_dx, af_dy, af_dw, afc["opaqueBounds512"]),
    ]

    min_l, min_t, max_r, max_b = 1e9, 1e9, -1e9, -1e9
    for _, _, dx, dy, dw, ob in layers:
        s = dw / 512.0
        min_l = min(min_l, dx + ob["sx"] * s)
        min_t = min(min_t, dy + ob["sy"] * s)
        max_r = max(max_r, dx + (ob["sx"] + ob["sw"]) * s)
        max_b = max(max_b, dy + (ob["sy"] + ob["sh"]) * s)

    safe_l, safe_r, safe_t = 22.0, 490.0, 22.0
    safe_b = 454.0 if lc.get("isHovering") else 486.0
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

    if with_spotlight:
        yy, xx = np.mgrid[0:STAGE, 0:STAGE].astype(np.float32)
        rr = np.sqrt(((xx - STAGE * 0.50) / (STAGE * 0.56)) ** 2 + ((yy - STAGE * 0.48) / (STAGE * 0.54)) ** 2)
        t_rad = np.clip(rr, 0.0, 1.0)[:, :, None]
        c_mid = np.array([30.0, 35.0, 45.0], dtype=np.float32)
        c_edge = np.array([7.0, 8.0, 11.0], dtype=np.float32)
        bg_rgb = np.round(c_mid * (1.0 - t_rad) + c_edge * t_rad).astype(np.uint8)
        bg_rgba = np.dstack([bg_rgb, np.full((STAGE, STAGE), 255, dtype=np.uint8)])
        stage = Image.fromarray(bg_rgba, mode="RGBA")
    else:
        stage = Image.new("RGBA", (STAGE, STAGE), (7, 8, 11, 255))

    foot_cx = int(round((0.5 * (min_l + max_r) * fit_s + off_x) * U))
    foot_cy = int(round((max_b * fit_s + off_y) * U))
    foot_rx = int(round(max(85.0, 0.40 * uw * fit_s) * U))
    foot_ry = int(round((18.0 if lc.get("isHovering") else 28.0) * U))
    sh_layer = np.zeros((STAGE, STAGE, 4), dtype=np.uint8)
    yy_s, xx_s = np.mgrid[0:STAGE, 0:STAGE].astype(np.float32)
    ell_d = ((xx_s - foot_cx) / max(10.0, float(foot_rx))) ** 2 + ((yy_s - foot_cy) / max(6.0, float(foot_ry))) ** 2
    sh_a = np.clip((1.0 - np.sqrt(ell_d)) * (0.42 if lc.get("isHovering") else 0.64), 0.0, 0.64)
    sh_layer[:, :, 3] = np.round(sh_a * 255.0).astype(np.uint8)
    stage.alpha_composite(Image.fromarray(sh_layer, mode="RGBA"))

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
        sh_rgba[:, :, 3] = np.round(np.array(sh_im).astype(np.float32) * 0.48).astype(np.uint8)
        stage.alpha_composite(Image.fromarray(sh_rgba, mode="RGBA"), dest=(fdx, fdy + 5))
        stage.alpha_composite(part_im, dest=(fdx, fdy))

    return stage


def render_lossless_png_board(
    active_map: Dict[str, Any],
    title: str,
    panels: List[Tuple[str, str, str, str, str]],
    out_png_path: str,
    cols: int = 4,
    cell: int = 620,
    parts_dir: str = PARTS_DIR,
    with_spotlight: bool = True,
) -> None:
    rows = math.ceil(len(panels) / cols)
    board = Image.new("RGB", (cols * cell, rows * (cell + 42) + 58), (7, 8, 11))
    draw = ImageDraw.Draw(board)
    draw.text((24, 18), title, fill=(242, 209, 132))

    for idx, (lbl, ha, ta, aa, la) in enumerate(panels):
        r, c = divmod(idx, cols)
        ox = c * cell + 14
        oy = r * (cell + 42) + 54
        st = compose_hidpi_1024_stage(
            active_map, ha, ta, aa, la, parts_dir=parts_dir, with_spotlight=with_spotlight
        ).resize((cell - 28, cell - 28), Image.LANCZOS)
        board.paste(st.convert("RGB"), (ox, oy + 22))
        draw.rectangle([ox, oy + 22, ox + cell - 28, oy + 22 + cell - 28], outline=(186, 148, 80), width=2)
        draw.text((ox + 4, oy + 2), lbl, fill=(228, 218, 196))

    board.save(out_png_path, format="PNG", optimize=True)
    print(f"Saved lossless PNG board: {out_png_path}")


def process_hero_entry_v7(
    hero: Dict[str, Any],
    session: Any,
    parts_dir: str = PARTS_DIR,
    force_reslice: bool = True,
) -> Dict[str, Any]:
    aid = hero["archetypeId"]
    rslug = hero["raceSlug"]
    layers = ("arm_back", "lower_body", "torso", "head", "arm_front")

    all_exist = (not force_reslice) and all(
        os.path.exists(os.path.join(parts_dir, f"part_{rslug}_{layer}_{aid}.webp"))
        and os.path.exists(os.path.join(parts_dir, f"part_{rslug}_{layer}_{aid}_thumb.webp"))
        for layer in layers
    )

    if all_exist:
        sprites_1024 = {}
        for layer in layers:
            webp_path = os.path.join(parts_dir, f"part_{rslug}_{layer}_{aid}.webp")
            arr_raw = np.array(Image.open(webp_path).convert("RGBA"))
            arr_clean = purge_enclosed_gray_ring_holes_hidpi(arr_raw)
            if not np.array_equal(arr_raw[:, :, 3], arr_clean[:, :, 3]):
                Image.fromarray(arr_clean, mode="RGBA").save(
                    webp_path, format="WEBP", quality=92, alpha_quality=96, method=4
                )
            sprites_1024[layer] = arr_clean
    else:
        print(f"[RIG-V7.1 CRISP WEBP] Slicing {hero['heroName']} ({aid}) -> 1024x1024 WebP + 160x160 Thumb...")
        sheet_im = Image.open(hero["sheet"]).convert("RGB")
        if sheet_im.size != (1872, 1248):
            sheet_im = sheet_im.resize((1872, 1248), Image.LANCZOS)
        sheet_rgba = extract_full_sheet_clean_rgba_v7(np.array(sheet_im), session)
        sprites_1024 = segment_5_islands_hidpi_1024(sheet_rgba, aid)

        for layer, arr_1024 in sprites_1024.items():
            webp_path = os.path.join(parts_dir, f"part_{rslug}_{layer}_{aid}.webp")
            thumb_path = os.path.join(parts_dir, f"part_{rslug}_{layer}_{aid}_thumb.webp")
            Image.fromarray(arr_1024, mode="RGBA").save(
                webp_path, format="WEBP", quality=92, alpha_quality=96, method=4
            )
            build_160_thumbnail_rgba(arr_1024).save(
                thumb_path, format="WEBP", quality=85, alpha_quality=92, method=4
            )

    cfg = compute_hero_sockets_v7(sprites_1024, aid, hero["locomotion"], hero["massMultiplier"])
    cfg["raceSlug"] = rslug
    return cfg


def main(reslice_ids: Optional[set] = None) -> None:
    os.makedirs(PARTS_DIR, exist_ok=True)
    for old_png in glob.glob(os.path.join(PARTS_DIR, "*.png")):
        os.remove(old_png)

    with open(SOCKETS_PATH, "r", encoding="utf-8") as f:
        sockets_doc = json.load(f)

    session = new_session("isnet-general-use")
    active_map: Dict[str, Any] = {}

    for hero in HERO_MANIFEST_V7:
        aid = hero["archetypeId"]
        must_reslice = bool(reslice_ids and aid in reslice_ids)
        active_map[aid] = process_hero_entry_v7(hero, session, parts_dir=PARTS_DIR, force_reslice=must_reslice)

    sockets_doc["version"] = "ashfall-34-5layer-v7.1-heroic-proportions"
    sockets_doc["active5LayerArchetypes"] = active_map
    with open(SOCKETS_PATH, "w", encoding="utf-8") as f:
        json.dump(sockets_doc, f, indent=2, ensure_ascii=False)
    print(f"Updated {SOCKETS_PATH} with {len(active_map)} Rig-v7.1 HiDPI WebP heroes!")

    # 1. FRAKTION 3/10 KOMPLETT · AQUATISCH (8 Reine Helden + 4 Extreme Quer-Mixe)
    render_lossless_png_board(
        active_map,
        "FRAKTION 3/10 KOMPLETT · AQUATISCH (RIG-V7.1 · 8 HERO-FIRST HELDEN + 4 EXTREME QUER-MIXE)",
        [
            ("1. KÄPT'N BARNABY (Tiefsee-Anglerfisch-Korsar)", "tiefseeanglerfisch", "tiefseeanglerfisch", "tiefseeanglerfisch", "tiefseeanglerfisch"),
            ("2. KAISERIN NEREIA (Perlmutt-Koi-Meereskaiserin)", "muraene", "muraene", "muraene", "muraene"),
            ("3. ORAKEL AURELIA (Biolumineszenz-Quallen-Seherin)", "qualle", "qualle", "qualle", "qualle"),
            ("4. RITTER LOTL (Axolotl- & Kugelfisch-Knappe)", "axolotl", "axolotl", "axolotl", "axolotl"),
            ("5. URAHN MORLA-KAI (Ur-Meeresschildkröten-Mönch)", "panzerschildkroete", "panzerschildkroete", "panzerschildkroete", "panzerschildkroete"),
            ("6. KASTELLAN KRUSTALLOS (Königskrabben-Festung)", "koenigskrabbe", "koenigskrabbe", "koenigskrabbe", "koenigskrabbe"),
            ("7. ABGRUNDLORD CHARYBDOR (Kraken-Hohepriester)", "riesenkrake", "riesenkrake", "riesenkrake", "riesenkrake"),
            ("8. GROSSADMIRAL CARCHAROS (Weißer-Hai-Henker)", "weisserhai", "weisserhai", "weisserhai", "weisserhai"),
            ("MIX I: Lotl-Axolotl + Aurelia-Korsett + Nereia-Szepter + Königskrabbe", "axolotl", "qualle", "muraene", "koenigskrabbe"),
            ("MIX II: Charybdor-Krake + Barnaby-Mantel + Carcharos-Säbel + Kavir-Löwe", "riesenkrake", "tiefseeanglerfisch", "weisserhai", "loewe"),
            ("MIX III: Morla-Kai-Kopf + Krustallos-Panzer + Morla-Anker + Kraken-Tentakel", "panzerschildkroete", "koenigskrabbe", "panzerschildkroete", "riesenkrake"),
            ("MIX IV: Aurelia-Qualle + Vespira-Korsett + Barnaby-Harpune + Koi-Naga", "qualle", "gottesanbeterin", "tiefseeanglerfisch", "muraene"),
        ],
        os.path.join(ART_DIR, "rig_v71_aquatisch_8heroes_and_4mixes_showcase.png"),
        cols=4,
        cell=620,
        with_spotlight=True,
    )

    # 2. FRAKTION 4/10 KOMPLETT · HIMMLISCH (8 Reine Helden + 4 Extreme Quer-Mixe)
    render_lossless_png_board(
        active_map,
        "FRAKTION 4/10 KOMPLETT · HIMMLISCH (RIG-V7.1 · 8 HERO-FIRST HELDEN + 4 EXTREME QUER-MIXE)",
        [
            ("1. ASTRAEA (Astral-Porzellan-Sphinx)", "alabastereinhorn", "alabastereinhorn", "alabastereinhorn", "alabastereinhorn"),
            ("2. THRONWÄCHTER OPHANIEL (Ophanim-Ringwächter)", "ophanimseraph", "ophanimseraph", "ophanimseraph", "ophanimseraph"),
            ("3. KANTOR CAMPANIEL (Heiligtums-Glockenwächter)", "glockenwaechter", "glockenwaechter", "glockenwaechter", "glockenwaechter"),
            ("4. STERNENHIRSCH AURELION (Weißer Astral-Zentaur)", "lichthirsch", "lichthirsch", "lichthirsch", "lichthirsch"),
            ("5. ARCHIVARIN NOCTUA (Porzellan-Schleiereule)", "porzellaneule", "porzellaneule", "porzellaneule", "porzellaneule"),
            ("6. RICHTER PRAETOR-LUX (Carrara-Marmor-Koloss)", "marmorkoloss", "marmorkoloss", "marmorkoloss", "marmorkoloss"),
            ("7. SERAPH SOLARIA (Sonnenphönix-Walküre)", "sonnenphoenix", "sonnenphoenix", "sonnenphoenix", "sonnenphoenix"),
            ("8. INQUISITOR EKLIPSION (Eklipsen-Thronläufer)", "erzengelmonarch", "erzengelmonarch", "erzengelmonarch", "erzengelmonarch"),
            ("MIX I: Aurelion-Hirsch + Aurelia-Korsett + Solaria-Glefe + Weißer Hirsch", "lichthirsch", "qualle", "sonnenphoenix", "lichthirsch"),
            ("MIX II: Ophaniel-Ringe + Campaniel-Orgel + Praetor-Waage + Eklipsen-Spinne", "ophanimseraph", "glockenwaechter", "marmorkoloss", "erzengelmonarch"),
            ("MIX III: Noctua-Eule + Solaria-Phönix + Aurelion-Harfe + Quallen-Schweber", "porzellaneule", "sonnenphoenix", "lichthirsch", "qualle"),
            ("MIX IV: Praetor-Marmor + Eklipsion-Rumpf + Campaniel-Kolben + Ganeshvara-Elefant", "marmorkoloss", "erzengelmonarch", "glockenwaechter", "elefant"),
        ],
        os.path.join(ART_DIR, "rig_v71_himmlisch_8heroes_and_4mixes_showcase.png"),
        cols=4,
        cell=620,
        with_spotlight=True,
    )

    # 3. PURE-BLACK (#07080B, NO SPOTLIGHT) CUTOUT & RING-ISLAND SELF-AUDIT BOARD
    render_lossless_png_board(
        active_map,
        "PURE-BLACK 200%-ZOOM FREISTELLUNGS- & RING-INSEL-AUDIT (AQUATISCH & HIMMLISCH)",
        [
            ("Ophaniel (Ringe & Rauchfass-Ketten)", "ophanimseraph", "ophanimseraph", "ophanimseraph", "ophanimseraph"),
            ("Campaniel (Orgelpfeifen & Maßwerk-Schild)", "glockenwaechter", "glockenwaechter", "glockenwaechter", "glockenwaechter"),
            ("Aurelion (Geweih-Sterne & Harfen-Saiten)", "lichthirsch", "lichthirsch", "lichthirsch", "lichthirsch"),
            ("Eklipsion (Eklipsen-Krone & Buch-Ketten)", "erzengelmonarch", "erzengelmonarch", "erzengelmonarch", "erzengelmonarch"),
            ("Praetor-Lux (Urteilswaagen-Ketten)", "marmorkoloss", "marmorkoloss", "marmorkoloss", "marmorkoloss"),
            ("Nereia (Perlenkrone & Laternen-Ketten)", "muraene", "muraene", "muraene", "muraene"),
            ("Charybdor (Laternenring & Tentakel-Lücken)", "riesenkrake", "riesenkrake", "riesenkrake", "riesenkrake"),
            ("Carcharos (Ankerkette & Säbelkorb)", "weisserhai", "weisserhai", "weisserhai", "weisserhai"),
        ],
        os.path.join(ART_DIR, "rig_v71_aquatisch_himmlisch_pureblack_audit.png"),
        cols=4,
        cell=640,
        with_spotlight=False,
    )


if __name__ == "__main__":
    import sys
    force_set = set(sys.argv[1:]) if len(sys.argv) > 1 else None
    main(reslice_ids=force_set)
