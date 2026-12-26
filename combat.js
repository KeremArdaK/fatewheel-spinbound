/* combat.js — v3.1
 * Sıra tabanlı otomatik savaş motoru. Savaşı anında hesaplar ve olay listesi döndürür;
 * canlı oynatma ui.js'in işidir. Tüm formüller orana dayalıdır, her güç ölçeğinde çalışır.
 * Log satırları okundukları an aktif dilde kurulur; dil değişince eski satırlar da çevrilir. */
(function (PI) {
  'use strict';
  const D = PI.data;
  const G = PI.generator;
  const I18N = PI.i18n;
  const T = I18N.t;
  const icon = (name) => PI.sigils.icon(name);
  const { clamp, rand, pick, esc, fmt, ek, lowerFirst } = PI.util;

  const COLLAPSE_ROUND = 26; /* bu turdan sonra arena çöker ve savaş kesin biter */
  const BASE_CRIT = 0.08;
  const BASE_CRIT_MUL = 1.6;
  const CRIT_CRY_CHANCE = 0.4; /* ilk kritikte savaş narası atma ihtimali */
  /* Savaş başında, iki tarafın hazırlığı (kalkan, güçlenme, zayıflatma, mühür) bittikten sonra çalışan etkiler */
  const OPENING_ATTACKS = ['strike', 'status', 'trueDmg', 'percentDmg'];
  const COMBAT_STATS = ['str', 'def', 'spd'];
  const HIT_LINES = ['c.hit0', 'c.hit1', 'c.hit2', 'c.hit3'];
  const CRIT_LINES = ['c.crit0', 'c.crit1', 'c.crit2'];

  /* Çarpan türü etkilerde güç 1'in etrafında, diğerlerinde doğrudan ölçeklenir ("Double Down"). */
  function empower(effect, power) {
    const e = Object.assign({}, effect);
    if (power === 1) return e;
    if (e.do === 'dmgMul') e.v = Math.max(0, 1 + (e.v - 1) * power);
    else if (e.do === 'revive') e.v = Math.min(0.9, e.v * power);
    else if (typeof e.v === 'number') e.v *= power;
    /* Güçlenecek sayısal değeri olmayan etkiler (sersemletme vb.) daha sık tetiklenir. */
    if (e.chance && (e.v === undefined || ['stun', 'chill', 'armorBreak'].includes(e.status) || e.v === 0)) {
      e.chance = Math.min(0.6, e.chance * power);
    }
    return e;
  }

  function addEntry(f, src, def, power) {
    const mods = {};
    Object.entries(def.mods || {}).forEach(([k, v]) => { mods[k] = v * power; });
    f.entries.push({ src, id: def.id, mods, effects: (def.effects || []).map((e) => empower(e, power)) });
  }

  function makeFighter(char, side, startHp) {
    const f = {
      char, side, element: char.element,
      maxHp: char.stats.hp, hp: startHp === undefined ? char.stats.hp : Math.min(startHp, char.stats.hp),
      shield: 0, buff: { str: 0, def: 0, spd: 0 }, st: {}, entries: [], sealedUntil: -1, stunGuard: 0
    };
    const chaos = char.chaos ? G.get('chaos', char.chaos) : null;
    const talentPower = chaos && (chaos.double || chaos.doubleTalent) ? 2 : 1;
    addEntry(f, 'talent', G.get('talent', char.talent), talentPower);
    if (char.talent2) addEntry(f, 'talent', G.get('talent', char.talent2), talentPower);
    /* Adventure'da Boss'lardan emilen, Tanrı Modu'nda elle eklenen yetenekler */
    (char.extraTalents || []).map((id) => G.get('talent', id)).filter(Boolean).forEach((t) => addEntry(f, 'talent', t, talentPower));
    if (char.lineage) addEntry(f, 'lineage', G.get('lineage', char.lineage), 1);
    if (char.relic) addEntry(f, 'relic', G.get('relic', char.relic), 1);
    (char.synergies || []).forEach((id) => addEntry(f, 'synergy', G.get('synergy', id), 1));
    if (char.weakness) addEntry(f, 'weakness', G.get('weakness', char.weakness), chaos && chaos.double ? 2 : 1);
    if (chaos) addEntry(f, 'chaos', chaos, 1);
    f.chaos = chaos;
    return f;
  }

  /* opts.hp: [a, b] başlangıç HP değerleri (Endless Mod'da taşınan can) */
  function simulate(charA, charB, opts) {
    const startHp = (opts && opts.hp) || [];
    const A = makeFighter(charA, 0, startHp[0]);
    const B = makeFighter(charB, 1, startHp[1]);
    const events = [];
    const maxHit = [0, 0]; /* tarafların en yüksek tek darbesi */
    let round = 0;

    const foeOf = (f) => (f === A ? B : A);
    const over = () => A.hp <= 0 || B.hp <= 0;
    const nm = (f, suffix) => '<b class="side' + f.side + '">' + esc(suffix ? ek(f.char.name, suffix) : f.char.name) + '</b>';
    const who = (f) => (suffix) => nm(f, suffix);
    const num = (cls, v, sign) => () => '<b class="' + cls + '">' + (sign || '') + fmt(v) + '</b>';
    const change = (v) => () => (v < 0 ? '−' : '+') + I18N.pct(Math.round(Math.abs(v) * 100));
    /* tip: ui.js'in açıklama kutusunda göstereceği öğe, "tür:kimlik" */
    const tag = (cls, text, tip) => '<span class="tag ' + cls + '"' + (tip ? ' data-tip="' + tip + '"' : '') + '>' + text + '</span>';
    const srcTag = (entry) => tag('src-' + entry.src, esc(G.nameOf(entry.src, entry.id)), entry.src + ':' + entry.id);
    const statusName = (id) => I18N.itemText('status', D.statuses[id], 'name');
    const statusTag = (id, text) => tag('st-' + id, text, 'status:' + id);

    /* text: metin anahtarı ya da HTML döndüren işlev. vars o anın değerlerini taşır; savaş ilerledikçe değişenler işlevde okunmaz. */
    function log(type, text, vars, target, fx) {
      events.push({
        type, get html() { return typeof text === 'function' ? text() : T(text, vars); }, target: target ? target.side : null, fx: fx || null, round,
        hp: [Math.max(0, A.hp), Math.max(0, B.hp)], shield: [A.shield, B.shield],
        element: [A.element, B.element],
        st: [A, B].map((f) => Object.keys(f.st).map((id) => ({ id, v: D.statuses[id].stack ? f.st[id].v : 0, turns: f.st[id].turns })))
      });
    }

    /* ------------------------------------------------------------ STAT OKUMA */
    const active = (f, entry) => !(entry.src === 'talent' && round <= f.sealedUntil);
    const mod = (f, key) => f.entries.reduce((s, e) => s + (active(f, e) ? e.mods[key] || 0 : 0), 0);

    function stat(f, id) {
      let v = f.char.stats[id] * clamp(1 + f.buff[id], 0.25, 4);
      if (id === 'def' && f.st.armorBreak) v *= D.statuses.armorBreak.defMul;
      if (id === 'spd' && f.st.chill) v *= D.statuses.chill.spdMul;
      return v;
    }

    /* ------------------------------------------------------------ CAN VE DURUM */
    function heal(f, amount) {
      const real = Math.min(f.maxHp - f.hp, amount * Math.max(0, 1 + mod(f, 'healMul')) * (f.st.bleed ? 0.5 : 1));
      if (f.hp <= 0 || real <= 0) return 0;
      f.hp += real;
      return real;
    }

    /* Hasarı uygular; ölümcülse "death" tetikleyicileri kurtarma şansı bulur. */
    function hurt(f, amount, pierce) {
      let left = amount;
      if (!pierce && f.shield > 0) {
        const absorbed = Math.min(f.shield, left);
        f.shield -= absorbed;
        left -= absorbed;
      }
      f.hp -= left;
    }
    function checkDeath(f) {
      if (f.hp > 0) return false;
      f.hp = 0;
      run('death', f);
      if (f.hp > 0) return false;
      if (!f.fallen) {
        f.fallen = true;
        log('death', 'c.death', { ad: who(f) }, f, 'death');
      }
      return true;
    }

    /* entry verilirse (vuruşla bulaşan etkiler) log satırına kaynağın etiketi eklenir. */
    function inflict(f, id, v, source, entry) {
      const S = D.statuses[id];
      if (f.hp <= 0) return;
      if (id === 'stun') {
        if (f.stunGuard > 0 || f.st.stun) return;
        f.stunGuard = 3;
      }
      if (id === 'armorBreak') f.shield = 0;
      const cur = f.st[id];
      f.st[id] = {
        turns: S.turns,
        v: Math.min(S.max, S.stack ? (cur ? cur.v : 0) + v : Math.max(cur ? cur.v : 0, v)),
        power: Math.max(cur ? cur.power : 0, stat(source, 'str'))
      };
      const stacks = S.stack ? ' (x' + Math.round(f.st[id].v) + ')' : '';
      log('status', 'c.status', { icon: () => icon(id), ad: who(f), tag: () => statusTag(id, statusName(id) + stacks), src: () => (entry ? ' ' + srcTag(entry) : '') }, f, 'status');
    }

    function tickDot(f, id) {
      const S = D.statuses[id];
      const s = f.st[id];
      if (!s || f.hp <= 0) return;
      const dmg = S.dmg * s.v * s.power * (1 + mod(f, 'taken_' + id));
      hurt(f, dmg, true);
      log('dot', 'c.dot', { icon: () => icon(id), ad: who(f), tag: () => statusTag(id, statusName(id)), n: num('dmg', dmg) }, f, 'hit');
      checkDeath(f);
    }

    function expire(f) {
      Object.keys(f.st).forEach((id) => { if (--f.st[id].turns <= 0) delete f.st[id]; });
      if (f.stunGuard > 0) f.stunGuard--;
    }

    /* ------------------------------------------------------------ SAVAŞ NARASI */
    /* Listeden bir replik seçer; dil değişince öbür dilin aynı sıradaki repliği okunur. */
    function sayLine(type, mark, list, value, f) {
      const roll = Math.random();
      log(type, () => (mark ? icon(mark) + ' ' : '') + I18N.fill(list()[Math.floor(roll * list().length)], value), null, f);
    }

    function warCry(f, occasion) {
      const cry = ((f.char.lore && f.char.lore.warCry) || '').trim();
      if (cry) sayLine('lore', 'cry', () => G.activeLore().cries[occasion], (key, suffix) => (key === 'ad' ? nm(f, suffix) : esc(cry)), f);
    }

    /* ------------------------------------------------------------ ETKİ YORUMLAYICI */
    const say = (f, entry, key, vars, target, fx) => log('talent', key, Object.assign({ ad: who(f), src: () => srcTag(entry) }, vars), target || f, fx);

    const ACTIONS = {
      status(f, foe, e, entry) {
        if (foe.hp <= 0) return;
        if (e.on !== 'hit') say(f, entry, 'c.spread');
        inflict(foe, e.status, e.v, f, e.on === 'hit' ? entry : null);
      },
      selfStatus(f, foe, e, entry) {
        if (e.status === 'stun' && (f.stunGuard > 0 || f.st.stun)) return;
        say(f, entry, 'c.strain');
        inflict(f, e.status, e.v, f);
      },
      heal(f, foe, e, entry) {
        const got = heal(f, f.maxHp * e.v);
        if (got > 0) say(f, entry, 'c.heal', { n: num('heal', got, '+') }, f, 'heal');
      },
      buff(f, foe, e, entry) {
        if (f.hp <= 0) return;
        f.buff[e.stat] = clamp(f.buff[e.stat] + e.v, -0.75, 3);
        if (!e.quiet) say(f, entry, 'c.buff', { stat: D.stats[e.stat].name, v: change(e.v) });
      },
      debuff(f, foe, e, entry) {
        foe.buff[e.stat] = clamp(foe.buff[e.stat] - e.v, -0.75, 3);
        if (!e.quiet) say(f, entry, 'c.debuff', { hedef: who(foe), stat: D.stats[e.stat].name, v: change(-e.v) }, foe);
      },
      steal(f, foe, e, entry) {
        const id = e.stat === 'random' ? pick(COMBAT_STATS) : e.stat;
        foe.buff[id] = clamp(foe.buff[id] - e.v, -0.75, 3);
        f.buff[id] = clamp(f.buff[id] + e.v, -0.75, 3);
        say(f, entry, 'c.steal', { hedef: who(foe), stat: D.stats[id].name, v: () => I18N.pct(Math.round(e.v * 100)) }, foe);
      },
      dmgMul(f, foe, e, entry, ctx) {
        ctx.mul *= e.dice ? rand(e.dice[0], e.dice[1]) : e.v;
        if (!e.quiet) ctx.notes.push(() => srcTag(entry));
      },
      trueDmg(f, foe, e, entry) {
        if (foe.hp <= 0) return;
        const dmg = stat(f, 'str') * e.v;
        hurt(foe, dmg, true);
        say(f, entry, 'c.trueDmg', { n: num('dmg', dmg) }, foe, 'hit');
        checkDeath(foe);
      },
      percentDmg(f, foe, e, entry) {
        if (foe.hp <= 0) return;
        const dmg = foe.maxHp * e.v;
        hurt(foe, dmg, true);
        say(f, entry, 'c.trueDmg', { n: num('dmg', dmg) }, foe, 'hit');
        checkDeath(foe);
      },
      strike(f, foe, e, entry) {
        if (f.hp <= 0 || foe.hp <= 0 || (e.on === 'damaged' && f.st.stun)) return;
        say(f, entry, 'c.extra');
        strike(f, foe, e.v, true);
      },
      shield(f, foe, e, entry) {
        const v = f.maxHp * e.v;
        f.shield += v;
        say(f, entry, 'c.shield', { n: num('shield', v) }, f, 'heal');
      },
      reflect(f, foe, e, entry, ctx) {
        if (foe.hp <= 0) return;
        const dmg = ctx.dealt * e.v;
        hurt(foe, dmg);
        say(f, entry, 'c.reflect', { hedef: who(foe), n: num('dmg', dmg) }, foe, 'hit');
        checkDeath(foe);
      },
      survive(f, foe, e, entry) {
        if (f.hp > 0) return false;
        f.hp = 1;
        say(f, entry, 'c.survive', null, f, 'revive');
        warCry(f, 'rescue');
      },
      revive(f, foe, e, entry) {
        if (f.hp > 0) return false;
        f.hp = f.maxHp * e.v;
        f.st = {};
        say(f, entry, 'c.revive', { n: num('heal', f.hp) }, f, 'revive');
        warCry(f, 'rescue');
      },
      cleanse(f, foe, e, entry) {
        if (!Object.keys(f.st).length) return;
        f.st = {};
        say(f, entry, 'c.cleanse', null, f, 'heal');
      },
      selfDamage(f, foe, e, entry) {
        const dmg = f.maxHp * e.v;
        hurt(f, dmg, true);
        if (!e.quiet) say(f, entry, 'c.selfDamage', { n: num('dmg', dmg) }, f, 'hit');
        checkDeath(f);
      },
      seal(f, foe, e, entry) {
        foe.sealedUntil = Math.max(foe.sealedUntil, e.v);
        say(f, entry, 'c.seal', { hedef: who(foe), n: e.v }, foe, 'status');
      },
      swapHp(f, foe, e, entry) {
        const mine = f.hp / f.maxHp;
        const theirs = foe.hp / foe.maxHp;
        if (mine >= theirs) return false;
        f.hp = f.maxHp * theirs;
        foe.hp = foe.maxHp * mine;
        say(f, entry, 'c.swapHp', null, foe, 'status');
      },
      shiftElement(f, foe, e, entry) {
        const next = D.elements.find((x) => x.beats.includes(foe.element)) || pick(D.elements);
        if (next.id === f.element) return;
        f.element = next.id;
        say(f, entry, 'c.shift', { el: () => icon(next.id) + ' ' + G.nameOf('element', next.id) });
      }
    };

    function condition(e, f, foe) {
      if (e.spent) return false;
      if (e.every && round % e.every !== 0) return false;
      if (e.fromRound && round < e.fromRound) return false;
      if (e.untilRound && round > e.untilRound) return false;
      if (e.hpBelow && f.hp / f.maxHp >= e.hpBelow) return false;
      if (e.foeHpBelow && foe.hp / foe.maxHp >= e.foeHpBelow) return false;
      if (e.foeElement && foe.element !== e.foeElement) return false;
      if (e.sameElement && foe.element !== f.element) return false;
      return !e.chance || Math.random() < e.chance;
    }

    /* only: verilirse yalnızca bu koşula uyan etkiler çalışır. */
    function run(trigger, f, ctx, only) {
      const foe = foeOf(f);
      f.entries.forEach((entry) => {
        if (!active(f, entry)) return;
        /* Bir kaynak ölümden kurtardıysa diğerleri hakkını sonraki ölüme saklar. */
        if (trigger === 'death' && f.hp > 0) return;
        entry.effects.forEach((e) => {
          if (e.on !== trigger || (only && !only(e)) || (trigger !== 'death' && f.hp <= 0) || !condition(e, f, foe)) return;
          /* false dönen eylem gerçekleşmemiştir; "once" hakkı harcanmaz. */
          if (ACTIONS[e.do](f, foe, e, entry, ctx) !== false && e.once) e.spent = true;
        });
      });
    }

    /* ------------------------------------------------------------ SALDIRI */
    function elementFactor(att, def) {
      if ((att.chaos && att.chaos.noElement) || (def.chaos && def.chaos.noElement)) return 1;
      if (G.get('element', att.element).beats.includes(def.element)) return D.elementRules.advantage;
      if (G.get('element', def.element).beats.includes(att.element)) return D.elementRules.disadvantage;
      return 1;
    }

    /* extra = yetenekten gelen darbe; yeni bir ek darbe zinciri başlatmaz. */
    function strike(att, def, power, extra) {
      const sa = stat(att, 'spd');
      const sd = stat(def, 'spd');
      const dodge = clamp(0.03 + 0.4 * (sd - sa) / (sd + sa) + mod(def, 'dodge'), 0, 0.5);
      if (!def.st.stun && Math.random() < dodge) {
        log('dodge', 'c.dodge', { ad: who(def), hedef: who(att), tier: () => G.tierOf('spd', sd).label }, def, 'dodge');
        return;
      }

      const ctx = { mul: power, notes: [], dealt: 0 }; /* notes: satırın sonuna eklenen etiketleri kuran işlevler */
      const tags = (list) => () => list.map((note) => note()).join(' ');
      run('attack', att, ctx);
      run('defend', def, ctx);
      if (ctx.mul <= 0) {
        log('dodge', 'c.void', { ad: who(att), notes: tags(ctx.notes) }, def, 'dodge');
        return;
      }

      const crit = Math.random() < BASE_CRIT + mod(att, 'crit') + mod(def, 'critTaken');
      const elem = elementFactor(att, def);
      const str = stat(att, 'str');
      const armor = stat(def, 'def') * Math.max(0, 1 - mod(att, 'pen')) * 0.8;
      const dmg = str * (str / (str + armor)) * ctx.mul * elem * rand(0.9, 1.1) * (crit ? BASE_CRIT_MUL + mod(att, 'critMul') : 1);

      const notes = [];
      if (crit) notes.push(() => tag('crit', T('c.critTag')));
      if (elem > 1) {
        const element = att.element;
        notes.push(() => tag('adv', icon(element) + ' ' + T('c.advTag', { v: change(elem - 1) })));
      }
      if (elem < 1) notes.push(() => tag('dis', T('c.disTag')));
      if (def.shield > 0) notes.push(() => tag('shield', T('c.shieldTag')));
      ctx.dealt = dmg;
      maxHit[att.side] = Math.max(maxHit[att.side], dmg);
      hurt(def, dmg);
      log('hit', pick(crit ? CRIT_LINES : HIT_LINES), {
        ad: who(att), hedef: who(def), tier: () => G.tierOf('str', str).label, dmg: num('dmg', dmg), notes: tags(notes.concat(ctx.notes))
      }, def, crit ? 'crit' : 'hit');

      if (crit && !att.hasCrit) {
        att.hasCrit = true;
        if (Math.random() < CRIT_CRY_CHANCE) warCry(att, 'crit');
      }

      const steal = mod(att, 'lifesteal');
      if (steal > 0) {
        const got = heal(att, dmg * steal);
        if (got > 0) log('heal', 'c.lifesteal', { ad: who(att), n: num('heal', got, '+') }, att, 'heal');
      }
      if (checkDeath(def)) return;
      if (extra) return;
      run('hit', att, ctx);
      if (over()) return;
      run('damaged', def, ctx);
    }

    /* ------------------------------------------------------------ TUR DÖNGÜSÜ */
    function takeTurn(f) {
      const foe = foeOf(f);
      tickDot(f, 'burn');
      tickDot(f, 'poison');
      if (over()) return;
      if (f.st.stun) {
        log('status', 'c.stunned', { ad: who(f), tag: () => statusTag('stun', T('c.stunnedTag')) }, f, 'status');
        expire(f);
        return;
      }
      run('turn', f);
      if (over()) return;
      if (!f.st.stun) {
        strike(f, foe, 1);
        const sa = stat(f, 'spd');
        const sd = stat(foe, 'spd');
        if (!over() && Math.random() < clamp(0.5 * (sa - sd) / (sa + sd), 0, 0.4)) {
          log('talent', 'c.double', { ad: who(f) }, f);
          strike(f, foe, 0.8);
        }
      }
      if (over()) return;
      tickDot(f, 'bleed');
      if (f.hp > 0) expire(f);
    }

    /* ------------------------------------------------------------ GİRİŞ REPLİKLERİ
     * Yalnızca log satırıdır, savaş hesabına dokunmaz. */
    const sparkFields = (f) => Object.keys(PI.loreData.sparks).filter((k) => f.char.lore && (f.char.lore[k] || '').trim());

    function loreSpark(f) {
      const field = pick(sparkFields(f));
      const text = f.char.lore[field].trim().slice(0, 160);
      /* Türkçe replikler yemek, korku ve pişmanlığı cümle içinde, geri kalanını tırnak içinde anar; İngilizcede hepsi tırnaktadır. */
      const words = () => (I18N.lang() === 'en' || field === 'habit' || field === 'scar' ? text : lowerFirst(text).replace(/\.$/, ''));
      sayLine('lore', '', () => G.activeLore().sparks[field], (key, suffix) => (key === 'ad' ? nm(f, suffix) : esc(words())), f);
    }

    /* f'nin geçmişinde rakibi varsa o bağlantı; kimliği değişmiş kopyalar (karakter kodu) adından tanınır. */
    const bondOf = (f) => {
      const foe = foeOf(f).char;
      return ((f.char.lore && f.char.lore.relations) || []).find((r) => r.targetId === foe.id || r.targetName === foe.name);
    };

    function clash(f) {
      const bond = bondOf(f);
      const words = { iliski: tag('bond', esc(bond.kind)), metin: esc(bond.text) };
      sayLine('clash', 'bond', () => G.activeLore().clashes, (key, suffix) => (words[key] || nm(key === 'ad' ? f : foeOf(f), suffix)), f);
    }

    const bonded = [A, B].filter(bondOf);
    const speakers = [A, B].filter((f) => sparkFields(f).length);
    if (bonded.length) {
      clash(pick(bonded));
    } else if (speakers.length) {
      const lead = pick(speakers);
      loreSpark(lead);
      if (speakers.length === 2 && Math.random() < 0.5) loreSpark(foeOf(lead));
    }

    /* Mimic, etkisiz "endless" yeteneğini kopyalamaz; onun yerine emilmiş Boss yeteneklerinden birini alır. */
    [A, B].filter((f) => f.chaos && f.chaos.mimic).forEach((f) => {
      const foe = foeOf(f).char;
      const pool = (foe.talent === D.endlessTalent.id ? foe.extraTalents || [] : [foe.talent])
        .filter((id) => id !== f.char.talent && G.get('talent', id));
      if (!pool.length) return;
      const t = G.get('talent', pick(pool));
      addEntry(f, 'talent', t, 1);
      log('talent', 'c.mimic', { ad: who(f), src: () => srcTag({ src: 'chaos', id: f.chaos.id }), talent: () => srcTag({ src: 'talent', id: t.id }) }, f);
    });
    /* Pasif olanlar savaş boyunca satır üretmez; soy, yadigâr ve sinerji burada bir kez tanıtılır. */
    [A, B].forEach((f) => {
      const announce = (key, src, fx) => {
        const list = f.entries.filter((e) => src.includes(e.src));
        if (list.length) log('talent', key, { ad: who(f), tags: () => list.map(srcTag).join(' ') }, f, fx);
      };
      announce('c.gear', ['lineage', 'relic']);
      announce('c.synergy', ['synergy'], 'heal');
    });

    /* Hızlı olan önce davranır, eşitlikte yazı tura; köşenin rengi avantaj sağlamaz. */
    function faster() {
      const sa = stat(A, 'spd');
      const sb = stat(B, 'spd');
      return sa === sb ? pick([A, B]) : sa > sb ? A : B;
    }
    const opener = faster();
    [false, true].forEach((attacking) => [opener, foeOf(opener)].forEach((f) => run('start', f, null, (e) => OPENING_ATTACKS.includes(e.do) === attacking)));

    while (!over() && round < 60) {
      round++;
      log('round', 'c.round', { n: round });
      if (round >= COLLAPSE_ROUND) {
        const share = 0.04 * (round - COLLAPSE_ROUND + 1);
        log('collapse', 'c.collapse', { v: () => I18N.pct(Math.round(share * 100)) });
        /* Yüzdesi düşük olan önce düşer; böylece berabere kalınmaz. */
        for (const f of [A, B].sort((x, y) => x.hp / x.maxHp - y.hp / y.maxHp)) {
          hurt(f, f.maxHp * share, true);
          if (checkDeath(f)) break;
        }
        if (over()) break;
      }
      const first = faster();
      takeTurn(first);
      if (!over()) takeTurn(foeOf(first));
    }

    const winner = A.hp / A.maxHp >= B.hp / B.maxHp ? A : B;
    log('end', 'c.end', { ad: who(winner), n: round, hp: () => fmt(winner.hp) }, winner, 'win');
    return { winner: winner.side, rounds: round, events, hp: [Math.max(0, A.hp), Math.max(0, B.hp)], maxHp: [A.maxHp, B.maxHp], maxHit };
  }

  PI.combat = { simulate };
})(window.ProjectIdle);
