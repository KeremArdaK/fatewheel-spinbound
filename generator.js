/* generator.js — v1.5b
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
    while (Math.abs(v) >= 1000 && i < units.length - 1) { v /= 1000; i++; }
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
    family: D.lineages, synergy: D.synergies, lineage: []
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

  const roundStat = (stat, v) => (stat === 'hp' ? Math.round(v) : Math.round(v * 10) / 10);

  /* ---------------------------------------------------------------- KOŞULLU AĞIRLIK */
  const LAYERS = [
    'rarity', 'race', 'arch', 'element', 'hp', 'str', 'def', 'spd', 'talent', 'lineage', 'relic', 'weakness', 'chaos'
  ];

  /* Taslağın katmanları. Soy ailesi belli olunca soy katmanı o ailenin adını ve rengini alır. */
  function layersFor(draft) {
    const family = get('family', draft.lineageFamily);
    return LAYERS.map((id) => (id === 'lineage' && family
      ? { id, name: family.icon + ' ' + I18N.t('layer.family', { ad: nameOf('family', family.id) }), color: family.color }
      : { id, name: I18N.t('layer.' + id) }));
  }

  /* Irkın ailesi önceliklidir; arketip başka ailedense archChance ihtimalle onunki devreye girer. */
  function rollFamily(draft) {
    const race = get('race', draft.race).family;
    const arch = get('arch', draft.arch).family;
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

  function statBias(stat, draft) {
    const fromSources = sources(draft).reduce((sum, src) => sum + ((src.stat && src.stat[stat]) || 0), 0);
    return fromSources + (draft.rarity ? get('rarity', draft.rarity).bias : 0);
  }

  /* Çark seçeneğinin aktif dildeki adı; stat katmanlarında kimlik, kademenin sırasıdır. */
  const choiceName = (layerId, id) => (D.stats[layerId] ? I18N.tierName(layerId, id) : nameOf(layerId, id));

  /* Bir katmanın tüm seçenekleri: weight = koşullu ağırlık, base = koşulsuz ağırlık */
  function optionsFor(layerId, draft) {
    if (D.stats[layerId]) {
      const tiers = D.stats[layerId].tiers;
      const bias = statBias(layerId, draft);
      return tiers.map((t, i) => ({
        id: i, base: t.weight,
        weight: t.weight * Math.exp(2.2 * bias * (i / (tiers.length - 1) - 0.5))
      }));
    }
    const charRarity = draft.rarity ? rarityIndex(draft.rarity) : 0;
    const pool = layerId === 'lineage' ? 'lineage:' + draft.lineageFamily : layerId;
    return POOLS[pool].map((x) => {
      const base = x.weight !== undefined ? x.weight : get('rarity', x.rarity).weight / rarityCount[pool][x.rarity];
      let weight = base;
      if (layerId !== 'rarity') {
        weight *= likeFactor(x.tags, draft);
        if (x.rarity) weight *= Math.pow(0.7 + 0.4 * charRarity, rarityIndex(x.rarity));
      }
      return { id: x.id, icon: x.icon, rarity: layerId === 'rarity' ? x.id : x.rarity, color: x.color, base, weight };
    });
  }

  function weightedPick(options) {
    const total = options.reduce((s, o) => s + o.weight, 0);
    let r = Math.random() * total;
    for (const o of options) { r -= o.weight; if (r < 0) return o; }
    return options[options.length - 1];
  }

  /* Bir katmanı çevirir. Çark arayüzü de "Hızlı Üret" de bunu kullanır. */
  function rollLayer(layerId, draft) {
    const options = optionsFor(layerId, draft);
    const choice = weightedPick(options);
    const total = options.reduce((s, o) => s + o.weight, 0);
    const baseTotal = options.reduce((s, o) => s + o.base, 0);
    const chance = choice.weight / total;
    return { layerId, options, choice, chance, influence: chance / (choice.base / baseTotal) };
  }

  function applyLayer(draft, roll) {
    if (D.stats[roll.layerId]) {
      const i = roll.choice.id;
      draft.stats = draft.stats || {};
      draft.stats[roll.layerId] = roundStat(roll.layerId, rand(D.stats[roll.layerId].tiers[i].min, tierTop(roll.layerId, i) * 0.999));
    } else {
      draft[roll.layerId] = roll.choice.id;
      if (roll.layerId === 'arch') draft.lineageFamily = rollFamily(draft);
    }
    return draft;
  }

  /* ---------------------------------------------------------------- KAOS UYGULAMASI */
  function applyChaos(draft) {
    const chaos = get('chaos', draft.chaos);
    const s = draft.stats;
    const scores = STAT_IDS.map((id) => ({ id, v: score(id, s[id]) })).sort((a, b) => b.v - a.v);
    let note = ''; /* kayıtta hep Türkçedir, arayüz gösterirken aktif dile çevirir */

    if (chaos.special === 'swap') {
      const hi = scores[0];
      const lo = scores[scores.length - 1];
      s[hi.id] = fromScore(hi.id, lo.v);
      s[lo.id] = fromScore(lo.id, hi.v);
      note = D.stats[hi.id].name + ' ↔ ' + D.stats[lo.id].name;
    } else if (chaos.special === 'equalize') {
      const avg = scores.reduce((sum, x) => sum + x.v, 0) / scores.length;
      STAT_IDS.forEach((id) => { s[id] = fromScore(id, avg); });
    } else if (chaos.special === 'storm') {
      note = STAT_IDS.map((id) => {
        const m = rand(0.7, 1.5);
        s[id] *= m;
        return D.stats[id].name + ' x' + m.toFixed(2).replace('.', ',');
      }).join(', ');
    } else if (chaos.special === 'secondTalent') {
      draft.talent2 = weightedPick(optionsFor('talent', draft).filter((o) => o.id !== draft.talent)).id;
      note = 'İkinci yetenek: ' + get('talent', draft.talent2).name;
    }
    Object.entries(chaos.stats || {}).forEach(([id, m]) => { s[id] *= m; });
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
      .forEach(([kind, id]) => { if (id) add(get(kind, id).tags); });
    return count;
  }

  /* Uyanan sinerjilerin kimlikleri. Daha çok etiket isteyen önce gelir, eşitlikte data.js sırası geçerlidir. */
  function awakenedSynergies(c) {
    const count = countTags(c);
    return D.synergies.filter((s) => s.requires.every((t) => count[t] >= D.synergyRules.minSources))
      .sort((a, b) => b.requires.length - a.requires.length)
      .slice(0, D.synergyRules.max).map((s) => s.id);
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

  /* Karakterin belge formatından bir açılış, bir orta ve bir kapanış seçip doldurur. */
  function writeBackstory(c) {
    const words = loreWords(c);
    const F = formatOf(c.lore.format);
    return [F.openings, F.middles, F.closings]
      .map((list) => I18N.fill(draw(list), (key, suffix) => (suffix ? ek(words[key], suffix) : words[key]))
        .replace(/(^|[.!?] )(\p{Ll})/gu, (_, before, ch) => before + ch.toLocaleUpperCase(I18N.locale())))
      .join('\n\n');
  }

  /* Kadrodan bir ya da iki karakterle ortak geçmiş kurar. Kadro yoksa boş döner. */
  function weaveRelations(c, roster) {
    const R = activeLore().relationRules;
    const others = (roster || []).filter((x) => x.id !== c.id);
    if (!others.length || (roster.length < R.sureFrom && Math.random() >= R.chance)) return [];
    const targets = shuffle(others).slice(0, 1 + Math.floor(Math.random() * R.max));
    return targets.map((target) => {
      const bond = draw(activeLore().relations);
      const words = { ad: c.name, hedef: target.name };
      return {
        targetId: target.id, targetName: target.name, kind: bond.kind,
        text: I18N.fill(bond.text, (key, suffix) => (suffix ? ek(words[key], suffix) : words[key]))
      };
    });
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
        backstory: '', relations: weaveRelations(c, roster)
      };
      c.lore.backstory = writeBackstory(c);
      return c;
    });
  }

  /* Tüm katmanları dolu bir taslağı oynanabilir karaktere çevirir. */
  function finalize(draft, roster) {
    applyChaos(draft);
    const synergies = awakenedSynergies(draft);
    return rerollLore({
      id: newId(), name: makeName(), title: '',
      rarity: draft.rarity, race: draft.race, arch: draft.arch, element: draft.element,
      stats: draft.stats, talent: draft.talent, talent2: draft.talent2 || null,
      lineageFamily: draft.lineageFamily, lineage: draft.lineage, relic: draft.relic, synergies,
      weakness: draft.weakness, chaos: draft.chaos, chaosNote: draft.chaosNote,
      lore: null,
      record: { w: 0, l: 0, goat: 0, endless: 0 },
      createdAt: Date.now()
    }, roster);
  }

  function generate() {
    const draft = {};
    LAYERS.forEach((id) => applyLayer(draft, rollLayer(id, draft)));
    return finalize(draft);
  }

  /* ---------------------------------------------------------------- DOĞRULAMA
   * localStorage ya da içe aktarılan JSON'dan gelen karakter. Bozuksa null döner. */
  function sanitize(raw) {
    if (!raw || typeof raw !== 'object' || !raw.stats) return null;
    const idsOk = ['rarity', 'race', 'arch', 'element', 'talent', 'weakness', 'chaos'].every((k) => INDEX[k].has(raw[k]));
    const statsOk = STAT_IDS.every((id) => Number.isFinite(raw.stats[id]) && raw.stats[id] > 0);
    if (!idsOk || !statsOk) return null;
    const text = (v, max) => (typeof v === 'string' ? v.slice(0, max) : '');
    const count = (v) => (Number.isFinite(v) && v > 0 ? Math.floor(v) : 0);
    const lore = raw.lore || {};
    const rec = raw.record || {};
    /* v1.2 öncesi karakterlerde bu alanlar yoktur; null / [] geçerli durumdur. Aileyi soy gücünün kendisi belirler. */
    const lineage = INDEX.lineage.get(raw.lineage);
    const known = Array.isArray(raw.synergies) ? raw.synergies.filter((id, i, all) => INDEX.synergy.has(id) && all.indexOf(id) === i) : [];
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
      relic: INDEX.relic.has(raw.relic) ? raw.relic : null, synergies: known.slice(0, D.synergyRules.max),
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
    ['scale', 'isBoss', 'isWandering', 'guest'].forEach((key) => { delete copy[key]; });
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

  /* Kaos dahil hiçbir çark sonucu bir statı kademe tavanının 2 katına çıkaramaz; aşan kod sahtedir. */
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
      return STAT_IDS.every((id) => plain.stats[id] <= D.stats[id].max * 2) ? plain : null;
    } catch (err) {
      return null;
    }
  }

  PI.generator = {
    STAT_IDS, activeLore, layersFor, choiceName, get, nameOf, formatOf, rarityIndex, tierOf, score,
    optionsFor, rollLayer, applyLayer, finalize, generate, rerollLore, sanitize, newId, encodeChar, decodeChar
  };
})(window.ProjectIdle);
