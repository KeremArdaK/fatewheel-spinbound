/* generator.js — v3.1
 * Koşullu ağırlıklı RNG motoru ve prosedürel lore üretici. DOM'a dokunmaz. */
(function (PI) {
  'use strict';
  const D = PI.data;
  const I18N = PI.i18n;
  const LORE = PI.loreData;
  /* Aktif dilin lore havuzları; lore-data-en.js yüklenmemişse Türkçe havuzlar */
  const activeLore = () => (I18N.lang() === 'en' && PI.loreDataEn) || PI.loreData;

  /* ---------------------------------------------------------------- YARDIMCILAR */
  const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
  const rand = (lo, hi) => lo + Math.random() * (hi - lo);
  const pick = (list) => list[Math.floor(Math.random() * list.length)];
  const shuffle = (list) => {
    const a = list.slice();
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  };
  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

  /* Büyük sayılar: 1.234 → 12,3K → 4,5M → 1,23e15 (İngilizcede nokta ve virgül yer değiştirir) */
  function fmt(n) {
    const abs = Math.abs(n);
    if (abs < 100) return I18N.point(String(Math.round(n * 10) / 10));
    if (abs < 10000) return Math.round(n).toLocaleString(I18N.locale());
    if (abs >= 1e15) return I18N.point(n.toExponential(2)).replace('e+', 'e');
    const units = ['K', 'M', 'B', 'T'];
    let i = -1;
    let v = n;
    while (Math.abs(v) >= 999.95 && i < units.length - 1) { v /= 1000; i++; }
    return I18N.dec(v, 1) + units[i];
  }

  /* Özel isme Türkçe hâl eki: ek('Kael', 'in') → Kael’in, ek('Zeyra', 'e') → Zeyra’ya
   * İngilizcede yalnızca iyelik eki (Kael’s, Vorros’) ve belirsiz tanım edatı (ek('Elf', 'a') → an Elf) vardır. */
  function ek(name, kind) {
    if (I18N.lang() === 'en') {
      if (kind === 'in') return name + (/s$/i.test(name) ? '’' : '’s');
      return kind === 'a' ? (/^[aeiou]/i.test(name) ? 'an ' : 'a ') + name : name;
    }
    const low = name.toLocaleLowerCase('tr');
    const vowels = low.match(/[aeıioöuü]/g);
    const last = vowels ? vowels[vowels.length - 1] : 'e';
    const endsVowel = /[aeıioöuü]$/.test(low);
    const narrow = { a: 'ı', ı: 'ı', e: 'i', i: 'i', o: 'u', u: 'u', ö: 'ü', ü: 'ü' }[last];
    const wide = 'aıou'.includes(last) ? 'a' : 'e';
    const hard = /[fstkçşhp]$/.test(low) ? 't' : 'd';
    const suffix = {
      in: (endsVowel ? 'n' : '') + narrow + 'n',
      i: (endsVowel ? 'y' : '') + narrow,
      e: (endsVowel ? 'y' : '') + wide,
      de: hard + wide,
      den: hard + wide + 'n'
    }[kind];
    return name + '’' + suffix;
  }

  const lowerFirst = (s) => s.charAt(0).toLocaleLowerCase(I18N.locale()) + s.slice(1);

  PI.util = { clamp, rand, pick, shuffle, esc, fmt, ek, lowerFirst };

  /* ---------------------------------------------------------------- VERİ ERİŞİMİ */
  const STAT_IDS = Object.keys(D.stats);
  const POOLS = {
    rarity: D.rarities, race: D.races, arch: D.archetypes, element: D.elements,
    talent: D.talents, relic: D.relics, weakness: D.weaknesses, chaos: D.chaos,
    family: D.lineages, synergy: D.synergies, spClass: D.spClasses, lineage: []
  };
  /* Her soy ailesi kendi havuzudur ("lineage:tech"); "lineage" hepsinin birleşimi olarak kimlik aramaya yarar. */
  D.lineages.forEach((f) => {
    POOLS['lineage:' + f.id] = f.powers;
    POOLS.lineage.push(...f.powers.map((p) => Object.assign({ family: f.id }, p)));
  });
  const INDEX = {};
  Object.keys(POOLS).forEach((k) => { INDEX[k] = new Map(POOLS[k].map((x) => [x.id, x])); });
  INDEX.talent.set(D.endlessTalent.id, D.endlessTalent);

  const get = (kind, id) => INDEX[kind].get(id);
  /* Öğenin aktif dildeki adı */
  const nameOf = (kind, id) => I18N.itemText(kind, get(kind, id), 'name');
  const formatOf = (id) => activeLore().formats.find((f) => f.id === id);
  const rarityIndex = (id) => D.rarities.findIndex((r) => r.id === id);

  /* ---------------------------------------------------------------- KADEMELER */
  function tierOf(stat, value) {
    const S = D.stats[stat];
    let index = 0;
    while (index < S.tiers.length - 1 && value >= S.tiers[index + 1].min) index++;
    /* Son kademenin üstü: "Evrensel +3" gibi; her %25 artış bir basamak. */
    const over = value > S.max ? Math.floor(Math.log(value / S.max) / Math.log(1.25)) + 1 : 0;
    const name = I18N.tierName(stat, index);
    return { index, count: S.tiers.length, name, over, label: over ? name + ' +' + over : name };
  }

  const tierTop = (stat, i) => {
    const S = D.stats[stat];
    return i + 1 < S.tiers.length ? S.tiers[i + 1].min : S.max;
  };

  /* Kademenin içinde kalan en büyük yuvarlanmış değer */
  const tierEnd = (stat, i) => (i + 1 < D.stats[stat].tiers.length ? tierTop(stat, i) - (stat === 'hp' ? 1 : 0.1) : D.stats[stat].max);

  /* Değeri statlar arasında karşılaştırılabilir 0..1 puana çevirir. */
  function score(stat, value) {
    const S = D.stats[stat];
    const t = tierOf(stat, value);
    const lo = S.tiers[t.index].min;
    const frac = clamp((value - lo) / (tierTop(stat, t.index) - lo), 0, 1);
    return (t.index + frac) / t.count;
  }

  function fromScore(stat, s) {
    const n = D.stats[stat].tiers.length;
    const x = clamp(s, 0, 1) * n;
    const i = Math.min(n - 1, Math.floor(x));
    const lo = D.stats[stat].tiers[i].min;
    return lo + (tierTop(stat, i) - lo) * (x - i);
  }

  /* Tavanın üstünde de sürer: her %25 artış, son kademenin puanına 0,08 ekler. */
  const uncappedScore = (stat, value) => {
    const max = D.stats[stat].max;
    return value <= max ? score(stat, value) : 1 + Math.log(value / max) / Math.log(1.25) * 0.08;
  };

  const uncappedValue = (stat, s) => (s <= 1 ? fromScore(stat, s) : D.stats[stat].max * Math.pow(1.25, (s - 1) / 0.08));

  /* Overall SP: dört puanın ortalaması x 1000. breakdown: statların payları; toplamları tam olarak sp eder. */
  function calcSP(stats) {
    const breakdown = {};
    let sum = 0;
    let sp = 0;
    STAT_IDS.forEach((id) => {
      sum += uncappedScore(id, stats[id]) * 1000 / STAT_IDS.length;
      breakdown[id] = Math.round(sum) - sp;
      sp = Math.round(sum);
    });
    return { sp, breakdown };
  }

  const classIndex = (sp) => D.spClasses.reduce((found, k, i) => (sp >= k.min ? i : found), 0);
  const classOf = (stats) => D.spClasses[classIndex(calcSP(stats).sp)];
  /* Bir üst sıklet; en üstteyse undefined */
  const nextClass = (sp) => D.spClasses[classIndex(sp) + 1];

  const roundStat = (stat, v) => (stat === 'hp' ? Math.round(v) : Math.round(v * 10) / 10);

  /* ---------------------------------------------------------------- KOŞULLU AĞIRLIK */
  const LAYERS = [
    'rarity', 'race', 'arch', 'element', 'hp', 'str', 'def', 'spd', 'talent', 'lineage', 'relic', 'weakness', 'chaos'
  ];

  /* ---------------------------------------------------------------- LONCA KRONİĞİ KİLİTLERİ
   * Bir kilit "tür:kimlik" metnidir (story-data.js). Kimlik yerine nadirlik yazılırsa o türün o nadirlikteki, Kronik Özel olmayan
   * bütün öğeleri; "all" yazılırsa hepsi demektir. cap: stat tavanı, flag: oyunun okuduğu işaretler (altar, prestige). */
  const STORY = PI.storyData;
  const UNLOCK_POOLS = ['rarity', 'race', 'arch', 'element', 'talent', 'family', 'relic', 'weakness', 'chaos', 'synergy'];
  const STORY_STAGES = STORY.chapters.flatMap((ch) => ch.stages);

  function expandUnlock(unlock) {
    const [kind, id] = unlock.split(':');
    if (id === 'all') return { kind, ids: POOLS[kind].map((x) => x.id) };
    if (kind !== 'rarity' && INDEX.rarity.has(id)) return { kind, group: id, ids: POOLS[kind].filter((x) => x.rarity === id && !x.exclusive).map((x) => x.id) };
    return { kind, ids: [id] };
  }

  /* cleared: geçilen en yüksek aşama (0–96) ya da geçilen aşama numaralarının dizisi / Set'i.
   * Aynı girdi hep aynı havuzu verir. stat tavanı en son açılan sıkletin tavanıdır. */
  function computeUnlocks(cleared) {
    const set = typeof cleared === 'number' ? null : new Set(cleared);
    const open = { cap: null, flag: new Set() };
    UNLOCK_POOLS.forEach((kind) => { open[kind] = new Set(); });
    STORY.start.concat(STORY_STAGES.flatMap((stage, i) => ((set ? set.has(i + 1) : i < cleared) ? stage.unlocks : []))).forEach((unlock) => {
      const { kind, ids } = expandUnlock(unlock);
      if (kind === 'cap') open.cap = ids[0]; else ids.forEach((id) => open[kind].add(id));
    });
    return open;
  }

  /* Katmanın havuzu tamamen kapalıysa onu açacak aşamanın numarası, açıksa 0 */
  function lockedUntil(layerId, open) {
    const kind = layerId === 'lineage' ? 'family' : layerId;
    if (!open || !open[kind] || open[kind].size) return 0;
    return STORY_STAGES.findIndex((stage) => stage.unlocks.some((u) => u.startsWith(kind + ':'))) + 1;
  }

  /* Stat başına açık kademe sayısı. Kısa ölçek HP ve DEF (7), uzun ölçek STR ve SPD (10) içindir. */
  const openTiers = (stat, open) => (open ? STORY.statCaps[open.cap][D.stats[stat].tiers.length === 7 ? 0 : 1] : D.stats[stat].tiers.length);

  /* Açık kademelerin en üst değeri: çarkın ve Talim'in tavanı */
  const statCap = (stat, open) => roundStat(stat, tierEnd(stat, openTiers(stat, open) - 1));

  /* open (computeUnlocks sonucu) verilmeyen her işlev Serbest Çark gibi, kilitsiz çalışır.
   * Taslağın katmanları. Soy ailesi belli olunca soy katmanı o ailenin adını ve rengini alır. */
  function layersFor(draft) {
    const family = get('family', draft.lineageFamily);
    return LAYERS.map((id) => (id === 'lineage' && family
      ? { id, name: I18N.t('layer.family', { ad: nameOf('family', family.id) }), color: family.color }
      : { id, name: I18N.t('layer.' + id) }));
  }

  /* Irkın ailesi önceliklidir; arketip başka ailedense archChance ihtimalle onunki devreye girer. */
  function rollFamily(draft, open) {
    const race = get('race', draft.race).family;
    const arch = get('arch', draft.arch).family;
    /* Kilitli aile çıkmaz: önce öbür kaynağınki, o da kilitliyse açık ailelerden biri; hiçbiri açık değilse soy yoktur. */
    const known = open && [race, arch].filter((id) => open.family.has(id));
    if (known && known.length < 2) return known[0] || pick([...open.family]) || null;
    return race !== arch && Math.random() < D.lineageRules.archChance ? arch : race;
  }

  /* Şimdiye kadar seçilen ve sonraki katmanları büken kaynaklar */
  const sources = (draft) => ['race', 'arch', 'element'].filter((k) => draft[k]).map((k) => get(k, draft[k]));

  /* Etiket çarpanı 0.1–8 arasına sıkışır: hiçbir seçenek imkânsız ya da kesin olmaz. */
  function likeFactor(tags, draft) {
    let f = 1;
    sources(draft).forEach((src) => (tags || []).forEach((t) => { f *= (src.likes && src.likes[t]) || 1; }));
    return clamp(f, 0.1, 8);
  }

  /* Havuzdaki her nadirlikten kaç öğe var; nadirlik ağırlığı aralarında bölüşülür. */
  const rarityCount = {};
  Object.keys(POOLS).forEach((k) => {
    rarityCount[k] = {};
    POOLS[k].forEach((x) => { rarityCount[k][x.rarity] = (rarityCount[k][x.rarity] || 0) + 1; });
  });

  const statBias = (stat, draft) => sources(draft).reduce((sum, src) => sum + ((src.stat && src.stat[stat]) || 0), 0);

  /* Nadirliğin çan eğrisinden kademe ağırlıkları; bias: ırk, arketip ve element eğilimlerinin toplamı */
  function tierWeights(stat, rarity, bias) {
    const R = D.statRules;
    const tiers = D.stats[stat].tiers;
    const center = clamp(rarity.target + bias * R.pull, R.lo, R.hi);
    return tiers.map((t, i) => Math.exp(-Math.pow((i / (tiers.length - 1) - center) / rarity.spread, 2)) + rarity.miracle);
  }

  /* Koşulsuz kademe ağırlıkları: bütün nadirliklerin eğilimsiz dağılımı, çarktaki paylarıyla. ▲ ve ▼ buna göre hesaplanır. */
  const TIER_BASE = {};
  STAT_IDS.forEach((stat) => {
    TIER_BASE[stat] = D.stats[stat].tiers.map(() => 0);
    D.rarities.forEach((r) => {
      const weights = tierWeights(stat, r, 0);
      const total = weights.reduce((a, b) => a + b);
      weights.forEach((w, i) => { TIER_BASE[stat][i] += r.weight * w / total; });
    });
  });

  /* Karakter nadirliği yetenek, soy gücü ve yadigârı daha sert, ırk ve kaosu daha yumuşak büker. */
  const KIT_LAYERS = ['talent', 'lineage', 'relic'];

  /* Çark seçeneğinin aktif dildeki adı; stat katmanlarında kimlik, kademenin sırasıdır. */
  const choiceName = (layerId, id) => (D.stats[layerId] ? I18N.tierName(layerId, id) : nameOf(layerId, id));

  /* Bir katmanın tüm seçenekleri: weight = koşullu ağırlık, base = koşulsuz ağırlık */
  function optionsFor(layerId, draft, open) {
    if (D.stats[layerId]) {
      return tierWeights(layerId, get('rarity', draft.rarity), statBias(layerId, draft))
        .map((weight, i) => ({ id: i, base: TIER_BASE[layerId][i], weight })).slice(0, openTiers(layerId, open));
    }
    const charRarity = draft.rarity ? rarityIndex(draft.rarity) : 0;
    const pool = layerId === 'lineage' ? 'lineage:' + draft.lineageFamily : layerId;
    /* Soy güçleri kendi nadirlikleri açılınca, diğer öğeler kendi kilitleri açılınca havuza girer. */
    const usable = !open ? POOLS[pool] : POOLS[pool].filter((x) => (layerId === 'lineage' ? open.rarity.has(x.rarity) : open[layerId].has(x.id)));
    return usable.map((x) => {
      const base = x.weight !== undefined ? x.weight : get('rarity', x.rarity).weight / rarityCount[pool][x.rarity];
      let weight = base;
      if (layerId !== 'rarity') {
        weight *= likeFactor(x.tags, draft);
        const pull = KIT_LAYERS.includes(layerId) ? 0.55 + 0.55 * charRarity : 0.7 + 0.4 * charRarity;
        if (x.rarity) weight *= Math.pow(pull, rarityIndex(x.rarity));
      }
      return { id: x.id, rarity: layerId === 'rarity' ? x.id : x.rarity, color: x.color, base, weight };
    });
  }

  function weightedPick(options) {
    const total = options.reduce((s, o) => s + o.weight, 0);
    let r = Math.random() * total;
    for (const o of options) { r -= o.weight; if (r < 0) return o; }
    return options[options.length - 1];
  }

  /* Bir katmanı çevirir. Çark arayüzü de "Hızlı Üret" de bunu kullanır. */
  function rollLayer(layerId, draft, open) {
    const options = optionsFor(layerId, draft, open);
    const choice = weightedPick(options);
    const total = options.reduce((s, o) => s + o.weight, 0);
    const baseTotal = options.reduce((s, o) => s + o.base, 0);
    const chance = choice.weight / total;
    return { layerId, options, choice, chance, influence: chance / (choice.base / baseTotal) };
  }

  function applyLayer(draft, roll, open) {
    if (D.stats[roll.layerId]) {
      const i = roll.choice.id;
      draft.stats = draft.stats || {};
      draft.stats[roll.layerId] = roundStat(roll.layerId, rand(D.stats[roll.layerId].tiers[i].min, tierEnd(roll.layerId, i)));
    } else {
      draft[roll.layerId] = roll.choice.id;
      if (roll.layerId === 'arch') draft.lineageFamily = rollFamily(draft, open);
    }
    return draft;
  }

  /* ---------------------------------------------------------------- KAOS UYGULAMASI */
  function applyChaos(draft, open) {
    const chaos = get('chaos', draft.chaos);
    const s = draft.stats;
    const before = Object.assign({}, s);
    const scores = STAT_IDS.map((id) => ({ id, v: uncappedScore(id, s[id]) })).sort((a, b) => b.v - a.v);
    let note = ''; /* kayıtta hep Türkçedir, arayüz gösterirken aktif dile çevirir */

    if (chaos.special === 'swap') {
      const hi = scores[0];
      const lo = scores[scores.length - 1];
      s[hi.id] = uncappedValue(hi.id, lo.v);
      s[lo.id] = uncappedValue(lo.id, hi.v);
      note = D.stats[hi.id].name + ' ↔ ' + D.stats[lo.id].name;
    } else if (chaos.special === 'equalize') {
      const avg = scores.reduce((sum, x) => sum + x.v, 0) / scores.length;
      STAT_IDS.forEach((id) => { s[id] = uncappedValue(id, avg); });
    } else if (chaos.special === 'storm') {
      note = STAT_IDS.map((id) => {
        const m = rand(0.7, 1.5);
        s[id] *= m;
        return D.stats[id].name + ' x' + m.toFixed(2).replace('.', ',');
      }).join(', ');
    } else if (chaos.special === 'secondTalent') {
      draft.talent2 = weightedPick(optionsFor('talent', draft, open).filter((o) => o.id !== draft.talent)).id;
      note = 'İkinci yetenek: ' + get('talent', draft.talent2).name;
    }
    Object.entries(chaos.stats || {}).forEach(([id, m]) => { s[id] *= m; });
    if (open && open.cap !== 'OMEGA') STAT_IDS.forEach((id) => { s[id] = Math.min(s[id], Math.max(before[id], statCap(id, open))); }); /* kaos stat tavanını delemez */
    STAT_IDS.forEach((id) => { s[id] = roundStat(id, s[id]); });
    draft.chaosNote = note;
  }

  /* ---------------------------------------------------------------- GİZLİ SİNERJİLER */
  /* Etiket → kaç ayrı kaynakta geçtiği */
  function countTags(c) {
    const count = {};
    const add = (tags) => tags.forEach((t) => { count[t] = (count[t] || 0) + 1; });
    const likes = get('race', c.race).likes;
    add(Object.keys(likes).filter((t) => likes[t] >= D.synergyRules.strongLike));
    [['arch', c.arch], ['element', c.element], ['talent', c.talent], ['talent', c.talent2], ['lineage', c.lineage], ['relic', c.relic], ['chaos', c.chaos]]
      .concat((c.extraTalents || []).map((id) => ['talent', id]))
      .forEach(([kind, id]) => { if (id) add(get(kind, id).tags); });
    return count;
  }

  /* Şartı tutan bütün sinerjiler. Daha çok etiket isteyen önce gelir, eşitlikte data.js sırası geçerlidir. */
  function readySynergies(c) {
    const count = countTags(c);
    return D.synergies.filter((s) => s.requires.every((t) => count[t] >= D.synergyRules.minSources))
      .sort((a, b) => b.requires.length - a.requires.length).map((s) => s.id);
  }
  const awakenedSynergies = (c) => readySynergies(c).slice(0, D.synergyRules.max);

  /* Yalnızca kilidi açık sinerjiler uyanır. */
  const openSynergies = (c, open) => readySynergies(c).filter((id) => !open || open.synergy.has(id)).slice(0, D.synergyRules.max);

  /* Atölye laboratuvarı: biriken etiketler, şartı tuttuğu hâlde yer bulamayanlar ve tek etiketi eksik kalanlar */
  function synergyReport(c) {
    const count = countTags(c);
    const missing = (s) => s.requires.flatMap((t) => Array(Math.max(0, D.synergyRules.minSources - (count[t] || 0))).fill(t));
    return {
      tags: Object.keys(count).map((id) => ({ id, n: count[id] })).sort((a, b) => b.n - a.n),
      waiting: readySynergies(c).filter((id) => !c.synergies.includes(id)),
      near: D.synergies.filter((s) => !c.synergies.includes(s.id)).map((s) => ({ id: s.id, missing: missing(s) }))
        .filter((x) => x.missing.length === 1).map((x) => ({ id: x.id, tag: x.missing[0] }))
    };
  }

  /* ---------------------------------------------------------------- İSİM VE LORE */
  function makeName() {
    const N = D.names;
    const name = pick(N.start) + pick(N.mid) + pick(N.end);
    /* İngilizcede Yıl ve Bö heceleri Yil ve Bo yazılır. */
    return I18N.lang() === 'en' ? name.replace(/ı/g, 'i').replace(/ö/g, 'o') : name;
  }

  const pickTagged = (list, c) => weightedPick(list.map((item) => ({ item, weight: likeFactor(item.tags, c) }))).item;

  /* Karıştırılmış torbadan çeker: listedeki her metin bir kez çıkmadan hiçbiri tekrar etmez. */
  const bags = new Map();
  function draw(list) {
    const bag = bags.get(list) || { rest: [], last: null };
    if (!bag.rest.length) {
      /* Yeni torba, eskisinin son metniyle başlamasın. */
      do { bag.rest = shuffle(list); } while (bag.rest[bag.rest.length - 1] === bag.last);
      bags.set(list, bag);
    }
    bag.last = bag.rest.pop();
    return bag.last;
  }

  /* Şablonlardaki bütün yer tutucuların karşılığı. Eksik alanlar loreData.fallback'ten gelir. */
  function loreWords(c) {
    const lore = activeLore();
    const L = c.lore;
    const name = (kind, id) => (id ? nameOf(kind, id) : '');
    const tier = (id) => tierOf(id, c.stats[id]).label;
    const words = {
      ad: c.name, lakap: c.title, irk: name('race', c.race), yurt: I18N.itemText('race', get('race', c.race), 'yurt'),
      arketip: name('arch', c.arch), element: lore.elementNames[c.element] || name('element', c.element), yetenek: name('talent', c.talent),
      soy: name('family', c.lineageFamily), yadigar: name('relic', c.relic), yadigarHikaye: c.relic ? I18N.itemText('relic', get('relic', c.relic), 'flavor') : '',
      sinerji: name('synergy', c.synergies[0]), zayiflik: name('weakness', c.weakness), kaos: name('chaos', c.chaos),
      koken: L.origin, aliskanlik: L.habit, iz: L.scar, nara: L.warCry,
      yemek: lowerFirst(L.food), korku: lowerFirst(L.fear), pismanlik: lowerFirst(L.regret),
      hpK: tier('hp'), strK: tier('str'), defK: tier('def'), spdK: tier('spd')
    };
    Object.keys(lore.fallback).forEach((key) => { words[key] = words[key] || lore.fallback[key]; });
    return words;
  }

  /* lore nesnesi → hikâyenin dili ve seçilen şablonlar. Atölye'de isim ya da stat değişince aynı hikâye yeni bilgilerle yeniden yazılır.
   * Kayda girmez: kadrodan gelen hikâyenin şablonu bilinmez. */
  const recipes = new WeakMap();

  /* Bağlantıları ve hikâyeyi şablonlarından doldurur. Şablonu bilinmiyorsa dokunmaz ve false döner. */
  function writeLore(c) {
    const recipe = recipes.get(c.lore);
    if (!recipe) return false;
    I18N.as(recipe.lang, () => {
      c.lore.relations = recipe.ties.map(({ target, bond }) => {
        const words = { ad: c.name, hedef: target.name };
        return { targetId: target.id, targetName: target.name, kind: bond.kind, text: I18N.fill(bond.text, (key, suffix) => (suffix ? ek(words[key], suffix) : words[key])) };
      });
      c.lore.backstory = fillBackstory(c, recipe.parts);
    });
    return true;
  }

  function fillBackstory(c, parts) {
    const words = loreWords(c);
    return parts
      .map((part) => I18N.fill(part, (key, suffix) => (suffix ? ek(words[key], suffix) : words[key]))
        .replace(/(^|[.!?] )(\p{Ll})/gu, (_, before, ch) => before + ch.toLocaleUpperCase(I18N.locale())))
      .join('\n\n');
  }

  /* Kadrodan bir ya da iki karakterle ortak geçmiş seçer. Kadro yoksa boş döner. */
  function drawTies(c, roster) {
    const R = activeLore().relationRules;
    const others = (roster || []).filter((x) => x.id !== c.id);
    if (!others.length || (roster.length < R.sureFrom && Math.random() >= R.chance)) return [];
    const targets = shuffle(others).slice(0, 1 + Math.floor(Math.random() * R.max));
    return targets.map((target) => ({ target: { id: target.id, name: target.name }, bond: draw(activeLore().relations) }));
  }

  const newId = () => 'c' + Date.now().toString(36) + Math.random().toString(36).slice(2, 8);

  /* Yalnızca lakap ve lore'u yeniden üretir; isim, stat ve yeteneklere dokunmaz.
   * roster: bağlantı kurulabilecek karakterler. forcedFormat: istenen belge formatı, boşsa etiketlere göre seçilir. */
  function rerollLore(c, roster, forcedFormat) {
    const lore = activeLore();
    /* Hikâye, havuzunun dilinde yazılır; Türkçe cümleye İngilizce ad ve ek karışmaz. */
    return I18N.as(lore === PI.loreData ? 'tr' : 'en', () => {
      c.title = pickTagged(lore.titles, c).text;
      c.lore = {
        format: (formatOf(forcedFormat) || pickTagged(lore.formats, c)).id,
        food: draw(lore.foods), origin: pickTagged(lore.origins, c).text, fear: draw(lore.fears), habit: draw(lore.habits),
        warCry: pickTagged(lore.warCries, c).text, scar: draw(lore.scars), regret: draw(lore.regrets),
        backstory: '', relations: []
      };
      const ties = drawTies(c, roster);
      const F = formatOf(c.lore.format);
      recipes.set(c.lore, { lang: I18N.lang(), ties, parts: [F.openings, F.middles, F.closings].map(draw) });
      writeLore(c);
      return c;
    });
  }

  /* Açık katmanları dolu bir taslağı oynanabilir karaktere çevirir. Kilitli katmanlar boş kalır, kaosun boşu "dud"dur. */
  function finalize(draft, roster, open) {
    draft.chaos = draft.chaos || 'dud';
    applyChaos(draft, open);
    const synergies = openSynergies(draft, open);
    return rerollLore({
      id: newId(), name: makeName(), title: '',
      rarity: draft.rarity, race: draft.race, arch: draft.arch, element: draft.element,
      stats: draft.stats, talent: draft.talent, talent2: draft.talent2 || null,
      lineageFamily: draft.lineageFamily, lineage: draft.lineage || null, relic: draft.relic || null, synergies,
      weakness: draft.weakness || null, chaos: draft.chaos, chaosNote: draft.chaosNote,
      lore: null,
      record: { w: 0, l: 0, goat: 0, endless: 0 },
      createdAt: Date.now()
    }, roster);
  }

  /* rarity verilirse o katman çevrilmez. */
  function generate(rarity, roster, open) {
    const draft = rarity ? { rarity } : {};
    LAYERS.filter((id) => !draft[id] && !lockedUntil(id, open)).forEach((id) => applyLayer(draft, rollLayer(id, draft, open), open));
    return finalize(draft, roster, open);
  }

  /* Verilen sıkletten bir konuk. Şans 40 denemede tutmazsa statlar, aralarındaki oran korunarak sıkletin ortasına oturtulur. */
  const GUEST_TRIES = 40;
  function generateForClass(classId) {
    const K = get('spClass', classId);
    let c;
    for (let i = 0; i < GUEST_TRIES; i++) {
      c = generate(K.guest);
      if (classOf(c.stats) === K) return c;
    }
    const above = nextClass(K.min);
    fitStats(c, (K.min + (above ? above.min : 1000)) / 2);
    writeLore(c); /* hikâye yeni kademeleri ansın */
    return c;
  }

  /* Puanları tek bir katsayıyla çarpar; katsayı ikiye bölerek aranır. Küçük ek, sıfır puanlı statların da büyümesini sağlar. */
  function fitStats(c, sp, top = 1) {
    const base = STAT_IDS.map((id) => Math.min(top, uncappedScore(id, c.stats[id])) + 0.02);
    const scoresAt = (k) => base.map((v) => Math.min(top, v * k));
    let lo = 0;
    let hi = 50; /* 0,02 x 50 = 1: en üstte bütün puanlar tamdır */
    for (let i = 0; i < 40; i++) {
      const mid = (lo + hi) / 2;
      if (scoresAt(mid).reduce((a, b) => a + b) / base.length * 1000 < sp) lo = mid; else hi = mid;
    }
    scoresAt(hi).forEach((v, i) => { c.stats[STAT_IDS[i]] = roundStat(STAT_IDS[i], uncappedValue(STAT_IDS[i], v)); });
  }

  /* Hikâye düşmanı: bedeni ırk, arketip ve element eğilimlerinden çıkar, sonra hedef SP'ye oturtulur. Zar yoktur, hep aynıdır. */
  function buildEnemy(raw, sp) {
    const c = Object.assign({ stats: {} }, raw);
    STAT_IDS.forEach((id) => { c.stats[id] = fromScore(id, clamp(0.5 + 0.09 * statBias(id, c), 0.15, 0.85)); });
    fitStats(c, sp, Infinity);
    return c;
  }

  /* Kahramanın statlarını, aralarındaki oranı koruyarak verilen kadar SP büyütür. Tavanın üstüne de çıkabilir. */
  const addSP = (c, amount) => fitStats(c, calcSP(c.stats).sp + amount, Infinity);

  /* Statın puanını gain kadar büyütür, cap'i aşmaz. Zaten tavanın üstündeyse olduğu gibi kalır. */
  function statAfter(stat, value, gain, cap) {
    const step = stat === 'hp' ? 1 : 0.1; /* yuvarlama küçük kazancı yutmasın */
    return Math.max(value, Math.min(cap, roundStat(stat, Math.max(value + step, uncappedValue(stat, uncappedScore(stat, value) + gain)))));
  }

  /* Kronik kahramanının boş yuvasını (lineage, relic, chaos) açık havuzdan tek çevirişle doldurur. Dönen: çevirişin sonucu */
  function awakenSlot(c, slot, open) {
    if (slot === 'lineage') c.lineageFamily = rollFamily(c, open);
    /* Boş kaos seçenek değildir; ikinci yetenek de dolu yuvanın üstüne yazmaz. */
    const usable = optionsFor(slot, c, open).filter((o) => o.id !== 'dud' && !(slot === 'chaos' && c.talent2 && get('chaos', o.id).special === 'secondTalent'));
    const choice = weightedPick(usable);
    c[slot] = choice.id;
    if (slot === 'chaos') applyChaos(c, open);
    c.synergies = openSynergies(c, open);
    return { slot, id: choice.id, chance: choice.weight / usable.reduce((sum, o) => sum + o.weight, 0) };
  }

  /* ---------------------------------------------------------------- ATÖLYE */
  /* Bir kadro karakterini (ya da taze üretilmiş birini) Atölye taslağına çevirir. */
  function toForge(source) {
    const c = JSON.parse(JSON.stringify(source));
    ['scale', 'isBoss', 'isWandering', 'guest', 'originMode', 'xp', 'best', 'xpSpent', 'grown', 'train', 'purified', 'diedAtStage', 'killedBy', 'diedAt', 'inCamp', 'sacrificedTo'].forEach((key) => { delete c[key]; });
    /* v1.2 öncesi karakterlerde soy gücü ve yadigâr yoktur; Atölye'de boş bırakılamaz. */
    if (!c.lineage) Object.assign(c, { lineageFamily: get('race', c.race).family, lineage: null });
    c.relic = c.relic || D.relics[0].id;
    recipes.set(c.lore, recipes.get(source.lore)); /* aynı hikâye, aynı şablonlar */
    return Object.assign(c, { id: newId(), forged: true, record: { w: 0, l: 0, goat: 0, endless: 0 }, createdAt: Date.now() });
  }

  const forgeCap = (c, stat) => (c.godMode ? D.workshop.god.stats[stat] : D.stats[stat].max * D.workshop.statCap);

  /* Her değişiklikten sonra taslağı kurallara oturtur ve türeyen alanları yeniler.
   * picks: Tanrı Modu'nda elle takılan sinerjiler. inherited: kopyalanan karakterin statları; standart sınırı aşıyorlarsa korunurlar. */
  function settleForge(c, picks, inherited) {
    const others = (used) => D.talents.find((t) => !used.includes(t.id)).id;
    c.forged = true;
    if (!c.godMode) {
      delete c.godMode;
      delete c.extraTalents;
      c.weakness = c.weakness || D.weaknesses[0].id;
    }
    STAT_IDS.forEach((id) => {
      const cap = Math.max(forgeCap(c, id), (inherited && inherited[id]) || 0);
      c.stats[id] = roundStat(id, clamp(Number.isFinite(c.stats[id]) ? c.stats[id] : 1, 1, cap));
    });
    if (!get('lineage', c.lineage) || get('lineage', c.lineage).family !== c.lineageFamily) c.lineage = get('family', c.lineageFamily).powers[0].id;
    if (get('chaos', c.chaos).special !== 'secondTalent') c.talent2 = null;
    else if (!c.talent2 || c.talent2 === c.talent) c.talent2 = others([c.talent]);
    if (c.godMode) c.extraTalents = extrasOf(c);
    c.synergies = c.godMode ? [...new Set((picks || []).concat(readySynergies(c)))].slice(0, D.workshop.god.synergies) : awakenedSynergies(c);
    return writeLore(c);
  }

  /* Geçerli, tekrarsız ve ana yeteneklerden farklı ek yetenekler */
  const extrasOf = (raw) => (Array.isArray(raw.extraTalents) ? raw.extraTalents : [])
    .filter((id, i, all) => INDEX.talent.has(id) && ![D.endlessTalent.id, raw.talent, raw.talent2].includes(id) && all.indexOf(id) === i)
    .slice(0, D.workshop.god.extraTalents);

  /* ---------------------------------------------------------------- DOĞRULAMA
   * localStorage ya da içe aktarılan JSON'dan gelen karakter. Bozuksa null döner. */
  function sanitize(raw) {
    if (!raw || typeof raw !== 'object' || !raw.stats) return null;
    const idsOk = ['rarity', 'race', 'arch', 'element', 'talent', 'chaos'].every((k) => INDEX[k].has(raw[k])) && (raw.weakness === null || INDEX.weakness.has(raw.weakness));
    const statsOk = STAT_IDS.every((id) => Number.isFinite(raw.stats[id]) && raw.stats[id] > 0);
    if (!idsOk || !statsOk) return null;
    const text = (v, max) => (typeof v === 'string' ? v.slice(0, max) : '');
    const count = (v) => (Number.isFinite(v) && v > 0 ? Math.floor(v) : 0);
    const lore = raw.lore || {};
    const rec = raw.record || {};
    /* v1.2 öncesi karakterlerde bu alanlar yoktur; null / [] geçerli durumdur. Aileyi soy gücünün kendisi belirler. */
    const lineage = INDEX.lineage.get(raw.lineage);
    const known = Array.isArray(raw.synergies) ? raw.synergies.filter((id, i, all) => INDEX.synergy.has(id) && all.indexOf(id) === i) : [];
    /* Zayıflıksız ya da ek yetenekli karakter yalnızca Tanrı Modu'nda yapılabilir; işareti silinmiş olsa da öyle damgalanır. */
    const extras = extrasOf(raw);
    /* Zayıflık çarkı henüz kilitliyken doğan Kronik karakterinin zayıflığı da yoktur; o bir hile değildir. */
    const chronicle = raw.originMode === 'chronicle';
    const godMode = raw.godMode === true || (raw.weakness === null && !chronicle) || extras.length > 0;
    const relations = (Array.isArray(lore.relations) ? lore.relations : [])
      .filter((r) => r && typeof r.targetName === 'string' && typeof r.kind === 'string' && typeof r.text === 'string')
      .slice(0, LORE.relationRules.max)
      .map((r) => ({ targetId: text(r.targetId, 40), targetName: text(r.targetName, 40), kind: text(r.kind, 40), text: text(r.text, 600) }));
    const c = {
      id: /^[\w-]{1,40}$/.test(raw.id) ? raw.id : newId(),
      name: text(raw.name, 40) || makeName(), title: text(raw.title, 80),
      rarity: raw.rarity, race: raw.race, arch: raw.arch, element: raw.element,
      stats: {}, talent: raw.talent, talent2: INDEX.talent.has(raw.talent2) ? raw.talent2 : null,
      lineageFamily: lineage ? lineage.family : null, lineage: lineage ? lineage.id : null,
      relic: INDEX.relic.has(raw.relic) ? raw.relic : null, synergies: known.slice(0, godMode ? D.workshop.god.synergies : D.synergyRules.max),
      weakness: raw.weakness, chaos: raw.chaos, chaosNote: text(raw.chaosNote, 120),
      lore: {
        format: formatOf(lore.format) ? lore.format : null, /* v1.3 öncesi hikâyelerin formatı yoktur */
        food: text(lore.food, 300), origin: text(lore.origin, 500), fear: text(lore.fear, 300), habit: text(lore.habit, 300),
        warCry: text(lore.warCry, 300), scar: text(lore.scar, 300), regret: text(lore.regret, 300),
        backstory: text(lore.backstory, 6000), relations
      },
      record: { w: count(rec.w), l: count(rec.l), goat: count(rec.goat), endless: count(rec.endless) },
      createdAt: count(raw.createdAt)
    };
    STAT_IDS.forEach((id) => { c.stats[id] = raw.stats[id]; });
    if (Number.isFinite(raw.scale) && raw.scale > 0) c.scale = raw.scale;
    if (raw.isBoss === true) c.isBoss = true;
    if (raw.isWandering === true) c.isWandering = true;
    if (chronicle) {
      Object.assign(c, { originMode: 'chronicle', xp: count(raw.xp), best: Math.min(count(raw.best), STORY_STAGES.length), train: {} });
      c.xpSpent = Math.min(c.xp, count(raw.xpSpent));
      STAT_IDS.forEach((id) => { c.train[id] = count(raw.train && raw.train[id]); });
      if (count(raw.grown)) c.grown = count(raw.grown); /* v3.0'da yoktur, modes.js tamamlar */
      if (raw.purified === true && c.weakness === null) c.purified = true;
    }
    if (godMode || raw.forged === true) c.forged = true;
    if (godMode) c.godMode = true;
    if (extras.length) c.extraTalents = extras;
    if (c.forged && !godMode) c.synergies = awakenedSynergies(c); /* standart Atölye'de sinerji seçilmez, uyanır */
    return c;
  }

  /* ---------------------------------------------------------------- KARAKTER KODU
   * "PI2:" + Base64URL(deflate-raw(UTF-8 JSON)). Sıkıştırma desteklenmiyorsa eski biçim: "PI1:" + Base64(UTF-8 JSON).
   * Sunucu gerekmez, kodun kendisi karakterdir. */
  const MAX_CODE_BYTES = 100000; /* açılınca devleşen sahte kodlar sekmeyi kilitlemesin */
  /* Sohbette altı çizili ya da italik sayılıp "_" işaretlerini yutturabilecek dizilimler */
  const MARKDOWN_RISK = /__.*__|[-:]_.*_(-|$)/;

  /* Mod düşmanları Stage'e ölçeklidir; koda ölçeksiz hâlleri yazılır. */
  function unscaled(c) {
    const k = c.scale || 1;
    const copy = Object.assign({}, c, { stats: {} });
    STAT_IDS.forEach((id) => { copy.stats[id] = k === 1 ? c.stats[id] : roundStat(id, c.stats[id] / k); });
    ['scale', 'isBoss', 'isWandering', 'guest', 'diedAtStage', 'killedBy', 'diedAt', 'inCamp', 'sacrificedTo'].forEach((key) => { delete copy[key]; });
    return copy;
  }

  async function pipe(bytes, stream) {
    const reader = new Blob([bytes]).stream().pipeThrough(stream).getReader();
    const chunks = [];
    let size = 0;
    for (let part = await reader.read(); !part.done; part = await reader.read()) {
      size += part.value.length;
      if (size > MAX_CODE_BYTES) { reader.cancel().catch(() => {}); throw new Error('Kod fazla büyük'); }
      chunks.push(part.value);
    }
    return new Uint8Array(await new Blob(chunks).arrayBuffer());
  }

  function toBase64(bytes) {
    let binary = '';
    bytes.forEach((b) => { binary += String.fromCharCode(b); });
    return btoa(binary);
  }

  async function encodeChar(char) {
    const json = JSON.stringify(unscaled(char));
    const utf8 = (text) => new TextEncoder().encode(text);
    try {
      let code;
      /* Baştaki boşluk JSON'u değiştirmez ama kodun tamamını değiştirir. */
      for (let pad = 0; pad < 12 && (!code || MARKDOWN_RISK.test(code)); pad++) {
        const packed = await pipe(utf8(' '.repeat(pad) + json), new CompressionStream('deflate-raw'));
        code = 'PI2:' + toBase64(packed).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
      }
      return code;
    } catch (err) {
      return 'PI1:' + toBase64(utf8(json));
    }
  }

  /* Kaos dahil hiçbir çark sonucu bir statı kademe tavanının 2 katına çıkaramaz; aşan kod Tanrı Modu damgası yer.
   * Tanrı Modu'nun kendi sınırını da aşan kod reddedilir. */
  async function decodeChar(code) {
    const clean = String(code).replace(/\s+/g, ''); /* sohbet uygulamaları uzun kodu satırlara bölebilir */
    const prefix = clean.slice(0, 4);
    if (prefix !== 'PI1:' && prefix !== 'PI2:') return null;
    try {
      let bytes = Uint8Array.from(atob(clean.slice(4).replace(/-/g, '+').replace(/_/g, '/')), (ch) => ch.charCodeAt(0));
      if (prefix === 'PI2:') bytes = await pipe(bytes, new DecompressionStream('deflate-raw'));
      const c = sanitize(JSON.parse(new TextDecoder('utf-8', { fatal: true }).decode(bytes)));
      if (!c) return null;
      const plain = unscaled(c);
      if (STAT_IDS.some((id) => plain.stats[id] > D.workshop.god.stats[id])) return null;
      if (STAT_IDS.some((id) => plain.stats[id] > D.stats[id].max * 2)) Object.assign(plain, { forged: true, godMode: true });
      return plain;
    } catch (err) {
      return null;
    }
  }

  PI.generator = {
    STAT_IDS, activeLore, layersFor, choiceName, get, nameOf, formatOf, rarityIndex, tierOf, score,
    calcSP, classOf, nextClass, generateForClass, synergyReport, awakenedSynergies, makeName, toForge, forgeCap, settleForge,
    optionsFor, rollLayer, applyLayer, finalize, generate, rerollLore, sanitize, newId, encodeChar, decodeChar,
    expandUnlock, computeUnlocks, lockedUntil, buildEnemy, addSP, uncappedScore, statCap, statAfter, awakenSlot, openSynergies
  };
})(window.ProjectIdle);
