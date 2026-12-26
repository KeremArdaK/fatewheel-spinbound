/* modes.js — v3.1
 * Turnuva, Endless, Adventure ve Lonca Kroniği kuralları. Durum nesneleri üzerinde çalışır; DOM ve kayıt ui.js'te. */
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

  /* ---------------------------------------------------------------- 4. LONCA KRONİĞİ
   * chron: { seals, cleared, roster, activeId, morgue, pending, camp }. Aşamalar 1–96 diye tek sırada numaralanır.
   * pending: bedeli ödenmiş ama tamamlanmamış aday var; sayfa kapanırsa açılışta kendiliğinden tamamlanır. */
  const STORY = PI.storyData;
  const STAGES = STORY.chapters.flatMap((chapter) => chapter.stages.map((stage) => ({ chapter, stage })));
  const MORGUE_MAX = 300; /* shortcut: en eski dosyalar düşer; localStorage dolmadan daha fazlası gerekirse dosyalar kısaltılmalı */

  /* Hikâye metni ya iki dilde { tr, en } ya da iki dilde de aynı olan tek metindir. */
  const say = (text) => (typeof text === 'string' ? text : text[PI.i18n.lang()]);

  /* Aşamanın düşmanı. Metinleri aktif dili okur; savaş sürerken dil değişse de doğru görünür. */
  function storyFoe(n) {
    const { chapter, stage } = STAGES[n - 1];
    const E = stage.enemy;
    const foe = G.buildEnemy({
      id: 'story-' + n, rarity: E.rarity, race: E.race, arch: E.arch, element: E.element, talent: E.talent, talent2: null,
      lineageFamily: null, lineage: null, relic: E.relic || null, synergies: [], weakness: E.weakness || null, chaos: 'dud', chaosNote: '',
      record: { w: 0, l: 0, goat: 0, endless: 0 }, createdAt: 0
    }, E.sp);
    if (stage.isBoss) foe.isBoss = true;
    const text = (get) => ({ enumerable: true, get: () => say(get()) });
    Object.defineProperties(foe, { name: text(() => E.name), title: text(() => E.title) });
    foe.lore = Object.defineProperties({ format: null, relations: [] }, {
      warCry: text(() => E.warCry || ''), origin: text(() => chapter.title), backstory: text(() => E.lore || stage.briefing)
    });
    return foe;
  }

  /* Canlı karakter yoksa çark ücretsizdir; oyun hiçbir zaman kilitlenmez. */
  const spinCost = (chron) => (chron.roster.length ? STORY.spinCost : 0);

  /* Yeni adayın bedelini alır. Mühür yetmiyorsa false döner ve hiçbir şey değişmez. */
  function payForSpin(chron) {
    const cost = spinCost(chron);
    if (chron.pending) return true;
    if (chron.seals < cost) return false;
    chron.seals -= cost;
    chron.pending = true;
    return true;
  }

  function enlist(chron, char) {
    Object.assign(char, { originMode: 'chronicle', xp: 0, best: 0, xpSpent: 0, grown: 1, train: {} });
    G.STAT_IDS.forEach((id) => { char.train[id] = 0; });
    chron.pending = false;
    chron.roster.push(char);
    if (!activeHero(chron)) chron.activeId = char.id;
    return char;
  }

  const activeHero = (chron) => chron.roster.find((c) => c.id === chron.activeId) || null;

  /* Seviye L için gereken toplam XP */
  const xpFor = (level) => STORY.level.xp * level * (level - 1) / 2;
  function levelOf(xp) {
    let level = 1;
    while (xp >= xpFor(level + 1)) level++;
    return level;
  }

  /* İlk geçiş tam, tekrar geçiş azaltılmış ödül verir. */
  function stageReward(chron, n) {
    const { chapter, stage } = STAGES[n - 1];
    const k = (stage.isBoss ? STORY.reward.boss : 1) * (n <= chron.cleared ? STORY.reward.replay : 1);
    return { seals: Math.round(chapter.sealRewardBase * k), xp: Math.round(chapter.xpRewardBase * k) };
  }
  const legacySeals = (hero) => STORY.legacy.base + STORY.legacy.perStage * hero.best;

  const canEnter = (chron, n) => !!activeHero(chron) && n >= 1 && n <= Math.min(chron.cleared + 1, STAGES.length);

  /* Kahramanın bu aşamadaki tahmini kazanma oranı (0–1): kayda dokunmayan kısa bir deneme serisi */
  function storyOdds(hero, n) {
    const foe = storyFoe(n);
    const tries = 60;
    let wins = 0;
    for (let i = 0; i < tries; i++) wins += C.simulate(hero, foe).winner === 0;
    return wins / tries;
  }

  /* Kahramanı kadrodan morga taşır. fate: diedAtStage + killedBy (aşama), inCamp + killedBy (av kampı) ya da sacrificedTo (sunak) */
  function bury(chron, hero, fate) {
    chron.roster.splice(chron.roster.indexOf(hero), 1);
    if (chron.activeId === hero.id) {
      chron.activeId = chron.roster.length ? chron.roster[0].id : null;
      chron.camp.running = false; /* av, sıradaki kahramanla kendiliğinden sürmez */
    }
    chron.morgue.unshift(Object.assign(hero, fate, { diedAt: Date.now() }));
    chron.morgue.length = Math.min(chron.morgue.length, MORGUE_MAX);
  }

  /* Savaşın sonucunu kayda işler. Yenilgi kalıcıdır: kahraman kadrodan çıkar, morga kaldırılır. */
  function resolveStory(chron, hero, n, won) {
    const { stage } = STAGES[n - 1];
    if (won) {
      const reward = stageReward(chron, n);
      const first = n > chron.cleared;
      chron.seals += reward.seals;
      chron.cleared = Math.max(chron.cleared, n);
      hero.xp += reward.xp;
      hero.best = Math.max(hero.best, n);
      hero.record.w++;
      const levels = growHero(chron, hero);
      if (first) chron.roster.forEach((c) => growHero(chron, c)); /* tavan yükselmiş olabilir */
      return Object.assign(reward, { won, first, levels, unlocks: first ? stage.unlocks : [] });
    }
    const seals = legacySeals(hero);
    chron.seals += seals;
    hero.record.l++;
    const name = stage.enemy.name;
    bury(chron, hero, { diedAtStage: n, killedBy: typeof name === 'string' ? { tr: name, en: name } : { tr: name.tr, en: name.en } });
    return { won, seals, unlocks: [] };
  }

  /* ---------------------------------------------------------------- 5. LONCA KAMPI
   * Talim, sunak ve av kampı. Ayarları story-data.js'teki camp bölümündedir. */
  const CAMP = STORY.camp;
  const openNow = (chron) => G.computeUnlocks(chron.cleared);
  const chaptersOpen = (chron) => Math.min(STORY.chapters.length, Math.floor(chron.cleared / 8) + 1);
  const clone = (x) => JSON.parse(JSON.stringify(x));
  const spOf = (c) => G.calcSP(c.stats).sp;

  /* Talimle ulaşılabilecek en yüksek statlar ve seviye ile özün götürebileceği en yüksek SP. Son bölüm geçilince SP sınırı kalkar. */
  function capsOf(chron) {
    const open = openNow(chron);
    const stats = {};
    G.STAT_IDS.forEach((id) => { stats[id] = G.statCap(id, open); });
    return { cap: open.cap, stats, sp: chron.cleared >= STAGES.length ? Infinity : Math.round(G.calcSP(stats).sp * CAMP.ceiling) };
  }

  /* Seviyelerin SP'sini tavana kadar verir; kalanı Story'de ilerleyince verilir. Dönen: verilen seviye sayısı */
  function growHero(chron, hero) {
    const limit = capsOf(chron).sp;
    const from = hero.grown;
    while (hero.grown < levelOf(hero.xp) && spOf(hero) + STORY.level.sp <= limit) {
      G.addSP(hero, STORY.level.sp);
      hero.grown++;
    }
    return hero.grown - from;
  }

  const freeXp = (hero) => hero.xp - hero.xpSpent;
  const canPay = (chron, hero, cost) => chron.seals >= (cost.seals || 0) && freeXp(hero) >= (cost.xp || 0);
  function pay(chron, hero, cost) {
    if (!canPay(chron, hero, cost)) return false;
    chron.seals -= cost.seals || 0;
    hero.xpSpent += cost.xp || 0;
    return true;
  }

  /* ------------------------------------------------ Talim & Terfi */
  /* to: talimden sonraki değer; tavandaki statta null */
  function trainPlan(chron, hero, stat) {
    const K = CAMP.train;
    const n = hero.train[stat];
    const value = hero.stats[stat];
    const to = G.statAfter(stat, value, K.gain, G.statCap(stat, openNow(chron)));
    return { to: to > value ? to : null, times: n, cost: { xp: Math.round(K.xp + K.xpGrowth * Math.pow(n, K.power)), seals: K.seals + n } };
  }

  function trainStat(chron, hero, stat) {
    const plan = trainPlan(chron, hero, stat);
    if (plan.to === null || !pay(chron, hero, plan.cost)) return false;
    hero.stats[stat] = plan.to;
    hero.train[stat]++;
    return true;
  }

  /* Sıradaki nadirlik; en üstteyse null. ready: bedel dışındaki bütün şartlar tamam */
  function ascendPlan(chron, hero) {
    const next = D.rarities[G.rarityIndex(hero.rarity) + 1];
    if (!next) return null;
    const K = CAMP.ascend[next.id];
    const known = openNow(chron).rarity.has(next.id);
    return { to: next.id, sp: K.sp, cost: { xp: K.xp, seals: K.seals }, known, ready: known && spOf(hero) >= K.sp };
  }

  function ascend(chron, hero) {
    const plan = ascendPlan(chron, hero);
    if (!plan || !plan.ready || !pay(chron, hero, plan.cost)) return null;
    hero.rarity = plan.to;
    G.STAT_IDS.forEach((id) => { hero.stats[id] = Math.round(hero.stats[id] * CAMP.ascend.bonus * (id === 'hp' ? 1 : 10)) / (id === 'hp' ? 1 : 10); });
    return plan.to;
  }

  /* Kilidi sonradan açılmış, kahramanda hâlâ boş olan yuvalar */
  function emptySlots(chron, hero) {
    const open = openNow(chron);
    return [['lineage', !hero.lineage && open.family.size], ['relic', !hero.relic && open.relic.size], ['chaos', hero.chaos === 'dud' && open.chaos.size]]
      .filter(([, empty]) => empty).map(([slot]) => ({ slot, cost: { seals: CAMP.awaken[slot] } }));
  }

  function awaken(chron, hero, slot) {
    const empty = emptySlots(chron, hero).find((s) => s.slot === slot);
    if (!empty || !pay(chron, hero, empty.cost)) return null;
    return G.awakenSlot(hero, slot, openNow(chron));
  }

  /* ------------------------------------------------ Sentezleme Sunağı
   * Seçenek kimlikleri "ritüel:ayrıntı" biçimindedir. */
  const altarOpen = (chron) => openNow(chron).flag.has('altar');

  /* Kurbanın gücünden alıcıya geçecek statlar. Pay, SP tavanını aşmayacak kadar kısılır. */
  function absorbStats(chron, hero, victim) {
    const limit = capsOf(chron).sp;
    const share = CAMP.altar.share[victim.rarity];
    for (let k = 1; k > 0.01; k -= 0.05) {
      const stats = {};
      G.STAT_IDS.forEach((id) => {
        const edge = victim.stats[id] > hero.stats[id] ? CAMP.altar.edge : 1;
        stats[id] = G.statAfter(id, hero.stats[id], G.uncappedScore(id, victim.stats[id]) * share * edge * k, Infinity);
      });
      if (G.calcSP(stats).sp <= limit) return stats;
    }
    return null;
  }

  /* İkinci yetenek yuvası bölümle ya da nadirlikle açılır. */
  const hasSecondSlot = (chron, hero) => !!hero.talent2 || chaptersOpen(chron) >= CAMP.altar.slotFrom || G.rarityIndex(hero.rarity) >= G.rarityIndex('legendary');

  /* Kurbandan alınabilecek her şey: { id, ritual, block, preview, cost }. block: engelin metin anahtarı; preview: ritüelden sonraki alıcı (reroll'da null) */
  function altarOptions(chron, hero, victim) {
    const open = openNow(chron);
    const options = [];
    const add = (ritual, detail, block, change, cost) => {
      const o = { id: ritual + ':' + detail, ritual, detail, block: block || (cost && !canPay(chron, hero, cost) ? 'altar.noSeals' : ''), cost: cost || {}, preview: null };
      if (!block && change) {
        o.preview = Object.assign(clone(hero), change);
        o.preview.synergies = G.openSynergies(o.preview, open);
      }
      options.push(o);
    };

    const stats = absorbStats(chron, hero, victim);
    add('absorb', 'stats', stats ? '' : 'altar.atCap', { stats });

    ['talent', 'talent2'].filter((from) => victim[from]).forEach((from) => {
      const id = victim[from];
      const same = id === hero.talent || id === hero.talent2 ? 'altar.same' : '';
      add('talent', from + '>talent', same, { talent: id });
      add('talent', from + '>talent2', same || (hero.talent2 ? 'altar.slotFull' : hasSecondSlot(chron, hero) ? '' : 'altar.slotLocked'), { talent2: id });
    });

    add('heirloom', 'relic', !victim.relic ? 'altar.noRelic' : victim.relic === hero.relic ? 'altar.same' : '', { relic: victim.relic });
    add('heirloom', 'lineage', !victim.lineage ? 'altar.noLineage' : victim.lineage === hero.lineage ? 'altar.same' : '', { lineage: victim.lineage, lineageFamily: victim.lineageFamily });

    const clean = !hero.weakness ? 'altar.noWeakness' : G.rarityIndex(victim.rarity) < G.rarityIndex(hero.rarity) ? 'altar.lowRarity' : '';
    add('weakness', 'swap', clean || (!victim.weakness ? 'altar.victimClean' : victim.weakness === hero.weakness ? 'altar.same' : ''), { weakness: victim.weakness });
    add('weakness', 'reroll', clean);
    add('weakness', 'purge', clean || (chaptersOpen(chron) < CAMP.altar.purifyFrom ? 'altar.purgeLocked' : ''), { weakness: null, purified: true }, { seals: CAMP.altar.purifySeals });
    return options;
  }

  /* Kurbanı morga kaldırır, seçileni aktif kahramana işler. Olmayacak ritüelde null döner ve hiçbir şey değişmez. */
  function sacrifice(chron, victim, optionId) {
    const hero = activeHero(chron);
    if (!hero || !altarOpen(chron) || victim === hero || !chron.roster.includes(victim)) return null;
    const option = altarOptions(chron, hero, victim).find((o) => o.id === optionId);
    if (!option || option.block || !pay(chron, hero, option.cost)) return null;
    let failed = false;
    if (option.preview) {
      ['stats', 'talent', 'talent2', 'relic', 'lineage', 'lineageFamily', 'weakness', 'synergies'].forEach((k) => { hero[k] = option.preview[k]; });
      if (option.preview.purified) hero.purified = true;
    } else if (Math.random() < CAMP.altar.reroll) {
      hero.weakness = G.rollLayer('weakness', Object.assign(clone(hero), { weakness: null }), only(openNow(chron), hero.weakness)).choice.id;
    } else failed = true;
    bury(chron, victim, { sacrificedTo: hero.name });
    return { option, failed };
  }

  /* Eski zayıflık yeniden çıkmaz. */
  const only = (open, old) => Object.assign({}, open, { weakness: new Set([...open.weakness].filter((id) => id !== old)) });

  /* ------------------------------------------------ AFK Av Kampı
   * camp: { zone, lethal, running, lastSeen, session, carry, relics, log }. lastSeen: avların hesaplandığı an; süren avın bitişine kadar ileridedir.
   * carry: tam sayıya ulaşmamış ödül. relics: Kanlı Av'dan gelen, henüz kuşanılmamış yadigârlar. */
  const HUNT = CAMP.hunt;
  const HUNT_MAX = HUNT.fightMs[1] + HUNT.restMs[1];
  const LOG_MAX = 15;
  const newSession = () => ({ kills: 0, seals: 0, xp: 0, ms: 0 });

  const zoneOf = (z) => CAMP.zones[z - 1];
  const zoneRange = (z) => { const sp = zoneOf(z).foes.map((f) => f.sp); return [Math.min(...sp), Math.max(...sp)]; };

  /* Bir avın ödülü; küsuratlıdır */
  function huntReward(z, lethal) {
    const chapter = STORY.chapters[z - 1];
    const k = lethal ? HUNT.lethal : 1;
    return { seals: chapter.sealRewardBase * HUNT.seals * k, xp: chapter.xpRewardBase * HUNT.xp * k };
  }

  function campFoe(z, i) {
    const E = zoneOf(z).foes[i];
    const foe = G.buildEnemy({
      id: 'camp-' + z + '-' + i, rarity: E.rarity, race: E.race, arch: E.arch, element: E.element, talent: E.talent, talent2: null,
      lineageFamily: null, lineage: null, relic: E.relic || null, synergies: [], weakness: null, chaos: 'dud', chaosNote: '',
      record: { w: 0, l: 0, goat: 0, endless: 0 }, createdAt: 0
    }, E.sp);
    const text = (get) => ({ enumerable: true, get: () => say(get()) });
    foe.lore = Object.defineProperties({ format: null, relations: [] }, { origin: text(() => STORY.chapters[z - 1].subtitle), backstory: text(() => zoneOf(z).desc) });
    return Object.defineProperties(foe, { name: text(() => E.name), title: text(() => zoneOf(z).name) });
  }

  /* Savaş ve toparlanma süresi: uzun savaş uzun sürer, çok yaralanan uzun dinlenir. */
  function huntTimes(hero, result) {
    const last = result.events[result.events.length - 1];
    const [lo, hi] = HUNT.fightMs;
    const lost = 1 - Math.min(1, last.hp[0] / hero.stats.hp);
    return { fightMs: Math.min(hi, Math.max(lo, last.round * HUNT.msPerRound)), restMs: Math.round(HUNT.restMs[0] + (HUNT.restMs[1] - HUNT.restMs[0]) * lost) };
  }

  /* Seçili bölgenin tahmini: kazanma oranı ve saatlik verim. Kayda dokunmaz. */
  function campEstimate(hero, z, lethal) {
    const tries = 15;
    let wins = 0;
    let ms = 0;
    zoneOf(z).foes.forEach((_, i) => {
      const foe = campFoe(z, i);
      for (let t = 0; t < tries; t++) {
        const result = C.simulate(hero, foe);
        const time = huntTimes(hero, result);
        ms += time.fightMs + time.restMs;
        wins += result.winner === 0;
      }
    });
    const total = tries * zoneOf(z).foes.length;
    const perHour = 3600000 / (ms / total) * (wins / total);
    const reward = huntReward(z, lethal);
    return { rate: wins / total, seals: reward.seals * perHour, xp: reward.xp * perHour };
  }

  const canHunt = (chron, z) => !!activeHero(chron) && z >= 1 && z <= chaptersOpen(chron);

  /* Yeni oturum. Durdurup başlatmak süren avın süresini kısaltmaz. */
  function startCamp(chron, now) {
    const camp = chron.camp;
    if (!canHunt(chron, camp.zone)) return false;
    Object.assign(camp, { running: true, session: newSession(), lastSeen: Math.max(now, camp.lastSeen) });
    return true;
  }

  /* Tek av: rastgele bir düşman, savaş ve sonucu. Sonuç hemen kayda geçer, ekran onu sonradan oynatır. */
  function campHunt(chron) {
    const camp = chron.camp;
    const hero = activeHero(chron);
    const z = camp.zone;
    const index = Math.floor(Math.random() * zoneOf(z).foes.length);
    const foe = campFoe(z, index);
    const result = C.simulate(hero, foe);
    const hunt = Object.assign({ hero, foe, result, levels: 0, relic: null, end: null, legacy: 0 }, huntTimes(hero, result));
    const entry = { z, i: index, type: 'kill', at: Date.now(), seals: 0, xp: 0 };
    camp.session.ms += hunt.fightMs + hunt.restMs;
    if (result.winner === 0) {
      const reward = huntReward(z, camp.lethal);
      ['seals', 'xp'].forEach((k) => {
        camp.carry[k] += reward[k];
        entry[k] = Math.floor(camp.carry[k] + 1e-9);
        camp.carry[k] = Math.max(0, camp.carry[k] - entry[k]);
        camp.session[k] += entry[k];
      });
      camp.session.kills++;
      chron.seals += entry.seals;
      hero.xp += entry.xp;
      hunt.levels = growHero(chron, hero);
      if (camp.lethal && foe.relic && !camp.relics.includes(foe.relic) && Math.random() < HUNT.relicChance) {
        camp.relics.push(foe.relic);
        entry.relic = hunt.relic = foe.relic;
      }
    } else {
      camp.running = false;
      hunt.end = entry.type = camp.lethal ? 'death' : 'retreat';
      if (camp.lethal) {
        hunt.legacy = entry.seals = legacySeals(hero);
        chron.seals += hunt.legacy;
        hero.record.l++;
        bury(chron, hero, { inCamp: z, killedBy: Object.assign({}, zoneOf(z).foes[index].name) });
      }
    }
    camp.log.unshift(entry);
    camp.log.length = Math.min(camp.log.length, LOG_MAX);
    return Object.assign(hunt, { entry });
  }

  /* Verilen süreye sığan avları art arda yapar. Başlayan av biter; taşan süre lastSeen'e yazılır. */
  function huntFor(chron, ms, now) {
    const camp = chron.camp;
    const budget = Math.min(ms, HUNT.offline.maxMs);
    const report = { minutes: Math.floor(ms / 60000), zone: camp.zone, hero: activeHero(chron), fights: 0, kills: 0, seals: 0, xp: 0, levels: 0, relics: [], end: null, legacy: 0, foe: null };
    let used = 0;
    while (camp.running && used < budget && report.fights < HUNT.offline.maxFights) {
      const h = campHunt(chron);
      used += h.fightMs + h.restMs;
      report.fights++;
      report.levels += h.levels;
      if (h.relic) report.relics.push(h.relic);
      if (h.end) Object.assign(report, { end: h.end, legacy: h.legacy, foe: h.entry }); else { report.kills++; report.seals += h.entry.seals; report.xp += h.entry.xp; }
    }
    camp.lastSeen = now + Math.min(HUNT_MAX, Math.max(0, used - budget));
    return report;
  }

  /* Sekme kapalıyken geçen süre. Kamp açık değilse ya da süre bir dakikadan kısaysa null */
  function campOffline(chron, now) {
    const camp = chron.camp;
    const away = now - camp.lastSeen;
    if (!camp.running || away < HUNT.offline.minMs) return null;
    return huntFor(chron, away, now);
  }

  const canEquip = (chron) => !!activeHero(chron) && openNow(chron).relic.size > 0;

  /* Ganimet yadigârını kuşandırır; eskisi ganimet sandığına döner. */
  function equipLoot(chron, relic) {
    const hero = activeHero(chron);
    const i = chron.camp.relics.indexOf(relic);
    if (i < 0 || !canEquip(chron) || hero.relic === relic) return false;
    chron.camp.relics.splice(i, 1);
    if (hero.relic && !chron.camp.relics.includes(hero.relic)) chron.camp.relics.push(hero.relic);
    hero.relic = relic;
    hero.synergies = G.openSynergies(hero, openNow(chron));
    return true;
  }

  function sanitizeCamp(raw, chron) {
    raw = raw && typeof raw === 'object' ? raw : {};
    const num = (v) => (Number.isFinite(v) && v > 0 ? v : 0);
    const zone = (v) => Math.min(chaptersOpen(chron), Math.max(1, Math.floor(num(v))));
    const session = raw.session || {};
    const carry = raw.carry || {};
    const relic = (id) => typeof id === 'string' && !!G.get('relic', id);
    return {
      zone: zone(raw.zone), lethal: raw.lethal === true, running: raw.running === true && !!activeHero(chron),
      lastSeen: Math.min(Math.floor(num(raw.lastSeen)), Date.now() + HUNT_MAX),
      session: { kills: Math.floor(num(session.kills)), seals: Math.floor(num(session.seals)), xp: Math.floor(num(session.xp)), ms: num(session.ms) },
      carry: { seals: num(carry.seals) % 1, xp: num(carry.xp) % 1 },
      relics: (Array.isArray(raw.relics) ? raw.relics : []).filter((id, i, all) => relic(id) && all.indexOf(id) === i),
      log: (Array.isArray(raw.log) ? raw.log : [])
        .filter((e) => e && ['kill', 'retreat', 'death'].includes(e.type) && CAMP.zones[e.z - 1] && CAMP.zones[e.z - 1].foes[e.i]).slice(0, LOG_MAX)
        .map((e) => Object.assign({ z: e.z, i: e.i, type: e.type, at: Math.floor(num(e.at)), seals: Math.floor(num(e.seals)), xp: Math.floor(num(e.xp)) }, relic(e.relic) ? { relic: e.relic } : {}))
    };
  }

  /* Kayıttan gelen Kronik. Eksikse sıfırdan başlar. Yalnızca Kronik çarkından doğanlar kabul edilir. */
  function sanitizeChronicle(raw) {
    raw = raw && typeof raw === 'object' ? raw : {};
    const count = (v) => (Number.isFinite(v) && v > 0 ? Math.floor(v) : 0);
    const seen = new Set();
    const heroes = (list) => (Array.isArray(list) ? list : []).map((x) => [G.sanitize(x), x])
      .filter(([c]) => c && c.originMode === 'chronicle' && !c.forged && !seen.has(c.id) && seen.add(c.id));
    /* v3.0 kaydında grown yoktur: o sürüm bütün seviyelerin SP'sini vermişti. */
    const roster = heroes(raw.roster).map(([c]) => Object.assign(c, { grown: Math.min(c.grown || levelOf(c.xp), levelOf(c.xp)) }));
    const line = (v) => (typeof v === 'string' ? v.slice(0, 60) : '');
    const morgue = heroes(raw.morgue).slice(0, MORGUE_MAX).map(([c, x]) => {
      const by = x.killedBy || {};
      const fate = line(x.sacrificedTo) ? { sacrificedTo: line(x.sacrificedTo) }
        : Object.assign(count(x.inCamp) ? { inCamp: Math.min(CAMP.zones.length, count(x.inCamp)) } : { diedAtStage: Math.min(STAGES.length, Math.max(1, count(x.diedAtStage))) }, { killedBy: { tr: line(by.tr) || '—', en: line(by.en) || '—' } });
      return Object.assign(c, fate, { diedAt: count(x.diedAt) });
    });
    const chron = { seals: count(raw.seals), cleared: Math.min(STAGES.length, count(raw.cleared)), roster, activeId: null, morgue, pending: raw.pending === true };
    const active = roster.find((c) => c.id === raw.activeId) || roster[0];
    chron.activeId = active ? active.id : null;
    chron.camp = sanitizeCamp(raw.camp, chron);
    return chron;
  }

  PI.modes = {
    STAGES, say, storyFoe, spinCost, payForSpin, enlist, activeHero, xpFor, levelOf, stageReward, legacySeals, canEnter, storyOdds, resolveStory, sanitizeChronicle,
    CAMP, chaptersOpen, capsOf, freeXp, canPay, trainPlan, trainStat, ascendPlan, ascend, emptySlots, awaken,
    altarOpen, altarOptions, sacrifice,
    zoneOf, zoneRange, huntReward, campFoe, campEstimate, canHunt, startCamp, campHunt, huntFor, campOffline, canEquip, equipLoot,
    duel, recordMatch,
    fitsClass, fillEntrants, createTournament, currentMatch, resolveMatch, roundName,
    createEndless, endlessFight, resolveEndless, rankRuns,
    createAdventure, adventurer, adventureFight, resolveAdventure, canRebirth, rebirthPreview, earlyRebirth, simulateOffline, sanitizeAdventure,
    dominantStat, multiplierFor, essenceFor, adventureFactor, adventureFoe,
    evolutionCost, buyEvolution, talentSlots, waitFactor, setElement
  };
})(window.ProjectIdle);
