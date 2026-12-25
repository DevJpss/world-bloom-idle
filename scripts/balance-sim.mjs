// Simulador guloso de balanceamento (roda com `npm run balance:sim -- --days=7 --prestige=off`).
// Não faz parte do build; ajuda a calibrar custos/metas sem esperar dias de jogo real.
import {
  INITIAL_STATE, GENERATORS, UPGRADES, TRAILS,
  recalcDerived, tick, generateEssence, getWorldStage, STAGE_NAMES,
  getGeneratorCost, getTrailCost, getTrailLevel,
  getTotalEssencePerSecond, isUpgradeUnlocked, buyGenerator, buyUpgrade, buyTrail,
  getPrestigeGain, prestige, countOwnedUpgrades, UPGRADE_CATALOG_SIZE, applySpaceEvent,
  countUnlockedAchievements, ACHIEVEMENT_CATALOG_SIZE, formatNumber,
} from '../src/game/logic.ts';

const args = Object.fromEntries(process.argv.slice(2).map((a) => { const [k, v] = a.replace(/^--/, '').split('='); return [k, v ?? '1']; }));
const DAYS = Number(args.days ?? 7);
const RULE = args.prestige ?? 'off';
const VERBOSE = args.quiet !== '1';
const TRACE = args.trace === '1';
const globalThis2 = globalThis;
globalThis2.__traceOn = false;
const trace = [];
const TRACE_FROM = Number(args.traceFrom ?? 0);
const TRACE_TO = Number(args.traceTo ?? 1e18);
const MAX_T = DAYS * 86400;
// teto de essência vitalícia que encerra a simulação (padrão 1e42; use --stop=1e55 para ver a era 9)
const STOP_LIFETIME = Number(args.stop ?? 1e42);

function fmtT(sec) {
  if (sec < 60) return `${sec.toFixed(0)}s`;
  if (sec < 3600) return `${Math.floor(sec / 60)}m${String(Math.floor(sec % 60)).padStart(2, '0')}`;
  if (sec < 86400) return `${Math.floor(sec / 3600)}h${String(Math.floor((sec % 3600) / 60)).padStart(2, '0')}`;
  return `${Math.floor(sec / 86400)}d${String(Math.floor((sec % 86400) / 3600)).padStart(2, '0')}h`;
}

function epsOf(s) { return getTotalEssencePerSecond(s); }

function buyPhase(s) {
  for (let guard = 0; guard < 600; guard++) {
    const before = s;
    const eps = epsOf(s);
    const stage = getWorldStage(s.totalEssence).level;
    let best = null;
    for (const def of GENERATORS) {
      if (stage < def.minStage) continue;
      const owned = s.generators[def.id] ?? 0;
      const cost = getGeneratorCost(def, owned);
      if (s.essence < cost) continue;
      const gain = epsOf({ ...s, generators: { ...s.generators, [def.id]: owned + 1 } }) - eps;
      if (gain > 0) {
        const payback = cost / gain;
        if (!best || payback < best.payback) best = { kind: 'gen', id: def.id, payback };
      }
    }
    for (const def of TRAILS) {
      const lvl = getTrailLevel(s.trails, def.id);
      if (lvl >= def.maxLevel || stage < def.minStage) continue;
      const cost = getTrailCost(def, lvl);
      if (s.essence < cost) continue;
      const gain = epsOf({ ...s, trails: { ...s.trails, [def.id]: lvl + 1 } }) - eps;
      if (gain > 0) {
        const payback = cost / gain;
        if (!best || payback < best.payback) best = { kind: 'trail', id: def.id, payback };
      } else if (s.essence >= cost * 3 && (!best || cost < best.utilityCost)) {
        best = { kind: 'trail', id: def.id, payback: 1e9, utilityCost: cost };
      }
    }
    for (const def of UPGRADES) {
      if (s.upgrades[def.id] || !isUpgradeUnlocked(s, def) || s.essence < def.cost) continue;
      if (def.target === 'global' || def.target === 'generator') {
        const gain = epsOf({ ...s, upgrades: { ...s.upgrades, [def.id]: true } }) - eps;
        if (gain > 0) {
          const payback = def.cost / gain;
          if (!best || payback < best.payback) best = { kind: 'upg', id: def.id, payback };
        }
      } else if (s.essence >= def.cost * 2 && (!best || def.cost < (best.utilityCost ?? Infinity))) {
        best = { kind: 'upg', id: def.id, payback: 1e9, utilityCost: def.cost };
      }
    }
    if (!best) break;
    if (best.kind === 'gen') s = buyGenerator(s, best.id, 1);
    else if (best.kind === 'trail') s = buyTrail(s, best.id);
    else s = buyUpgrade(s, best.id);
    if (s === before) break;
    if (TRACE && globalThis.__traceOn) {
      const defT = best.kind === 'trail' ? TRAILS.find((x) => x.id === best.id) : best.kind === 'gen' ? GENERATORS.find((x) => x.id === best.id) : UPGRADES.find((x) => x.id === best.id);
      if (best.kind === 'trail') trace.push(`${best.id}→nv${s.trails[best.id]} (${formatNumber(getTrailCost(defT, getTrailLevel(s.trails, best.id)))}) eps=${formatNumber(epsOf(s))}`);
      else if (best.kind === 'gen') trace.push(`${best.id}→x${s.generators[best.id]} eps=${formatNumber(epsOf(s))}`);
      else trace.push(`upg ${best.id} eps=${formatNumber(epsOf(s))}`);
    }
  }
  return s;
}

let s = recalcDerived({
  ...INITIAL_STATE,
  generators: { ...INITIAL_STATE.generators },
  upgrades: { ...INITIAL_STATE.upgrades },
  trails: { ...INITIAL_STATE.trails },
  achievements: { ...INITIAL_STATE.achievements },
});

const logs = [];
const seen = new Set();
const note = (key, msg) => { if (!seen.has(key)) { seen.add(key); logs.push(`${fmtT(t)}  ${msg}`); } };
let t = 0;
let clickAcc = 0;
let lastPrestigeT = 0;
let runStartT = 0;
let eventAcc = 0, evIdx = 0;
let maxTrailLevels = 0;
let nextContractLog = 10;

function prestigeRuleOk() {
  const gain = getPrestigeGain(s.totalEssence, s.prestigeCount);
  if (gain < 1) return false;
  if (t - lastPrestigeT < 60) return false;
  if (RULE === 'off') return false;
  if (RULE === 'greedy') return gain >= Math.max(3, Math.ceil(s.lightSeeds * 0.25));
  if (RULE === 'seedx2') return gain >= Math.max(3, s.lightSeeds * 2);
  if (RULE === 'fixed') return true;
  if (RULE.startsWith('ratio')) {
    const ratio = Number(RULE.slice(5)) || 1;
    return gain >= Math.max(3, Math.ceil((s.lightSeeds + 1) * ratio)) && t - lastPrestigeT >= 600;
  }
  return false;
}

while (t < MAX_T) {
  const dt = t < 600 ? 0.25 : t < 3600 ? 1 : t < 6 * 3600 ? 5 : t < 24 * 3600 ? 15 : 30;
  if (t - runStartT < 300) {
    clickAcc += dt;
    while (clickAcc >= 0.5 - 1e-9) { s = generateEssence(s); clickAcc -= 0.5; }
  }
  s = tick(s, dt);
  eventAcc += dt;
  if (eventAcc >= 180) { eventAcc = 0; s = applySpaceEvent(s, ['meteor', 'shooting', 'eclipse'][evIdx++ % 3]); }
  t += dt;
  globalThis.__traceOn = TRACE && t >= TRACE_FROM && t <= TRACE_TO;
  s = buyPhase(s);

  // registros
  const stage = getWorldStage(s.totalEssence).level;
  note(`stage${stage}`, `ERA ${stage} ${STAGE_NAMES[stage]} (total run ${formatNumber(s.totalEssence)})`);
  for (const def of GENERATORS) {
    if ((s.generators[def.id] ?? 0) > 0) note(`gen_${def.id}`, `1º ${def.name} (custo base ${formatNumber(def.baseCost)}) eps=${formatNumber(s.essencePerSecond)}`);
  }
  const trailLevels = Object.values(s.trails).reduce((a, b) => a + b, 0);
  maxTrailLevels = Math.max(maxTrailLevels, trailLevels);
  for (const th of [25, 50, 100, 150, 200, 250]) if (trailLevels >= th) note(`trails${th}`, `trilhas: ${th} níveis comprados (upgrades totais ${countOwnedUpgrades(s)}, eps=${formatNumber(s.essencePerSecond)})`);
  for (const th of [50, 100, 150, 200, 250, 280, 300]) if (countOwnedUpgrades(s) >= th) note(`owned${th}`, `upgrades totais ${th} / ${UPGRADE_CATALOG_SIZE}`);
  for (const th of [50, 100, 150, 200, 250, 300]) if (countUnlockedAchievements(s.achievements) >= th) note(`ach${th}`, `conquistas ${th} / ${ACHIEVEMENT_CATALOG_SIZE}`);
  if (countOwnedUpgrades(s) >= UPGRADE_CATALOG_SIZE) note('catalog', `CATÁLOGO COMPLETO: ${UPGRADE_CATALOG_SIZE} upgrades`);
  if (countUnlockedAchievements(s.achievements) >= ACHIEVEMENT_CATALOG_SIZE) note('achall', `TODAS as ${ACHIEVEMENT_CATALOG_SIZE} conquistas`);
  if (s.contractsDone >= nextContractLog) {
    logs.push(`${fmtT(t)}  contratos: ${s.contractsDone} concluídos (sementes ${s.lightSeeds}, prestígio ${s.prestigeCount})`);
    nextContractLog = s.contractsDone < 20 ? nextContractLog + 10 : nextContractLog + 25;
  }
  if (prestigeRuleOk()) {
    const gain = getPrestigeGain(s.totalEssence, s.prestigeCount);
    const before = { total: s.totalEssence, seeds: s.lightSeeds, count: s.prestigeCount, stage };
    const next = prestige(s);
    if (next !== s) {
      logs.push(`${fmtT(t)}  RENASCER #${next.prestigeCount}: +${gain} sementes (${before.seeds} → ${next.lightSeeds}), total da run ${formatNumber(before.total)}, era ${STAGE_NAMES[stage]}, contratos ${next.contractsDone}, eps depois ${formatNumber(next.essencePerSecond)}`);
      s = next;
      lastPrestigeT = t;
      runStartT = t;
      clickAcc = 0;
    }
  }
  // segurança para saltos gigantes: se já passou de 1e40 de essência vitalícia, encerra
  if (s.lifetimeEssence > STOP_LIFETIME) { logs.push(`${fmtT(t)}  [fim: lifetime > ${STOP_LIFETIME.toExponential(0)}]`); break; }
}

const stage = getWorldStage(s.totalEssence).level;
logs.push(`FIM ${fmtT(t)}: era ${stage} ${STAGE_NAMES[stage]}, eps ${formatNumber(s.essencePerSecond)}, essência ${formatNumber(s.essence)}, vitalícia ${formatNumber(s.lifetimeEssence)}, sementes ${s.lightSeeds}, renasceres ${s.prestigeCount}, upgrades ${countOwnedUpgrades(s)}/${UPGRADE_CATALOG_SIZE}, conquistas ${countUnlockedAchievements(s.achievements)}/${ACHIEVEMENT_CATALOG_SIZE}, contratos ${s.contractsDone}, níveis de trilha ${maxTrailLevels}`);
if (VERBOSE) console.log(logs.join('\n'));
else console.log(logs.slice(-1)[0]);
if (trace.length) console.log('--- TRACE ---\n' + trace.slice(0, 120).join('\n'));
