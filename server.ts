import 'dotenv/config';
import express from 'express';
import path from 'path';
import { GoogleGenAI } from '@google/genai';
import {
  finalizeSafeFantasyPrompt,
  GLOBAL_CONCEPT_ART_STYLE_BASE,
  resolveCleanArchetypeVisual,
  sanitizeFantasyPromptText,
  SIMPLIFIED_SAFE_FANTASY_STYLE_BASE,
} from './src/promptSanitizer';

const MODEL_ID = 'gemini-nano-banana-3' as const;

interface GeneratePartSpriteItem {
  cellIndex: number;
  partId: string;
  archetypeId?: string;
  partName?: string;
  archetypeName?: string;
  race: string;
  zone: 'head' | 'torso' | 'arms' | 'legs';
  stars: 3 | 4 | 5;
  visualPrompt: string;
}

interface GeneratePartSpritesRequestBody {
  gridSize?: 1 | 2 | 3;
  parts?: GeneratePartSpriteItem[];
}

interface GenerateCharacterSheetSlotInput {
  partId?: string;
  partName?: string;
  visualPrompt: string;
}

interface GenerateCharacterSheetRequestBody {
  archetypeId?: string;
  archetypeName?: string;
  race?: string;
  stars?: 3 | 4 | 5;
  materialIdentity?: string;
  parts?: {
    head: GenerateCharacterSheetSlotInput;
    torso: GenerateCharacterSheetSlotInput;
    arms: GenerateCharacterSheetSlotInput;
    legs: GenerateCharacterSheetSlotInput;
  };
}

interface FusePartPayload {
  zone: 'head' | 'torso' | 'arms' | 'legs';
  partId?: string;
  setId?: string;
  archetypeId?: string;
  name?: string;
  archetypeName?: string;
  race: string;
  stars: 3 | 4 | 5;
  level: number;
  visualPrompt?: string;
  thumbDataUrl?: string;
}

interface FuseCreatureRequestBody {
  comboKey?: string;
  forceRegenerate?: boolean;
  parts?: {
    head: FusePartPayload;
    torso: FusePartPayload;
    arms: FusePartPayload;
    legs: FusePartPayload;
  };
}

interface GenerateMonsterCardRequestBody {
  archetypeId?: string;
  creatureName?: string;
  race?: string;
  stars?: 3 | 4 | 5;
  materialIdentity?: string;
  forceRegenerate?: boolean;
  parts?: {
    head: { partId?: string; partName?: string; visualPrompt: string };
    torso: { partId?: string; partName?: string; visualPrompt: string };
    arms: { partId?: string; partName?: string; visualPrompt: string };
    legs: { partId?: string; partName?: string; visualPrompt: string };
  };
}

interface CachedServerImage {
  mimeType: string;
  base64Data: string;
  generatedAt: number;
}

const serverFusionCache = new Map<string, CachedServerImage>();
const MAX_SERVER_CACHE_ENTRIES = 64;

function createImageBetaClient(apiKey: string): GoogleGenAI {
  return new GoogleGenAI({
    apiKey,
    apiVersion: 'v1beta',
    httpOptions: {
      timeout: 180_000,
      headers: { 'User-Agent': 'aistudio-build' },
    },
  });
}

function stripDataUrlPrefix(
  dataUrl: string | undefined
): { mimeType: string; data: string } | null {
  if (!dataUrl || typeof dataUrl !== 'string') return null;
  const match = dataUrl.match(/^data:(image\/[a-zA-Z0-9.+-]+);base64,(.+)$/);
  if (!match) return null;
  return { mimeType: match[1], data: match[2] };
}

function cleanVisualSlotDescription(
  rawVisualPrompt: string | undefined,
  fallbackVisual: string
): string {
  const sanitized = sanitizeFantasyPromptText(rawVisualPrompt);
  return sanitized.length > 0 ? sanitized : fallbackVisual;
}

function formatHolisticFeatureForChimera(part: FusePartPayload): string {
  const fallbackArchetype = resolveCleanArchetypeVisual({
    archetypeId: part.archetypeId,
    partId: part.partId,
    race: part.race,
    stars: part.stars,
  });

  const cleanVisual = cleanVisualSlotDescription(
    part.visualPrompt,
    fallbackArchetype
  );

  let tierAccent = '';
  if (part.stars === 5 || part.level >= 5) {
    tierAccent = ' adorned with masterwork gilded bronze trim and warm glowing amber runes';
  } else if (part.stars === 4 || part.level >= 2) {
    tierAccent = ' reinforced with ornate dark-bronze plating';
  }

  return `${cleanVisual}${tierAccent}`;
}

function describeEquipmentCardEmblemFocus(
  zone: 'head' | 'torso' | 'arms' | 'legs'
): string {
  switch (zone) {
    case 'head':
      return 'an iconic fantasy helm-crest & creature portrait bust emblem with armored collar crest in 3/4 view';
    case 'torso':
      return 'an iconic fantasy breastplate cuirass, shoulder pauldrons & dorsal mantle emblem in 3/4 view';
    case 'arms':
      return 'an iconic matched pair of left and right fantasy battle gauntlets & claw vambraces side-by-side in dynamic 3/4 view';
    case 'legs':
      return 'an iconic pair of fantasy war-greaves & armored lower stance standing firmly on cracked glowing-ember stone';
  }
}

function buildPartSpritePrompt(
  gridSize: 1 | 2 | 3,
  parts: GeneratePartSpriteItem[]
): string {
  if (gridSize === 1) {
    const p = parts[0];
    const fallbackVisual = resolveCleanArchetypeVisual({
      archetypeId: p.archetypeId,
      partId: p.partId,
      race: p.race,
      stars: p.stars,
    });
    const cleanVisual = cleanVisualSlotDescription(
      p.visualPrompt,
      fallbackVisual
    );
    return finalizeSafeFantasyPrompt(
      [
        GLOBAL_CONCEPT_ART_STYLE_BASE,
        '',
        'Illustrate ONE epic fantasy RPG equipment/crest card artwork:',
        `- VISUAL MOTIF (${p.stars}★ tier): ${cleanVisual}.`,
        `- CARD SUBJECT FOCUS: Draw ${describeEquipmentCardEmblemFocus(p.zone)}.`,
        '- SCENE & LIGHTING: Center the subject monumentally inside the 1:1 square frame with bold chunky proportions, crisp dark inked contours, hand-painted textures, warm amber and ember rim lighting, floating sparks, and a dark smoky ashen wasteland background with cracked glowing-ember stone below. Zero borders.',
      ].join('\n')
    );
  }

  const totalCells = gridSize * gridSize;
  const pct = gridSize === 2 ? '50%' : '33.333%';
  const cellLines: string[] = [];

  for (let idx = 0; idx < totalCells; idx++) {
    const row = Math.floor(idx / gridSize) + 1;
    const col = (idx % gridSize) + 1;
    const item = parts[idx];
    if (item) {
      const fallbackVisual = resolveCleanArchetypeVisual({
        archetypeId: item.archetypeId,
        partId: item.partId,
        race: item.race,
        stars: item.stars,
      });
      const cleanVisual = cleanVisualSlotDescription(
        item.visualPrompt,
        fallbackVisual
      );
      cellLines.push(
        `- TILE [Row ${row}, Column ${col}]: ${cleanVisual}. Depict ${describeEquipmentCardEmblemFocus(item.zone)}, centered inside its full-bleed dark smoky ashen wasteland & cracked glowing-ember stone background.`
      );
    } else {
      cellLines.push(
        `- TILE [Row ${row}, Column ${col}]: UNOCCUPIED SOLID DARK CHARCOAL (#110d0a) BLANK TILE — leave empty.`
      );
    }
  }

  return finalizeSafeFantasyPrompt(
    [
      GLOBAL_CONCEPT_ART_STYLE_BASE,
      '',
      `Create a mathematically exact, frameless ${gridSize}x${gridSize} RPG card-art contact sheet (${totalCells} equal full-bleed square tiles, each tile occupying exactly ${pct} width by ${pct} height of the 1:1 square canvas).`,
      '',
      'EXACT TILE-BY-TILE VISUAL CONTENTS (ROW-MAJOR ORDER):',
      ...cellLines,
      '',
      `CRITICAL ${gridSize}x${gridSize} CONTACT-SHEET RULES FOR AUTOMATED SLICING:`,
      `1. Exact ${gridSize}x${gridSize} Quadrant Alignment: Keep every emblem strictly centered inside its assigned ${pct}x${pct} square tile with comfortable dark-smoke breathing room near tile edges so ZERO elements cross into neighboring tiles.`,
      '2. Full-Bleed Dark Ashen Wasteland Tiles & Zero Grid Lines: Every occupied tile is a complete full-bleed dark smoky ashen wasteland scene with cracked stone and subtle glowing embers at the bottom. Draw ZERO painted frames, ZERO divider lines, ZERO borders, and ZERO gutters between tiles.',
      '3. Distinct RPG Crest & Gear Focus: Each occupied tile depicts only its assigned helm-crest, cuirass, gauntlet pair, or greaves/stance with chunky proportions, crisp inked contours, rich painterly shading, and warm amber/ember rim lighting.',
    ].join('\n')
  );
}

function buildSimplifiedPartSpriteFallbackPrompt(
  gridSize: 1 | 2 | 3,
  parts: GeneratePartSpriteItem[]
): string {
  const simpleSlotFocus = (zone: GeneratePartSpriteItem['zone']) => {
    switch (zone) {
      case 'head':
        return 'ornate fantasy creature helm-crest and portrait bust emblem';
      case 'torso':
        return 'ornate fantasy chestplate cuirass and shoulder pauldrons';
      case 'arms':
        return 'matched pair of ornate fantasy battle gauntlets side-by-side';
      case 'legs':
        return 'ornate fantasy armored greaves and lower stance on glowing rune stone';
    }
  };

  if (gridSize === 1) {
    const p = parts[0];
    const archetype = resolveCleanArchetypeVisual({
      archetypeId: p.archetypeId,
      partId: p.partId,
      race: p.race,
      stars: p.stars,
    });
    return finalizeSafeFantasyPrompt(
      [
        SIMPLIFIED_SAFE_FANTASY_STYLE_BASE,
        `Illustrate one centered ${simpleSlotFocus(p.zone)} inspired by a ${archetype}, painted as an epic tabletop RPG equipment card illustration with warm amber lighting.`,
      ].join('\n\n')
    );
  }

  const totalCells = gridSize * gridSize;
  const pct = gridSize === 2 ? '50%' : '33.333%';
  const lines: string[] = [];
  for (let idx = 0; idx < totalCells; idx++) {
    const row = Math.floor(idx / gridSize) + 1;
    const col = (idx % gridSize) + 1;
    const item = parts[idx];
    if (item) {
      const archetype = resolveCleanArchetypeVisual({
        archetypeId: item.archetypeId,
        partId: item.partId,
        race: item.race,
        stars: item.stars,
      });
      lines.push(
        `- Tile [Row ${row}, Column ${col}]: ${simpleSlotFocus(item.zone)} themed after a ${archetype}, centered on a warm ember-lit stone backdrop.`
      );
    } else {
      lines.push(
        `- Tile [Row ${row}, Column ${col}]: solid dark charcoal (#110d0a) blank tile.`
      );
    }
  }

  return finalizeSafeFantasyPrompt(
    [
      SIMPLIFIED_SAFE_FANTASY_STYLE_BASE,
      `Create a frameless ${gridSize}x${gridSize} RPG equipment card contact sheet (${totalCells} equal ${pct}x${pct} square tiles, zero grid lines, zero borders):`,
      ...lines,
    ].join('\n')
  );
}

function buildUrCharacter2x2SheetPrompt(body: {
  archetypeId?: string;
  race: string;
  stars: 3 | 4 | 5;
  materialIdentity?: string;
  parts: NonNullable<GenerateCharacterSheetRequestBody['parts']>;
}): string {
  const fallbackArchetype = resolveCleanArchetypeVisual({
    archetypeId: body.archetypeId,
    partId: body.parts.head.partId,
    race: body.race,
    stars: body.stars,
  });

  const cleanMaterial = body.materialIdentity
    ? sanitizeFantasyPromptText(body.materialIdentity)
    : fallbackArchetype;

  const cleanHead = cleanVisualSlotDescription(
    body.parts.head.visualPrompt,
    `ornate helm-crest of a ${fallbackArchetype}`
  );
  const cleanTorso = cleanVisualSlotDescription(
    body.parts.torso.visualPrompt,
    `ornate chestplate cuirass of a ${fallbackArchetype}`
  );
  const cleanArms = cleanVisualSlotDescription(
    body.parts.arms.visualPrompt,
    `matched battle gauntlets of a ${fallbackArchetype}`
  );
  const cleanLegs = cleanVisualSlotDescription(
    body.parts.legs.visualPrompt,
    `armored war-greaves and lower stance of a ${fallbackArchetype}`
  );

  return finalizeSafeFantasyPrompt(
    [
      GLOBAL_CONCEPT_ART_STYLE_BASE,
      '',
      `Create a mathematically exact, frameless 2x2 RPG card-art crest & armor contact sheet (4 equal full-bleed square tiles, each exactly 50% width by 50% height of the 1:1 square canvas) for a ${body.stars}★ mythical fantasy guardian.`,
      `UNIFIED MATERIAL & PALETTE ACROSS ALL 4 TILES: ${cleanMaterial}.`,
      '',
      'EXACT 2x2 QUADRANT LAYOUT (3/4 HEROIC ORIENTATION):',
      `- TOP-LEFT TILE [0%-50% X, 0%-50% Y] — HELM / HEAD CREST: ${cleanHead}. Depict ${describeEquipmentCardEmblemFocus('head')} centered against a dark smoky ashen wasteland & glowing ember backdrop.`,
      `- TOP-RIGHT TILE [50%-100% X, 0%-50% Y] — CHEST ARMOR / TORSO: ${cleanTorso}. Depict ${describeEquipmentCardEmblemFocus('torso')} centered against a dark smoky ashen wasteland & glowing ember backdrop.`,
      `- BOTTOM-LEFT TILE [0%-50% X, 50%-100% Y] — GAUNTLETS / CLAWS: ${cleanArms}. Depict ${describeEquipmentCardEmblemFocus('arms')} centered against a dark smoky ashen wasteland & glowing ember backdrop.`,
      `- BOTTOM-RIGHT TILE [50%-100% X, 50%-100% Y] — GREAVES / LOWER STANCE: ${cleanLegs}. Depict ${describeEquipmentCardEmblemFocus('legs')} centered against a dark smoky wasteland backdrop.`,
      '',
      'CRITICAL 50%/50% SLICING RULES:',
      '1. Strict Quadrant Containment: Center each RPG emblem cleanly inside its own 50%x50% tile with smoky margin near the 50% centerlines so ZERO elements cross into adjacent tiles.',
      '2. Full-Bleed Dark Ashen Wasteland Background & Zero Lines: Draw ZERO divider lines, ZERO grid borders, ZERO card frames, and ZERO gutters.',
    ].join('\n')
  );
}

function buildSimplifiedUrCharacter2x2FallbackPrompt(body: {
  archetypeId?: string;
  race: string;
  stars: 3 | 4 | 5;
  parts: NonNullable<GenerateCharacterSheetRequestBody['parts']>;
}): string {
  const archetype = resolveCleanArchetypeVisual({
    archetypeId: body.archetypeId,
    partId: body.parts.head.partId,
    race: body.race,
    stars: body.stars,
  });

  return finalizeSafeFantasyPrompt(
    [
      SIMPLIFIED_SAFE_FANTASY_STYLE_BASE,
      `Create a frameless 2x2 tabletop RPG equipment set contact sheet (4 equal 50%x50% square tiles, zero divider lines) themed around a ${archetype}:`,
      '- Top-Left Tile: ornate creature helm-crest and portrait emblem.',
      '- Top-Right Tile: matching ornate fantasy breastplate cuirass and shoulder pauldrons.',
      '- Bottom-Left Tile: matching pair of ornate fantasy battle gauntlets.',
      '- Bottom-Right Tile: matching ornate armored greaves standing on warm ember-lit stone.',
    ].join('\n')
  );
}

function buildChimeraFusionInputBlocks(body: FuseCreatureRequestBody): Array<
  | { type: 'image'; mime_type: string; data: string }
  | { type: 'text'; text: string }
> {
  const parts = body.parts!;
  const blocks: Array<
    | { type: 'image'; mime_type: string; data: string }
    | { type: 'text'; text: string }
  > = [];

  const donorEntries: Array<{
    slotTag: 'HEAD CREST' | 'CHEST ARMOR / TORSO' | 'GAUNTLETS / CLAWS' | 'LEGS / STANCE';
    part: FusePartPayload;
  }> = [
    { slotTag: 'HEAD CREST', part: parts.head },
    { slotTag: 'CHEST ARMOR / TORSO', part: parts.torso },
    { slotTag: 'GAUNTLETS / CLAWS', part: parts.arms },
    { slotTag: 'LEGS / STANCE', part: parts.legs },
  ];

  const availableRefs = donorEntries
    .map((entry) => ({
      slotTag: entry.slotTag,
      parsedThumb: stripDataUrlPrefix(entry.part.thumbDataUrl),
    }))
    .filter(
      (
        item
      ): item is {
        slotTag: 'HEAD CREST' | 'CHEST ARMOR / TORSO' | 'GAUNTLETS / CLAWS' | 'LEGS / STANCE';
        parsedThumb: { mimeType: string; data: string };
      } => Boolean(item.parsedThumb)
    );

  if (availableRefs.length > 0) {
    blocks.push({
      type: 'text',
      text: 'Visual motif reference cards are provided below for surface texture and silhouette inspiration (paint ONE unified mythical fantasy chimera character as described below):',
    });

    for (const ref of availableRefs) {
      blocks.push({
        type: 'text',
        text: `VISUAL MOTIF REFERENCE (${ref.slotTag}):`,
      });
      blocks.push({
        type: 'image',
        mime_type: ref.parsedThumb.mimeType,
        data: ref.parsedThumb.data,
      });
    }
  }

  const headFeature = formatHolisticFeatureForChimera(parts.head);
  const chestFeature = formatHolisticFeatureForChimera(parts.torso);
  const gauntletsFeature = formatHolisticFeatureForChimera(parts.arms);
  const legsFeature = formatHolisticFeatureForChimera(parts.legs);

  const finalPrompt = finalizeSafeFantasyPrompt(
    [
      GLOBAL_CONCEPT_ART_STYLE_BASE,
      '',
      `Illustrate a unified mythical fantasy chimera character with ${headFeature}, ${chestFeature}, ${gauntletsFeature}, and ${legsFeature}.`,
      '',
      'UNIFIED MYTHICAL CHARACTER RULES:',
      '1. Holistic Fantasy Design: Paint one natural, cohesive mythical guardian where the head crest, chest armor/torso, gauntlets/claws, and legs/stance flow seamlessly together through overlapping armor pauldrons, runic belts, chains, fur ruffs, or ornate bone-crests.',
      '2. Unified Material & Color Grading: Harmonize all armor, scales, fur, and gear under a cohesive dark-fantasy palette with subtle glowing amber and ember energy accents and glowing eyes.',
      '3. Pose & Framing: Dynamic 3/4 heroic battle-ready stance facing left, grounded weight, full character visible from crown to feet.',
      '4. Background: Dark atmospheric ashen wasteland floor with cracked stone, subtle glowing embers, and dark smoky vignette background. Zero borders.',
    ].join('\n')
  );

  blocks.push({ type: 'text', text: finalPrompt });
  return blocks;
}

function buildSimplifiedChimeraFusionFallbackPrompt(
  body: FuseCreatureRequestBody
): string {
  const parts = body.parts!;
  const headArch = resolveCleanArchetypeVisual({
    archetypeId: parts.head.archetypeId,
    partId: parts.head.partId,
    race: parts.head.race,
    stars: parts.head.stars,
  });
  const torsoArch = resolveCleanArchetypeVisual({
    archetypeId: parts.torso.archetypeId,
    partId: parts.torso.partId,
    race: parts.torso.race,
    stars: parts.torso.stars,
  });
  const armsArch = resolveCleanArchetypeVisual({
    archetypeId: parts.arms.archetypeId,
    partId: parts.arms.partId,
    race: parts.arms.race,
    stars: parts.arms.stars,
  });
  const legsArch = resolveCleanArchetypeVisual({
    archetypeId: parts.legs.archetypeId,
    partId: parts.legs.partId,
    race: parts.legs.race,
    stars: parts.legs.stars,
  });

  return finalizeSafeFantasyPrompt(
    [
      SIMPLIFIED_SAFE_FANTASY_STYLE_BASE,
      `Illustrate a unified mythical fantasy chimera character with the helm-crest of a ${headArch}, the ornate chest armor of a ${torsoArch}, the battle gauntlets of a ${armsArch}, and the armored stance of a ${legsArch}.`,
      'Full character visible from crown to feet in a heroic 3/4 stance on warm ember-lit stone, united seamlessly with ornate bronze pauldrons and runic belts.',
    ].join('\n\n')
  );
}

function buildWholeMonsterCardPrompt(body: {
  archetypeId?: string;
  race: string;
  stars: 3 | 4 | 5;
  materialIdentity?: string;
  parts: NonNullable<GenerateMonsterCardRequestBody['parts']>;
}): string {
  const fallbackArchetype = resolveCleanArchetypeVisual({
    archetypeId: body.archetypeId,
    partId: body.parts.head.partId,
    race: body.race,
    stars: body.stars,
  });

  const cleanHead = cleanVisualSlotDescription(
    body.parts.head.visualPrompt,
    `crest of a ${fallbackArchetype}`
  );
  const cleanTorso = cleanVisualSlotDescription(
    body.parts.torso.visualPrompt,
    `cuirass of a ${fallbackArchetype}`
  );
  const cleanArms = cleanVisualSlotDescription(
    body.parts.arms.visualPrompt,
    `gauntlets of a ${fallbackArchetype}`
  );
  const cleanLegs = cleanVisualSlotDescription(
    body.parts.legs.visualPrompt,
    `armored stance of a ${fallbackArchetype}`
  );

  const materialNote = body.materialIdentity
    ? `UNIFIED SPECIES MATERIAL & PALETTE: ${sanitizeFantasyPromptText(body.materialIdentity)}.`
    : `UNIFIED SPECIES MATERIAL & PALETTE: Cohesive ${fallbackArchetype} (${body.stars}★ tier) with hand-painted textures, chunky armored mass, crisp inked contours, and warm glowing amber/ember rim light.`;

  return finalizeSafeFantasyPrompt(
    [
      GLOBAL_CONCEPT_ART_STYLE_BASE,
      '',
      materialNote,
      `Illustrate a unified mythical fantasy chimera character with ${cleanHead}, ${cleanTorso}, ${cleanArms}, and ${cleanLegs}.`,
      '',
      'UNIFIED FULL-CHARACTER RPG CARD ART RULES:',
      '1. Holistic Mythical Creature: Paint one natural, formidable fantasy guardian where head crest, chest armor, gauntlets, and lower stance merge seamlessly via overlapping armor plates, runic belts, bronze chains, fur ruffs, or ornate bone-crests.',
      '2. Pose & Full-Character Framing: Dynamic 3/4 heroic battle-ready stance facing left, grounded weight, entire character visible from crown/horns down to feet standing firmly on the stone floor.',
      '3. Environment: Cracked basalt stone floor with glowing warm amber ember fissures, floating sparks, and dark smoky wasteland atmosphere. Zero painted border.',
    ].join('\n')
  );
}

function buildSimplifiedMonsterCardFallbackPrompt(body: {
  archetypeId?: string;
  race: string;
  stars: 3 | 4 | 5;
  parts: NonNullable<GenerateMonsterCardRequestBody['parts']>;
}): string {
  const archetype = resolveCleanArchetypeVisual({
    archetypeId: body.archetypeId,
    partId: body.parts.head.partId,
    race: body.race,
    stars: body.stars,
  });

  return finalizeSafeFantasyPrompt(
    [
      SIMPLIFIED_SAFE_FANTASY_STYLE_BASE,
      `Illustrate a unified mythical fantasy chimera character styled as a ${archetype}, standing in a heroic 3/4 full-character stance on warm ember-lit ancient stone with ornate bronze armor plates and glowing runes.`,
    ].join('\n\n')
  );
}

function extractImageFromInteraction(interaction: {
  output_image?: { data?: string; mime_type?: string };
  steps?: Array<{
    type?: string;
    content?: Array<{ type?: string; data?: string; mime_type?: string }>;
  }>;
}): Omit<CachedServerImage, 'generatedAt'> | null {
  if (interaction.output_image?.data) {
    return {
      base64Data: interaction.output_image.data,
      mimeType: interaction.output_image.mime_type || 'image/png',
    };
  }
  for (const step of interaction.steps ?? []) {
    if (step.type === 'model_output') {
      for (const block of step.content ?? []) {
        if (block.type === 'image' && block.data) {
          return {
            base64Data: block.data,
            mimeType: block.mime_type || 'image/png',
          };
        }
      }
    }
  }
  return null;
}

function extractTechnicalErrorInfo(err: unknown): {
  httpStatus: number;
  technicalMessage: string;
} {
  let rawMessage = '';
  let statusCode = 500;

  if (err && typeof err === 'object') {
    const maybeStatus =
      (err as { status?: unknown; code?: unknown }).status ??
      (err as { code?: unknown }).code;
    if (
      typeof maybeStatus === 'number' &&
      maybeStatus >= 400 &&
      maybeStatus < 600
    ) {
      statusCode = maybeStatus;
    }
  }

  if (err instanceof Error) {
    rawMessage = `${err.name}: ${err.message}`;
  } else {
    try {
      rawMessage = JSON.stringify(err);
    } catch {
      rawMessage = String(err);
    }
  }

  const upper = rawMessage.toUpperCase();
  if (statusCode === 500) {
    if (upper.includes('403') || upper.includes('PERMISSION_DENIED'))
      statusCode = 403;
    else if (upper.includes('429') || upper.includes('RESOURCE_EXHAUSTED'))
      statusCode = 429;
    else if (upper.includes('404') || upper.includes('NOT_FOUND'))
      statusCode = 404;
    else if (upper.includes('400') || upper.includes('INVALID_ARGUMENT'))
      statusCode = 400;
  }

  return {
    httpStatus: statusCode,
    technicalMessage: `[Modell: ${MODEL_ID} · HTTP ${statusCode}] ${rawMessage}`,
  };
}

function isSafetyOrHttp400FilterError(err: unknown): boolean {
  const { httpStatus, technicalMessage } = extractTechnicalErrorInfo(err);
  const upper = technicalMessage.toUpperCase();

  // Never retry invalid API keys, quota exhaustion, or missing model errors
  if (
    upper.includes('API_KEY') ||
    httpStatus === 401 ||
    httpStatus === 403 ||
    httpStatus === 404 ||
    httpStatus === 429
  ) {
    return false;
  }

  if (httpStatus === 400) {
    return true;
  }

  return /SAFETY|BLOCK|VIOLAT|POLICY|PROHIBIT|HARM|FILTER|UNSAFE|INVALID_ARGUMENT/i.test(
    technicalMessage
  );
}

/**
 * Executes a Nano Banana 3 (`gemini-nano-banana-3`) image generation interaction and,
 * if an HTTP-400 / safety filter block (or empty filtered output) occurs, automatically
 * performs EXACTLY 1 retry with a simplified, purely visual High-Fantasy prompt
 * (animal/elemental archetype + fantasy armor + style, zero dark adjectives).
 */
async function generateImageWithSafetyAutoRetry(options: {
  imageBetaAi: GoogleGenAI;
  primaryInput:
    | string
    | Array<
        | { type: 'image'; mime_type: string; data: string }
        | { type: 'text'; text: string }
      >;
  simplifiedFallbackPrompt: string;
  routeLabel: string;
}): Promise<{
  extracted: Omit<CachedServerImage, 'generatedAt'>;
  retriedWithSafePrompt: boolean;
}> {
  const { imageBetaAi, primaryInput, simplifiedFallbackPrompt, routeLabel } =
    options;

  let shouldRetryWithSimplifiedPrompt = false;
  let primaryEmptyStatus = 'unknown_status';

  try {
    const primaryInteraction = await imageBetaAi.interactions.create({
      model: MODEL_ID,
      input: primaryInput,
      response_format: {
        type: 'image',
        mime_type: 'image/png',
        aspect_ratio: '1:1',
        image_size: '1K',
        background: 'opaque',
      },
      store: false,
    });

    const primaryExtracted = extractImageFromInteraction(
      primaryInteraction as Parameters<typeof extractImageFromInteraction>[0]
    );

    if (primaryExtracted) {
      return {
        extracted: primaryExtracted,
        retriedWithSafePrompt: false,
      };
    }

    primaryEmptyStatus =
      (primaryInteraction as { status?: string }).status ?? 'empty_output';
    shouldRetryWithSimplifiedPrompt = true;
  } catch (primaryErr) {
    if (isSafetyOrHttp400FilterError(primaryErr)) {
      shouldRetryWithSimplifiedPrompt = true;
    } else {
      throw primaryErr;
    }
  }

  if (!shouldRetryWithSimplifiedPrompt) {
    throw new Error(
      `Kein Bild im Interactions-Output enthalten (interaction.status="${primaryEmptyStatus}").`
    );
  }

  console.warn(
    `[${routeLabel}] Safety/HTTP-400 block detected — running 1 automatic retry with simplified clean-fantasy prompt...`
  );

  const retryInteraction = await imageBetaAi.interactions.create({
    model: MODEL_ID,
    input: simplifiedFallbackPrompt,
    response_format: {
      type: 'image',
      mime_type: 'image/png',
      aspect_ratio: '1:1',
      image_size: '1K',
      background: 'opaque',
    },
    store: false,
  });

  const retryExtracted = extractImageFromInteraction(
    retryInteraction as Parameters<typeof extractImageFromInteraction>[0]
  );

  if (!retryExtracted) {
    const retryStatus =
      (retryInteraction as { status?: string }).status ?? 'unknown_status';
    throw new Error(
      `Kein Bild im Interactions-Output nach Safe-Fantasy-Retry enthalten (interaction.status="${retryStatus}").`
    );
  }

  return {
    extracted: retryExtracted,
    retriedWithSafePrompt: true,
  };
}

async function startServer() {
  const app = express();
  const PORT = 3000;

  app.use(express.json({ limit: '25mb' }));

  // ==========================================================================
  // ROUTE 1: 1-CALL SINGLE PART OR 2x2 / 3x3 BATCHED SPRITE-SHEET GENERATION
  // ==========================================================================
  app.post('/api/forge/generate-part-sprites', async (req, res) => {
    try {
      const apiKey = process.env.GEMINI_API_KEY;
      if (!apiKey) {
        res.status(500).json({
          model: MODEL_ID,
          error: `[Modell: ${MODEL_ID} · HTTP 500] GEMINI_API_KEY fehlt in der Server-Umgebung (process.env.GEMINI_API_KEY ist leer). Bitte prüfe Settings > Secrets.`,
        });
        return;
      }

      const body = (req.body ?? {}) as GeneratePartSpritesRequestBody;
      const gridSize = body.gridSize;
      const parts = Array.isArray(body.parts) ? body.parts : [];

      if (
        (gridSize !== 1 && gridSize !== 2 && gridSize !== 3) ||
        parts.length === 0 ||
        parts.length > gridSize * gridSize
      ) {
        res.status(400).json({
          model: MODEL_ID,
          error: `[Modell: ${MODEL_ID} · HTTP 400] Ungültige Sprite-Sheet-Anfrage: gridSize (${String(gridSize)}) und Teile-Anzahl (${parts.length}) passen nicht zusammen.`,
        });
        return;
      }

      const primaryPrompt = buildPartSpritePrompt(gridSize, parts);
      const simplifiedFallbackPrompt = buildSimplifiedPartSpriteFallbackPrompt(
        gridSize,
        parts
      );
      const imageBetaAi = createImageBetaClient(apiKey);

      const { extracted, retriedWithSafePrompt } =
        await generateImageWithSafetyAutoRetry({
          imageBetaAi,
          primaryInput: primaryPrompt,
          simplifiedFallbackPrompt,
          routeLabel: '/api/forge/generate-part-sprites',
        });

      res.json({
        model: MODEL_ID,
        gridSize,
        retriedWithSafePrompt,
        generatedAt: Date.now(),
        imageDataUrl: `data:${extracted.mimeType};base64,${extracted.base64Data}`,
      });
    } catch (err) {
      const { httpStatus, technicalMessage } = extractTechnicalErrorInfo(err);
      res.status(httpStatus).json({
        model: MODEL_ID,
        error: technicalMessage,
      });
    }
  });

  // ==========================================================================
  // ROUTE 2: 1-CHARACTER = 1x 2x2 ANATOMY SHEET (KOPF, RUMPF, ARME, BEINE)
  // ==========================================================================
  app.post('/api/forge/generate-character-sheet', async (req, res) => {
    try {
      const apiKey = process.env.GEMINI_API_KEY;
      if (!apiKey) {
        res.status(500).json({
          model: MODEL_ID,
          error: `[Modell: ${MODEL_ID} · HTTP 500] GEMINI_API_KEY fehlt in der Server-Umgebung (process.env.GEMINI_API_KEY ist leer). Bitte prüfe Settings > Secrets.`,
        });
        return;
      }

      const body = (req.body ?? {}) as GenerateCharacterSheetRequestBody;
      if (
        !body.archetypeId ||
        !body.race ||
        !body.parts ||
        !body.parts.head ||
        !body.parts.torso ||
        !body.parts.arms ||
        !body.parts.legs
      ) {
        res.status(400).json({
          model: MODEL_ID,
          error: `[Modell: ${MODEL_ID} · HTTP 400] Ungültige Charakter-Sheet-Anfrage: archetypeId, race und alle 4 Slots (head, torso, arms, legs) sind erforderlich.`,
        });
        return;
      }

      const sheetParams = {
        archetypeId: body.archetypeId,
        race: body.race,
        stars: body.stars ?? 4,
        materialIdentity: body.materialIdentity,
        parts: body.parts,
      };

      const primaryPrompt = buildUrCharacter2x2SheetPrompt(sheetParams);
      const simplifiedFallbackPrompt =
        buildSimplifiedUrCharacter2x2FallbackPrompt(sheetParams);
      const imageBetaAi = createImageBetaClient(apiKey);

      const { extracted, retriedWithSafePrompt } =
        await generateImageWithSafetyAutoRetry({
          imageBetaAi,
          primaryInput: primaryPrompt,
          simplifiedFallbackPrompt,
          routeLabel: '/api/forge/generate-character-sheet',
        });

      res.json({
        model: MODEL_ID,
        archetypeId: body.archetypeId,
        retriedWithSafePrompt,
        generatedAt: Date.now(),
        imageDataUrl: `data:${extracted.mimeType};base64,${extracted.base64Data}`,
      });
    } catch (err) {
      const { httpStatus, technicalMessage } = extractTechnicalErrorInfo(err);
      res.status(httpStatus).json({
        model: MODEL_ID,
        error: technicalMessage,
      });
    }
  });

  // ==========================================================================
  // ROUTE 3: UNIFIED MYTHICAL CHIMERA CHARACTER GENERATION
  // ==========================================================================
  app.post('/api/forge/fuse-creature', async (req, res) => {
    try {
      const apiKey = process.env.GEMINI_API_KEY;
      if (!apiKey) {
        res.status(500).json({
          model: MODEL_ID,
          error: `[Modell: ${MODEL_ID} · HTTP 500] GEMINI_API_KEY fehlt in der Server-Umgebung (process.env.GEMINI_API_KEY ist leer). Bitte prüfe Settings > Secrets.`,
        });
        return;
      }

      const body = (req.body ?? {}) as FuseCreatureRequestBody;
      if (
        !body.parts ||
        !body.parts.head ||
        !body.parts.torso ||
        !body.parts.arms ||
        !body.parts.legs
      ) {
        res.status(400).json({
          model: MODEL_ID,
          error: `[Modell: ${MODEL_ID} · HTTP 400] Ungültige Anfrage: Alle 4 Slots (head, torso, arms, legs) müssen übergeben werden.`,
        });
        return;
      }

      const forceRegenerate = Boolean(body.forceRegenerate);
      const comboKey =
        typeof body.comboKey === 'string' && body.comboKey.trim().length > 0
          ? body.comboKey.trim()
          : `${body.parts.head.partId ?? body.parts.head.setId ?? 'h'}_${body.parts.torso.partId ?? body.parts.torso.setId ?? 't'}_${body.parts.arms.partId ?? body.parts.arms.setId ?? 'a'}_${body.parts.legs.partId ?? body.parts.legs.setId ?? 'l'}`;

      if (!forceRegenerate) {
        const memCached = serverFusionCache.get(comboKey);
        if (memCached) {
          res.json({
            model: MODEL_ID,
            comboKey,
            cached: true,
            generatedAt: memCached.generatedAt,
            imageDataUrl: `data:${memCached.mimeType};base64,${memCached.base64Data}`,
          });
          return;
        }
      }

      const inputBlocks = buildChimeraFusionInputBlocks(body);
      const simplifiedFallbackPrompt =
        buildSimplifiedChimeraFusionFallbackPrompt(body);
      const imageBetaAi = createImageBetaClient(apiKey);

      const { extracted, retriedWithSafePrompt } =
        await generateImageWithSafetyAutoRetry({
          imageBetaAi,
          primaryInput: inputBlocks,
          simplifiedFallbackPrompt,
          routeLabel: '/api/forge/fuse-creature',
        });

      const generatedAt = Date.now();
      const cacheEntry: CachedServerImage = {
        ...extracted,
        generatedAt,
      };

      if (
        !serverFusionCache.has(comboKey) &&
        serverFusionCache.size >= MAX_SERVER_CACHE_ENTRIES
      ) {
        const oldestKey = serverFusionCache.keys().next().value;
        if (oldestKey) serverFusionCache.delete(oldestKey);
      }
      serverFusionCache.set(comboKey, cacheEntry);

      res.json({
        model: MODEL_ID,
        comboKey,
        cached: false,
        retriedWithSafePrompt,
        generatedAt,
        imageDataUrl: `data:${cacheEntry.mimeType};base64,${cacheEntry.base64Data}`,
      });
    } catch (err) {
      const { httpStatus, technicalMessage } = extractTechnicalErrorInfo(err);
      res.status(httpStatus).json({
        model: MODEL_ID,
        error: technicalMessage,
      });
    }
  });

  // ==========================================================================
  // ROUTE 4: COMPLETE WHOLE-BODY MONSTER CARD GENERATION (PITY-DRAWS / KODEX)
  // ==========================================================================
  app.post('/api/forge/generate-monster-card', async (req, res) => {
    try {
      const apiKey = process.env.GEMINI_API_KEY;
      if (!apiKey) {
        res.status(500).json({
          model: MODEL_ID,
          error: `[Modell: ${MODEL_ID} · HTTP 500] GEMINI_API_KEY fehlt in der Server-Umgebung (process.env.GEMINI_API_KEY ist leer). Bitte prüfe Settings > Secrets.`,
        });
        return;
      }

      const body = (req.body ?? {}) as GenerateMonsterCardRequestBody;
      if (
        (!body.archetypeId && !body.creatureName) ||
        !body.race ||
        !body.parts ||
        !body.parts.head ||
        !body.parts.torso ||
        !body.parts.arms ||
        !body.parts.legs
      ) {
        res.status(400).json({
          model: MODEL_ID,
          error: `[Modell: ${MODEL_ID} · HTTP 400] Ungültige Monster-Karten-Anfrage: archetypeId, race und alle 4 visuellen Slots sind erforderlich.`,
        });
        return;
      }

      const stars = body.stars ?? 4;
      const cacheKey = `whole_monster_${body.archetypeId ?? body.creatureName}`;
      if (!body.forceRegenerate) {
        const memCached = serverFusionCache.get(cacheKey);
        if (memCached) {
          res.json({
            model: MODEL_ID,
            cached: true,
            generatedAt: memCached.generatedAt,
            imageDataUrl: `data:${memCached.mimeType};base64,${memCached.base64Data}`,
          });
          return;
        }
      }

      const cardParams = {
        archetypeId: body.archetypeId,
        race: body.race,
        stars,
        materialIdentity: body.materialIdentity,
        parts: body.parts,
      };

      const primaryPrompt = buildWholeMonsterCardPrompt(cardParams);
      const simplifiedFallbackPrompt =
        buildSimplifiedMonsterCardFallbackPrompt(cardParams);
      const imageBetaAi = createImageBetaClient(apiKey);

      const { extracted, retriedWithSafePrompt } =
        await generateImageWithSafetyAutoRetry({
          imageBetaAi,
          primaryInput: primaryPrompt,
          simplifiedFallbackPrompt,
          routeLabel: '/api/forge/generate-monster-card',
        });

      const generatedAt = Date.now();
      const cacheEntry: CachedServerImage = {
        ...extracted,
        generatedAt,
      };
      if (
        !serverFusionCache.has(cacheKey) &&
        serverFusionCache.size >= MAX_SERVER_CACHE_ENTRIES
      ) {
        const oldestKey = serverFusionCache.keys().next().value;
        if (oldestKey) serverFusionCache.delete(oldestKey);
      }
      serverFusionCache.set(cacheKey, cacheEntry);

      res.json({
        model: MODEL_ID,
        cached: false,
        retriedWithSafePrompt,
        generatedAt,
        imageDataUrl: `data:${cacheEntry.mimeType};base64,${cacheEntry.base64Data}`,
      });
    } catch (err) {
      const { httpStatus, technicalMessage } = extractTechnicalErrorInfo(err);
      res.status(httpStatus).json({
        model: MODEL_ID,
        error: technicalMessage,
      });
    }
  });

  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
