/* modes.js — v2.1
 * Turnuva, Endless ve Adventure kuralları. Durum nesneleri üzerinde çalışır; DOM ve kayıt ui.js'te. */
(function (PI) {
  'use strict';
  const D = PI.data;
  const G = PI.generator;
  const C = PI.combat;
  const T = PI.i18n.t;
  const { shuffle } = PI.util;

  /* ---------------------------------------------------------------- ORTAK */
  function scaled(char, k) {
    const stats = {};
    G.STAT_IDS.forEach((id) => { stats[id] = char.stats[id] * k; });
    return Object.assign({}, char, { stats, scale: k });
  }

  const stageFactor = (cfg, stage) => cfg.base * Math.exp(Math.min(cfg.maxExp, cfg.rate * stage + cfg.accel * stage * stage));

  function recordMatch(winner, loser) {
    winner.record.w++;
    loser.record.l++;
  }

  function duel(a, b) {
    const result = C.simulate(a, b);
    return { a, b, result, winner: result.winner === 0 ? a : b, loser: result.winner === 0 ? b : a };
  }

  /* ---------------------------------------------------------------- 1. TURNUVA */
  /* classId boşsa açık sıklettir, herkes uyar. */
  const fitsClass = (c, classId) => !classId || G.classOf(c.stats).id === classId;

  /* Seçilenler + kadrodan rastgele + yetmezse taze üretilmiş konuklar. Sıklet verilirse eklenenlerin hepsi o sıklettendir. */
  function fillEntrants(selected, roster, size, classId) {
    const chosen = selected.slice(0, size);
    const rest = shuffle(roster.filter((c) => !chosen.includes(c) && fitsClass(c, classId)));
    while (chosen.length < size && rest.length) chosen.push(rest.pop());
    while (chosen.length < size) chosen.push(Object.assign(classId ? G.generateForClass(classId) : G.generate(), { guest: true }));
    return chosen;
  }

  function createTournament(entrants, classId) {
    const seeds = shuffle(entrants);
    const rounds = [];
    for (let n = seeds.length / 2; n >= 1; n /= 2) {
      rounds.push(Array.from({ length: n }, () => ({ a: null, b: null, winner: null })));
    }
    rounds[0].forEach((m, i) => { m.a = seeds[i * 2]; m.b = seeds[i * 2 + 1]; });
    return { size: seeds.length, rounds, round: 0, match: 0, champion: null, spClass: classId || null };
  }

  const currentMatch = (t) => (t.champion ? null : t.rounds[t.round][t.match]);

  /* Oynanmış maçı ağaca işler; final ise şampiyonu taçlandırır. */
  function resolveMatch(t, fight) {
    const m = currentMatch(t);
    m.winner = fight.winner;
    recordMatch(fight.winner, fight.loser);
    if (t.round === t.rounds.length - 1) {
      t.champion = fight.winner;
      t.runnerUp = fight.loser;
      t.champion.record.goat++;
      return;
    }
    const next = t.rounds[t.round + 1][Math.floor(t.match / 2)];
    next[t.match % 2 === 0 ? 'a' : 'b'] = fight.winner;
    if (++t.match === t.rounds[t.round].length) { t.match = 0; t.round++; }
  }

  const roundName = (t, i) => T('round.' + t.rounds[i].length); /* o turdaki maç sayısı */

  /* ---------------------------------------------------------------- 2. ENDLESS */
  function createEndless(char) {
    return { char, stage: 1, hp: char.stats.hp, foe: endlessFoe(1), over: false };
  }
  function endlessFoe(stage) {
    return scaled(G.generate(), stageFactor(D.balance.endless, stage));
  }
  const endlessFight = (run) => C.simulate(run.char, run.foe, { hp: [run.hp] });

  /* Kazanınca canının bir kısmını toplar ve yeni dalgaya geçer. */
  function resolveEndless(run, result) {
    if (result.winner !== 0) { run.over = true; return; }
    const max = run.char.stats.hp;
    run.hp = Math.min(max, result.hp[0] + max * D.balance.endless.heal);
    run.stage++;
    run.foe = endlessFoe(run.stage);
  }

  /* En iyi 10 resmî ve en iyi 10 el yapımı koşu. Ayrı tutulur ki Atölye koşuları resmî rekorları listeden düşürmesin. */
  function rankRuns(runs) {
    const left = { true: 10, false: 10 };
    return runs.slice().sort((a, b) => b.stage - a.stage).filter((r) => left[!!r.forged]-- > 0);
  }

  /* ---------------------------------------------------------------- 3. ADVENTURE */
  const ADV = D.balance.adventure;
  const multiplierFor = (points) => 1 + ADV.multPerPoint * Math.pow(points, ADV.multPower);
  const essenceFor = (stage) => Math.max(1, Math.floor(ADV.essence.perStage * Math.pow(stage, ADV.essence.power)));
  const adventureFactor = (stage) => ADV.base * Math.pow(ADV.growth, Math.min(stage, ADV.maxStage) - 1);
  const isBossStage = (stage) => stage % ADV.boss.every === 0;

  /* Boss aşamalarında kadrodan biri "Gezgin Boss" olarak gelebilir. Tanrı Modu karakteri gelmez: her turu orada bitirirdi. */
  function adventureFoe(stage, roster) {
    if (!isBossStage(stage)) return scaled(G.generate(), adventureFactor(stage));
    const wanderers = (roster || []).filter((c) => !c.godMode);
    const wandering = wanderers.length > 0 && Math.random() < ADV.boss.wanderChance;
    const foe = scaled(wandering ? PI.util.pick(wanderers) : G.generate(), adventureFactor(stage) * ADV.boss.power);
    return Object.assign(foe, wandering ? { isBoss: true, isWandering: true } : { isBoss: true });
  }

  /* ------------------------------------------------ Evrim Ağacı */
  const evolutionOf = (id) => D.evolution.find((e) => e.id === id);
  const evoValue = (adv, id) => adv.evolution[id] * evolutionOf(id).value;

  /* Sonraki seviyenin bedeli; en üst seviyede null */
  function evolutionCost(adv, id) {
    const e = evolutionOf(id);
    const level = adv.evolution[id];
    return level >= e.max ? null : Math.round(e.cost * Math.pow(e.costGrowth, level));
  }

  function buyEvolution(adv, id) {
    const cost = evolutionCost(adv, id);
    if (cost === null || adv.essence < cost) return false;
    adv.essence -= cost;
    adv.evolution[id]++;
    return true;
  }

  const talentSlots = (adv) => 1 + evoValue(adv, 'slot');
  const waitFactor = (adv) => 1 - evoValue(adv, 'haste');
  const echoFactor = (adv) => 1 + evoValue(adv, 'echo');

  function setElement(adv, id) {
    if (!adv.evolution.element || !G.get('element', id)) return false;
    adv.element = id;
    return true;
  }

  /* ------------------------------------------------ Durum */
  function startStats(adv) {
    const stats = {};
    G.STAT_IDS.forEach((id) => { stats[id] = ADV.start[id] * (1 + evoValue(adv, 'foundation')) * echoFactor(adv); });
    return stats;
  }

  const emptyRunStats = () => ({ kills: 0, maxHit: 0, absorbed: { hp: 0, str: 0, def: 0, spd: 0 } });

  function createAdventure() {
    const evolution = {};
    D.evolution.forEach((e) => { evolution[e.id] = 0; });
    return {
      stats: Object.assign({}, ADV.start), stage: 1, best: 1, kills: 0, rebirths: 0,
      points: 0, essence: 0, evolution, element: 'neutral', absorbedTalents: [], absorbedRelic: null,
      runStats: emptyRunStats(), autopsy: null, lastSeen: 0,
      foe: adventureFoe(1), auto: false, history: []
    };
  }

  /* Savaş motorunun beklediği karakter biçiminde oyuncu */
  function adventurer(adv) {
    return {
      id: 'player', get name() { return T('adv.hero'); }, element: adv.element, talent: 'endless',
      extraTalents: adv.absorbedTalents.slice(), relic: adv.absorbedRelic, stats: Object.assign({}, adv.stats)
    };
  }

  /* Statlar baskından zayıfa sıralı; ölçek ayıklanır, eşitlik rastgele bozulur. */
  function rankedStats(char) {
    const k = char.scale || 1;
    return G.STAT_IDS
      .map((id) => ({ id, v: G.score(id, char.stats[id] / k) + Math.random() * 1e-6 }))
      .sort((a, b) => b.v - a.v);
  }
  const dominantStat = (char) => rankedStats(char)[0];

  /* Tepkisel Büyüme: düşmanın baskın statı → oyuncunun kazandığı stat(lar) ve payları.
   * Günlükteki gerekçesi "growth.<stat>" metnidir. */
  const GROWTH = {
    spd: { spd: 1 },
    hp: { str: 1 },
    str: { hp: 1 },
    def: { def: 1, str: 0.35 }
  };

  function growthFor(adv, foe) {
    const ranked = rankedStats(foe);
    const base = ADV.gain * foe.scale * multiplierFor(adv.points) * (1 + evoValue(adv, 'adaptation')) * echoFactor(adv);
    const gains = {};
    const absorb = (dom, power) => Object.entries(GROWTH[dom.id]).forEach(([id, share]) => {
      const lead = adv.runStats.absorbed[id] / (D.stats[id].avg * foe.scale);
      const yieldRate = 1 / (1 + Math.pow(lead / ADV.saturation.at, ADV.saturation.power));
      gains[id] = (gains[id] || 0) + D.stats[id].avg * base * (0.7 + 0.6 * dom.v) * share * power * yieldRate;
    });
    absorb(ranked[0], 1);
    const dual = Math.random() < evoValue(adv, 'dual');
    if (dual) absorb(ranked[1], ADV.secondShare);
    return { dominant: ranked[0].id, second: dual ? ranked[1].id : null, gains };
  }

  /* Boss'un ana yeteneğini emer. Yuva doluysa en eski yetenek düşer. */
  function absorbTalent(adv, foe) {
    const id = foe.talent;
    if (!foe.isBoss || id === D.endlessTalent.id || adv.absorbedTalents.includes(id)) return null;
    adv.absorbedTalents.push(id);
    while (adv.absorbedTalents.length > talentSlots(adv)) adv.absorbedTalents.shift();
    return id;
  }

  /* Boss'un İmza Yadigârını kuşanır; tek yuva vardır, yenisi eskisinin yerine geçer. */
  function takeRelic(adv, foe) {
    if (!foe.isBoss || !foe.relic || foe.relic === adv.absorbedRelic) return null;
    adv.absorbedRelic = foe.relic;
    return foe.relic;
  }

  const adventureFight = (adv) => C.simulate(adventurer(adv), adv.foe);

  /* Statların birimi farklıdır (HP ~200, DEF ~17); "en çok emilen" ortalamaya oranla bulunur. */
  function topAbsorbed(run) {
    const top = G.STAT_IDS.map((id) => ({ id, amount: run.absorbed[id], v: run.absorbed[id] / D.stats[id].avg })).sort((a, b) => b.v - a.v)[0];
    return top.v > 0 ? { stat: top.id, amount: top.amount } : { stat: null, amount: 0 };
  }

  /* Şu an rebirth yapılsa ne kazanılır */
  const rebirthPreview = (adv) => ({
    stage: adv.stage, essence: essenceFor(adv.stage), before: multiplierFor(adv.points), after: multiplierFor(adv.points + adv.stage)
  });

  /* Turu bitirir: puan ve Öz verir, her şeyi 1. Stage'e döndürür. Günlük kaydını döndürür. */
  function rebirth(adv, roster, details) {
    const gain = rebirthPreview(adv);
    adv.points += gain.stage;
    adv.essence += gain.essence;
    adv.rebirths++;
    adv.stats = startStats(adv);
    adv.absorbedTalents = [];
    adv.absorbedRelic = null;
    adv.runStats = emptyRunStats();
    adv.stage = 1;
    adv.foe = adventureFoe(1, roster);
    return addHistory(adv, Object.assign({ type: 'rebirth' }, gain, details));
  }

  function addHistory(adv, entry) {
    adv.history.unshift(entry);
    adv.history.length = Math.min(adv.history.length, 30);
    return entry;
  }

  /* Oyuncunun isteğiyle, ölmeden rebirth. Katil olmadığı için otopsi son ölümü göstermeye devam eder. */
  const canRebirth = (adv) => adv.stage > 1;
  const earlyRebirth = (adv, roster) => (canRebirth(adv) ? rebirth(adv, roster, { foe: '', manual: true }) : null);

  /* Sonucu işler: zaferde büyüme, ölümde rebirth. Arayüz için özet döndürür.
   * roster: Gezgin Boss adayları. */
  function resolveAdventure(adv, result, roster) {
    const foe = adv.foe;
    const run = adv.runStats;
    run.maxHit = Math.max(run.maxHit, (result.maxHit && result.maxHit[0]) || 0);
    if (result.winner !== 0) {
      const top = topAbsorbed(run);
      const entry = rebirth(adv, roster, { foe: foe.name });
      adv.autopsy = { foe, stage: entry.stage, essence: entry.essence, kills: run.kills, topStat: top.stat, topAmount: top.amount, maxHit: run.maxHit };
      return entry;
    }
    const g = growthFor(adv, foe);
    Object.entries(g.gains).forEach(([id, v]) => { adv.stats[id] += v; run.absorbed[id] += v; });
    const entry = {
      type: 'grow', stage: adv.stage, foe: foe.name, dominant: g.dominant, second: g.second, gains: g.gains,
      boss: !!foe.isBoss, talent: absorbTalent(adv, foe), relic: takeRelic(adv, foe)
    };
    run.kills++;
    adv.kills++;
    adv.stage++;
    adv.best = Math.max(adv.best, adv.stage);
    adv.foe = adventureFoe(adv.stage, roster);
    return addHistory(adv, entry);
  }

  /* Sayfa kapalıyken geçen süreyi sessizce oynatır. Yapılacak bir şey yoksa null döner. */
  function simulateOffline(adv, roster, now) {
    const O = ADV.offline;
    const away = now - adv.lastSeen;
    if (!adv.auto || !adv.lastSeen || away < O.minMs) return null;
    /* Zaman İvmesi hem savaş süresini kısaltır hem de savaş tavanını aynı oranda yükseltir. */
    const pace = waitFactor(adv);
    const fights = Math.floor(Math.min(O.maxFights / pace, Math.min(away, O.maxMs) / (O.msPerFight * pace)));
    const report = { minutes: Math.floor(away / 60000), fights, kills: 0, rebirths: 0, best: adv.stage, essence: 0 };
    for (let i = 0; i < fights; i++) {
      const entry = resolveAdventure(adv, adventureFight(adv), roster);
      if (entry.type === 'rebirth') { report.rebirths++; report.essence += entry.essence; } else report.kills++;
      report.best = Math.max(report.best, adv.stage);
    }
    adv.lastSeen = now;
    return report;
  }

  /* ------------------------------------------------ Doğrulama ve göç
   * Kayıttan ya da içe aktarımdan gelen durum. Eksik alanlar varsayılanla dolar. */
  function sanitizeAdventure(raw) {
    const adv = createAdventure();
    if (!raw || typeof raw !== 'object') return adv;
    const num = (v) => (Number.isFinite(v) && v > 0 ? v : 0);
    const count = (v, min) => Math.max(min, Math.floor(num(v)));
    ['kills', 'rebirths', 'points', 'essence', 'lastSeen'].forEach((k) => { adv[k] = count(raw[k], 0); });
    adv.stage = count(raw.stage, 1);
    adv.best = Math.max(adv.stage, count(raw.best, 1));
    adv.auto = raw.auto === true;

    const levels = raw.evolution || {};
    D.evolution.forEach((e) => { adv.evolution[e.id] = Math.min(e.max, count(levels[e.id], 0)); });
    setElement(adv, raw.element);
    if (Array.isArray(raw.absorbedTalents)) {
      const known = raw.absorbedTalents.filter((id, i, all) => id !== D.endlessTalent.id && G.get('talent', id) && all.indexOf(id) === i);
      adv.absorbedTalents = known.slice(-talentSlots(adv));
    }
    if (G.get('relic', raw.absorbedRelic)) adv.absorbedRelic = raw.absorbedRelic;

    G.STAT_IDS.forEach((id) => { adv.stats[id] = num(raw.stats && raw.stats[id]) || adv.stats[id]; });
    const foe = G.sanitize(raw.foe);
    adv.foe = foe && foe.scale ? foe : adventureFoe(adv.stage);
    if (raw.evolution === undefined) migrateLegacyRun(adv);

    const run = raw.runStats || {};
    adv.runStats.kills = count(run.kills, 0);
    adv.runStats.maxHit = num(run.maxHit);
    G.STAT_IDS.forEach((id) => { adv.runStats.absorbed[id] = num(run.absorbed && run.absorbed[id]); });
    adv.autopsy = sanitizeAutopsy(raw.autopsy);
    adv.history = (Array.isArray(raw.history) ? raw.history : []).slice(0, 30).filter(validEntry);
    return adv;
  }

  /* v1.0 turu yarıda kalmışsa: yeni eğri o aşamada daha dikse oyuncu aynı oranda güçlendirilir,
   * daha yatıksa statlar olduğu gibi kalır. Kayıttaki hiçbir değer azalmaz. */
  function migrateLegacyRun(adv) {
    const boost = Math.max(1, adventureFactor(adv.stage) / stageFactor(ADV.legacy, adv.stage));
    if (adv.stage > 1) G.STAT_IDS.forEach((id) => { adv.stats[id] *= boost; });
    const boss = isBossStage(adv.stage);
    const ratio = adventureFactor(adv.stage) * (boss ? ADV.boss.power : 1) / adv.foe.scale;
    const foe = scaled(adv.foe, ratio);
    foe.scale = adv.foe.scale * ratio;
    if (boss) foe.isBoss = true;
    adv.foe = foe;
  }

  function sanitizeAutopsy(raw) {
    const foe = raw && typeof raw === 'object' ? G.sanitize(raw.foe) : null;
    if (!foe) return null;
    const num = (v) => (Number.isFinite(v) && v > 0 ? v : 0);
    return {
      foe, stage: Math.max(1, Math.floor(num(raw.stage))), essence: Math.floor(num(raw.essence)), kills: Math.floor(num(raw.kills)),
      topStat: D.stats[raw.topStat] ? raw.topStat : null, topAmount: num(raw.topAmount), maxHit: num(raw.maxHit)
    };
  }

  function validEntry(e) {
    if (!e || typeof e.foe !== 'string' || !Number.isFinite(e.stage)) return false;
    if (e.type === 'rebirth') return Number.isFinite(e.before) && Number.isFinite(e.after) && (e.essence === undefined || Number.isFinite(e.essence));
    return e.type === 'grow' && !!GROWTH[e.dominant] && !!e.gains &&
      (!e.second || !!GROWTH[e.second]) && (!e.talent || !!G.get('talent', e.talent)) && (!e.relic || !!G.get('relic', e.relic)) &&
      Object.keys(e.gains).every((id) => D.stats[id] && Number.isFinite(e.gains[id]));
  }

  PI.modes = {
    duel, recordMatch,
    fitsClass, fillEntrants, createTournament, currentMatch, resolveMatch, roundName,
    createEndless, endlessFight, resolveEndless, rankRuns,
    createAdventure, adventurer, adventureFight, resolveAdventure, canRebirth, rebirthPreview, earlyRebirth, simulateOffline, sanitizeAdventure,
    dominantStat, multiplierFor, essenceFor, adventureFactor, adventureFoe,
    evolutionCost, buyEvolution, talentSlots, waitFactor, setElement
  };
})(window.ProjectIdle);
