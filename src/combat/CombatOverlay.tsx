import { useCallback, useEffect, useRef, useState } from 'react';
import {
  Crown,
  FastForward,
  LogOut,
  Play,
  Repeat,
  Shield,
  Sparkles,
  Swords,
  Zap,
} from 'lucide-react';
import {
  AttackDef,
  BattleEncounterConfig,
  buildFactionEncounter,
  buildRelayEncounter,
  CreatureSpecimen,
  getRaceCounterInfo,
  playSfx,
  TRAINER_CLASSES,
  TrainerClassId,
  WORLD_IMAGES,
} from '../shared/gameData';
import { CutoutSprite, HealthMeterSvg } from '../shared/MonsterPortrait';

interface CombatUnitState {
  specimen: CreatureSpecimen;
  side: 'ally' | 'enemy';
  slotIdx: number;
  hp: number;
  maxHp: number;
  shield: number;
  tm: number; // Turn-Meter 0..100+
  cd2: number; // Cooldown remaining on attack2
  dotDmg: number;
  dotTurns: number;
  atkBuffTurns: number;
  atkBuffPct: number;
  defBuffTurns: number;
  defBuffPct: number;
  critBuffTurns: number;
  critBuffPct: number;
  spdBuffTurns: number;
  defBreakTurns: number;
  defBreakPct: number;
  weakTurns: number;
  weakPct: number;
  slowTurns: number;
  healBlockTurns: number;
  lifestealTurns: number;
  lifestealPct: number;
  repairCoilTurns: number;
  repairCoilPct: number;
}

interface TrainerBattleState {
  classId: TrainerClassId;
  talents: [number, number, number];
  tm: number;
  cds: [number, number, number];
  guardianHp: number;
  guardianMaxHp: number;
}

interface CombatStateSnapshot {
  units: CombatUnitState[];
  trainer: TrainerBattleState;
  activeActorId: string | null; // unit uid or 'TRAINER'
  selectedEnemyUid: string;
  waveNumber: number;
  outcome: 'ongoing' | 'won' | 'lost';
}

interface CombatOverlayProps {
  initialEncounter: BattleEncounterConfig;
  teamCreatures: CreatureSpecimen[];
  trainerClass: TrainerClassId;
  trainerTalents: [number, number, number];
  initialAutoFarm: boolean;
  muted: boolean;
  paused: boolean; // True when global Bestiarium (z-[9999]) is open
  onWaveVictoryReward: (encounter: BattleEncounterConfig) => void;
  onExitCombat: () => void;
}

function makeUnitState(
  specimen: CreatureSpecimen,
  side: 'ally' | 'enemy',
  slotIdx: number
): CombatUnitState {
  const passiveSpeedBonus =
    specimen.passiveCore.effectType === 'counter_haste' ? specimen.passiveCore.value : 0;
  return {
    specimen,
    side,
    slotIdx,
    hp: specimen.maxHp,
    maxHp: specimen.maxHp,
    shield: 0,
    tm: Math.min(85, Math.round((specimen.speed + passiveSpeedBonus) * 0.38) + slotIdx * 4),
    cd2: 0,
    dotDmg: 0,
    dotTurns: 0,
    atkBuffTurns: 0,
    atkBuffPct: 0,
    defBuffTurns: 0,
    defBuffPct: 0,
    critBuffTurns: 0,
    critBuffPct: 0,
    spdBuffTurns: 0,
    defBreakTurns: 0,
    defBreakPct: 0,
    weakTurns: 0,
    weakPct: 0,
    slowTurns: 0,
    healBlockTurns: 0,
    lifestealTurns: 0,
    lifestealPct: 0,
    repairCoilTurns: 0,
    repairCoilPct: 0,
  };
}

function createInitialSnapshot(
  encounter: BattleEncounterConfig,
  teamCreatures: CreatureSpecimen[],
  trainerClass: TrainerClassId,
  trainerTalents: [number, number, number]
): CombatStateSnapshot {
  const allies = teamCreatures.slice(0, 3).map((c, idx) => makeUnitState(c, 'ally', idx));
  const enemies = encounter.enemies.slice(0, 3).map((e, idx) => makeUnitState(e, 'enemy', idx));
  const units = [...allies, ...enemies];

  const totalTeamHp = allies.reduce((sum, u) => sum + u.maxHp, 0);
  const guardianMax = Math.max(180, Math.round(totalTeamHp * 0.68));

  const initialSnap: CombatStateSnapshot = {
    units,
    trainer: {
      classId: trainerClass,
      talents: trainerTalents,
      tm: 58,
      cds: [0, 0, 0],
      guardianHp: guardianMax,
      guardianMaxHp: guardianMax,
    },
    activeActorId: null,
    selectedEnemyUid: enemies[1]?.specimen.uid ?? enemies[0]?.specimen.uid ?? '',
    waveNumber: 1,
    outcome: 'ongoing',
  };

  return advanceToNextActor(initialSnap);
}

function getEffectiveSpeed(u: CombatUnitState): number {
  let spd = u.specimen.speed;
  if (u.specimen.passiveCore.effectType === 'counter_haste') {
    spd += u.specimen.passiveCore.value;
  }
  if (u.spdBuffTurns > 0) spd = Math.round(spd * 1.22);
  if (u.slowTurns > 0) spd = Math.round(spd * 0.8);
  return Math.max(45, spd);
}

function advanceToNextActor(snap: CombatStateSnapshot): CombatStateSnapshot {
  const aliveAllies = snap.units.filter((u) => u.side === 'ally' && u.hp > 0);
  const aliveEnemies = snap.units.filter((u) => u.side === 'enemy' && u.hp > 0);
  if (aliveEnemies.length === 0) {
    return { ...snap, outcome: 'won', activeActorId: null };
  }
  if (aliveAllies.length === 0) {
    return { ...snap, outcome: 'lost', activeActorId: null };
  }

  const nextUnits = snap.units.map((u) => ({ ...u }));
  const nextTrainer = { ...snap.trainer, cds: [...snap.trainer.cds] as [number, number, number] };

  // Find minimum ticks needed for any living unit or Trainer to reach TM >= 100
  const trainerSpd = 104;
  let minTicks = nextTrainer.tm >= 100 ? 0 : (100 - nextTrainer.tm) / trainerSpd;

  for (const u of nextUnits) {
    if (u.hp <= 0) continue;
    const ticks = u.tm >= 100 ? 0 : (100 - u.tm) / getEffectiveSpeed(u);
    if (ticks < minTicks) minTicks = ticks;
  }

  if (minTicks > 0) {
    nextTrainer.tm += minTicks * trainerSpd;
    for (const u of nextUnits) {
      if (u.hp > 0) {
        u.tm += minTicks * getEffectiveSpeed(u);
      }
    }
  }

  // Pick highest TM actor
  let bestId = 'TRAINER';
  let bestTm = nextTrainer.tm;

  for (const u of nextUnits) {
    if (u.hp > 0 && u.tm > bestTm + 0.01) {
      bestTm = u.tm;
      bestId = u.specimen.uid;
    }
  }

  // Ensure selectedEnemyUid points to a living enemy
  let targetUid = snap.selectedEnemyUid;
  if (!nextUnits.some((u) => u.side === 'enemy' && u.hp > 0 && u.specimen.uid === targetUid)) {
    const firstAliveEnemy = nextUnits.find((u) => u.side === 'enemy' && u.hp > 0);
    targetUid = firstAliveEnemy?.specimen.uid ?? '';
  }

  return {
    ...snap,
    units: nextUnits,
    trainer: nextTrainer,
    activeActorId: bestId,
    selectedEnemyUid: targetUid,
  };
}

// Compute upcoming 6 actors for the visible Speed / Turn-Order Bar (Zugleiste)
function previewTurnOrder(snap: CombatStateSnapshot): Array<{
  id: string;
  label: string;
  kind: 'ally' | 'enemy' | 'trainer';
}> {
  const simUnits = snap.units
    .filter((u) => u.hp > 0)
    .map((u) => ({
      id: u.specimen.uid,
      label: u.specimen.name,
      kind: u.side as 'ally' | 'enemy',
      tm: u.tm,
      spd: getEffectiveSpeed(u),
    }));
  const simTrainer = {
    id: 'TRAINER',
    label: TRAINER_CLASSES[snap.trainer.classId].name,
    kind: 'trainer' as const,
    tm: snap.trainer.tm,
    spd: 104,
  };

  const order: Array<{ id: string; label: string; kind: 'ally' | 'enemy' | 'trainer' }> = [];
  if (simUnits.length === 0) return order;

  for (let step = 0; step < 6; step++) {
    let minTicks = simTrainer.tm >= 100 ? 0 : (100 - simTrainer.tm) / simTrainer.spd;
    for (const u of simUnits) {
      const t = u.tm >= 100 ? 0 : (100 - u.tm) / u.spd;
      if (t < minTicks) minTicks = t;
    }
    if (minTicks > 0) {
      simTrainer.tm += minTicks * simTrainer.spd;
      simUnits.forEach((u) => {
        u.tm += minTicks * u.spd;
      });
    }
    let best: { id: string; label: string; kind: 'ally' | 'enemy' | 'trainer'; tm: number } =
      simTrainer;
    for (const u of simUnits) {
      if (u.tm > best.tm + 0.01) best = u;
    }
    order.push({ id: best.id, label: best.label, kind: best.kind });
    best.tm -= 100;
  }
  return order;
}

export function CombatOverlay({
  initialEncounter,
  teamCreatures,
  trainerClass,
  trainerTalents,
  initialAutoFarm,
  muted,
  paused,
  onWaveVictoryReward,
  onExitCombat,
}: CombatOverlayProps) {
  const [encounter, setEncounter] = useState<BattleEncounterConfig>(initialEncounter);
  const [autoMode, setAutoMode] = useState<boolean>(initialAutoFarm);
  const [autoRepeat, setAutoRepeat] = useState<boolean>(initialAutoFarm);
  const [speedMult, setSpeedMult] = useState<1 | 2 | 3>(initialAutoFarm ? 2 : 1);
  const [runsCompleted, setRunsCompleted] = useState<number>(0);

  const [battle, setBattle] = useState<CombatStateSnapshot>(() =>
    createInitialSnapshot(initialEncounter, teamCreatures, trainerClass, trainerTalents)
  );
  const [combatLog, setCombatLog] = useState<string>(
    `${initialEncounter.title} — 3v3 Gefecht eröffnet!`
  );
  const [lungeUid, setLungeUid] = useState<string | null>(null);
  const [shakeUids, setShakeUids] = useState<string[]>([]);
  const [stageBgFailed, setStageBgFailed] = useState<boolean>(false);

  const rewardGrantedForWaveRef = useRef<boolean>(false);

  const triggerHitAnim = (attackerId: string, victimIds: string[]) => {
    setLungeUid(attackerId);
    setShakeUids(victimIds);
    window.setTimeout(() => {
      setLungeUid(null);
      setShakeUids([]);
    }, 220);
  };

  // Apply Turn-Start DoTs, Repair Coils & Active Dorsal PassiveCore triggers!
  const applyUnitTurnStartEffects = (u: CombatUnitState): string[] => {
    const notes: string[] = [];

    // DoT tick
    if (u.dotTurns > 0 && u.dotDmg > 0) {
      u.hp = Math.max(1, u.hp - u.dotDmg);
      u.dotTurns -= 1;
      notes.push(`-${u.dotDmg} Gift`);
    }

    // Engineer Repair Coil regen
    if (u.repairCoilTurns > 0) {
      if (u.healBlockTurns <= 0) {
        const heal = Math.round((u.maxHp * u.repairCoilPct) / 100);
        u.hp = Math.min(u.maxHp, u.hp + heal);
      }
      u.repairCoilTurns -= 1;
    }

    // Active Dorsal Organ PassiveCore
    const p = u.specimen.passiveCore;
    if (p.effectType === 'steam_shield') {
      const sh = Math.round((u.maxHp * p.value) / 100);
      u.shield = Math.min(u.maxHp, u.shield + sh);
      notes.push(`+${sh} Dampfschild`);
    } else if (p.effectType === 'regen_spore' || p.effectType === 'thorn_venom') {
      if (u.healBlockTurns <= 0) {
        const pct = p.effectType === 'thorn_venom' ? 7 : p.value;
        const heal = Math.round((u.maxHp * pct) / 100);
        u.hp = Math.min(u.maxHp, u.hp + heal);
      }
    } else if (p.effectType === 'radiant_ward') {
      if (u.defBreakTurns > 0) u.defBreakTurns = 0;
      else if (u.weakTurns > 0) u.weakTurns = 0;
      else if (u.dotTurns > 0) u.dotTurns = 0;
      const sh = Math.round((u.maxHp * p.value) / 100);
      u.shield = Math.min(u.maxHp, u.shield + sh);
    }

    return notes;
  };

  const tickEndOfTurnTimers = (u: CombatUnitState) => {
    if (u.cd2 > 0) u.cd2 -= 1;
    if (u.atkBuffTurns > 0) u.atkBuffTurns -= 1;
    if (u.defBuffTurns > 0) u.defBuffTurns -= 1;
    if (u.critBuffTurns > 0) u.critBuffTurns -= 1;
    if (u.spdBuffTurns > 0) u.spdBuffTurns -= 1;
    if (u.defBreakTurns > 0) u.defBreakTurns -= 1;
    if (u.weakTurns > 0) u.weakTurns -= 1;
    if (u.slowTurns > 0) u.slowTurns -= 1;
    if (u.healBlockTurns > 0) u.healBlockTurns -= 1;
    if (u.lifestealTurns > 0) u.lifestealTurns -= 1;
  };

  // Execute a Monster Attack (Ally or Enemy)
  const executeMonsterSkill = useCallback(
    (useSecondSkill: boolean) => {
      setBattle((prev) => {
        if (prev.outcome !== 'ongoing' || !prev.activeActorId || prev.activeActorId === 'TRAINER') {
          return prev;
        }
        const nextUnits = prev.units.map((u) => ({ ...u }));
        const nextTrainer = {
          ...prev.trainer,
          cds: [...prev.trainer.cds] as [number, number, number],
        };

        const actor = nextUnits.find((u) => u.specimen.uid === prev.activeActorId && u.hp > 0);
        if (!actor) return advanceToNextActor(prev);

        applyUnitTurnStartEffects(actor);
        const skill: AttackDef =
          useSecondSkill && actor.cd2 === 0 ? actor.specimen.attack2 : actor.specimen.attack1;

        const opposingSide = actor.side === 'ally' ? 'enemy' : 'ally';
        const livingOpponents = nextUnits.filter((u) => u.side === opposingSide && u.hp > 0);
        if (livingOpponents.length === 0) {
          return advanceToNextActor({ ...prev, units: nextUnits });
        }

        let targets: CombatUnitState[] = [];
        if (skill.aoe) {
          targets = livingOpponents;
        } else if (actor.side === 'ally') {
          const focused =
            livingOpponents.find((e) => e.specimen.uid === prev.selectedEnemyUid) ??
            livingOpponents[0];
          targets = [focused];
        } else {
          // Enemy AI targets highest-HP or random front ally
          const sorted = [...livingOpponents].sort((a, b) => b.hp - a.hp);
          targets = [Math.random() < 0.65 ? sorted[0] : livingOpponents[0]];
        }

        // Calculate attacker power
        let atkStat = actor.specimen.atk;
        if (actor.specimen.passiveCore.effectType === 'mutagen_surge') {
          atkStat = Math.round(atkStat * (1 + actor.specimen.passiveCore.value / 100));
        }
        if (actor.atkBuffTurns > 0) {
          atkStat = Math.round(atkStat * (1 + actor.atkBuffPct / 100));
        }
        if (actor.weakTurns > 0) {
          atkStat = Math.round(atkStat * Math.max(0.45, 1 - actor.weakPct / 100));
        }
        // Magier Branch 2 passive team crit bonus
        const magePassiveCrit =
          actor.side === 'ally' && nextTrainer.classId === TrainerClassId.Magier
            ? nextTrainer.talents[1] * 6
            : 0;
        const critPct =
          actor.specimen.critChance +
          (actor.specimen.passiveCore.effectType === 'mutagen_surge' ? 8 : 0) +
          (actor.critBuffTurns > 0 ? actor.critBuffPct : 0) +
          magePassiveCrit;

        let totalDealt = 0;
        let counterTag: string | null = null;
        let guardianInterceptedTotal = 0;

        for (const tgt of targets) {
          let defStat = tgt.specimen.def;
          if (tgt.defBuffTurns > 0) defStat = Math.round(defStat * (1 + tgt.defBuffPct / 100));
          if (tgt.defBreakTurns > 0) {
            defStat = Math.round(defStat * Math.max(0.35, 1 - tgt.defBreakPct / 100));
          }

          const counter = getRaceCounterInfo(actor.specimen.primaryRace, tgt.specimen.primaryRace);
          if (counter.label) counterTag = counter.label;

          const isCrit = Math.random() * 100 < critPct;
          const rawPower = (skill.damage * (0.7 + atkStat / 42)) / (1 + defStat / 75);
          let dmg = Math.max(8, Math.round(rawPower * counter.multiplier * (isCrit ? 1.45 : 1)));

          // Dämonisch Ember Execution passive (< 50% HP)
          if (
            actor.specimen.passiveCore.effectType === 'ember_exec' &&
            tgt.hp < tgt.maxHp * 0.5
          ) {
            dmg = Math.round(dmg * (1 + actor.specimen.passiveCore.value / 100));
          }

          // WÄCHTER TRAINER TANK INTERCEPTION (Above 25% Minimum HP Floor — Never Dies at Floor!)
          if (
            tgt.side === 'ally' &&
            nextTrainer.classId === TrainerClassId.Waechter
          ) {
            const floorHp = Math.ceil(nextTrainer.guardianMaxHp * 0.25);
            const availableTankPool = Math.max(0, nextTrainer.guardianHp - floorHp);
            if (availableTankPool > 0) {
              const interceptRatio = 0.38 + nextTrainer.talents[0] * 0.08;
              const intercepted = Math.min(availableTankPool, Math.round(dmg * interceptRatio));
              nextTrainer.guardianHp -= intercepted;
              dmg -= intercepted;
              guardianInterceptedTotal += intercepted;
            }
          }

          // Shield absorption
          if (tgt.shield > 0) {
            const absorbed = Math.min(tgt.shield, dmg);
            tgt.shield -= absorbed;
            dmg -= absorbed;
          }

          tgt.hp = Math.max(0, tgt.hp - dmg);
          totalDealt += dmg;

          // Apply skill debuffs / DoTs
          if (tgt.hp > 0) {
            if (skill.dotDamage && skill.dotTurns) {
              tgt.dotDmg = skill.dotDamage;
              tgt.dotTurns = skill.dotTurns;
            }
            if (skill.defBreakTurns) {
              tgt.defBreakTurns = skill.defBreakTurns;
              tgt.defBreakPct = 25;
            }

            // Target Thorn Venom / Counter Haste passives
            if (tgt.specimen.passiveCore.effectType === 'thorn_venom') {
              actor.dotDmg = Math.max(actor.dotDmg, tgt.specimen.passiveCore.value);
              actor.dotTurns = Math.max(actor.dotTurns, 2);
            } else if (tgt.specimen.passiveCore.effectType === 'counter_haste') {
              actor.hp = Math.max(1, actor.hp - Math.round(tgt.specimen.atk * 0.32));
            }
          }
        }

        // Lifesteal (Untot Soul Leech passive + Ritualist Blood Pact)
        let leechPct =
          actor.specimen.passiveCore.effectType === 'soul_leech'
            ? actor.specimen.passiveCore.value
            : 0;
        if (actor.lifestealTurns > 0) leechPct += actor.lifestealPct;
        if (leechPct > 0 && totalDealt > 0 && actor.healBlockTurns <= 0) {
          actor.hp = Math.min(actor.maxHp, actor.hp + Math.round((totalDealt * leechPct) / 100));
        }

        // Self-Heal / Self-Shield / Speed Buff
        if (skill.selfHeal && actor.healBlockTurns <= 0) {
          actor.hp = Math.min(actor.maxHp, actor.hp + skill.selfHeal);
        }
        if (skill.selfShield) {
          actor.shield = Math.min(actor.maxHp, actor.shield + skill.selfShield);
        }
        if (skill.speedBoostTurns) {
          actor.spdBuffTurns = Math.max(actor.spdBuffTurns, skill.speedBoostTurns);
        }

        // Cooldown management
        tickEndOfTurnTimers(actor);
        if (useSecondSkill && skill.cooldown > 0) {
          actor.cd2 = skill.cooldown;
        }
        actor.tm = Math.max(0, actor.tm - 100);

        playSfx('hit', muted);
        triggerHitAnim(
          actor.specimen.uid,
          targets.map((t) => t.specimen.uid)
        );

        const guardNote =
          guardianInterceptedTotal > 0 ? ` (Wächter fängt ${guardianInterceptedTotal} ab)` : '';
        const counterNote = counterTag ? ` · ${counterTag}` : '';
        setCombatLog(
          `${actor.specimen.name} → ${skill.name}: ${totalDealt} Treffer${counterNote}${guardNote}`
        );

        return advanceToNextActor({
          ...prev,
          units: nextUnits,
          trainer: nextTrainer,
        });
      });
    },
    [muted]
  );

  // Execute one of the 3 Pure Support Trainer Tactical Skills (0 Direct Damage!)
  const executeTrainerSkill = useCallback(
    (skillIdx: 0 | 1 | 2) => {
      setBattle((prev) => {
        if (prev.outcome !== 'ongoing' || prev.activeActorId !== 'TRAINER') return prev;

        const nextUnits = prev.units.map((u) => ({ ...u }));
        const tr = {
          ...prev.trainer,
          cds: [...prev.trainer.cds] as [number, number, number],
        };
        const clsDef = TRAINER_CLASSES[tr.classId];
        const chosenIdx: 0 | 1 | 2 = tr.cds[skillIdx] === 0 ? skillIdx : 0;
        const skillDef = clsDef.skills[chosenIdx];
        const [r0, r1, r2] = tr.talents;

        const allies = nextUnits.filter((u) => u.side === 'ally');
        const livingAllies = allies.filter((u) => u.hp > 0);
        const fallenAllies = allies.filter((u) => u.hp <= 0);
        const livingEnemies = nextUnits.filter((u) => u.side === 'enemy' && u.hp > 0);

        let logDetail = '';

        // Passive Wächter per-turn regeneration
        if (tr.classId === TrainerClassId.Waechter) {
          const passiveRegen = Math.round(tr.guardianMaxHp * (0.08 + r1 * 0.07));
          tr.guardianHp = Math.min(tr.guardianMaxHp, tr.guardianHp + passiveRegen);
        }

        if (tr.classId === TrainerClassId.Priester) {
          const healMult = 1 + r0 * 0.12;
          if (chosenIdx === 2 && fallenAllies.length > 0) {
            // Seelen-Auferstehung ("Res")!
            const revived = fallenAllies[0];
            const resPct = (45 + r2 * 15) / 100;
            revived.hp = Math.max(1, Math.round(revived.maxHp * resPct));
            revived.tm = 65;
            revived.dotTurns = 0;
            revived.defBreakTurns = 0;
            revived.weakTurns = 0;
            logDetail = `belebt ${revived.specimen.name} mit ${revived.hp} LP wieder!`;
          } else if (chosenIdx === 1) {
            // Strong single-target heal + full cleanse + shield
            const lowest = [...livingAllies].sort((a, b) => a.hp / a.maxHp - b.hp / b.maxHp)[0];
            if (lowest) {
              const heal = Math.round(lowest.maxHp * 0.42 * healMult);
              lowest.hp = Math.min(lowest.maxHp, lowest.hp + heal);
              lowest.dotTurns = 0;
              lowest.defBreakTurns = 0;
              lowest.weakTurns = 0;
              lowest.healBlockTurns = 0;
              lowest.shield += Math.round(lowest.maxHp * (0.14 + r1 * 0.1));
              logDetail = `heilt & läutert ${lowest.specimen.name} (+${heal} LP)`;
            }
          } else {
            // Group heal + cleanse 1 debuff
            livingAllies.forEach((u) => {
              const heal = Math.round(u.maxHp * 0.22 * healMult);
              if (u.healBlockTurns <= 0) u.hp = Math.min(u.maxHp, u.hp + heal);
              if (u.dotTurns > 0) u.dotTurns = 0;
              else if (u.defBreakTurns > 0) u.defBreakTurns = 0;
              if (r1 > 0) u.shield += Math.round(u.maxHp * (r1 * 0.06));
            });
            logDetail = 'heilt & segnet das gesamte Team';
          }
          playSfx('heal', muted);
        } else if (tr.classId === TrainerClassId.Waechter) {
          const shieldScale = 1 + r2 * 0.12;
          if (chosenIdx === 0) {
            livingAllies.forEach((u) => {
              u.shield += Math.round(u.maxHp * 0.18 * shieldScale);
            });
            tr.guardianHp = Math.min(
              tr.guardianMaxHp,
              tr.guardianHp + Math.round(tr.guardianMaxHp * 0.12)
            );
            logDetail = 'errichtet Team-Schildwall';
          } else if (chosenIdx === 1) {
            livingAllies.forEach((u) => {
              u.defBuffTurns = 2;
              u.defBuffPct = 35;
            });
            tr.guardianHp = Math.min(
              tr.guardianMaxHp,
              tr.guardianHp + Math.round(tr.guardianMaxHp * 0.22)
            );
            logDetail = '+35 % Rüstungs-Buff & Wächter-Erholung';
          } else {
            livingAllies.forEach((u) => {
              u.shield += Math.round(u.maxHp * 0.32 * shieldScale);
              u.defBuffTurns = 2;
              u.defBuffPct = 25;
            });
            tr.guardianHp = Math.min(
              tr.guardianMaxHp,
              tr.guardianHp + Math.round(tr.guardianMaxHp * 0.3)
            );
            logDetail = 'Unbrechbare Bastion schützt alle Monster!';
          }
          playSfx('shrine', muted);
        } else if (tr.classId === TrainerClassId.Magier) {
          // Pure ATK / Crit / Speed Buffer (0 Damage!)
          const tmBonus = r2 * 8;
          if (chosenIdx === 0) {
            livingAllies.forEach((u) => {
              u.atkBuffTurns = 2;
              u.atkBuffPct = 28 + r0 * 9;
              u.tm += tmBonus;
            });
            logDetail = `+${28 + r0 * 9} % Angriffskraft für alle Monster`;
          } else if (chosenIdx === 1) {
            livingAllies.forEach((u) => {
              u.spdBuffTurns = 2;
              u.tm += 25 + tmBonus;
            });
            logDetail = 'beschleunigt Initiative & Tempo des Teams';
          } else {
            livingAllies.forEach((u) => {
              u.atkBuffTurns = 2;
              u.atkBuffPct = 35 + r0 * 9;
              u.critBuffTurns = 2;
              u.critBuffPct = 25 + r1 * 6;
              u.tm += tmBonus;
            });
            logDetail = 'Astral-Konvergenz: Massiver ATK- & Krit-Schub!';
          }
          playSfx('shrine', muted);
        } else if (tr.classId === TrainerClassId.Schamane) {
          // 3-way Hybrid: Simultaneous Heal + Shield/DEF + ATK/Tempo (moderately scaled)
          const hScale = 1 + r0 * 0.09;
          const sScale = 1 + r1 * 0.09;
          const aBonus = r2 * 7;
          if (chosenIdx === 0) {
            livingAllies.forEach((u) => {
              if (u.healBlockTurns <= 0) {
                u.hp = Math.min(u.maxHp, u.hp + Math.round(u.maxHp * 0.14 * hScale));
              }
              u.shield += Math.round(u.maxHp * 0.12 * sScale);
              u.atkBuffTurns = 2;
              u.atkBuffPct = Math.max(u.atkBuffPct, 16 + aBonus);
            });
            logDetail = '3-fach-Totem: Heilung + Schild + ATK zugleich!';
          } else if (chosenIdx === 1) {
            livingAllies.forEach((u) => {
              if (u.healBlockTurns <= 0) {
                u.hp = Math.min(u.maxHp, u.hp + Math.round(u.maxHp * 0.18 * hScale));
              }
              u.defBuffTurns = 2;
              u.defBuffPct = 20 + r1 * 6;
              u.tm += 15 + r2 * 4;
            });
            logDetail = 'Heilung, Steinrinden-DEF & Initiative-Schub!';
          } else {
            livingAllies.forEach((u) => {
              if (u.healBlockTurns <= 0) {
                u.hp = Math.min(u.maxHp, u.hp + Math.round(u.maxHp * 0.24 * hScale));
              }
              u.shield += Math.round(u.maxHp * 0.22 * sScale);
              u.atkBuffTurns = 2;
              u.atkBuffPct = 22 + aBonus;
              u.spdBuffTurns = 2;
            });
            logDetail = 'Ahnen-Harmonie stärkt Heilung, Schild & Tempo!';
          }
          playSfx('heal', muted);
        } else if (tr.classId === TrainerClassId.Ritualist) {
          // Enemy Sabotage & Lifesteal Pact (0 direct damage!)
          if (chosenIdx === 0) {
            livingEnemies.forEach((e) => {
              e.defBreakTurns = 2;
              e.defBreakPct = 30 + r0 * 8;
            });
            logDetail = `Rüstungsbruch (-${30 + r0 * 8} % DEF) auf alle Feinde`;
          } else if (chosenIdx === 1) {
            livingEnemies.forEach((e) => {
              e.weakTurns = 2;
              e.weakPct = 25 + r1 * 8;
              e.slowTurns = 2;
              e.healBlockTurns = 2;
            });
            logDetail = 'Schwäche, Verlangsamung & Heilblockade auf Feinde';
          } else {
            livingEnemies.forEach((e) => {
              e.shield = 0;
            });
            livingAllies.forEach((u) => {
              u.lifestealTurns = 2;
              u.lifestealPct = 35 + r2 * 10;
            });
            logDetail = 'bricht Feindschilde & gewährt Lebensraub-Pakt!';
          }
          playSfx('shrine', muted);
        } else {
          // Ingenieur: Aether-Shields, Repair Coils & Instant Cooldown-Reset Overclock!
          const shScale = 1 + r0 * 0.12;
          if (chosenIdx === 0) {
            livingAllies.forEach((u) => {
              u.shield += Math.round(u.maxHp * 0.2 * shScale);
              u.repairCoilTurns = 2;
              u.repairCoilPct = 10 + r1 * 8;
            });
            logDetail = 'Ätherschild + 2 Rd. Reparatur-Spulen aktiv';
          } else if (chosenIdx === 1) {
            // Relais-Übertaktung: Reset cooldowns of strongest ally (preferring one on CD)
            const sortedByAtk = [...livingAllies].sort(
              (a, b) => (b.cd2 > 0 ? 1000 : 0) + b.specimen.atk - ((a.cd2 > 0 ? 1000 : 0) + a.specimen.atk)
            );
            const target = sortedByAtk[0];
            if (target) {
              target.cd2 = 0;
              target.tm += 45 + r2 * 12;
              target.atkBuffTurns = Math.max(target.atkBuffTurns, 1);
              target.atkBuffPct = Math.max(target.atkBuffPct, 18);
              logDetail = `übertaktet ${target.specimen.name}: Cooldown 0 & +Zugleiste!`;
            }
          } else {
            livingAllies.forEach((u) => {
              u.shield += Math.round(u.maxHp * 0.3 * shScale);
              u.defBuffTurns = 2;
              u.defBuffPct = 25;
              if (u.cd2 > 0) u.cd2 = Math.max(0, u.cd2 - 1);
            });
            logDetail = 'Kupferkuppel-Feld: Großer Schild & -1 Rd. Cooldown!';
          }
          playSfx('fusion', muted);
        }

        // Tick Trainer cooldowns
        for (let i = 0; i < 3; i++) {
          if (tr.cds[i] > 0) tr.cds[i] -= 1;
        }
        if (skillDef.cooldown > 0) {
          tr.cds[chosenIdx] = skillDef.cooldown;
        }
        tr.tm = Math.max(0, tr.tm - 100);

        setCombatLog(`Trainer (${clsDef.name}) wirkt ${skillDef.name}: ${logDetail}`);

        return advanceToNextActor({
          ...prev,
          units: nextUnits,
          trainer: tr,
        });
      });
    },
    [muted]
  );

  // Smart Class-Specific Trainer AUTO-AI Decision Engine
  const pickSmartTrainerAutoSkill = useCallback((snap: CombatStateSnapshot): 0 | 1 | 2 => {
    const tr = snap.trainer;
    const allies = snap.units.filter((u) => u.side === 'ally');
    const livingAllies = allies.filter((u) => u.hp > 0);
    const hasFallen = allies.some((u) => u.hp <= 0);
    const lowestHpRatio = livingAllies.reduce(
      (min, u) => Math.min(min, u.hp / Math.max(1, u.maxHp)),
      1
    );

    if (tr.classId === TrainerClassId.Priester) {
      if (hasFallen && tr.cds[2] === 0) return 2; // Prioritize Resurrect!
      if (lowestHpRatio < 0.65 && tr.cds[1] === 0) return 1;
      return 0;
    }
    if (tr.classId === TrainerClassId.Ingenieur) {
      if (livingAllies.some((u) => u.cd2 > 0) && tr.cds[1] === 0) return 1; // Overclock CD reset!
      if (tr.cds[2] === 0) return 2;
      return 0;
    }
    if (tr.cds[2] === 0) return 2;
    if (tr.cds[1] === 0) return 1;
    return 0;
  }, []);

  // Grant rewards once per wave victory & handle AUTO-REPEAT farming loop!
  useEffect(() => {
    if (battle.outcome !== 'won') {
      rewardGrantedForWaveRef.current = false;
      return;
    }
    if (!rewardGrantedForWaveRef.current) {
      rewardGrantedForWaveRef.current = true;
      playSfx('victory', muted);
      onWaveVictoryReward(encounter);
      setRunsCompleted((c) => c + 1);
    }

    if (!autoRepeat || paused) return;

    const timer = window.setTimeout(() => {
      // Advance to next stage automatically in Auto-Repeat!
      const nextStage = encounter.stage + 1;
      const nextEnc =
        encounter.mode === 'relay'
          ? buildRelayEncounter(nextStage)
          : buildFactionEncounter(encounter.factionRace!, nextStage);
      setEncounter(nextEnc);
      rewardGrantedForWaveRef.current = false;
      setBattle(createInitialSnapshot(nextEnc, teamCreatures, trainerClass, trainerTalents));
      setCombatLog(`Auto-Repeat: Starte ${nextEnc.title}...`);
    }, 1050);

    return () => window.clearTimeout(timer);
  }, [
    autoRepeat,
    battle.outcome,
    encounter,
    muted,
    onWaveVictoryReward,
    paused,
    teamCreatures,
    trainerClass,
    trainerTalents,
  ]);

  // Turn Automation Loop: Executes Enemy turns always, and Player/Trainer turns when AUTO is ON
  useEffect(() => {
    if (paused || battle.outcome !== 'ongoing' || !battle.activeActorId) return;

    const isTrainerTurn = battle.activeActorId === 'TRAINER';
    const activeUnit = !isTrainerTurn
      ? battle.units.find((u) => u.specimen.uid === battle.activeActorId)
      : null;

    const isEnemyTurn = activeUnit?.side === 'enemy';
    const shouldAutoAct = isEnemyTurn || autoMode;

    if (!shouldAutoAct) return;

    const delayMs = speedMult === 3 ? 210 : speedMult === 2 ? 370 : 650;
    const timer = window.setTimeout(() => {
      if (isTrainerTurn) {
        const idx = pickSmartTrainerAutoSkill(battle);
        executeTrainerSkill(idx);
      } else if (activeUnit) {
        executeMonsterSkill(activeUnit.cd2 === 0);
      }
    }, delayMs);

    return () => window.clearTimeout(timer);
  }, [
    autoMode,
    battle,
    executeMonsterSkill,
    executeTrainerSkill,
    paused,
    pickSmartTrainerAutoSkill,
    speedMult,
  ]);

  const allies = battle.units.filter((u) => u.side === 'ally');
  const enemies = battle.units.filter((u) => u.side === 'enemy');
  const isPlayerUnitTurn =
    battle.outcome === 'ongoing' &&
    battle.activeActorId !== null &&
    battle.activeActorId !== 'TRAINER' &&
    allies.some((a) => a.specimen.uid === battle.activeActorId);
  const activePlayerUnit = isPlayerUnitTurn
    ? allies.find((a) => a.specimen.uid === battle.activeActorId)
    : null;
  const isTrainerTurn = battle.outcome === 'ongoing' && battle.activeActorId === 'TRAINER';
  const trainerDef = TRAINER_CLASSES[battle.trainer.classId];
  const turnQueue = previewTurnOrder(battle);

  return (
    <div
      className="pb-safe fixed inset-0 z-40 flex flex-col justify-between bg-[#090c0a] px-2 pt-11"
      role="dialog"
      aria-modal="true"
      aria-label="3v3 Kampfbühne"
    >
      {/* Top Battle Controls Bar: Stage Title + AUTO + 1x/2x/3x Speed + AUTO-REPEAT */}
      <div className="steampunk-frame mx-auto mb-1.5 flex w-full max-w-2xl shrink-0 items-center justify-between gap-1.5 px-2.5 py-1.5">
        <div className="min-w-0">
          <h2 className="truncate font-display text-xs font-bold text-[#fde68a]">
            {encounter.title}
          </h2>
          <p className="truncate font-mono text-[9.5px] text-[#c6b28e]">
            {runsCompleted > 0 ? `Siege in Serie: ${runsCompleted} · ` : ''}
            Trainer: {trainerDef.name}
          </p>
        </div>

        <div className="flex shrink-0 items-center gap-1">
          <button
            type="button"
            onClick={() => setAutoMode((v) => !v)}
            className={`flex min-h-[34px] items-center gap-1 px-2 py-1 font-mono text-[10px] font-bold whitespace-nowrap ${
              autoMode ? 'steampunk-btn-cyan text-[#e0f2fe]' : 'steampunk-btn text-[#c6b28e]'
            }`}
          >
            <Play className="h-3 w-3 shrink-0" />
            <span>AUTO {autoMode ? 'AN' : 'AUS'}</span>
          </button>

          <button
            type="button"
            onClick={() => setSpeedMult((s) => (s === 1 ? 2 : s === 2 ? 3 : 1))}
            className="steampunk-btn flex min-h-[34px] items-center gap-0.5 px-2 py-1 font-mono text-[10px] font-bold text-[#fde68a] whitespace-nowrap"
          >
            <FastForward className="h-3 w-3 shrink-0" />
            <span>{speedMult}x</span>
          </button>

          <button
            type="button"
            onClick={() => {
              setAutoRepeat((r) => {
                const next = !r;
                if (next) setAutoMode(true);
                return next;
              });
            }}
            className={`flex min-h-[34px] items-center gap-1 px-2 py-1 font-mono text-[10px] font-bold whitespace-nowrap ${
              autoRepeat ? 'steampunk-btn-amber text-[#fef3c7]' : 'steampunk-btn text-[#c6b28e]'
            }`}
          >
            <Repeat className="h-3 w-3 shrink-0" />
            <span>FARM</span>
          </button>
        </div>
      </div>

      {/* Main Illustrated 3v3 Battle Arena */}
      <div className="steampunk-frame relative mx-auto flex min-h-0 w-full max-w-2xl flex-1 flex-col justify-between overflow-hidden">
        {!stageBgFailed ? (
          <img
            src={WORLD_IMAGES.battleStage}
            alt="Dunkle Aschenwald-Kampfbühne"
            referrerPolicy="no-referrer"
            onError={() => setStageBgFailed(true)}
            className="pointer-events-none absolute inset-0 h-full w-full object-cover object-bottom"
          />
        ) : (
          <div className="pointer-events-none absolute inset-0 bg-gradient-to-b from-[#162220] via-[#1c221b] to-[#262018]" />
        )}
        <div className="pointer-events-none absolute inset-0 bg-gradient-to-b from-black/75 via-black/20 to-black/75" />

        {/* Visible Speed / Turn-Order Bar (Zugleiste) + Wächter 25%-Floor Tank Bar */}
        <div className="relative z-10 flex flex-col gap-1 p-2">
          <div className="flex items-center gap-1 overflow-x-auto bg-black/65 px-2 py-1 backdrop-blur-xs">
            <span className="shrink-0 font-mono text-[9.5px] font-bold text-[#c6b28e]">
              Zugfolge:
            </span>
            {turnQueue.map((item, idx) => (
              <span
                key={`${item.id}_${idx}`}
                className={`shrink-0 border px-1.5 py-0.5 font-display text-[9.5px] font-bold whitespace-nowrap ${
                  idx === 0
                    ? 'border-[#fde047] bg-[#3b2810] text-[#fef08a]'
                    : item.kind === 'trainer'
                      ? 'border-[#38bdf8]/60 bg-[#102a2e] text-[#7dd3fc]'
                      : item.kind === 'ally'
                        ? 'border-[#2dd4bf]/50 bg-[#132924] text-[#a7f3d0]'
                        : 'border-[#ea580c]/50 bg-[#2b1410] text-[#fdba74]'
                }`}
              >
                {idx + 1}. {item.label}
              </span>
            ))}
          </div>

          {/* Dedicated Wächter Trainer Tank-HP Bar with 25% Minimum Floor Marker! */}
          {battle.trainer.classId === TrainerClassId.Waechter && (
            <div className="mx-auto flex w-full max-w-sm items-center gap-2 border border-[#eab308]/60 bg-[#1e180d]/90 px-2.5 py-1">
              <Shield className="h-3.5 w-3.5 shrink-0 text-[#fbbf24]" />
              <div className="min-w-0 flex-1">
                <div className="flex items-center justify-between text-[9.5px] font-mono text-[#fde68a]">
                  <span>Wächter-Bollwerk (25 %-Schwelle unsterblich)</span>
                  <span>
                    {battle.trainer.guardianHp}/{battle.trainer.guardianMaxHp}
                  </span>
                </div>
                <HealthMeterSvg
                  hp={battle.trainer.guardianHp}
                  maxHp={battle.trainer.guardianMaxHp}
                  tone="guardian"
                  compact
                  floorMarkerPct={25}
                />
              </div>
            </div>
          )}
        </div>

        {/* 3v3 Cutout Formations Face-Off */}
        <div className="relative z-10 my-auto grid grid-cols-2 items-center gap-2 px-2 py-1 sm:px-5">
          {/* Left Side: Up to 3 Allied Monsters (Facing Right in Dark Bronze/Gold Concept Art Frames) */}
          <div className="flex flex-col gap-1.5">
            {allies.map((u) => {
              const isActing = battle.activeActorId === u.specimen.uid;
              const isDead = u.hp <= 0;
              return (
                <div
                  key={u.specimen.uid}
                  className={`flex items-center gap-1.5 border px-1.5 py-1 shadow-[0_4px_12px_rgba(0,0,0,0.75)] transition-opacity ${
                    isDead
                      ? 'border-[#3f2e21]/35 bg-[#120d0a]/55 opacity-35'
                      : isActing
                        ? 'border-[#e5c171] bg-[#1e160d]/92 shadow-[0_0_14px_rgba(245,158,11,0.35)]'
                        : 'border-[#8f6f3e]/75 bg-[#140f0b]/88'
                  }`}
                >
                  <CutoutSprite
                    imageUrl={u.specimen.imageUrl}
                    specimen={u.specimen}
                    alt={u.specimen.name}
                    flipHorizontal={!u.specimen.forgedPartIds}
                    breathing={!isDead}
                    shaking={shakeUids.includes(u.specimen.uid)}
                    lungeDirection={lungeUid === u.specimen.uid ? 'right' : null}
                    glowTone={isActing ? 'amber' : 'none'}
                    frameTone={isActing ? 'gold' : 'bronze'}
                    className="h-14 w-14 shrink-0 sm:h-20 sm:w-20"
                  />
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-1">
                      <p className="truncate font-display text-[10px] font-bold text-[#f5e6c8]">
                        {u.specimen.name}
                      </p>
                      <span className="shrink-0 font-mono text-[8.5px] font-bold text-[#fbbf24]">
                        {u.specimen.stars}★
                      </span>
                    </div>
                    <p className="truncate font-mono text-[8px] text-[#cbb489]">
                      {u.specimen.primaryRace}
                    </p>
                    <HealthMeterSvg
                      hp={u.hp}
                      maxHp={u.maxHp}
                      shield={u.shield}
                      tone="ally"
                      compact
                    />
                    <p className="mt-0.5 truncate font-mono text-[8.5px] tabular-nums text-[#e5d5b5]">
                      {u.hp}/{u.maxHp}
                      {u.shield > 0 ? ` +${u.shield}S` : ''}
                      {u.atkBuffTurns > 0 ? ' · +ATK' : ''}
                      {u.defBuffTurns > 0 ? ' · +DEF' : ''}
                      {u.lifestealTurns > 0 ? ' · Raub' : ''}
                    </p>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Right Side: 1-3 Enemy Monsters (Mirrored via scaleX(-1) for 3/4-right Altar Chimeras; Tap to Focus Target!) */}
          <div className="flex flex-col gap-1.5">
            {enemies.map((e) => {
              const isFocused = battle.selectedEnemyUid === e.specimen.uid;
              const isActing = battle.activeActorId === e.specimen.uid;
              const isDead = e.hp <= 0;
              const counterHint =
                activePlayerUnit && !isDead
                  ? getRaceCounterInfo(
                      activePlayerUnit.specimen.primaryRace,
                      e.specimen.primaryRace
                    ).label
                  : null;

              return (
                <button
                  key={e.specimen.uid}
                  type="button"
                  disabled={isDead}
                  onClick={() =>
                    setBattle((s) => ({ ...s, selectedEnemyUid: e.specimen.uid }))
                  }
                  className={`flex items-center justify-between gap-1.5 border px-1.5 py-1 text-right shadow-[0_4px_12px_rgba(0,0,0,0.75)] transition-opacity ${
                    isDead
                      ? 'border-[#3f2e21]/35 bg-[#120d0a]/55 opacity-30'
                      : isFocused
                        ? 'border-[#fbbf24] bg-[#24170c]/92 shadow-[0_0_14px_rgba(251,191,36,0.35)]'
                        : isActing
                          ? 'border-[#f97316] bg-[#22130b]/90'
                          : 'border-[#8f6f3e]/75 bg-[#140f0b]/88'
                  }`}
                >
                  <div className="min-w-0 flex-1 text-left">
                    <div className="flex items-center justify-between gap-1">
                      <p className="truncate font-display text-[10px] font-bold text-[#fde68a]">
                        {e.specimen.name}
                      </p>
                      <span className="shrink-0 font-mono text-[8.5px] font-bold text-[#fbbf24]">
                        {e.specimen.stars}★
                      </span>
                    </div>
                    <HealthMeterSvg
                      hp={e.hp}
                      maxHp={e.maxHp}
                      shield={e.shield}
                      tone="enemy"
                      compact
                    />
                    <p className="mt-0.5 truncate font-mono text-[8.5px] tabular-nums text-[#fed7aa]">
                      {e.specimen.primaryRace}
                      {counterHint ? ` · ${counterHint}` : ` · ${e.hp} LP`}
                    </p>
                  </div>

                  <CutoutSprite
                    imageUrl={e.specimen.imageUrl}
                    specimen={e.specimen.isBoss ? undefined : e.specimen}
                    alt={e.specimen.name}
                    flipHorizontal={Boolean(e.specimen.forgedPartIds)}
                    breathing={!isDead}
                    shaking={shakeUids.includes(e.specimen.uid)}
                    lungeDirection={lungeUid === e.specimen.uid ? 'left' : null}
                    glowTone={e.specimen.isBoss ? 'amber' : 'none'}
                    frameTone={
                      isFocused
                        ? 'gold'
                        : isActing || e.specimen.isBoss
                          ? 'ember'
                          : 'bronze'
                    }
                    className={`${
                      e.specimen.isBoss ? 'h-20 w-20 sm:h-24 sm:w-24' : 'h-14 w-14 sm:h-20 sm:w-20'
                    } shrink-0`}
                  />
                </button>
              );
            })}
          </div>
        </div>

        {/* Slim Combat Log */}
        <div className="relative z-10 border-t border-[#7d6746]/50 bg-black/75 px-3 py-1 text-center">
          <p className="truncate text-[11px] text-[#efe3c8]">{combatLog}</p>
        </div>
      </div>

      {/* Bottom Command Deck: Manual Monster Skills, Pure Support Trainer Skills, or Victory/Defeat */}
      <div className="mx-auto mt-1.5 w-full max-w-2xl shrink-0">
        {battle.outcome === 'won' ? (
          <div className="grid grid-cols-12 gap-1.5">
            <button
              type="button"
              onClick={() => {
                const nextStage = encounter.stage + 1;
                const nextEnc =
                  encounter.mode === 'relay'
                    ? buildRelayEncounter(nextStage)
                    : buildFactionEncounter(encounter.factionRace!, nextStage);
                setEncounter(nextEnc);
                rewardGrantedForWaveRef.current = false;
                setBattle(
                  createInitialSnapshot(nextEnc, teamCreatures, trainerClass, trainerTalents)
                );
              }}
              className="steampunk-btn-amber col-span-8 flex min-h-[48px] items-center justify-center gap-2 px-3 py-2 font-display text-xs font-bold text-[#fef3c7] whitespace-nowrap active:scale-95"
            >
              <Sparkles className="h-4 w-4 shrink-0" />
              <span>
                {autoRepeat
                  ? 'Sieg! Auto-Farm lädt nächste Stufe...'
                  : `Sieg! Weiter zu Stufe ${encounter.stage + 1}`}
              </span>
            </button>
            <button
              type="button"
              onClick={onExitCombat}
              className="steampunk-btn col-span-4 flex min-h-[48px] items-center justify-center px-2 py-2 font-display text-xs font-bold text-[#efe3c8] whitespace-nowrap active:scale-95"
            >
              Zum Hub
            </button>
          </div>
        ) : battle.outcome === 'lost' ? (
          <div className="grid grid-cols-12 gap-1.5">
            <button
              type="button"
              onClick={() => {
                rewardGrantedForWaveRef.current = false;
                setBattle(
                  createInitialSnapshot(encounter, teamCreatures, trainerClass, trainerTalents)
                );
              }}
              className="steampunk-btn-cyan col-span-7 flex min-h-[48px] items-center justify-center px-3 py-2 font-display text-xs font-bold text-[#e0f2fe] whitespace-nowrap active:scale-95"
            >
              Erneut versuchen
            </button>
            <button
              type="button"
              onClick={onExitCombat}
              className="steampunk-btn col-span-5 flex min-h-[48px] items-center justify-center px-3 py-2 font-display text-xs font-bold text-[#efe3c8] whitespace-nowrap active:scale-95"
            >
              Zurück zum Hub
            </button>
          </div>
        ) : isTrainerTurn ? (
          /* Support Trainer Tactical Turn (3 Pure Support Skills, 0 Damage!) */
          <div className="grid grid-cols-12 gap-1.5">
            {trainerDef.skills.map((sk, idx) => {
              const sIdx = idx as 0 | 1 | 2;
              const cd = battle.trainer.cds[sIdx];
              return (
                <button
                  key={sk.id}
                  type="button"
                  disabled={paused || cd > 0}
                  onClick={() => executeTrainerSkill(sIdx)}
                  className="steampunk-btn-cyan col-span-3 flex min-h-[50px] flex-col items-start justify-center px-2 py-1 text-left active:scale-95 disabled:opacity-40 sm:col-span-3"
                >
                  <span className="flex w-full items-center justify-between gap-1 font-display text-[10px] font-bold text-[#e0f2fe]">
                    <span className="truncate">{sk.name}</span>
                    <Crown className="h-3 w-3 shrink-0 text-[#fde047]" />
                  </span>
                  <span className="w-full truncate font-mono text-[9px] text-[#7dd3fc]">
                    {cd > 0 ? `CD ${cd} Rd.` : 'Support bereit'}
                  </span>
                </button>
              );
            })}
            <button
              type="button"
              onClick={onExitCombat}
              className="steampunk-btn col-span-3 flex min-h-[50px] flex-col items-center justify-center px-1 py-1 active:scale-95"
            >
              <LogOut className="h-3.5 w-3.5 text-[#c6b28e]" />
              <span className="mt-0.5 font-display text-[9.5px] font-bold text-[#efe3c8]">
                Rückzug
              </span>
            </button>
          </div>
        ) : (
          /* Active Allied Monster Turn */
          <div className="grid grid-cols-12 gap-1.5">
            <button
              type="button"
              disabled={!activePlayerUnit || paused}
              onClick={() => executeMonsterSkill(false)}
              className="steampunk-btn col-span-5 flex min-h-[50px] flex-col items-start justify-center px-2.5 py-1 text-left active:scale-95 disabled:opacity-45"
            >
              <span className="flex w-full items-center justify-between gap-1 font-display text-[11px] font-bold text-[#fef3c7]">
                <span className="truncate">
                  {activePlayerUnit ? activePlayerUnit.specimen.attack1.name : 'Feind am Zug...'}
                </span>
                <Swords className="h-3 w-3 shrink-0 text-[#fbbf24]" />
              </span>
              <span className="w-full truncate text-[9.5px] text-[#c6b28e]">
                {activePlayerUnit ? activePlayerUnit.specimen.attack1.summary : 'Bitte warten'}
              </span>
            </button>

            <button
              type="button"
              disabled={!activePlayerUnit || paused || activePlayerUnit.cd2 > 0}
              onClick={() => executeMonsterSkill(true)}
              className="steampunk-btn col-span-5 flex min-h-[50px] flex-col items-start justify-center px-2.5 py-1 text-left active:scale-95 disabled:opacity-40"
            >
              <span className="flex w-full items-center justify-between gap-1 font-display text-[11px] font-bold text-[#e0f2fe]">
                <span className="truncate">
                  {activePlayerUnit ? activePlayerUnit.specimen.attack2.name : 'Spezialtechnik'}
                </span>
                <Zap className="h-3 w-3 shrink-0 text-[#38bdf8]" />
              </span>
              <span className="w-full truncate text-[9.5px] text-[#c6b28e]">
                {activePlayerUnit
                  ? activePlayerUnit.cd2 > 0
                    ? `Abklingzeit: ${activePlayerUnit.cd2} Rd.`
                    : activePlayerUnit.specimen.attack2.summary
                  : '—'}
              </span>
            </button>

            <button
              type="button"
              onClick={onExitCombat}
              className="steampunk-btn col-span-2 flex min-h-[50px] flex-col items-center justify-center px-1 py-1 active:scale-95"
            >
              <LogOut className="h-3.5 w-3.5 text-[#c6b28e]" />
              <span className="mt-0.5 font-display text-[9px] font-bold text-[#efe3c8]">
                Hub
              </span>
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
