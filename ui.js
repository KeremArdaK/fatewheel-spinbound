/* ui.js — v3.1
 * DOM, animasyon, localStorage ve JSON yedekleme. Oyun kuralı içermez. */
(function (PI) {
  'use strict';
  const D = PI.data;
  const G = PI.generator;
  const M = PI.modes;
  const A = PI.audio;
  const { icon, charSigil } = PI.sigils;
  const I18N = PI.i18n;
  const T = I18N.t;
  const { dec, pct, itemText } = I18N;
  const nameOf = G.nameOf;
  const { esc, fmt, rand } = PI.util;

  const $ = (id) => document.getElementById(id);
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* data-i18n öğenin içeriğini, data-i18n-label ve data-i18n-placeholder ise o özelliği doldurur. */
  function translateStatic(root) {
    root.querySelectorAll('[data-i18n]').forEach((el) => { el.innerHTML = T(el.dataset.i18n); });
    root.querySelectorAll('[data-i18n-label]').forEach((el) => el.setAttribute('aria-label', T(el.dataset.i18nLabel)));
    root.querySelectorAll('[data-i18n-placeholder]').forEach((el) => { el.placeholder = T(el.dataset.i18nPlaceholder); });
  }

  /* Değişmeyen içeriği yeniden çizmez; hızlı döngüde butonlar tıklanabilir ve odak yerinde kalır. */
  const lastHTML = new WeakMap();
  function setBox(box, html) {
    if (lastHTML.get(box) === html) return;
    lastHTML.set(box, html);
    /* Odak yeniden çizilen kutudaysa aynı veri özniteliklerini taşıyan öğeye geri verilir. */
    const held = box.contains(document.activeElement) && [...document.activeElement.attributes].filter((a) => a.name.startsWith('data-')).map((a) => '[' + a.name + '="' + CSS.escape(a.value) + '"]').join('');
    box.innerHTML = html;
    const same = held && box.querySelector(held);
    if (same) same.focus({ preventScroll: true });
  }
  const setHTML = (id, html) => setBox($(id), html);

  /* Açık modalın dışındaki her şey arkada kalır; yüzen kutular onun içine taşınır. */
  const topLayer = () => ($('modal').open ? $('modal') : document.body);

  let toastTimer = 0;
  function toast(message, gold) {
    topLayer().appendChild($('toast'));
    $('toast').textContent = message;
    $('toast').classList.toggle('gold', !!gold);
    $('toast').classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => $('toast').classList.remove('show'), 3500);
  }

  /* ================================================================ KAYIT */
  const KEY = 'projectIdle.v1';
  let frozen = false; /* içe aktarmadan sonra, sayfa yenilenene dek kaydı kilitler */
  let saveFailed = false;

  function sanitizeState(raw) {
    raw = raw && typeof raw === 'object' ? raw : {};
    const list = (v) => (Array.isArray(v) ? v : []);
    const seen = new Set();
    const text = (v) => String(v === undefined || v === null ? '' : v).slice(0, 80);
    return {
      app: 'project-idle', version: D.version,
      roster: list(raw.roster).map(G.sanitize).filter((c) => c && !seen.has(c.id) && seen.add(c.id)),
      history: list(raw.history).filter((h) => h && typeof h === 'object').slice(0, 50)
        .map((h) => ({ champion: text(h.champion), runnerUp: text(h.runnerUp), size: h.size === 16 ? 16 : 8, date: Number(h.date) || 0, spClass: G.get('spClass', h.spClass) ? h.spClass : null })),
      endless: M.rankRuns(list(raw.endless).filter((e) => e && Number.isFinite(e.stage))
        .map((e) => ({ name: text(e.name), race: text(e.race), stage: e.stage, foe: text(e.foe), date: Number(e.date) || 0, forged: e.forged === true || e.godMode === true, godMode: e.godMode === true }))),
      adventure: M.sanitizeAdventure(raw.adventure),
      chronicle: M.sanitizeChronicle(raw.chronicle),
      settings: {
        mode: raw.settings && raw.settings.mode === 'chronicle' ? 'chronicle' : 'free',
        speed: [0, 1, 2].includes(raw.settings && raw.settings.speed) ? raw.settings.speed : 1,
        lang: raw.settings && raw.settings.lang === 'en' ? 'en' : 'tr',
        sound: !(raw.settings && raw.settings.sound === false)
      }
    };
  }

  function load() {
    let text = null;
    try {
      text = localStorage.getItem(KEY);
      const raw = text ? JSON.parse(text) : null;
      I18N.setLang(raw && raw.settings && raw.settings.lang);
      return sanitizeState(raw);
    } catch (err) {
      /* Okunamayan kaydı ezmeden önce kenara koy. */
      try { if (text) localStorage.setItem(KEY + '.bozuk', text); } catch (e) { /* depolama kapalı */ }
      toast(text ? T('toast.corrupt', { key: KEY + '.bozuk' }) : T('toast.noStorage'));
      return sanitizeState(null);
    }
  }

  function save() {
    if (frozen) return;
    state.adventure.lastSeen = Date.now();
    try {
      localStorage.setItem(KEY, JSON.stringify(state));
      saveFailed = false;
    } catch (err) {
      if (!saveFailed) toast(T('toast.saveFailed'));
      saveFailed = true;
    }
  }

  const state = load();
  const chron = state.chronicle;
  const inChronicle = () => state.settings.mode === 'chronicle';
  /* Kadrolar ayrıdır; bağlantılar ve kartlar karakteri nerede olursa olsun bulur. */
  const findChar = (id) => [state.roster, chron.roster, chron.morgue].flat().find((x) => x.id === id);
  const peersOf = (c) => (chron.roster.includes(c) ? chron.roster : state.roster);

  function exportSave() {
    const url = URL.createObjectURL(new Blob([JSON.stringify(state, null, 2)], { type: 'application/json' }));
    const a = document.createElement('a');
    a.href = url;
    /* "Örnek Oyun: Işık" → ornek-oyun-isik */
    const slug = D.name.toLocaleLowerCase('tr').replace(/ı/g, 'i').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
    a.download = (slug || 'yedek') + '-' + new Date().toLocaleDateString('sv') + '.json';
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    toast(T('toast.exported'));
  }

  async function importSave(file) {
    let raw;
    try { raw = JSON.parse(await file.text()); } catch (err) { toast(T('toast.badJson')); return; }
    if (!raw || raw.app !== 'project-idle') { toast(T('toast.notBackup', { ad: D.name })); return; }
    const next = sanitizeState(raw);
    const lost = (Array.isArray(raw.roster) ? raw.roster.length : 0) - next.roster.length;
    const ok = confirm(T('ask.import', { n: next.roster.length, lost: lost > 0 ? T('ask.importLost', { n: lost }) : '' }));
    if (!ok) return;
    if (!raw.settings || !raw.settings.lang) next.settings.lang = state.settings.lang; /* v1.5 öncesi yedekte dil yoktur */
    if (!raw.settings || raw.settings.sound === undefined) next.settings.sound = state.settings.sound;
    next.adventure.lastSeen = Date.now(); /* yedeğin yaşı çevrimdışı süre sayılmaz */
    try {
      localStorage.setItem(KEY, JSON.stringify(next));
    } catch (err) { toast(T('toast.importFailed')); return; }
    frozen = true;
    location.reload();
  }

  /* ================================================================ AÇIKLAMA KUTUSU
   * Öğeler yalnızca data-tip="tür:kimlik[:değerler]" taşır; içerik gösterileceği an aktif dilde kurulur. */
  const tipAttr = (tip) => ' data-tip="' + esc(tip) + '"';
  const tipFocus = (tip) => tipAttr(tip) + ' tabindex="0"';
  const statTip = (id, value) => 'stat:' + id + ':' + value;

  /* Sinerji şartı bir etiket ya da element olabilir. */
  const tagName = (id) => (D.tagNames[id] ? itemText('tag', { id, name: D.tagNames[id] }, 'name') : nameOf('element', id));
  const percent = (factor) => (factor > 1 ? '+' : '−') + pct(Math.round(Math.abs(factor - 1) * 100));

  /* Yadigârların kendi çizimi vardır; soy gücü ailesinin, diğerleri türünün simgesini taşır. */
  const kindIcon = (kind, item) => (kind === 'relic' ? item.id : kind === 'lineage' ? item.family : kind === 'race' ? 'lineage' : kind);

  function tipContent(tip) {
    const [kind, id, x, y] = tip.split(':');
    if (kind === 'stat') {
      const S = D.stats[id];
      const v = Number(x);
      const t = G.tierOf(id, v);
      const exact = v < 1e15 ? v.toLocaleString(I18N.locale(), { maximumFractionDigits: 1 }) : fmt(v);
      return { label: itemText('stat', S, 'long'), icon: id, title: S.name + ' · ' + exact + ' — ' + t.label + ' (' + (t.index + 1) + '/' + t.count + ')', lines: [itemText('stat', S, 'desc')] };
    }
    if (kind === 'element') {
      const e = G.get('element', id);
      const names = (list) => list.map((o) => nameOf('element', o.id)).join(', ');
      const strong = D.elements.filter((o) => e.beats.includes(o.id));
      const threats = D.elements.filter((o) => o.beats.includes(id));
      const weak = threats.filter((o) => !strong.includes(o)); /* karşılıklı üstünlükte (Işık–Karanlık) ceza işlemez */
      const up = percent(D.elementRules.advantage);
      return {
        label: T('layer.element'), icon: id, title: nameOf('element', id), color: e.color,
        lines: [
          strong.length ? T('tip.strong', { el: names(strong), v: up }) : T('tip.noStrong'),
          weak.length ? T('tip.weak', { el: names(weak), v: percent(D.elementRules.disadvantage) }) : T('tip.noWeak')
        ].concat(threats.length ? T('tip.threat', { el: names(threats), v: up }) : [])
      };
    }
    if (kind === 'status') {
      const S = D.statuses[id];
      const left = [Number(x) ? T('tip.stacks', { n: Math.round(x) }) : '', Number(y) ? T('tip.turns', { n: y }) : ''].filter(Boolean).join(' · ');
      return { label: T('tip.status') + (left ? ' · ' + left : ''), icon: id, title: itemText('status', S, 'name'), lines: [itemText('status', S, 'desc')] };
    }
    if (kind === 'boss') {
      const B = D.balance.adventure.boss;
      return {
        label: 'Adventure', icon: 'boss', title: T(id === 'wander' ? 'boss.wanderer' : 'boss.name'), color: id === 'wander' ? '#9c73b8' : '#c43b35',
        lines: [(id === 'wander' ? T('tip.wander') + ' ' : '') + T('tip.boss', { n: dec(B.power, 2) }), T('tip.bossLoot')]
      };
    }
    if (kind === 'sp') {
      const stats = {};
      G.STAT_IDS.forEach((stat, i) => { stats[stat] = Number(tip.split(':')[i + 1]); });
      const { sp, breakdown } = G.calcSP(stats);
      const next = G.nextClass(sp);
      return {
        label: T('sp.label'), icon: 'sp', title: 'SP ' + fmt(sp) + ' · ' + nameOf('spClass', G.classOf(stats).id), color: G.classOf(stats).color,
        lines: G.STAT_IDS.map((stat) => T('sp.share', { stat: D.stats[stat].name, n: fmt(breakdown[stat]) })),
        note: next ? T('sp.next', { ad: nameOf('spClass', next.id), n: next.min - sp }) : T('sp.top')
      };
    }
    if (kind === 'stage') {
      const n = Number(id);
      const { stage } = M.STAGES[n - 1];
      const lines = unlockGroups(n).map((g) => T('unlock.' + g.kind) + ': ' + g.text);
      return { label: T('chron.stage', { kod: stageCode(n) }), icon: stage.isBoss ? 'boss' : 'lock', title: M.say(stage.title), color: stage.isBoss ? '#c43b35' : '', lines: lines.length ? lines : [T('story.noUnlocks')] };
    }
    const item = G.get(kind, id);
    const rarity = item.rarity && G.get('rarity', item.rarity);
    return {
      label: [T('kind.' + kind), rarity && nameOf('rarity', rarity.id), kind === 'lineage' && nameOf('family', item.family)].filter(Boolean).join(' · '),
      icon: kindIcon(kind, item), title: nameOf(kind, id), color: rarity ? rarity.color : '',
      lines: [itemText(kind, item, 'desc')], flavor: itemText(kind, item, 'flavor'),
      note: item.requires ? T('tip.requires', { tags: item.requires.map(tagName).join(' + '), n: D.synergyRules.minSources }) : ''
    };
  }

  const paintTip = (box, tip) => {
    const t = tipContent(tip);
    box.dataset.shown = tip;
    box.style.setProperty('--c', t.color || '#c89b46');
    box.innerHTML = '<small>' + esc(t.label) + '</small><b>' + icon(t.icon) + ' ' + esc(t.title) + '</b>' + t.lines.map((l) => '<p>' + esc(l) + '</p>').join('') +
      (t.flavor ? '<p class="flavor">' + esc(t.flavor) + '</p>' : '') + (t.note ? '<p class="muted">' + esc(t.note) + '</p>' : '');
  };

  let tipAnchor = null;
  let tipPoint = null; /* işaretçinin yeri; klavye odağıyla açıldıysa null */
  let tipFrame = 0;

  function showTip(anchor, point) {
    const box = $('tooltip');
    if (box.parentNode !== topLayer()) topLayer().appendChild(box);
    if (anchor !== tipAnchor) {
      if (tipAnchor) tipAnchor.removeAttribute('aria-describedby');
      anchor.setAttribute('aria-describedby', 'tooltip');
    }
    tipAnchor = anchor;
    tipPoint = point;
    if (box.dataset.shown !== anchor.dataset.tip) paintTip(box, anchor.dataset.tip);
    box.hidden = false;
    /* Öğenin üstüne, sığmazsa altına; her durumda ekranın içine. */
    const r = anchor.getBoundingClientRect();
    const view = document.documentElement;
    const inside = (v, size, room) => Math.max(8, Math.min(v, room - size - 8));
    const top = r.top - box.offsetHeight - 8;
    box.style.transform = 'translate(' + Math.round(inside(r.left + (r.width - box.offsetWidth) / 2, box.offsetWidth, view.clientWidth)) + 'px,' +
      Math.round(inside(top < 8 ? r.bottom + 8 : top, box.offsetHeight, view.clientHeight)) + 'px)';
    cancelAnimationFrame(tipFrame);
    tipFrame = requestAnimationFrame(followTip);
  }

  function hideTip() {
    cancelAnimationFrame(tipFrame);
    if (tipAnchor) tipAnchor.removeAttribute('aria-describedby');
    tipAnchor = null;
    $('tooltip').hidden = true;
  }

  const tipAt = (point) => {
    const el = document.elementFromPoint(point.x, point.y);
    return el && el.closest('[data-tip]');
  };

  /* Canlı savaş ve kaydırma, işaretçi kıpırdamadan altındaki öğeyi değiştirebilir; her karede yeniden bakılır. */
  function followTip() {
    let anchor = tipPoint ? tipAt(tipPoint) : tipAnchor.getClientRects().length ? tipAnchor : null;
    /* Dokunuşta kaydırma kutuyu kapatır; yalnızca aynı yerde yeniden çizilen öğeye geçilir. */
    if (tipPoint && tipPoint.touch && anchor !== tipAnchor && tipAnchor.isConnected) anchor = null;
    if (anchor) showTip(anchor, tipPoint); else hideTip();
  }

  function initTooltip() {
    const at = (ev) => ({ x: ev.clientX, y: ev.clientY, touch: !hover(ev) });
    const hover = (ev) => ev.pointerType !== 'touch';
    document.addEventListener('pointerover', (ev) => {
      const anchor = hover(ev) && ev.target.closest('[data-tip]');
      if (anchor) showTip(anchor, at(ev));
    });
    document.addEventListener('pointermove', (ev) => { if (tipAnchor && tipPoint && hover(ev)) tipPoint = at(ev); });
    document.addEventListener('pointerout', (ev) => {
      if (tipAnchor && tipPoint && hover(ev) && !tipAnchor.contains(ev.relatedTarget)) hideTip();
    });
    /* Dokunmatik: dokununca açılır, aynı öğeye ya da boşluğa dokununca kapanır. Kaydırma pointerup üretmez. */
    document.addEventListener('pointerup', (ev) => {
      if (hover(ev)) return;
      const anchor = ev.target.closest('[data-tip]');
      if (anchor && anchor !== tipAnchor) showTip(anchor, at(ev)); else hideTip();
    });
    document.addEventListener('focusin', (ev) => {
      if (ev.target.matches('[data-tip]:focus-visible')) showTip(ev.target, null);
    });
    document.addEventListener('focusout', () => { if (tipAnchor && !tipPoint) hideTip(); });
    document.addEventListener('keydown', (ev) => { if (ev.key === 'Escape') hideTip(); });
  }

  /* ================================================================ KARAKTER KARTI */
  const rarityOf = (c) => G.get('rarity', c.rarity);
  const avatar = (c, size) => '<span class="avatar">' + charSigil(c, size || 56) + '</span>';
  /* Dosya numarası kimliğin son altı hanesidir; arşiv belgesi de aynı numarayı basar. */
  const fileNo = (c) => esc(c.id.slice(-6).toUpperCase());
  /* toUpperCase: nadirlik adları Türkçede de İngilizcedir, "EPİC" olmasın */
  const stamp = (text, cls) => '<span class="stamp' + (cls ? ' ' + cls : '') + '">' + esc(text.toUpperCase()) + '</span>';
  /* Çarktan doğmayan karakterin damgası; çark karakterinde boştur. */
  const originStamp = (c, cls) => (c.originMode === 'chronicle' ? stamp(T('stamp.chronicle'), 'chronicle ' + cls) : c.godMode ? stamp(T('stamp.god'), 'god ' + cls) : c.forged ? stamp(T('stamp.forged'), 'forged ' + cls) : '');
  const classTag = (id) => '<span class="sp-class" style="--c:' + G.get('spClass', id).color + '">[' + esc(nameOf('spClass', id)) + ']</span>';
  const spBadge = (stats) => '<span class="sp"' + tipFocus('sp:' + G.STAT_IDS.map((id) => stats[id]).join(':')) + '>SP <b>' + fmt(G.calcSP(stats).sp) + '</b> ' + classTag(G.classOf(stats).id) + '</span>';
  const kindLine = (c) => esc(nameOf('race', c.race)) + ' · ' + esc(nameOf('arch', c.arch));
  const bossBadge = (c) => (c.isBoss ? '<span class="tag boss' + (c.isWandering ? ' wandering' : '') + '"' + tipFocus(c.isWandering ? 'boss:wander' : 'boss:boss') + '>' + icon('boss') + ' ' + T(c.isWandering ? 'boss.wanderBadge' : 'boss.badge') + '</span>' : '');
  const elementChip = (id) => {
    const e = G.get('element', id);
    return '<span class="chip" style="--c:' + e.color + '"' + tipFocus('element:' + id) + '>' + icon(id) + ' ' + nameOf('element', id) + '</span>';
  };

  function statRows(stats, ids) {
    return (ids || G.STAT_IDS).map((id) => {
      const S = D.stats[id];
      const t = G.tierOf(id, stats[id]);
      return '<div class="stat" data-stat="' + id + '"' + tipFocus(statTip(id, stats[id])) + '><span class="stat-name">' + icon(id) + ' ' + S.name + '</span>' +
        '<span class="bar"><i style="width:' + Math.max(4, G.score(id, stats[id]) * 100) + '%"></i></span>' +
        '<b class="stat-value">' + fmt(stats[id]) + '</b><span class="tier" data-heat="' + Math.round(t.index / (t.count - 1) * 4) + '">' + t.label + '</span></div>';
    }).join('');
  }

  const tierItems = (stats, attr) => G.STAT_IDS.map((id) => '<li' + attr(statTip(id, stats[id])) + '>' + D.stats[id].name + ' <b>' + G.tierOf(id, stats[id]).label + '</b></li>').join('');

  const LORE_FIELDS = ['food', 'origin', 'fear', 'habit', 'warCry', 'scar', 'regret'];
  const formatOptions = (selected) => G.activeLore().formats.map((f) => '<option value="' + f.id + '"' + (f.id === selected ? ' selected' : '') + '>' + f.name + '</option>').join('');

  function trait(kind, id, note) {
    if (!id) return '<div class="trait flawless"><small>' + icon(kind) + ' ' + T('kind.' + kind) + '</small><b>' + T('weak.none') + '</b><p>' + T('weak.noneDesc') + '</p></div>';
    const item = G.get(kind, id);
    return '<div class="trait ' + kind + '"><small>' + icon(kind) + ' ' + T('kind.' + kind) + (kind === 'talent' ? ' · ' + nameOf('rarity', item.rarity) : '') + '</small><b>' +
      esc(nameOf(kind, id)) + '</b><p>' + esc(itemText(kind, item, 'desc')) + '</p>' + (note ? '<p class="note">' + esc(note) + '</p>' : '') + '</div>';
  }

  /* Kaos notu kayıtta Türkçe metindir: "İkinci yetenek: …", "HP ↔ SPD" ya da "STR x1,20, DEF x0,85". */
  function chaosNote(c) {
    if (c.talent2) return T('chaos.second', { ad: nameOf('talent', c.talent2) });
    return I18N.lang() === 'en' ? c.chaosNote.replace(/(\d),(\d)/g, '$1.$2') : c.chaosNote;
  }

  /* Soy gücü ve yadigâr v1.2 öncesi karakterlerde boştur. */
  function lineageTrait(c) {
    if (!c.lineage) return '';
    const family = G.get('family', c.lineageFamily);
    const power = G.get('lineage', c.lineage);
    return '<div class="trait lineage" style="--c:' + family.color + '"><small>' + icon(family.id) + ' ' + esc(nameOf('family', family.id)) + ' · ' + nameOf('rarity', power.rarity) + '</small><b>' + esc(nameOf('lineage', power.id)) + '</b><p>' + esc(itemText('lineage', power, 'desc')) + '</p></div>';
  }

  function relicTrait(c) {
    if (!c.relic) return '';
    const relic = G.get('relic', c.relic);
    const r = G.get('rarity', relic.rarity);
    return '<div class="trait relic" style="--c:' + r.color + '"><span class="relic-icon">' + icon(relic.id) + '</span><div><small>' + T('kind.relic') + ' · <span class="relic-rarity">' + nameOf('rarity', r.id) + '</span></small>' +
      '<b>' + esc(nameOf('relic', relic.id)) + '</b><p>' + esc(itemText('relic', relic, 'desc')) + '</p><p class="flavor">' + esc(itemText('relic', relic, 'flavor')) + '</p></div></div>';
  }

  function synergyBlock(c) {
    if (!c.synergies.length) return '';
    return '<section class="synergies"><h4>' + icon('synergy') + ' ' + T('card.synergy') + '</h4>' + c.synergies.map((id) => {
      const s = G.get('synergy', id);
      return '<div><b>' + esc(nameOf('synergy', id)) + '</b><p>' + esc(itemText('synergy', s, 'desc')) + '</p></div>';
    }).join('') + '</section>';
  }

  /* Kronik kahramanının seviyesi ve morg kaydı */
  function levelText(c) {
    const level = M.levelOf(c.xp);
    return T('chron.level', { n: level, xp: c.xp - M.xpFor(level), next: M.xpFor(level + 1) - M.xpFor(level) });
  }
  const levelLine = (c) => (c.originMode === 'chronicle' ? '<span class="level">' + levelText(c) + '</span>' : '');
  const deathLine = (c) => (c.sacrificedTo ? T('death.sacrificed', { ad: esc(c.sacrificedTo), date: dateText(c.diedAt) })
    : T(c.inCamp ? 'death.camp' : 'death.line', { kod: c.inCamp ? '' : stageCode(c.diedAtStage), zone: c.inCamp ? esc(M.say(M.zoneOf(c.inCamp).name)) : '', ad: esc(M.say(c.killedBy)), date: dateText(c.diedAt) }));
  const deathStamp = (c, cls) => (c.diedAt ? stamp(T(c.sacrificedTo ? 'stamp.sacrificed' : 'autopsy.stamp'), 'dead' + (cls || '')) : '');

  /* Hikâye, belge formatının kılığında çizilir. Formatı olmayan eski hikâyeler sade kalır. */
  function backstoryHTML(c) {
    const f = G.formatOf(c.lore.format);
    const redact = (html) => (c.lore.format === 'archive' ? html.replace(/\[(?:SANSÜRLENDİ|DOĞRULANAMADI|REDACTED|UNVERIFIED)\]/g, '<mark>$&</mark>') : html);
    return '<section class="backstory' + (f ? ' doc doc-' + f.id : '') + '"><h4>' + T('card.backstory') + '</h4>' +
      (f ? '<p class="doc-badge">' + f.name + '</p>' : '') +
      (c.lore.format === 'archive' ? '<p class="doc-file">' + T('doc.file') + ': ' + fileNo(c) + '<br>' + T('doc.subject') + ': ' + esc(c.name) + '<br>' + T('doc.secrecy') + ': ' + nameOf('rarity', c.rarity).toUpperCase() + '</p>' : '') +
      c.lore.backstory.split(/\n+/).map((p) => '<p>' + redact(esc(p)) + '</p>').join('') + '</section>';
  }

  /* Hedef hâlâ kadrodaysa adı, onun kartını açan bir düğmedir. */
  function relationsHTML(c) {
    if (!c.lore.relations.length) return '';
    return '<section class="relations"><h4>' + icon('bond') + ' ' + T('rel.title') + '</h4>' + c.lore.relations.map((r) => {
      const target = findChar(r.targetId);
      return '<div><span class="tag bond">' + esc(r.kind) + '</span> ' +
        (target ? '<button type="button" class="link" data-rel="' + esc(target.id) + '">' + esc(target.name) + '</button>' : '<b title="' + T('rel.gone') + '">' + esc(r.targetName) + '</b>') +
        '<p>' + esc(r.text) + '</p></div>';
    }).join('') + '</section>';
  }

  /* Kimlik kartının üst şeridi: solda dosya numarası, sağda nadirlik damgası */
  const fileStrip = (no, mark) => '<div class="file-strip"><span class="file-no">' + T('card.file') + ' #' + no + '</span><span class="stamps">' + mark + '</span></div>';

  function cardHTML(c, editable) {
    const r = rarityOf(c);
    const talents = [c.talent, c.talent2].concat(c.extraTalents || []).filter(Boolean).map((id) => trait('talent', id)).join('');
    const rec = c.record;
    return '<article class="card" style="--rarity:' + r.color + '">' + fileStrip(fileNo(c), deathStamp(c) + originStamp(c, '') + purifiedStamp(c) + stamp(nameOf('rarity', r.id))) +
      '<header>' + avatar(c, 112) + '<div>' + bossBadge(c) + '<h3>' + esc(c.name) + '</h3><p class="title">“' + esc(c.title) + '”</p>' +
      '<p class="kind">' + kindLine(c) + ' ' + elementChip(c.element) + (c.scale ? ' <span class="chip">' + T('card.power', { n: fmt(c.scale) }) + '</span>' : '') + '</p>' + spBadge(c.stats) + ' ' + levelLine(c) + '</div></header>' +
      (c.diedAt ? '<p class="death-line">' + deathLine(c) + '</p>' : '') +
      '<p class="race-desc">' + esc(itemText('race', G.get('race', c.race), 'desc')) + '</p>' +
      '<div class="stat-list">' + statRows(c.stats) + '</div>' +
      synergyBlock(c) +
      '<div class="traits">' + talents + lineageTrait(c) + relicTrait(c) + (c.weakness === null && c.originMode === 'chronicle' ? '' : trait('weakness', c.weakness)) + trait('chaos', c.chaos, chaosNote(c)) + '</div>' +
      '<dl class="lore">' + LORE_FIELDS.filter((k) => c.lore[k]).map((k) => '<div><dt>' + T('lore.' + k) + '</dt><dd>' + esc(c.lore[k]) + '</dd></div>').join('') + '</dl>' +
      backstoryHTML(c) + relationsHTML(c) +
      '<footer>' + (editable ? '<span>' + T('card.record', rec) + '</span>' : '') +
      '<div class="actions"><button type="button" data-act="copy">' + icon('copy') + ' ' + T('card.copy') + '</button>' +
      (editable ? '<span class="reroll"><select data-act="format" aria-label="' + T('card.formatLabel') + '"><option value="">' + T('card.random') + '</option>' + formatOptions() + '</select><button type="button" data-act="reroll">' + T('card.reroll') + '</button></span><button type="button" data-act="edit">' + T('card.edit') + '</button><button type="button" data-act="remix">' + icon('forge') + ' ' + T('card.remix') + '</button>' : '') + '</div></footer>' +
      '</article>';
  }

  /* Çark dönerken katman katman dolan boş sicil dosyası */
  function draftHTML(d) {
    const blank = '<span class="blank"></span>';
    const value = (layerId) => (d[layerId] ? '<b>' + esc(nameOf(layerId, d[layerId])) + '</b>' : blank);
    const stats = d.stats || {};
    const r = d.rarity && G.get('rarity', d.rarity);
    return '<article class="card draft"' + (r ? ' style="--rarity:' + r.color + '"' : '') + '>' + fileStrip('??????', r ? stamp(nameOf('rarity', r.id)) : '') +
      '<header><span class="avatar">' + charSigil(d, 112) + '</span><div><h3>' + T('card.pending') + '</h3><p class="muted">' + T('card.empty') + '</p></div></header>' +
      '<dl class="form">' + ['race', 'arch', 'element'].map((id) => '<div><dt>' + T('layer.' + id) + '</dt><dd>' + value(id) + '</dd></div>').join('') + '</dl>' +
      '<div class="stat-list">' + G.STAT_IDS.map((id) => (stats[id] ? statRows(stats, [id]) : '<div class="stat"><span class="stat-name">' + icon(id) + ' ' + D.stats[id].name + '</span><span class="bar"></span><b class="stat-value muted">—</b><span></span></div>')).join('') + '</div>' +
      '<dl class="form">' + ['talent', 'lineage', 'relic', 'weakness', 'chaos'].map((id) => '<div><dt>' + icon(id) + ' ' + T('kind.' + id) + '</dt><dd>' + value(id) + '</dd></div>').join('') + '</dl></article>';
  }

  async function copyCode(c) {
    const code = await G.encodeChar(c);
    let copied = false;
    try {
      await navigator.clipboard.writeText(code);
      copied = true;
    } catch (err) {
      /* Eski tarayıcı ya da izin yok: geçici metin alanı. Modal açıksa odak yalnızca onun içinde çalışır. */
      const focused = document.activeElement;
      const area = document.createElement('textarea');
      area.value = code;
      area.className = 'copy-area';
      topLayer().appendChild(area);
      area.focus();
      area.select();
      copied = document.execCommand('copy');
      area.remove();
      if (focused) focused.focus();
    }
    toast(copied ? T('toast.copied', { ad: c.name }) : T('toast.copyDenied'));
  }

  /* Kart, editör ya da rapor gösteren kutu → içeriğini aktif dilde yeniden çizen işlev */
  const redraws = new Map();

  /* onSave verilirse kart düzenlenebilir olur. */
  function mountCard(box, c, onSave) {
    box.className = '';
    redraws.set(box, () => {
      const format = onSave ? box.querySelector('[data-act="format"]').value : '';
      mountCard(box, c, onSave);
      if (onSave) box.querySelector('[data-act="format"]').value = format;
    });
    box.innerHTML = cardHTML(c, !!onSave);
    box.querySelector('[data-act="copy"]').addEventListener('click', () => copyCode(c));
    box.querySelectorAll('[data-rel]').forEach((b) => b.addEventListener('click', () => {
      const target = findChar(b.dataset.rel);
      if (target) openCard(target, $('modalBody').contains(box)); else toast(T('rel.goneToast'));
    }));
    if (!onSave) return;
    box.querySelector('[data-act="edit"]').addEventListener('click', () => mountEditor(box, c, onSave));
    box.querySelector('[data-act="remix"]').addEventListener('click', () => remix(c));
    box.querySelector('[data-act="reroll"]').addEventListener('click', () => {
      const format = box.querySelector('[data-act="format"]').value;
      G.rerollLore(c, peersOf(c), format);
      onSave();
      mountCard(box, c, onSave);
      box.querySelector('[data-act="format"]').value = format;
      toast(T('toast.rerolled', { ad: c.name, format: G.formatOf(c.lore.format).name }));
    });
  }

  function mountEditor(box, c, onSave) {
    const field = (name, value, rows) => '<label>' + T(name === 'backstory' ? 'card.backstory' : 'lore.' + name) + '<textarea name="' + name + '" rows="' + rows + '" maxlength="' + (name === 'backstory' ? 6000 : 300) + '">' + esc(value) + '</textarea></label>';
    box.innerHTML = '<form class="editor"><h3>' + esc(c.name) + '</h3>' +
      '<label>' + T('edit.name') + '<input name="name" maxlength="40" required value="' + esc(c.name) + '"></label>' +
      '<label>' + T('edit.title') + '<input name="title" maxlength="80" value="' + esc(c.title) + '"></label>' +
      LORE_FIELDS.map((k) => field(k, c.lore[k], 2)).join('') +
      '<label>' + T('edit.format') + '<select name="format">' + (c.lore.format ? '' : '<option value="">' + T('edit.noFormat') + '</option>') + formatOptions(c.lore.format) + '</select></label>' +
      field('backstory', c.lore.backstory, 12) +
      '<div class="actions"><button type="submit" class="primary">' + T('edit.save') + '</button><button type="button" data-act="cancel">' + T('edit.cancel') + '</button></div></form>';
    const form = box.querySelector('form');
    /* Yazılmış ama kaydedilmemiş metin dil değişince kaybolmaz. */
    redraws.set(box, () => {
      const typed = new FormData(form);
      mountEditor(box, c, onSave);
      typed.forEach((value, name) => { box.querySelector('form').elements[name].value = value; });
    });
    form.addEventListener('submit', (ev) => {
      ev.preventDefault();
      const values = new FormData(form);
      c.name = values.get('name').trim() || c.name;
      c.title = values.get('title').trim();
      LORE_FIELDS.concat('backstory').forEach((k) => { c.lore[k] = values.get(k).trim(); });
      c.lore.format = values.get('format') || null;
      c.lore = Object.assign({}, c.lore); /* elle yazılan hikâye şablonundan ayrılır, Atölye onu yeniden yazmaz */
      onSave();
      mountCard(box, c, onSave);
      A.stamp();
      toast(T('toast.loreSaved'));
    });
    form.querySelector('[data-act="cancel"]').addEventListener('click', () => mountCard(box, c, onSave));
  }

  /* Evren Bağlantıları'ndan ilerledikçe geride bırakılan kartlar; modal kapanınca sıfırlanır. */
  const trail = [];
  let modalCard = null;

  function goBack() {
    modalCard = null;
    openCard(trail.pop(), true);
    if (!trail.length) $('modalClose').focus();
  }

  /* linked: açık karttaki bir bağlantıdan gelindi, geri dönülebilsin. */
  function openCard(c, linked) {
    if (linked && modalCard) trail.push(modalCard);
    modalCard = c;
    const owned = state.roster.includes(c) || chron.roster.includes(c);
    mountCard($('modalBody'), c, owned ? () => { save(); renderRoster(); renderBracket(); renderStory(); } : null);
    showModal('card.title');
  }

  function showModal(labelKey) {
    $('modal').dataset.i18nLabel = labelKey;
    $('modal').setAttribute('aria-label', T(labelKey));
    $('modalBack').hidden = !trail.length;
    if (!$('modal').open) $('modal').showModal();
    if (trail.length) $('modalBack').focus();
    $('modal').scrollTop = 0;
  }

  /* ================================================================ ÇARK */
  let draft = {};
  let rolls = [];
  let created = null; /* tamamlanmış, henüz kaydedilmemiş olabilecek karakter */
  let spinning = false;
  let pool = null; /* Kronik'te bu adayın açık havuzu (G.computeUnlocks), Serbest Çark'ta null */
  const parked = { free: null, chronicle: null }; /* öbür moda geçilince bekleyen masa */
  const openLayers = () => G.layersFor(draft).filter((layer) => !G.lockedUntil(layer.id, pool));
  let wheelNow = null; /* çarkta duran katman: { layerId, options } */
  let wheelText = null; /* çarkın başlığını ve sonucunu aktif dilde veren işlev: [başlık, renk, sonuç] */

  /* Kadranın mürekkepleri: is, bordo, kurşun, patina, koyu okra, çivit */
  const INKS = ['#1d1a16', '#3c1a1b', '#2b2c2d', '#1f3329', '#3d2d14', '#1f2637'];
  const BRASS = '#c89b46';
  /* Dilimin kendi rengi yalnızca dış kuşağa ve dipteki tona girer; nadirliği ve elementi bu gösterir. */
  const sliceColor = (o) => o.color || (o.rarity ? G.get('rarity', o.rarity).color : null);

  const WHEEL_FONT = '500 25px "IBM Plex Sans", system-ui, sans-serif';

  /* Etiketi verilen genişliğe sığana dek kısaltır. */
  function fitText(g, text, width) {
    if (g.measureText(text).width <= width) return text;
    while (text && g.measureText(text + '…').width > width) text = text.slice(0, -1);
    return text.trimEnd() + '…';
  }

  /* Pirinç kasalı kader kadranı: dışta derece çentikleri, içte mürekkep dilimler, ortada perçinli göbek */
  function drawWheel(layerId, options) {
    wheelNow = { layerId, options };
    const cv = $('wheel');
    const g = cv.getContext('2d');
    const R = cv.width / 2;
    const TAU = Math.PI * 2;
    const rim = R - 40;  /* dilimlerin dış yarıçapı */
    const hub = 58;
    const total = options.reduce((s, o) => s + o.weight, 0);
    const circle = (r, color, width) => {
      g.beginPath();
      g.arc(0, 0, r, 0, TAU);
      g.strokeStyle = color;
      g.lineWidth = width;
      g.stroke();
    };
    const spoke = (angle, from, to, color, width) => {
      g.beginPath();
      g.moveTo(Math.cos(angle) * from, Math.sin(angle) * from);
      g.lineTo(Math.cos(angle) * to, Math.sin(angle) * to);
      g.strokeStyle = color;
      g.lineWidth = width;
      g.stroke();
    };
    g.setTransform(1, 0, 0, 1, 0, 0);
    g.clearRect(0, 0, cv.width, cv.height);
    g.translate(R, R);

    /* Kasa ve usturlap çentikleri: her 3 derecede bir, 15 ve 45 derecede uzayan */
    g.beginPath();
    g.arc(0, 0, R - 2, 0, TAU);
    g.fillStyle = '#191510';
    g.fill();
    circle(R - 5, '#6b5226', 6);
    circle(R - 10, BRASS, 1.5);
    for (let i = 0; i < 120; i++) {
      const major = i % 15 === 0;
      const minor = i % 5 === 0;
      spoke(i / 120 * TAU, rim + (major ? 4 : minor ? 11 : 17), R - 13, major ? BRASS : minor ? '#a07c3a' : '#5e4a26', major ? 4 : 2);
    }

    let a = 0;
    const edges = [];
    options.forEach((o, i) => {
      const span = o.weight / total * TAU;
      const tone = sliceColor(o);
      /* Nadirlik ve element dilimi yalnızca kendi rengini taşır. Diğerlerinde son dilim ilkiyle yan yana gelir; aynı mürekkebe denk düşerse kaydırılır. */
      const ink = o.color || layerId === 'rarity' ? '#1a1714' : INKS[(i === options.length - 1 && i % INKS.length === 0 && i ? i + 3 : i) % INKS.length];
      const wedge = () => {
        g.beginPath();
        g.moveTo(0, 0);
        g.arc(0, 0, rim, a, a + span);
        g.closePath();
      };
      wedge();
      g.fillStyle = ink;
      g.fill();
      if (tone) {
        wedge();
        g.globalAlpha = 0.24;
        g.fillStyle = tone;
        g.fill();
        g.globalAlpha = 1;
        g.beginPath();
        g.arc(0, 0, rim - 7, a, a + span);
        g.strokeStyle = tone;
        g.lineWidth = 12;
        g.stroke();
      }
      if (span * rim > 30) {
        g.save();
        g.rotate(a + span / 2);
        g.textAlign = 'right';
        g.textBaseline = 'middle';
        g.font = WHEEL_FONT;
        g.fillStyle = '#e7dfd0';
        g.fillText(fitText(g, G.choiceName(layerId, o.id).replace(/ \(.*\)/, ''), rim - hub - 50), rim - 30, 1);
        g.restore();
      }
      edges.push(a);
      a += span;
    });
    /* Teller bütün dilimlerden sonra çizilir, komşu dilim üstlerini örtmez. */
    if (edges.length > 1) edges.forEach((angle) => spoke(angle, hub, rim, BRASS + '88', 2));
    circle(rim, BRASS, 3);

    /* Göbek: perçinli madalyon ve artı kılı */
    g.beginPath();
    g.arc(0, 0, hub, 0, TAU);
    g.fillStyle = '#15120d';
    g.fill();
    circle(hub, BRASS, 4);
    circle(hub - 9, '#6b5226', 1.5);
    circle(20, BRASS, 2);
    for (let i = 0; i < 4; i++) {
      const angle = i / 4 * TAU;
      spoke(angle, 6, hub - 9, BRASS, 1.5);
      g.beginPath();
      g.arc(Math.cos(angle + TAU / 8) * 35, Math.sin(angle + TAU / 8) * 35, 5, 0, TAU);
      g.fillStyle = '#a07c3a';
      g.fill();
    }
  }

  /* Dönen kadranın açısını her karede okur; ibrenin altındaki dilim değiştikçe tık sesi verir ve ibreyi titretir. */
  function followPointer(options, total) {
    const cv = $('wheel');
    let last = null;
    let frame = requestAnimationFrame(function look() {
      const m = new DOMMatrix(getComputedStyle(cv).transform);
      let left = (270 - Math.atan2(m.b, m.a) * 180 / Math.PI + 720) % 360 / 360 * total;
      const slice = options.findIndex((o) => (left -= o.weight) < 0);
      if (last !== null && slice !== last && cv.offsetParent) {
        A.tick();
        $('wheelPointer').animate([{ transform: 'rotate(-11deg)' }, { transform: 'rotate(0)' }], { duration: 110, easing: 'ease-out' });
      }
      last = slice;
      frame = requestAnimationFrame(look);
    });
    return () => cancelAnimationFrame(frame);
  }

  async function animateWheel(roll, duration) {
    const cv = $('wheel');
    const total = roll.options.reduce((s, o) => s + o.weight, 0);
    let start = 0;
    for (const o of roll.options) { if (o === roll.choice) break; start += o.weight; }
    const landing = (start + roll.choice.weight * rand(0.15, 0.85)) / total * 360;
    drawWheel(roll.layerId, roll.options);
    if (reducedMotion) duration = 0;
    cv.style.transition = 'none';
    cv.style.transform = 'rotate(0deg)';
    cv.getBoundingClientRect(); /* geçişin sıfırdan başlaması için */
    cv.style.transition = 'transform ' + duration + 'ms cubic-bezier(.12,.72,.14,1)';
    const degrees = 360 * Math.max(2, Math.round(duration / 450)) + (270 - landing);
    cv.style.transform = 'rotate(' + degrees + 'deg)';
    const stopTicks = duration ? followPointer(roll.options, total) : () => {};
    await sleep(duration + 60);
    stopTicks();
  }

  function renderLayers() {
    const open = openLayers().map((layer) => layer.id);
    $('layerList').innerHTML = G.layersFor(draft).map((layer, row) => {
      const i = open.indexOf(layer.id);
      const r = rolls[i];
      const no = '<i>' + String(row + 1).padStart(2, '0') + '.</i>';
      const label = '<span' + (layer.color ? ' class="family" style="color:' + layer.color + '"' : '') + '>' + esc(layer.name) + '</span>';
      if (i < 0) return '<li class="locked">' + no + label + '<b>' + T('lock.until', { kod: stageCode(G.lockedUntil(layer.id, pool)) }) + '</b></li>';
      if (!r) return '<li class="' + (i === rolls.length ? 'next' : '') + '">' + no + label + '<b>—</b></li>';
      const color = r.choice.rarity ? ' class="rarity" style="--rarity:' + G.get('rarity', r.choice.rarity).color + '"' : '';
      const bend = r.influence > 1.15 ? '<em class="up">▲ x' + dec(r.influence, 1) + '</em>' : r.influence < 0.87 ? '<em class="down">▼ x' + dec(r.influence, 2) + '</em>' : '';
      return '<li class="done">' + no + label + '<b' + color + '>' + esc(G.choiceName(r.layerId, r.choice.id)) + '</b><small>' + pct(dec(r.chance * 100, 1)) + '</small>' + bend + '</li>';
    }).join('');
  }

  function resetDraft() {
    draft = {};
    rolls = [];
    created = null;
    pool = inChronicle() ? G.computeUnlocks(chron.cleared) : null;
    renderSaveButton();
    renderMode();
    renderDraft();
    redraws.set($('draftCard'), renderDraft);
    prepareWheel();
  }

  function renderDraft() { $('draftCard').innerHTML = draftHTML(draft); }

  function renderSaveButton() {
    const saved = !inChronicle() && state.roster.includes(created);
    $('btnSave').hidden = !created;
    $('btnSave').disabled = saved;
    $('btnSave').textContent = T(inChronicle() ? 'chron.toStory' : saved ? 'card.saved' : 'card.save');
  }

  function renderWheelText() {
    const [title, color, result] = wheelText();
    $('wheelTitle').textContent = title;
    $('wheelTitle').style.color = color || '';
    $('wheelResult').textContent = result;
  }
  function setWheelText(fn) {
    wheelText = fn;
    renderWheelText();
  }

  /* index sırasındaki katmanın başlığı; result: sonuç satırını aktif dilde veren işlev */
  function setWheelLayer(index, result) {
    const d = draft;
    const open = pool;
    setWheelText(() => {
      const layer = G.layersFor(d).filter((l) => !G.lockedUntil(l.id, open))[index];
      return [layer.name, layer.color, result(layer.name)];
    });
  }

  function prepareWheel() {
    const layer = openLayers()[rolls.length];
    renderLayers();
    if (!layer) return;
    setWheelLayer(rolls.length, () => T('wheel.idle'));
    drawWheel(layer.id, G.optionsFor(layer.id, draft, pool));
  }

  function finishDraft() {
    created = G.finalize(draft, inChronicle() ? chron.roster : state.roster, pool);
    if (inChronicle()) {
      M.enlist(chron, created); /* bedeli ödenen aday hemen kayda geçer */
      save();
      renderStory();
      toast(T('toast.enlisted', { ad: created.name }));
    }
    presentCreated();
    if (created.synergies.length) A.rare('legendary');
    if (created.synergies.length) toast(T('toast.synergy', { ad: created.synergies.map((id) => nameOf('synergy', id)).join(' + ') }), true);
  }

  function presentCreated() {
    const c = created;
    const announce = () => setWheelText(() => [T('wheel.sealed'), '', c.name + ', ' + c.title]);
    mountCard($('draftCard'), c, () => {
      announce();
      if (findChar(c.id) === c) { save(); renderRoster(); renderBracket(); renderStory(); }
    });
    announce();
    renderSaveButton();
    renderMode();
  }

  /* Yeni bir adaya başlar. Kronik'te bedel burada, aday başına bir kez alınır; Mühür yetmezse false döner. */
  function beginDraft() {
    if (created) resetDraft();
    if (!inChronicle() || rolls.length) return true;
    if (!M.payForSpin(chron)) { toast(T('toast.noSeals', { n: M.spinCost(chron), have: chron.seals })); return false; }
    save();
    resetDraft(); /* havuz, bedelin ödendiği andaki kilitlere göre sabitlenir */
    renderStory();
    return true;
  }

  function setSpinning(on) {
    spinning = on;
    renderMode();
  }

  /* Mod anahtarı, kasa bilgisi ve çark düğmeleri. Bedel yalnızca yeni bir aday başlayacaksa yazar. */
  function renderMode() {
    const cost = inChronicle() && (!rolls.length || created) ? M.spinCost(chron) : null;
    const price = (n) => (n ? T('chron.cost', { n }) : T('chron.free'));
    document.querySelectorAll('[data-mode]').forEach((b) => {
      b.setAttribute('aria-pressed', b.dataset.mode === state.settings.mode);
      b.disabled = spinning;
    });
    $('benchTabs').hidden = inChronicle();
    setHTML('modeInfo', inChronicle() ? T('mode.chronInfo', { n: fmt(chron.seals), live: chron.roster.length, cost: price(M.spinCost(chron)) }) : T('mode.freeInfo'));
    [['btnSpin', 'btn.spin'], ['btnAutoSpin', 'btn.spinAll'], ['btnQuick', 'btn.quick']].forEach(([id, key]) => {
      setHTML(id, T(key) + (cost === null ? '' : ' <span class="cost">' + price(cost) + '</span>'));
      $(id).disabled = spinning || cost > chron.seals;
    });
  }

  /* Her modun masası ayrı durur: yarım taslak ve çıkan aday, geri dönünce yerindedir. */
  function setMode(mode) {
    if (mode === state.settings.mode) return true;
    if (spinning) { toast(T('toast.wheelBusy')); return false; }
    parked[state.settings.mode] = { draft, rolls, created, pool };
    state.settings.mode = mode;
    save();
    if (inChronicle()) openBench('wheel');
    const back = parked[mode];
    if (!back || !back.rolls.length) { resetDraft(); return true; }
    ({ draft, rolls, created, pool } = back);
    if (created) {
      const last = rolls[rolls.length - 1];
      renderLayers();
      drawWheel(last.layerId, last.options);
      presentCreated();
    } else {
      renderSaveButton();
      renderDraft();
      redraws.set($('draftCard'), renderDraft);
      prepareWheel();
      renderMode();
    }
    return true;
  }

  async function spin(all) {
    if (spinning || !beginDraft()) return;
    setSpinning(true);
    let left;
    do {
      const layers = openLayers();
      const index = rolls.length;
      const layer = layers[index];
      const roll = G.rollLayer(layer.id, draft, pool);
      setWheelLayer(index, () => '…');
      await animateWheel(roll, all ? 1100 : 2600);
      G.applyLayer(draft, roll, pool);
      rolls.push(roll);
      setWheelLayer(index, (name) => name + ': ' + G.choiceName(layer.id, roll.choice.id));
      renderLayers();
      renderDraft();
      A.stamp();
      A.rare(roll.choice.rarity);
      left = layers.length - rolls.length;
      if (all) await sleep(450);
    } while (all && left);
    if (!left) finishDraft();
    setSpinning(false);
  }

  function quickGenerate() {
    if (spinning || !beginDraft()) return;
    if (!inChronicle()) resetDraft(); /* Kronik'te bedeli ödenmiş yarım taslak atılmaz, kaldığı yerden tamamlanır */
    openLayers().slice(rolls.length).forEach((layer) => {
      const roll = G.rollLayer(layer.id, draft, pool);
      G.applyLayer(draft, roll, pool);
      rolls.push(roll);
    });
    renderLayers();
    finishDraft();
    A.stamp();
    if (!created.synergies.length) A.rare(created.rarity);
  }

  function saveCreated() {
    if (created && inChronicle()) {
      if (chron.roster.includes(created)) chron.activeId = created.id;
      save();
      renderStory();
      openTab('story');
      window.scrollTo(0, 0);
      return;
    }
    if (!created || state.roster.includes(created)) return;
    state.roster.push(created);
    save();
    renderRoster();
    renderSaveButton();
    A.stamp();
    toast(T('toast.joined', { ad: created.name }));
  }

  /* ================================================================ ATÖLYE
   * forge.c canlı taslaktır; her değişiklik önce ona yazılır, G.settleForge kuralları uygular, sonra masa ve kart ondan çizilir. */
  let forge = null; /* { c, picks: elle takılan sinerjiler, inherited: kopyalanan statlar, format: seçili belge formatı, changed: hikâye değişiklikleri bilmiyor, touched: kaydedilmemiş emek var, saved } */
  const SLIDER = 1000; /* kaydırıcının adım sayısı */

  /* Tanrı Modu'nda kaydırıcı logaritmiktir; yoksa bütün olağan değerler ilk pikselde kalırdı. */
  const sliderToValue = (c, id, p) => (c.godMode ? Math.pow(G.forgeCap(c, id), p / SLIDER) : 1 + (G.forgeCap(c, id) - 1) * p / SLIDER);
  const valueToSlider = (c, id, v) => Math.round(SLIDER * (c.godMode ? Math.log(v) / Math.log(G.forgeCap(c, id)) : (v - 1) / (G.forgeCap(c, id) - 1)));

  function startForge(source) {
    const c = G.toForge(source);
    const natural = G.awakenedSynergies(c);
    forge = { c, picks: c.godMode ? c.synergies.filter((id) => !natural.includes(id)) : [], inherited: Object.assign({}, c.stats), format: '', changed: false, touched: false, saved: false };
    G.settleForge(c, forge.picks, forge.inherited);
    renderForge();
  }

  function remix(c) {
    if (inChronicle() && spinning) { toast(T('toast.wheelBusy')); return; }
    if (forge.touched && !forge.saved && !confirm(T('ask.forge'))) return;
    setMode('free'); /* Atölye, Serbest Çark'ın masasıdır */
    if ($('modal').open) $('modal').close();
    startForge(c);
    openTab('create');
    openBench('forge');
    window.scrollTo(0, 0);
    toast(T('toast.remixed', { ad: c.name }));
  }

  function openBench(id) {
    document.querySelectorAll('[data-bench]').forEach((b) => {
      b.setAttribute('aria-pressed', b.dataset.bench === id);
      $('bench-' + b.dataset.bench).hidden = b.dataset.bench !== id;
    });
  }

  /* Alanlar: ad → [etiket, havuz, boş bırakılabilir mi]. "talent.1" ek yeteneğin, "synergy.1" serbest sinerjinin sırasıdır. */
  function forgeFields(c) {
    const extras = Array.from({ length: D.workshop.god.extraTalents }, (_, i) => ['talent.' + i, T('forge.extra', { n: i + 1 }), 'talent', D.talents, true]);
    const synergies = Array.from({ length: D.workshop.god.synergies }, (_, i) => ['synergy.' + i, T('forge.synergy', { n: i + 1 }), 'synergy', D.synergies, true]);
    return {
      identity: [['rarity', D.rarities], ['race', D.races], ['arch', D.archetypes], ['element', D.elements]].map(([id, pool]) => [id, T('layer.' + id), id, pool]),
      kit: [['talent', T('layer.talent'), 'talent', D.talents]]
        .concat(G.get('chaos', c.chaos).special === 'secondTalent' ? [['talent2', T('forge.talent2'), 'talent', D.talents]] : [])
        .concat(c.godMode ? extras : [])
        .concat([
          ['lineageFamily', T('forge.family'), 'family', D.lineages],
          ['lineage', T('kind.lineage'), 'lineage', G.get('family', c.lineageFamily).powers],
          ['relic', T('layer.relic'), 'relic', D.relics],
          ['weakness', T('layer.weakness'), 'weakness', D.weaknesses, c.godMode],
          ['chaos', T('layer.chaos'), 'chaos', D.chaos]
        ])
        .concat(c.godMode ? synergies : [])
    };
  }

  function forgeValue(name) {
    const { c, picks } = forge;
    const [kind, i] = name.split('.');
    if (i === undefined) return c[name] || '';
    return (kind === 'talent' ? c.extraTalents || [] : picks)[i] || '';
  }

  /* Başka bir kutuda duran yetenek ya da sinerji ikinci kez seçilemez. */
  function forgeOptions([name, , kind, pool, optional]) {
    const { c, picks } = forge;
    const own = forgeValue(name);
    const used = kind === 'talent' ? [c.talent, c.talent2].concat(c.extraTalents || []) : kind === 'synergy' ? picks : [];
    return (optional ? '<option value="">' + T(name === 'weakness' ? 'weak.none' : 'forge.empty') + '</option>' : '') + pool.map((x) =>
      '<option value="' + x.id + '"' + (x.id !== own && used.includes(x.id) ? ' disabled' : '') + '>' + esc(nameOf(kind, x.id)) + (x.rarity ? ' · ' + nameOf('rarity', x.rarity) : '') + '</option>').join('');
  }

  /* İskelet yalnızca dil, mod ya da kutu sayısı değişince yeniden kurulur; yazarken odak ve imleç yerinde kalır. */
  function renderForge() {
    const { c } = forge;
    const fields = forgeFields(c);
    const select = ([name, label]) => '<label>' + label + '<select name="' + name + '"></select></label>';
    const focused = $('forgeForm').contains(document.activeElement) && document.activeElement.name;
    const group = (title, body) => '<fieldset><legend>' + title + '</legend>' + body + '</fieldset>';
    setHTML('forgeForm', '<h2>' + T('forge.title') + '</h2>' +
      '<label class="god-switch"><input type="checkbox" role="switch" name="godMode"><span><b>' + icon('warn') + ' ' + T('forge.god') + '</b><small>' + T('forge.godHint') + '</small></span></label>' +
      group(T('forge.identity'), '<div class="forge-name"><label>' + T('edit.name') + '<input name="name" maxlength="40"></label><button type="button" data-act="name" aria-label="' + T('forge.randomName') + '" title="' + T('forge.randomName') + '">' + icon('dice') + '</button></div>' +
        '<div class="forge-grid">' + fields.identity.map(select).join('') + '</div>') +
      group(T('forge.stats'), G.STAT_IDS.map((id) => '<div class="forge-stat"><span class="stat-name">' + icon(id) + ' ' + D.stats[id].name + '</span>' +
        '<input type="range" name="slide.' + id + '" min="0" max="' + SLIDER + '" aria-label="' + T('forge.slider', { stat: D.stats[id].name }) + '">' +
        '<input type="number" name="stat.' + id + '" min="1" max="' + G.forgeCap(c, id) + '" step="any" inputmode="decimal" aria-label="' + D.stats[id].name + '"><p id="forge-' + id + '"></p></div>').join('') +
        '<p class="hint">' + T('forge.statsHint') + '</p>') +
      group(T('forge.kit'), '<div class="forge-grid">' + fields.kit.map(select).join('') + '</div>') +
      group(T('forge.lab'), '<div id="forgeLab" class="lab"></div>') +
      group(T('forge.lore'), '<label>' + T('edit.format') + '<select name="format"><option value="">' + T('card.random') + '</option>' + formatOptions() + '</select></label><p class="hint" id="forgeStale">' + T('forge.stale') + '</p>' +
        '<div class="actions"><button type="button" data-act="lore">' + T('forge.reroll') + '</button><button type="button" class="primary" data-act="save"></button></div>'));

    const el = $('forgeForm').elements;
    fields.identity.concat(fields.kit).forEach((field) => {
      setBox(el[field[0]], forgeOptions(field));
      el[field[0]].value = forgeValue(field[0]);
    });
    el.format.value = forge.format;
    el.godMode.checked = !!c.godMode;
    if (document.activeElement !== el.name) el.name.value = c.name;
    const { breakdown } = G.calcSP(c.stats);
    G.STAT_IDS.forEach((id) => {
      const tier = G.tierOf(id, c.stats[id]).label;
      const slide = el['slide.' + id];
      if (document.activeElement !== slide) slide.value = valueToSlider(c, id, c.stats[id]);
      slide.setAttribute('aria-valuetext', fmt(c.stats[id]) + ', ' + tier);
      if (document.activeElement !== el['stat.' + id]) el['stat.' + id].value = c.stats[id];
      setHTML('forge-' + id, '<span>' + tier + '</span><b>+' + fmt(breakdown[id]) + ' SP</b>');
    });
    if (focused && el[focused]) el[focused].focus(); /* iskelet yeniden kurulduysa odak kaybolmuştur */
    renderLab();
    $('forgeStale').hidden = !forge.changed;
    const button = $('forgeForm').querySelector('[data-act="save"]');
    button.disabled = forge.saved;
    button.textContent = T(forge.saved ? 'card.saved' : 'card.save');
    mountCard($('forgeCard'), c, null);
  }

  function renderLab() {
    const { c } = forge;
    const report = G.synergyReport(c);
    const need = D.synergyRules.minSources;
    const chip = (id) => '<span class="tag src-synergy"' + tipFocus('synergy:' + id) + '>' + icon('synergy') + ' ' + esc(nameOf('synergy', id)) + '</span>';
    const max = c.godMode ? D.workshop.god.synergies : D.synergyRules.max;
    const row = (title, body) => '<h4>' + title + '</h4><div class="lab-row">' + body + '</div>';
    setHTML('forgeLab', row(T('forge.active', { n: c.synergies.length, max }), c.synergies.map(chip).join('') || '<p class="muted">' + T('forge.noActive', { n: need }) + '</p>') +
      (report.waiting.length ? row(T('forge.waiting'), report.waiting.map(chip).join('')) : '') +
      row(T('forge.near'), report.near.map((x) => '<span class="tag near"' + tipFocus('synergy:' + x.id) + '>' + esc(nameOf('synergy', x.id)) + ' <b>+1 ' + esc(tagName(x.tag)) + '</b></span>').join('') || '<p class="muted">' + T('forge.noNear') + '</p>') +
      row(T('forge.tags'), report.tags.map((t) => '<span class="tag lab-tag' + (t.n >= need ? ' full' : '') + '">' + esc(tagName(t.id)) + ' (' + t.n + '/' + need + ')</span>').join('')));
  }

  /* Taslak değişti: kurallar işler, kaydedilmiş hâlinden ayrılır. */
  function forgeChanged() {
    const { c } = forge;
    if (forge.saved) { c.id = G.newId(); forge.saved = false; }
    forge.touched = true;
    forge.changed = !G.settleForge(c, forge.picks, forge.inherited);
    renderForge();
  }

  function onForgeInput(ev) {
    const { c } = forge;
    const [kind, id] = ev.target.name.split('.');
    if (kind === 'name') c.name = ev.target.value.trim() || c.name;
    else if (kind === 'slide') c.stats[id] = sliderToValue(c, id, Number(ev.target.value));
    /* Kutu boşken ya da sayı yarımken eski değer kalır. */
    else if (kind === 'stat') { if (!(ev.target.valueAsNumber > 0)) return; c.stats[id] = ev.target.valueAsNumber; } else return;
    /* Elle verilen değer, kopyadan gelen sınır aşımının yerine geçer. */
    if (kind !== 'name') {
      delete forge.inherited[id];
      c.chaosNote = ''; /* kaosun çarkta yaptığı değişikliğin notu artık bu statları anlatmıyor */
    }
    forgeChanged();
  }

  function onForgeChange(ev) {
    const { c, picks } = forge;
    const { name, value } = ev.target;
    const [kind, i] = name.split('.');
    if (name === 'format') { forge.format = value; return; }
    /* Kutudan çıkarken yazılan sayı, sınırlanmış hâline döner. */
    if (kind === 'stat') ev.target.value = c.stats[i];
    if (kind === 'name') ev.target.value = c.name;
    if (kind === 'stat' || kind === 'name' || kind === 'slide') return;
    if (name === 'godMode') {
      if (ev.target.checked) c.godMode = true; else { delete c.godMode; forge.picks = []; forge.inherited = {}; }
    } else if (kind === 'synergy') {
      picks[i] = value;
      forge.picks = picks.filter(Boolean);
    } else if (i !== undefined) {
      const extras = (c.extraTalents || []).slice();
      extras[i] = value;
      c.extraTalents = extras.filter(Boolean);
    } else c[name] = value || null;
    if (name === 'chaos') c.chaosNote = '';
    forgeChanged();
  }

  function onForgeClick(ev) {
    const button = ev.target.closest('[data-act]');
    if (!button) return;
    const { c } = forge;
    if (button.dataset.act === 'name') {
      c.name = G.makeName();
      forgeChanged();
    } else if (button.dataset.act === 'lore') {
      G.rerollLore(c, state.roster, $('forgeForm').elements.format.value);
      forgeChanged();
      A.stamp();
    } else if (button.dataset.act === 'save' && !forge.saved) {
      /* Kadroya kopyası girer; masadaki taslak üzerinde çalışılmaya devam edilebilir. */
      state.roster.push(Object.assign(JSON.parse(JSON.stringify(c)), { createdAt: Date.now() }));
      forge.saved = true;
      save();
      renderRoster();
      renderForge();
      A.stamp();
      toast(T('toast.joined', { ad: c.name }));
    }
  }

  /* ================================================================ ARENA */
  const EVENT_MS = { clash: 2200, lore: 900, round: 220, hit: 520, dodge: 480, death: 700, end: 400 };

  /* Savaşçının yetenek, soy gücü, yadigâr, sinerji, zayıflık ve kaos etiketleri; açıklamaları açıklama kutusunda görünür. */
  function traitTags(c) {
    const chip = (kind, mark, id) => '<span class="tag src-' + kind + '"' + tipFocus(kind + ':' + id) + '>' + icon(mark) + ' ' + esc(nameOf(kind, id)) + '</span>';
    return [c.talent, c.talent2].filter(Boolean).map((id) => chip('talent', 'talent', id))
      .concat((c.extraTalents || []).map((id) => chip('talent', c.race ? 'talent' : 'boss', id)))
      .concat(c.lineage ? chip('lineage', c.lineageFamily, c.lineage) : [])
      .concat(c.relic ? chip('relic', c.relic, c.relic) : [])
      .concat((c.synergies || []).map((id) => chip('synergy', 'synergy', id)))
      .concat(c.weakness ? chip('weakness', 'weakness', c.weakness) : [])
      .concat(c.chaos && c.chaos !== 'dud' ? chip('chaos', 'chaos', c.chaos) : []).join('');
  }

  function createArena(root) {
    root.classList.add('arena');
    root.innerHTML = '<div class="fighters"><div class="fighter"></div><div class="fighter"></div></div><h3 class="log-title" data-i18n="arena.log"></h3><div class="log" role="log" aria-live="off" tabindex="0" data-i18n-label="arena.log"></div>';
    translateStatic(root);
    const panels = root.querySelectorAll('.fighter');
    const logBox = root.querySelector('.log');
    let skip = false;
    let fighters = [];
    let lines = []; /* logda duran olaylar */
    let painted = null; /* panellerde görünen son durum */

    panels.forEach((panel, i) => panel.addEventListener('click', (ev) => {
      if (ev.target.closest('[data-act="card"]')) openCard(fighters[i]);
    }));

    function clearLog() {
      lines = [];
      logBox.innerHTML = '<p class="log-empty">' + T('arena.empty') + '</p>';
    }

    function show(a, b, hp) {
      fighters = [a, b];
      drawPanels({ hp: hp || [a.stats.hp, b.stats.hp], shield: [0, 0], st: [[], []], element: [a.element, b.element] });
      clearLog();
    }

    function drawPanels(status) {
      painted = status;
      panels.forEach((panel, i) => {
        const c = fighters[i];
        const rarity = c.rarity ? nameOf('rarity', c.rarity) : nameOf('talent', D.endlessTalent.id);
        panel.className = 'fighter'; /* önceki savaşın efektlerini siler */
        panel.style.setProperty('--rarity', c.rarity ? rarityOf(c).color : '#5d9c7e');
        panel.innerHTML = '<div class="f-head">' + avatar(c) + '<div><small class="rarity">' + rarity + '</small><b class="side' + i + '">' + esc(c.name) + '</b><small>' +
          (c.race ? kindLine(c) : T('arena.adapting')) + '</small></div></div>' +
          '<div class="f-sp">' + spBadge(c.stats) + originStamp(c, 'mini-stamp') + '</div>' +
          '<div class="f-chips">' + bossBadge(c) + '<span class="f-el">' + elementChip(c.element) + '</span>' + traitTags(c) + '</div>' +
          '<div class="hp"><i class="hp-fill"></i><i class="hp-shield"></i><span></span></div><div class="f-status"></div>' +
          '<ul class="f-tiers">' + tierItems(c.stats, tipFocus) + '</ul>' +
          (c.race ? '<button type="button" class="ghost small" data-act="card">' + T('arena.card') + '</button>' : '');
        paint(i, painted);
      });
    }

    /* Süren savaşı bozmadan panelleri ve logdaki satırları aktif dilde yeniden yazar. */
    function redraw() {
      if (fighters.length) drawPanels(painted);
      if (!lines.length) { clearLog(); return; }
      const atEnd = logBox.scrollHeight - logBox.scrollTop - logBox.clientHeight < 4;
      lines.forEach((ev, i) => { logBox.children[i].innerHTML = ev.html; });
      if (atEnd) logBox.scrollTop = logBox.scrollHeight;
    }

    function paint(i, ev) {
      const panel = panels[i];
      const max = fighters[i].stats.hp;
      const share = ev.hp[i] / max * 100;
      panel.querySelector('.hp-fill').style.transform = 'scaleX(' + share / 100 + ')';
      panel.querySelector('.hp').classList.toggle('low', share < 30);
      panel.querySelector('.hp-shield').style.transform = 'scaleX(' + Math.min(1, ev.shield[i] / max) + ')';
      panel.querySelector('.hp span').textContent = fmt(ev.hp[i]) + ' / ' + fmt(max) + (ev.shield[i] > 0 ? ' (+' + fmt(ev.shield[i]) + ')' : '');
      setBox(panel.querySelector('.f-status'), ev.st[i].map((s) => '<span class="tag st-' + s.id + '"' + tipFocus('status:' + s.id + ':' + s.v + ':' + s.turns) + '>' + icon(s.id) + ' ' + itemText('status', D.statuses[s.id], 'name') + (s.v ? ' x' + Math.round(s.v) : '') + '</span>').join(''));
      setBox(panel.querySelector('.f-el'), elementChip(ev.element[i]));
    }

    function line(ev) {
      lines.push(ev);
      const p = document.createElement('p');
      p.className = 'ev ev-' + ev.type + (ev.fx === 'crit' ? ' ev-crit' : '');
      p.innerHTML = ev.html;
      return p;
    }

    function flash(ev) {
      if (ev.target === null || !ev.fx || reducedMotion) return;
      const panel = panels[ev.target];
      panel.classList.remove('fx-hit', 'fx-crit', 'fx-dodge', 'fx-heal', 'fx-status', 'fx-revive', 'fx-death', 'fx-win');
      panel.getBoundingClientRect(); /* aynı animasyonu yeniden başlatır */
      panel.classList.add('fx-' + ev.fx);
    }

    /* Hızı her olayda yeniden okur; savaş ortasında hız değiştirilebilir. */
    async function play(a, b, result, hp) {
      skip = false;
      show(a, b, hp);
      logBox.innerHTML = '';
      const events = result.events;
      for (let i = 0; i < events.length; i++) {
        if (skip || state.settings.speed === 0) {
          const rest = document.createDocumentFragment();
          events.slice(i).forEach((ev) => rest.appendChild(line(ev)));
          logBox.appendChild(rest);
          const last = events[events.length - 1];
          painted = last;
          paint(0, last);
          paint(1, last);
          flash(last);
          logBox.scrollTop = logBox.scrollHeight;
          return;
        }
        logBox.appendChild(line(events[i]));
        logBox.scrollTop = logBox.scrollHeight;
        painted = events[i];
        paint(0, events[i]);
        paint(1, events[i]);
        flash(events[i]);
        /* Anında modda buraya gelinmez. Başka sekmede süren savaş duyulmaz. */
        if (events[i].type === 'hit' && root.offsetParent) A.hit(events[i].fx === 'crit');
        await sleep((EVENT_MS[events[i].type] || 380) / state.settings.speed);
      }
    }
    /* Av kampı savaşı kendi süresiyle oynatır: tek bir anı gösterir. */
    function frame(ev) {
      painted = ev;
      paint(0, ev);
      paint(1, ev);
      flash(ev);
    }
    clearLog();
    return { show, play, frame, redraw, skip() { skip = true; } };
  }

  /* Savaşlar arası bekleme. "Zaman İvmesi" evrimi kısaltır, 120 ms'nin altına inmez. */
  const pause = () => sleep(Math.max(120, (state.settings.speed === 0 ? 300 : 1300 / state.settings.speed) * M.waitFactor(state.adventure)));

  /* ================================================================ KADRO */
  const selected = new Set();
  let arenaRoster;
  let rosterBusy = false;
  let tournament = null;
  let tourSize = 8;
  let classFilter = '';  /* boş: bütün sıkletler */
  let originFilter = ''; /* boş, 'wheel' ya da 'forged' */

  const SORTS = {
    new: (a, b) => b.createdAt - a.createdAt,
    rarity: (a, b) => G.rarityIndex(b.rarity) - G.rarityIndex(a.rarity),
    spHigh: (a, b) => G.calcSP(b.stats).sp - G.calcSP(a.stats).sp,
    spLow: (a, b) => G.calcSP(a.stats).sp - G.calcSP(b.stats).sp,
    goat: (a, b) => b.record.goat - a.record.goat || b.record.w - a.record.w,
    wins: (a, b) => b.record.w - a.record.w || a.record.l - b.record.l,
    endless: (a, b) => b.record.endless - a.record.endless
  };

  function fillSelect(select, fallbackIndex) {
    const keep = select.value;
    select.innerHTML = state.roster.length
      ? state.roster.map((c) => '<option value="' + esc(c.id) + '">' + esc(c.name) + ' (' + nameOf('rarity', c.rarity) + ' ' + esc(nameOf('race', c.race)) + ')</option>').join('')
      : '<option value="">' + T('roster.none') + '</option>';
    if (state.roster.some((c) => c.id === keep)) select.value = keep;
    else if (state.roster[fallbackIndex]) select.value = state.roster[fallbackIndex].id;
  }

  function renderFilters() {
    setHTML('classFilter', '<button type="button" data-class="">' + T('filter.all') + '</button>' +
      D.spClasses.map((k) => '<button type="button" data-class="' + k.id + '" aria-label="' + esc(nameOf('spClass', k.id)) + '">' + k.name.charAt(0) + '</button>').join(''));
    document.querySelectorAll('[data-class]').forEach((b) => b.setAttribute('aria-pressed', b.dataset.class ? b.dataset.class === classFilter : !classFilter && !originFilter));
    document.querySelectorAll('[data-origin]').forEach((b) => b.setAttribute('aria-pressed', b.dataset.origin === originFilter));
  }

  /* Açık filtreye yeniden basmak onu kaldırır; "Tümü" ikisini birden kaldırır. */
  function onFilterClick(ev) {
    const b = ev.target.closest('button');
    if (!b) return;
    if (b.dataset.origin) originFilter = originFilter === b.dataset.origin ? '' : b.dataset.origin;
    else {
      classFilter = classFilter === b.dataset.class ? '' : b.dataset.class;
      if (!b.dataset.class) originFilter = '';
    }
    renderRoster();
  }

  function renderRoster() {
    renderFilters();
    const list = state.roster.filter((c) => M.fitsClass(c, classFilter) && (!originFilter || (originFilter === 'forged') === !!c.forged)).sort(SORTS[$('rosterSort').value]);
    $('rosterCount').textContent = state.roster.length;
    $('selectedCount').textContent = selected.size;
    $('rosterGrid').innerHTML = list.map((c) => {
      const r = c.record;
      return '<article class="mini" style="--rarity:' + rarityOf(c).color + '" data-id="' + esc(c.id) + '">' +
        '<div class="f-head">' + avatar(c) + '<div><small class="rarity">' + nameOf('rarity', c.rarity) + (r.goat ? ' · ' + icon('trophy') + ' ' + r.goat : '') + '</small><b>' + esc(c.name) + '</b><small>' + kindLine(c) + '</small></div></div>' +
        '<p class="title">“' + esc(c.title) + '”</p>' +
        '<div class="f-sp">' + spBadge(c.stats) + originStamp(c, 'mini-stamp') + '</div>' +
        '<ul class="f-tiers">' + tierItems(c.stats, tipAttr) + '</ul>' +
        '<p class="record"><span>' + T('roster.wins') + ' <b>' + r.w + '</b></span><span>' + T('roster.losses') + ' <b>' + r.l + '</b></span><span>Endless <b>' + r.endless + '</b></span></p>' +
        '<div class="mini-actions"><label class="check"><input type="checkbox" data-act="select"' + (selected.has(c.id) ? ' checked' : '') + '> ' + T('roster.select') + '</label>' +
        '<button type="button" class="small" data-act="copy">' + T('card.copy') + '</button><button type="button" class="small" data-act="open">' + T('roster.open') + '</button><button type="button" class="small" data-act="remix">' + T('card.remix') + '</button><button type="button" class="small danger" data-act="delete">' + T('roster.delete') + '</button></div></article>';
    }).join('') || '<p class="empty">' + T(state.roster.length ? 'filter.empty' : 'roster.empty') + '</p>';
    fillSelect($('duelA'), 0);
    fillSelect($('duelB'), 1);
    if ($('duelA').value === $('duelB').value) {
      const other = state.roster.find((c) => c.id !== $('duelA').value);
      if (other) $('duelB').value = other.id;
    }
    fillSelect($('endlessPick'), 0);
    syncButtons();
  }

  function onRosterClick(ev) {
    const act = ev.target.dataset.act;
    const box = ev.target.closest('[data-id]');
    if (!act || !box) return;
    const c = state.roster.find((x) => x.id === box.dataset.id);
    if (act === 'select') {
      if (ev.target.checked) selected.add(c.id); else selected.delete(c.id);
      $('selectedCount').textContent = selected.size;
    } else if (act === 'open') {
      openCard(c);
    } else if (act === 'copy') {
      copyCode(c);
    } else if (act === 'remix') {
      remix(c);
    } else if (act === 'delete' && confirm(T('ask.delete', { ad: c.name }))) {
      state.roster.splice(state.roster.indexOf(c), 1);
      selected.delete(c.id);
      save();
      renderRoster();
    }
  }

  async function addByCode(ev) {
    ev.preventDefault();
    const code = $('codeInput').value;
    const c = await G.decodeChar(code);
    if ($('codeInput').value !== code) return; /* çift gönderim: ilki ekleyip kutuyu boşalttı */
    if (!c) {
      toast(/^\s*PI2:/.test(code) && !window.DecompressionStream ? T('toast.oldBrowser') : T('toast.badCode'));
      return;
    }
    if (state.roster.some((x) => x.id === c.id)) c.id = G.newId();
    c.createdAt = Date.now();
    state.roster.push(c);
    $('codeInput').value = '';
    save();
    renderRoster();
    toast(T('toast.joined', { ad: c.name }));
  }

  function syncButtons() {
    const canPlay = !rosterBusy && !!tournament && !tournament.champion;
    $('btnTourNext').disabled = !canPlay;
    $('btnTourAll').disabled = !canPlay;
    $('btnTourStart').disabled = rosterBusy;
    $('btnDuel').disabled = rosterBusy || state.roster.length < 2;
    const run = endlessRun;
    const resumable = run && !run.over && run.char.id === $('endlessPick').value;
    $('btnEndless').disabled = !state.roster.length || (endlessBusy && !endlessOn);
    $('btnEndless').textContent = T(endlessOn ? 'btn.pause' : resumable ? 'btn.resume' : 'btn.start');
    $('endlessPick').disabled = endlessBusy;
  }

  async function playDuel() {
    const a = state.roster.find((c) => c.id === $('duelA').value);
    const b = state.roster.find((c) => c.id === $('duelB').value);
    if (rosterBusy || !a || !b) return;
    if (a === b) { toast(T('toast.selfDuel')); return; }
    rosterBusy = true;
    syncButtons();
    const fight = M.duel(a, b);
    await arenaRoster.play(a, b, fight.result);
    M.recordMatch(fight.winner, fight.loser);
    rosterBusy = false;
    save();
    renderRoster();
  }

  /* ---------------------------------------------------------------- Turnuva */
  function startTournament() {
    if (rosterBusy) return;
    const chosen = state.roster.filter((c) => selected.has(c.id));
    if (chosen.length > tourSize) { toast(T('toast.tooMany', { max: tourSize, n: chosen.length })); return; }
    const classId = $('tourClass').value;
    const misfits = chosen.filter((c) => !M.fitsClass(c, classId));
    if (misfits.length) {
      toast(T('toast.wrongClass', { sinif: nameOf('spClass', classId), n: misfits.length, ad: misfits.slice(0, 3).map((c) => c.name).join(', ') + (misfits.length > 3 ? '…' : '') }));
      return;
    }
    if (tournament && !tournament.champion && !confirm(T('ask.tournament'))) return;
    tournament = M.createTournament(M.fillEntrants(chosen, state.roster, tourSize, classId), classId);
    renderBracket();
    syncButtons();
  }

  function renderBracket() {
    const t = tournament;
    if (!t) return;
    const current = M.currentMatch(t);
    $('tourInfo').hidden = false;
    $('tourInfo').innerHTML = T('tour.info', { ad: t.spClass ? classTag(t.spClass) : T('tour.open') });
    const slot = (m, c) => '<span class="' + (m.winner ? (m.winner === c ? 'win' : 'lose') : '') + '"' + (c ? ' style="--rarity:' + rarityOf(c).color + '"' : '') + '>' +
      (c ? charSigil(c, 18) + ' ' + esc(c.name) + (c.guest ? ' <small>' + T('tour.guest') + '</small>' : '') : '—') + '</span>';
    $('bracket').innerHTML = t.rounds.map((matches, i) => '<div class="round"><h3>' + M.roundName(t, i) + '</h3><div class="matches">' +
      matches.map((m) => '<div class="match' + (m === current ? ' current' : '') + '">' + slot(m, m.a) + slot(m, m.b) + '</div>').join('') + '</div></div>').join('') +
      (t.champion ? '<div class="round champion"><h3>' + T('tour.champion') + '</h3><div class="matches"><div class="match"><span class="win" style="--rarity:' + rarityOf(t.champion).color + '">' + icon('trophy') + ' ' + esc(t.champion.name) + '</span></div></div></div>' : '');
    const box = $('bracket').querySelector('.current');
    if (box) $('bracket').scrollLeft = Math.max(0, box.offsetLeft - 40);
  }

  async function playTournament(all) {
    if (rosterBusy || !tournament || tournament.champion) return;
    rosterBusy = true;
    syncButtons();
    const t = tournament;
    do {
      const m = M.currentMatch(t);
      const fight = M.duel(m.a, m.b);
      await arenaRoster.play(m.a, m.b, fight.result);
      M.resolveMatch(t, fight);
      if (t.champion) {
        state.history.unshift({ champion: t.champion.name, runnerUp: t.runnerUp.name, size: t.size, date: Date.now(), spClass: t.spClass });
        state.history.length = Math.min(state.history.length, 50);
        renderHistory();
        toast(T('toast.champion', { ad: t.champion.name }));
      }
      save();
      renderBracket();
      renderRoster();
      if (all && !t.champion) await pause();
    } while (all && !t.champion);
    rosterBusy = false;
    syncButtons();
  }

  function renderClassPicker() {
    const keep = $('tourClass').value;
    $('tourClass').innerHTML = '<option value="">' + T('tour.open') + '</option>' + D.spClasses.map((k) => '<option value="' + k.id + '">' + esc(nameOf('spClass', k.id)) + '</option>').join('');
    $('tourClass').value = keep;
  }

  const dateText = (ms) => (ms ? new Date(ms).toLocaleDateString(I18N.locale(), { day: 'numeric', month: 'short', year: 'numeric' }) : '');

  function renderHistory() {
    $('historyList').innerHTML = state.history.map((h) => '<li>' + T('tour.entry', { ad: esc(h.champion), hedef: esc(h.runnerUp), n: h.size, date: dateText(h.date), sinif: h.spClass ? classTag(h.spClass) + ' ' : '' }) + '</li>').join('') ||
      '<li class="muted">' + T('tour.none') + '</li>';
  }

  /* ================================================================ ENDLESS */
  let arenaEndless;
  let endlessRun = null;
  let endlessOn = false;   /* oyuncu koşunun sürmesini istiyor */
  let endlessBusy = false; /* döngü hâlâ çalışıyor */
  let endlessBoard = 'official'; /* 'official': yalnızca çark karakterleri, 'all': hepsi */

  /* Koşu kaydında ırkın Türkçe adı durur. */
  const raceText = (name) => itemText('race', D.races.find((r) => r.name === name) || { name }, 'name');

  function renderEndless() {
    const run = endlessRun;
    $('endlessInfo').innerHTML = !run ? T('endless.idle')
      : run.over ? T('endless.over', { ad: esc(run.char.name), n: run.stage, best: run.char.record.endless })
        : T('endless.now', { ad: esc(run.char.name), n: run.stage, hp: fmt(run.hp), power: fmt(run.foe.scale) });
    document.querySelectorAll('[data-board]').forEach((b) => b.setAttribute('aria-pressed', b.dataset.board === endlessBoard));
    $('endlessTop').innerHTML = state.endless.filter((e) => endlessBoard === 'all' || !e.forged).slice(0, 10).map((e) => '<li><b>Stage ' + e.stage + '</b> ' + esc(e.name) + ' ' + originStamp(e, 'mini-stamp') + ' <small>' + esc(raceText(e.race)) + ' · ' + T('endless.by') + ': ' + esc(e.foe) + ' · ' + dateText(e.date) + '</small></li>').join('') ||
      '<li class="muted">' + T('endless.none') + '</li>';
  }

  function toggleEndless() {
    if (endlessOn) {
      endlessOn = false;
      arenaEndless.skip();
      syncButtons();
      return;
    }
    if (endlessBusy) return;
    const c = state.roster.find((x) => x.id === $('endlessPick').value);
    if (!c) return;
    if (!endlessRun || endlessRun.over || endlessRun.char !== c) endlessRun = M.createEndless(c);
    endlessOn = true;
    endlessLoop();
  }

  async function endlessLoop() {
    const run = endlessRun;
    endlessBusy = true;
    syncButtons();
    while (endlessOn && !run.over) {
      renderEndless();
      const foe = run.foe;
      const result = M.endlessFight(run);
      await arenaEndless.play(run.char, foe, result, [run.hp, foe.stats.hp]);
      M.resolveEndless(run, result);
      run.char.record.endless = Math.max(run.char.record.endless, run.stage);
      if (run.over) {
        state.endless.push({ name: run.char.name, race: G.get('race', run.char.race).name, stage: run.stage, foe: foe.name, date: Date.now(), forged: !!run.char.forged, godMode: !!run.char.godMode });
        state.endless = M.rankRuns(state.endless);
        endlessOn = false;
        renderRoster();
      }
      save();
      renderEndless();
      if (endlessOn) await pause();
    }
    endlessBusy = false;
    renderRoster();
  }

  /* ================================================================ ADVENTURE */
  let arenaAdventure;
  let advBusy = false;

  const tile = (label, value) => '<div class="tile"><small>' + label + '</small><b>' + value + '</b></div>';

  function historyLine(e) {
    if (e.type === 'rebirth') {
      return '<li class="rebirth">' + T(e.manual ? 'adv.manual' : 'adv.killed', { n: e.stage, ad: esc(e.foe) }) + ' ' + T('adv.adaptation') + ' x' + dec(e.before, 2) + ' → <b class="heal">x' + dec(e.after, 2) + '</b>' +
        (e.essence ? ' · <span class="essence">' + T('adv.essence', { n: fmt(e.essence) }) + '</span>' : '') + '</li>';
    }
    return '<li><small>Stage ' + e.stage + '</small> ' + (e.boss ? icon('boss') + ' ' : '') + T('adv.won', { ad: esc(e.foe), stat: D.stats[e.dominant].name, why: T('growth.' + e.dominant) }) + ' ' +
      Object.entries(e.gains).map(([id, v]) => '<b class="heal">+' + fmt(v) + ' ' + D.stats[id].name + '</b>').join(' ') +
      (e.second ? ' <small>' + T('adv.dual', { stat: D.stats[e.second].name }) + '</small>' : '') +
      (e.talent ? ' <span class="tag src-talent"' + tipAttr('talent:' + e.talent) + '>' + icon('boss') + ' ' + T('adv.absorbed', { ad: esc(nameOf('talent', e.talent)) }) + '</span>' : '') +
      (e.relic ? ' <span class="tag src-relic"' + tipAttr('relic:' + e.relic) + '>' + icon(e.relic) + ' ' + T('adv.equipped', { ad: esc(nameOf('relic', e.relic)) }) + '</span>' : '') + '</li>';
  }

  function renderEvolution() {
    const adv = state.adventure;
    setHTML('evoEssence', T('evo.essence', { n: fmt(adv.essence) }));
    setHTML('evoTree', D.evolution.map((e) => {
      const level = adv.evolution[e.id];
      const cost = M.evolutionCost(adv, e.id);
      const endless = e.max === Infinity;
      return '<div class="evo' + (level ? ' owned' : '') + (endless ? ' endless' : '') + '"><div class="evo-head"><b>' + icon(e.id) + ' ' + itemText('evolution', e, 'name') + '</b>' +
        (endless ? '<span class="evo-level">' + T('evo.level', { n: level }) + '</span></div>' : '<small>' + level + ' / ' + e.max + '</small></div>' +
        '<div class="pips" aria-hidden="true">' + Array.from({ length: e.max }, (_, i) => '<i' + (i < level ? ' class="on"' : '') + '></i>').join('') + '</div>') + '<p>' + itemText('evolution', e, 'desc') + '</p>' +
        '<button type="button" class="small" data-evo="' + e.id + '"' + (cost === null || cost > adv.essence ? ' disabled' : '') + '>' + (cost === null ? T('evo.max') : T('evo.buy', { n: fmt(cost) })) + '</button></div>';
    }).join(''));

    const slots = M.talentSlots(adv);
    setHTML('advAbsorbed', '<small>' + T('adv.talents', { n: adv.absorbedTalents.length, max: slots }) + '</small>' +
      (adv.absorbedTalents.map((id) => '<span class="tag src-talent"' + tipFocus('talent:' + id) + '>' + icon('boss') + ' ' + esc(nameOf('talent', id)) + '</span>').join('') ||
        '<span class="muted">' + T('adv.noTalents', { n: Math.ceil(adv.stage / 10) * 10 }) + '</span>'));
    const relic = adv.absorbedRelic && G.get('relic', adv.absorbedRelic);
    setHTML('advRelic', '<small>' + T('adv.relic') + '</small>' +
      (relic ? '<span class="tag src-relic"' + tipFocus('relic:' + relic.id) + '>' + icon(relic.id) + ' ' + esc(nameOf('relic', relic.id)) + '</span>' : '<span class="muted">' + T('adv.noRelic') + '</span>'));
    setHTML('advElement', adv.evolution.element
      ? '<small>' + T('adv.element') + '</small>' + D.elements.map((e) => '<button type="button" data-el="' + e.id + '" style="--c:' + e.color + '" aria-pressed="' + (e.id === adv.element) + '">' + icon(e.id) + ' ' + nameOf('element', e.id) + '</button>').join('')
      : '<small>' + T('adv.elementLocked') + '</small>');
  }

  function renderAutopsy() {
    const a = state.adventure.autopsy;
    if (!a) { setHTML('advAutopsy', '<p class="muted">' + T('autopsy.none') + '</p>'); return; }
    const w = a.foe.weakness && G.get('weakness', a.foe.weakness);
    setHTML('advAutopsy', '<div class="autopsy" style="--rarity:' + rarityOf(a.foe).color + '">' +
      '<div class="file-strip"><span class="file-no">' + T('autopsy.case') + ' #' + String(state.adventure.rebirths).padStart(4, '0') + '</span>' + stamp(T('autopsy.stamp'), 'dead') + '</div><div class="f-head">' + avatar(a.foe, 72) +
      '<div><small>' + T('autopsy.cause') + '</small><b>' + esc(a.foe.name) + '</b><span class="title">“' + esc(a.foe.title) + '”</span><small>' + kindLine(a.foe) + ' ' + bossBadge(a.foe) + '</small></div></div>' +
      '<p class="weak">' + T('autopsy.weakness') + ': ' + (w ? '<span class="tag src-weakness"' + tipFocus('weakness:' + w.id) + '>' + icon('weakness') + ' ' + esc(nameOf('weakness', w.id)) + '</span> <small>' + esc(itemText('weakness', w, 'desc')) + '</small>' : T('weak.none')) + '</p>' +
      '<div class="tiles">' + tile(T('autopsy.stage'), a.stage) + tile(T('autopsy.essence'), '+' + fmt(a.essence)) + tile(T('autopsy.kills'), a.kills) +
      tile(T('autopsy.top'), a.topStat ? D.stats[a.topStat].name + ' +' + fmt(a.topAmount) : T('autopsy.nothing')) + tile(T('autopsy.maxHit'), fmt(a.maxHit)) + '</div>' +
      '<button type="button" class="small" data-act="killer">' + T('autopsy.card') + '</button></div>');
  }

  function renderAdventure(entry) {
    const adv = state.adventure;
    setHTML('advInfo', tile(T('adv.stage'), adv.stage) + tile(T('adv.best'), adv.best) + tile(T('adv.adaptation'), 'x' + dec(M.multiplierFor(adv.points), 2)) + tile(T('adv.rebirths'), adv.rebirths) + tile(T('adv.kills'), adv.kills));
    setHTML('advStats', statRows(adv.stats));
    if (entry && entry.type === 'grow') {
      Object.keys(entry.gains).forEach((id) => {
        const row = $('advStats').querySelector('[data-stat="' + id + '"]');
        row.classList.add('gain');
      });
    }
    setHTML('advHistory', adv.history.map(historyLine).join('') || '<li class="muted">' + T('adv.logEmpty') + '</li>');
    renderEvolution();
    renderAutopsy();
    $('btnAdvToggle').textContent = T(adv.auto ? 'btn.pause' : adv.kills || adv.rebirths ? 'adv.continue' : 'adv.begin');
    $('btnAdvToggle').disabled = advBusy && !adv.auto;
    $('btnAdvRebirth').disabled = !M.canRebirth(adv);
    $('advDot').hidden = !adv.auto;
  }

  function onEvolutionClick(ev) {
    const button = ev.target.closest('[data-evo]');
    if (!button || !M.buyEvolution(state.adventure, button.dataset.evo)) return;
    save();
    renderAdventure();
    const e = D.evolution.find((x) => x.id === button.dataset.evo);
    toast(T('evo.bought', { ad: itemText('evolution', e, 'name'), n: state.adventure.evolution[e.id] }));
  }

  function onElementClick(ev) {
    const button = ev.target.closest('[data-el]');
    if (!button || !M.setElement(state.adventure, button.dataset.el)) return;
    save();
    renderAdventure();
  }

  function showAwayReport(r) {
    const draw = () => {
      const time = r.minutes >= 60 ? T('away.hours', { h: Math.floor(r.minutes / 60), m: r.minutes % 60 }) : T('away.minutes', { m: r.minutes });
      $('modalBody').innerHTML = '<div class="report"><h3>' + T('away.title', { time }) + '</h3><p>' + T('away.fights', { n: r.fights }) + '</p><div class="tiles">' +
        tile(T('away.kills'), r.kills) + tile(T('adv.rebirths'), r.rebirths) + tile(T('away.stage'), r.best) + tile(T('autopsy.essence'), '+' + fmt(r.essence)) + '</div>' +
        '<button type="button" class="primary" data-act="close">' + T('away.go') + '</button></div>';
      $('modalBody').querySelector('[data-act="close"]').addEventListener('click', () => $('modal').close());
    };
    draw();
    redraws.set($('modalBody'), draw);
    showModal('away.label');
  }

  function toggleAdventure() {
    const adv = state.adventure;
    if (!adv.auto && advBusy) return;
    adv.auto = !adv.auto;
    save();
    if (adv.auto) adventureLoop();
    else arenaAdventure.skip();
    renderAdventure();
  }

  function onEarlyRebirth() {
    const adv = state.adventure;
    if (!M.canRebirth(adv)) return;
    const p = M.rebirthPreview(adv);
    if (!confirm(T('ask.rebirth', { n: p.stage, essence: fmt(p.essence), before: dec(p.before, 2), after: dec(p.after, 2) }))) return;
    const entry = M.earlyRebirth(adv, state.roster);
    save();
    if (advBusy) arenaAdventure.skip(); /* süren savaşın sonucunu adventureLoop yok sayar */
    else arenaAdventure.show(M.adventurer(adv), adv.foe);
    renderAdventure();
    A.rebirth();
    toast(T('toast.early', { n: fmt(entry.essence), mult: dec(entry.after, 2) }));
  }

  async function adventureLoop() {
    const adv = state.adventure;
    advBusy = true;
    while (adv.auto) {
      const foe = adv.foe;
      const result = M.adventureFight(adv);
      await arenaAdventure.play(M.adventurer(adv), foe, result);
      if (adv.foe !== foe) continue; /* savaş oynarken Erken Rebirth yapıldı, bu sonuç eski tura ait */
      const entry = M.resolveAdventure(adv, result, state.roster);
      /* Anında modda saniyede birkaç savaş olur; tüm kaydı en çok saniyede bir yaz. */
      if (entry.type === 'rebirth' || !adv.auto || Date.now() - adv.lastSeen >= 1000) save();
      renderAdventure(entry);
      if (entry.type === 'rebirth' && !$('tab-adventure').hidden) A.rebirth();
      if (entry.type === 'rebirth') toast(T('toast.rebirth', { mult: dec(entry.after, 2) }));
      if (adv.auto) await pause();
    }
    advBusy = false;
    arenaAdventure.show(M.adventurer(adv), adv.foe);
    renderAdventure();
  }

  /* ================================================================ LONCA KRONİĞİ */
  let arenaStory;
  let storyBusy = false;
  let storyStage = Math.min(chron.cleared + 1, M.STAGES.length); /* seçili aşama, 1–96 */

  const chapterOf = (n) => Math.ceil(n / 8);
  const stageCode = (n) => M.STAGES[n - 1].chapter.code + '-' + M.STAGES[n - 1].stage.stageNum;

  /* Kilit kimliğinin görünen adı ve varsa açıklama kutusu */
  function unlockItem(kind, id) {
    if (kind === 'cap') return { name: nameOf('spClass', id) };
    if (kind === 'flag') return { name: T('flag.' + id), mark: id };
    const item = G.get(kind, id);
    return { name: nameOf(kind, id), tip: item.desc || kind === 'element' ? kind + ':' + id : '', mark: kind === 'element' || kind === 'relic' || kind === 'family' ? id : '' };
  }

  /* Aşamanın açtığı kilitleri türe göre toplar; zaten açık olanlar sayılmaz. text: kısa özet; dörtten kalabalık gruplarda sayı yazar. */
  function unlockGroups(n) {
    const groups = [];
    const before = G.computeUnlocks(n - 1);
    M.STAGES[n - 1].stage.unlocks.map(G.expandUnlock).forEach(({ kind, group, ids }) => {
      let g = groups.find((x) => x.kind === kind && x.group === group);
      if (!g) groups.push(g = { kind, group, ids: [] });
      g.ids.push(...ids.filter((id) => !before[kind] || kind === 'cap' || !before[kind].has(id)));
    });
    groups.forEach((g) => {
      g.text = g.ids.length > 4 ? T('unlock.many', { grup: g.group ? nameOf('rarity', g.group) : '', n: g.ids.length }).trim() : g.ids.map((id) => unlockItem(g.kind, id).name).join(', ');
    });
    return groups;
  }

  /* full: her öğe ayrı etiket (mühür tutanağı); değilse grup başına tek satır özet */
  const unlocksHTML = (n, full) => '<dl class="unlocks">' + unlockGroups(n).map((g) => '<div><dt>' + T('unlock.' + g.kind) + '</dt><dd>' +
    (full || g.ids.length <= 4 ? g.ids.map((id) => {
      const u = unlockItem(g.kind, id);
      return '<span class="tag"' + (u.tip ? tipFocus(u.tip) : '') + '>' + (u.mark ? icon(u.mark) + ' ' : '') + esc(u.name) + '</span>';
    }).join('') : '<span class="tag">' + esc(g.text) + '</span>') + '</dd></div>').join('') + '</dl>';

  /* Savaş oynarken yeniden çizilmez: sonuç kayda çoktan geçmiştir, ekran onu erken söylemesin. */
  function renderStory() {
    if (storyBusy) return;
    drawStory();
  }

  const STORY_TABS = { quest: drawQuest, camp: drawCamp, train: drawTrain, altar: drawAltar, morgue: drawMorgue };

  function drawStory() {
    const total = M.STAGES.length;
    setHTML('storyLedger', '<div class="tiles">' + tile(T('story.seals'), fmt(chron.seals)) + tile(T('story.progress'), chron.cleared + ' / ' + total) +
      tile(T('story.live'), chron.roster.length) + tile(T('story.dead'), chron.morgue.length) + '</div>' +
      (chron.cleared === total ? stamp(T('story.prestige'), 'forged') : ''));
    document.querySelectorAll('[data-story]').forEach((b) => {
      b.setAttribute('aria-pressed', b.dataset.story === storyTab);
      b.disabled = storyBusy; /* savaş oynarken öbür masalar sonucu erken söylemesin */
      $('story-' + b.dataset.story).hidden = b.dataset.story !== storyTab;
    });
    setHTML('morgueCount', chron.morgue.length);
    STORY_TABS[storyTab]();
  }

  function drawQuest() {
    const current = chapterOf(storyStage);
    setHTML('chapterList', PI.storyData.chapters.map((ch, i) => {
      const done = Math.max(0, Math.min(8, chron.cleared - i * 8));
      const status = done === 8 ? 'done' : chron.cleared >= i * 8 ? 'open' : 'locked';
      return '<li><button type="button" class="' + status + '" data-chapter="' + (i + 1) + '"' + (i + 1 === current ? ' aria-current="true"' : '') + '><i>' + ch.code + '</i><span><b>' + esc(M.say(ch.title)) + '</b><small>' +
        T('story.target', { a: ch.spRange[0], b: ch.spRange[1] }) + '</small></span><small class="chapter-state">' +
        (status === 'done' ? icon('seal') + ' ' + T('story.sealed') : status === 'open' ? T('story.open', { n: done }) : icon('lock')) + '</small></button></li>';
    }).join(''));

    drawChapter(M.STAGES[storyStage - 1].chapter, storyStage);
    drawHeroes();
  }

  function drawMorgue() {
    setHTML('morgueList', chron.morgue.map((c) => '<li>' + avatar(c, 40) + '<div><b>' + esc(c.name) + '</b> <small>SP ' + fmt(G.calcSP(c.stats).sp) + '</small> ' + deathStamp(c, ' mini-stamp') + '<small>' + deathLine(c) + '</small></div><button type="button" class="small" data-grave="' + esc(c.id) + '">' + T('roster.open') + '</button></li>').join('') ||
      '<li class="muted">' + T('morgue.empty') + '</li>');
  }

  const DANGER = [[0.85, 'low'], [0.6, 'even'], [0.3, 'high'], [0, 'deadly']];
  let odds = { key: '', level: '' }; /* son tahmin; aynı kahraman ve aşama için yeniden denenmez */
  function dangerOf(hero, n) {
    const key = kitKey(hero) + n;
    if (odds.key !== key) {
      const rate = M.storyOdds(hero, n);
      odds = { key, level: DANGER.find(([min]) => rate >= min)[1] };
    }
    return odds.level;
  }

  function intelHTML(n) {
    const { stage } = M.STAGES[n - 1];
    if (n > chron.cleared + 1) return '<p class="muted">' + T('story.noIntel', { n: stage.enemy.sp }) + '</p>';
    const foe = M.storyFoe(n);
    const hero = M.activeHero(chron);
    const level = hero && dangerOf(hero, n);
    return '<div class="intel" style="--rarity:' + rarityOf(foe).color + '"><div class="f-head">' + avatar(foe, 72) + '<div><small class="rarity">' + nameOf('rarity', foe.rarity) + '</small><b>' + esc(foe.name) + '</b><span class="title">“' + esc(foe.title) + '”</span><small>' + kindLine(foe) + '</small></div></div>' +
      '<div class="f-sp">' + spBadge(foe.stats) + '</div><div class="f-chips">' + bossBadge(foe) + elementChip(foe.element) + traitTags(foe) + '</div>' +
      (level ? '<p class="danger-line ' + level + '">' + icon('warn') + ' <b>' + T('danger.' + level) + '</b> <small>' + T('danger.note', { ad: esc(hero.name) }) + '</small></p>' : '') + '</div>';
  }

  function drawChapter(ch, n) {
    const { stage } = M.STAGES[n - 1];
    const first = (ch.id - 1) * 8 + 1;
    const finished = chron.cleared >= ch.id * 8;
    const reward = M.stageReward(chron, n);
    const cleared = n <= chron.cleared;
    setHTML('chapterView', '<div class="file-strip"><span class="file-no">' + T('story.chapter') + ' ' + ch.code + '</span>' + (finished ? stamp(T('story.sealed'), 'forged') : '') + '</div>' +
      '<h2>' + esc(M.say(ch.title)) + '</h2><p class="muted">' + esc(M.say(ch.subtitle)) + ' · ' + T('story.target', { a: ch.spRange[0], b: ch.spRange[1] }) + '</p>' +
      '<p class="briefing">' + esc(M.say(ch.intro)) + '</p>' + (finished ? '<p class="briefing outro">' + esc(M.say(ch.outro)) + '</p>' : '') +
      '<ol class="path" aria-label="' + T('story.path') + '">' + ch.stages.map((s, i) => {
        const id = first + i;
        const status = id <= chron.cleared ? 'done' : id === chron.cleared + 1 ? 'next' : 'locked';
        return '<li class="' + status + (s.isBoss ? ' boss' : '') + '"><button type="button" data-stage="' + id + '" aria-pressed="' + (id === n) + '" aria-label="' + esc(T('chron.stage', { kod: stageCode(id) }) + ': ' + M.say(s.title)) + '"' + tipAttr('stage:' + id) + '>' + (s.isBoss ? icon('boss') : s.stageNum) + '</button>' +
          (s.unlocks.length ? '<span class="path-lock">' + icon(status === 'done' ? 'seal' : 'lock') + '</span>' : '') + '</li>';
      }).join('') + '</ol>' +
      '<h3>' + T('chron.stage', { kod: stageCode(n) }) + ' · ' + esc(M.say(stage.title)) + '</h3><p class="briefing">' + esc(M.say(stage.briefing)) + '</p>' +
      '<div class="stage-sheet"><section><h4>' + T('story.intel') + '</h4>' + intelHTML(n) + '</section><section><h4>' + T(cleared ? 'story.unlocked' : 'story.unlocks') + '</h4>' +
      (stage.unlocks.length ? unlocksHTML(n) : '<p class="muted">' + T('story.noUnlocks') + '</p>') +
      '<p class="reward">' + T('story.reward', reward) + (cleared ? ' <small>' + T('story.replay') + '</small>' : '') + '</p></section></div>' +
      '<div class="actions"><button type="button" class="primary" data-act="enter"' + (storyBusy || !M.canEnter(chron, n) ? ' disabled' : '') + '>' + T(storyBusy ? 'story.fighting' : 'story.enter') + '</button></div><p class="hint">' + T('story.risk') + '</p>');
  }

  function drawHeroes() {
    const hero = M.activeHero(chron);
    const off = storyBusy ? ' disabled' : '';
    const row = (c) => '<article class="mini" style="--rarity:' + rarityOf(c).color + '" data-hero="' + esc(c.id) + '"><div class="f-head">' + avatar(c) + '<div><small class="rarity">' + nameOf('rarity', c.rarity) + '</small><b>' + esc(c.name) + '</b><small>' + kindLine(c) + '</small></div></div>' +
      '<div class="f-sp">' + spBadge(c.stats) + levelLine(c) + '</div>' + (c === hero ? '<div class="f-chips">' + elementChip(c.element) + traitTags(c) + '</div><ul class="f-tiers">' + tierItems(c.stats, tipAttr) + '</ul>' : '') +
      '<div class="mini-actions"><button type="button" class="small" data-act="pick" aria-pressed="' + (c === hero) + '"' + (c === hero ? ' disabled' : off) + '>' + T(c === hero ? 'story.picked' : 'story.pick') + '</button><button type="button" class="small" data-act="open">' + T('roster.open') + '</button><button type="button" class="small" data-act="copyFree">' + T('story.copyFree') + '</button></div></article>';
    const others = chron.roster.filter((c) => c !== hero);
    const cost = M.spinCost(chron);
    setHTML('storyHero', hero ? row(hero) : noHeroHTML());
    const recruit = '<button type="button" data-act="recruit">' + T('story.recruit') + ' <span class="cost">' + T('chron.cost', { n: cost }) + '</span></button>';
    setHTML('storyRoster', !hero ? '' : !others.length ? recruit : '<div class="panel-head"><h2>' + T('story.others') + '</h2>' + recruit + '</div><div class="roster-grid">' + others.map(row).join('') + '</div>');
  }

  /* Kronik çarkına götürür */
  function goRecruit() {
    if (!setMode('chronicle')) return;
    if ($('modal').open) $('modal').close();
    openTab('create');
    window.scrollTo(0, 0);
  }

  function selectStage(n) {
    storyStage = n;
    renderStory();
  }

  function onHeroClick(ev) {
    const act = ev.target.closest('[data-act]');
    if (!act) return;
    if (act.dataset.act === 'recruit') { goRecruit(); return; }
    const c = findChar(act.closest('[data-hero]').dataset.hero);
    if (act.dataset.act === 'open') openCard(c);
    if (act.dataset.act === 'pick' && !storyBusy) {
      chron.activeId = c.id;
      save();
      renderStory();
    }
    if (act.dataset.act === 'copyFree') {
      /* Kopya ayrı bir karakterdir; Serbest Kadro'dan Kronik'e dönüş yolu yoktur. */
      state.roster.push(Object.assign(JSON.parse(JSON.stringify(c)), { id: G.newId(), createdAt: Date.now(), record: { w: 0, l: 0, goat: 0, endless: 0 } }));
      save();
      renderRoster();
      toast(T('toast.copiedFree', { ad: c.name }));
    }
  }

  async function enterStage() {
    const n = storyStage;
    const hero = M.activeHero(chron);
    if (storyBusy || !M.canEnter(chron, n)) return;
    storyBusy = true;
    drawStory();
    const foe = M.storyFoe(n);
    const fighter = JSON.parse(JSON.stringify(hero)); /* savaş bittiğinde kahraman seviye atlamış olabilir, arena eski hâlini gösterir */
    const result = PI.combat.simulate(fighter, foe);
    const out = M.resolveStory(chron, hero, n, result.winner === 0);
    save(); /* sonuç animasyondan önce yazılır: sekmeyi kapatmak ölümü geri almaz */
    $('arenaStory').scrollIntoView({ behavior: reducedMotion ? 'auto' : 'smooth', block: 'nearest' });
    await arenaStory.play(fighter, foe, result);
    storyBusy = false;
    if (out.first && n === storyStage && n < M.STAGES.length) storyStage = n + 1;
    drawStory();
    renderMode();
    A.stamp();
    if (!out.won) { A.rebirth(); showDeath(hero, out.seals); return; }
    const report = () => T('story.won', { ad: hero.name, seals: out.seals, xp: out.xp }) + (out.levels ? ' ' + T('story.levelUp', { n: M.levelOf(hero.xp), sp: G.calcSP(hero.stats).sp }) : '');
    if (out.unlocks.length) { A.rare('mythic'); showSeal(n, report); } else toast(report());
  }

  /* Aktif dilde kurulan bir raporu modalda açar */
  function openReport(labelKey, html, onClick) {
    const draw = () => { $('modalBody').className = ''; $('modalBody').innerHTML = html(); };
    trail.length = 0;
    modalCard = null;
    draw();
    $('modalBody').onclick = (ev) => {
      const b = ev.target.closest('[data-report]');
      if (b) onClick(b.dataset.report);
    };
    redraws.set($('modalBody'), draw);
    showModal(labelKey);
  }

  function showSeal(n, report) {
    const { chapter, stage } = M.STAGES[n - 1];
    openReport('seal.label', () => '<div class="report seal-report"><div class="file-strip"><span class="file-no">' + T('seal.record') + ' #' + stageCode(n) + '</span>' + stamp(T('seal.stamp'), 'forged') + '</div>' +
      '<h3>' + icon('seal') + ' ' + T('seal.title') + '</h3><p>' + T('seal.text', { ad: esc(M.say(stage.enemy.name)) }) + '</p>' + unlocksHTML(n, true) +
      (stage.isBoss ? '<p class="briefing">' + esc(M.say(chapter.outro)) + '</p>' : '') + '<p class="muted">' + esc(report()) + '</p><button type="button" class="primary" data-report="close">' + T('seal.go') + '</button></div>',
    () => $('modal').close());
  }

  function showDeath(hero, seals) {
    openReport('death.label', () => '<div class="autopsy" style="--rarity:' + rarityOf(hero).color + '"><div class="file-strip"><span class="file-no">' + T('card.file') + ' #' + fileNo(hero) + '</span>' + stamp(T('autopsy.stamp'), 'dead') + '</div>' +
      '<div class="f-head">' + avatar(hero, 72) + '<div><small class="rarity">' + nameOf('rarity', hero.rarity) + '</small><b>' + esc(hero.name) + '</b><span class="title">“' + esc(hero.title) + '”</span><small>' + kindLine(hero) + '</small></div></div>' +
      '<p class="weak"><small>' + (hero.inCamp ? T('death.byCamp', { zone: esc(M.say(M.zoneOf(hero.inCamp).name)) }) : T('death.by', { kod: stageCode(hero.diedAtStage) })) + '</small> <b>' + esc(M.say(hero.killedBy)) + '</b></p><p>' + T('death.text', { ad: esc(hero.name) }) + '</p>' +
      '<div class="tiles">' + tile(T('death.legacy'), '+' + fmt(seals)) + tile(T('death.best'), hero.best ? stageCode(hero.best) : '—') + tile(T('death.level'), M.levelOf(hero.xp)) + tile(T('death.wins'), hero.record.w) + '</div>' +
      '<div class="actions"><button type="button" class="primary" data-report="next">' + T('death.next') + '</button><button type="button" data-report="file">' + T('death.file') + '</button></div></div>',
    (act) => (act === 'file' ? openCard(hero) : goRecruit()));
  }

  /* ================================================================ LONCA KAMPI */
  let storyTab = 'quest'; /* quest | camp | train | altar | morgue */
  let arenaCamp;
  let campBusy = false; /* av döngüsü ekranda sürüyor */
  let campSkip = false; /* süren avın gösterimini bitir */
  let campZone = chron.camp.zone; /* incelenen bölge; avlanılan bölge chron.camp.zone'dadır */
  let campPhase = null; /* { key, from, to }: ilerleme çubuğunun gösterdiği evre */
  let altarVictim = '';
  let altarPick = '';

  /* Savaş gücünü belirleyen her şey; tahminler bu değişmedikçe yeniden denenmez. */
  const kitKey = (c) => JSON.stringify([c.id, c.stats, c.talent, c.talent2, c.lineage, c.relic, c.synergies, c.weakness, c.chaos]);
  const spNow = (c) => fmt(G.calcSP(c.stats).sp);
  const kitTag = (kind, id, extra) => '<span class="tag src-' + kind + '"' + tipFocus(kind + ':' + id) + '>' + icon(kindIcon(kind, G.get(kind, id))) + ' ' + esc(nameOf(kind, id)) + (extra || '') + '</span>';
  const priceText = (cost) => [cost.seals && T('chron.cost', { n: fmt(cost.seals) }), cost.xp && fmt(cost.xp) + ' XP'].filter(Boolean).join(' · ');
  const noHeroHTML = () => '<div class="call"><h3>' + T('story.noHero') + '</h3><p>' + T('story.noHeroText') + '</p><button type="button" class="primary" data-act="recruit">' + T('story.noHeroAct') + '</button></div>';

  /* Rapor pencereleri sırayla açılır: açık pencerenin ya da süren Story savaşının üstüne yazmaz. */
  async function whenFree(show) {
    while (storyBusy || $('modal').open) await sleep(300);
    show();
  }

  function openStoryTab(id) {
    storyTab = id;
    renderStory();
  }

  /* Yeniden çizer; basılan düğme artık kapalıysa klavye odağı ilk açık düğmeye geçer. */
  function redrawFocused(boxId, selector) {
    renderStory();
    const same = $(boxId).querySelector(selector);
    const next = same && !same.disabled ? same : $(boxId).querySelector('button:not(:disabled)');
    if (next) next.focus();
  }

  /* ------------------------------------------------ Talim & Terfi */
  function drawTrain() {
    const hero = M.activeHero(chron);
    if (!hero) { setHTML('trainView', noHeroHTML()); return; }
    const caps = M.capsOf(chron);
    const waiting = M.levelOf(hero.xp) - hero.grown;
    const summary = '<div class="panel" style="--rarity:' + rarityOf(hero).color + '"><div class="file-strip"><span class="file-no">' + T('card.file') + ' #' + fileNo(hero) + '</span><span class="stamps">' + purifiedStamp(hero) + stamp(nameOf('rarity', hero.rarity)) + '</span></div>' +
      '<div class="f-head">' + avatar(hero, 72) + '<div><b>' + esc(hero.name) + '</b><small>' + kindLine(hero) + '</small></div></div>' +
      '<div class="f-sp">' + spBadge(hero.stats) + levelLine(hero) + '</div><div class="f-chips">' + elementChip(hero.element) + traitTags(hero) + '</div>' +
      '<div class="tiles">' + tile(T('train.freeXp'), fmt(M.freeXp(hero))) + tile(T('story.seals'), fmt(chron.seals)) + tile(T('train.cap'), esc(nameOf('spClass', caps.cap))) + '</div>' +
      '<p class="hint">' + T('train.capNote') + (waiting ? ' <b>' + T('train.waiting', { n: waiting }) + '</b>' : '') + '</p></div>';

    const stats = '<div class="panel"><h2>' + T('train.title') + '</h2><p class="muted">' + T('train.text') + '</p><div class="train-list">' + G.STAT_IDS.map((id) => {
      const plan = M.trainPlan(chron, hero, id);
      return '<div class="train-row">' + statRows(hero.stats, [id]) + '<div class="train-line"><small>' + T('train.times', { n: plan.times }) + '</small>' +
        (plan.to === null ? '<span class="muted">' + T('train.atCap', { n: fmt(caps.stats[id]) }) + '</span>' : '<span class="gain-line">' + fmt(hero.stats[id]) + ' → <b class="heal">' + fmt(plan.to) + '</b> <small>' + G.tierOf(id, plan.to).label + '</small></span>') +
        '<button type="button" class="small" data-train="' + id + '" aria-label="' + esc(D.stats[id].name + ': ' + T('train.do')) + '"' + (plan.to === null || !M.canPay(chron, hero, plan.cost) ? ' disabled' : '') + '>' + T('train.do') + ' <span class="cost">' + priceText(plan.cost) + '</span></button></div></div>';
    }).join('') + '</div></div>';

    const up = M.ascendPlan(chron, hero);
    const need = (ok, text) => '<li class="' + (ok ? 'ok' : 'no') + '">' + icon(ok ? 'seal' : 'lock') + ' ' + text + '</li>';
    const ascend = '<div class="panel"><h2>' + T('ascend.title') + '</h2>' + (!up ? '<p class="muted">' + T('ascend.top') + '</p>' :
      '<p class="rank-line"><span style="--rarity:' + rarityOf(hero).color + '">' + stamp(nameOf('rarity', hero.rarity)) + '</span> → <span style="--rarity:' + G.get('rarity', up.to).color + '">' + stamp(nameOf('rarity', up.to)) + '</span></p>' +
      '<p class="muted">' + T('ascend.text') + '</p><ul class="needs">' +
      need(up.known, up.known ? T('ascend.known', { ad: nameOf('rarity', up.to) }) : T('ascend.unknown', { ad: nameOf('rarity', up.to), kod: stageCode(rarityStage(up.to)) })) +
      need(G.calcSP(hero.stats).sp >= up.sp, T('ascend.sp', { n: up.sp, now: spNow(hero) })) +
      need(chron.seals >= up.cost.seals, T('ascend.seals', { n: up.cost.seals, now: fmt(chron.seals) })) +
      need(M.freeXp(hero) >= up.cost.xp, T('ascend.xp', { n: fmt(up.cost.xp), now: fmt(M.freeXp(hero)) })) + '</ul>' +
      '<button type="button" class="primary" data-act="ascend"' + (up.ready && M.canPay(chron, hero, up.cost) ? '' : ' disabled') + '>' + icon('prestige') + ' ' + T('ascend.do') + ' <span class="cost">' + priceText(up.cost) + '</span></button>') + '</div>';

    const slots = M.emptySlots(chron, hero);
    const wake = '<div class="panel"><h2>' + T('awaken.title') + '</h2>' + (slots.length ? '<p class="muted">' + T('awaken.text') + '</p><div class="slot-list">' + slots.map(({ slot, cost }) =>
      '<div class="slot-row"><b>' + icon(slot) + ' ' + T('kind.' + slot) + '</b><button type="button" class="small" data-wake="' + slot + '"' + (M.canPay(chron, hero, cost) ? '' : ' disabled') + '>' + T('awaken.do') + ' <span class="cost">' + priceText(cost) + '</span></button></div>').join('') + '</div>'
      : '<p class="muted">' + T('awaken.none') + '</p>') + '</div>';
    setHTML('trainView', '<div class="split"><div>' + summary + '</div>' + stats + '</div><div class="split">' + ascend + wake + '</div>');
  }

  const rarityStage = (id) => M.STAGES.findIndex(({ stage }) => stage.unlocks.includes('rarity:' + id)) + 1;
  const purifiedStamp = (c, cls) => (c.purified ? stamp(T('stamp.purified'), 'chronicle ' + (cls || '')) : '');

  function onTrainClick(ev) {
    const b = ev.target.closest('button');
    const hero = M.activeHero(chron);
    if (!b || !hero) return;
    if (b.dataset.act === 'recruit') { goRecruit(); return; }
    if (b.dataset.train) {
      if (!M.trainStat(chron, hero, b.dataset.train)) return;
      A.stamp();
      heroChanged();
      redrawFocused('trainView', '[data-train="' + b.dataset.train + '"]');
      const row = $('trainView').querySelector('[data-stat="' + b.dataset.train + '"]');
      row.classList.add('gain');
    }
    if (b.dataset.act === 'ascend') {
      const to = M.ascend(chron, hero);
      if (!to) return;
      A.rare(to);
      heroChanged();
      redrawFocused('trainView', '[data-act="ascend"]');
      toast(T('ascend.done', { ad: hero.name, rarity: nameOf('rarity', to), sp: spNow(hero) }), true);
    }
    if (b.dataset.wake) {
      const slot = b.dataset.wake;
      const roll = M.awaken(chron, hero, slot);
      if (!roll) return;
      heroChanged();
      renderStory();
      A.stamp();
      openReport('awaken.title', () => '<div class="report"><h3>' + icon(slot) + ' ' + T('awaken.report', { ad: esc(hero.name) }) + '</h3><p class="muted">' + T('awaken.chance', { p: I18N.pct(dec(roll.chance * 100, 1)) }) + '</p>' +
        (slot === 'lineage' ? lineageTrait(hero) : slot === 'relic' ? relicTrait(hero) : trait('chaos', hero.chaos, chaosNote(hero))) + synergyBlock(hero) +
        '<button type="button" class="primary" data-report="close">' + T('seal.go') + '</button></div>', () => $('modal').close());
    }
  }

  /* Kahramanın gücü ya da kaynaklar değişti */
  function heroChanged() {
    save();
    renderMode();
  }

  /* ------------------------------------------------ Sentezleme Sunağı */
  const RITUALS = [['absorb', 'sp'], ['talent', 'talent'], ['heirloom', 'relic'], ['weakness', 'weakness']];

  function optionText(o, victim) {
    if (o.ritual === 'absorb') return T('altar.doAbsorb');
    if (o.ritual === 'talent') {
      const [from, to] = o.detail.split('>');
      return T(to === 'talent' ? 'altar.toMain' : 'altar.toSecond', { ad: esc(nameOf('talent', victim[from])) });
    }
    if (o.ritual === 'heirloom') return T('kind.' + o.detail) + (victim[o.detail] ? ': ' + esc(nameOf(o.detail, victim[o.detail])) : '');
    return T('altar.' + o.detail, { ad: o.detail === 'swap' && victim.weakness ? esc(nameOf('weakness', victim.weakness)) : '—' });
  }

  /* Ritüelden sonraki alıcı: değişen statlar, yuvalar ve sinerjiler */
  function previewHTML(hero, o) {
    if (!o) return '<p class="muted">' + T('altar.pickRitual') + '</p>';
    if (!o.preview) return '<p>' + T('altar.rerollNote', { p: I18N.pct(M.CAMP.altar.reroll * 100) }) + '</p>';
    const p = o.preview;
    const rows = [];
    const row = (label, from, to) => rows.push('<li><small>' + label + '</small><span>' + from + ' → <b class="heal">' + to + '</b></span></li>');
    if (o.ritual === 'absorb') {
      G.STAT_IDS.forEach((id) => { if (p.stats[id] !== hero.stats[id]) row(D.stats[id].name, fmt(hero.stats[id]), fmt(p.stats[id]) + ' <small>' + G.tierOf(id, p.stats[id]).label + '</small>'); });
      row('SP', spNow(hero), spNow(p));
    }
    const named = (kind, id) => (id ? esc(nameOf(kind, id)) : T('altar.empty'));
    [['talent', 'talent', 'altar.main'], ['talent2', 'talent', 'altar.second'], ['relic', 'relic', 'kind.relic'], ['lineage', 'lineage', 'kind.lineage']].forEach(([k, kind, label]) => {
      if (p[k] !== hero[k]) row(T(label), named(kind, hero[k]), named(kind, p[k]));
    });
    if (p.weakness !== hero.weakness) row(T('kind.weakness'), named('weakness', hero.weakness), p.weakness ? named('weakness', p.weakness) : T('stamp.purified'));
    const synergies = p.synergies.map((id) => kitTag('synergy', id, hero.synergies.includes(id) ? '' : ' <b>' + T('altar.wakes') + '</b>'))
      .concat(hero.synergies.filter((id) => !p.synergies.includes(id)).map((id) => '<span class="tag dis"' + tipFocus('synergy:' + id) + '>' + icon('synergy') + ' <s>' + esc(nameOf('synergy', id)) + '</s> ' + T('altar.fades') + '</span>'));
    return '<ul class="diff">' + rows.join('') + '</ul><h4>' + icon('synergy') + ' ' + T('altar.synergies') + '</h4><div class="f-chips">' + (synergies.join('') || '<span class="muted">' + T('altar.noSynergy') + '</span>') + '</div>';
  }

  function drawAltar() {
    const hero = M.activeHero(chron);
    if (!M.altarOpen(chron)) {
      const n = M.STAGES.findIndex(({ stage }) => stage.unlocks.includes('flag:altar')) + 1;
      setHTML('altarView', '<div class="panel"><div class="call"><h3>' + icon('lock') + ' ' + T('altar.locked') + '</h3><p>' + T('altar.lockedText', { kod: stageCode(n), ad: esc(M.say(M.STAGES[n - 1].stage.title)) }) + '</p></div></div>');
      return;
    }
    if (!hero) { setHTML('altarView', '<div class="panel">' + noHeroHTML() + '</div>'); return; }
    const others = chron.roster.filter((c) => c !== hero);
    const victim = others.find((c) => c.id === altarVictim) || null;
    const options = victim ? M.altarOptions(chron, hero, victim) : [];
    const picked = options.find((o) => o.id === altarPick && (!o.block || o.block === 'altar.noSeals'));
    const person = (c) => '<div class="f-head">' + avatar(c) + '<div><small class="rarity">' + nameOf('rarity', c.rarity) + '</small><b>' + esc(c.name) + '</b><small>' + kindLine(c) + '</small></div></div>' +
      '<div class="f-sp">' + spBadge(c.stats) + levelLine(c) + purifiedStamp(c, 'mini-stamp') + '</div><div class="f-chips">' + elementChip(c.element) + traitTags(c) + '</div><ul class="f-tiers">' + tierItems(c.stats, tipAttr) + '</ul>';
    const sides = '<div class="split altar-sides"><div class="panel"><h2>' + T('altar.receiver') + '</h2><div class="mini" style="--rarity:' + rarityOf(hero).color + '">' + person(hero) + '</div></div>' +
      '<div class="panel"><h2>' + T('altar.victim') + '</h2>' + (victim ? '<div class="mini victim" style="--rarity:' + rarityOf(victim).color + '">' + person(victim) + '</div>' : '') +
      (others.length ? '<div class="victims" role="group" aria-label="' + T('altar.victim') + '">' + others.map((c) => '<button type="button" class="small" data-victim="' + esc(c.id) + '" aria-pressed="' + (c === victim) + '" style="--rarity:' + rarityOf(c).color + '"><b>' + esc(c.name) + '</b> <small>' + nameOf('rarity', c.rarity) + ' · SP ' + spNow(c) + '</small></button>').join('') + '</div>'
        : '<div class="call"><h3>' + T('altar.noVictim') + '</h3><p>' + T('altar.noVictimText') + '</p><button type="button" data-act="recruit">' + T('story.recruit') + ' <span class="cost">' + T('chron.cost', { n: M.spinCost(chron) }) + '</span></button></div>') + '</div></div>';
    const rituals = !victim ? '' : '<div class="split altar-work"><div class="panel"><h2>' + T('altar.rituals') + '</h2>' + RITUALS.map(([id, mark]) => '<section class="ritual"><h3>' + icon(mark) + ' ' + T('ritual.' + id) + '</h3><p class="muted">' + T('ritual.' + id + 'Text') + '</p><div class="ritual-options">' +
      options.filter((o) => o.ritual === id).map((o) => {
        const poor = o.block === 'altar.noSeals';
        return '<button type="button" class="small" data-ritual="' + esc(o.id) + '" aria-pressed="' + (o === picked) + '"' + (o.block && !poor ? ' disabled' : '') + '>' + optionText(o, victim) + (o.cost.seals ? ' <span class="cost">' + priceText(o.cost) + '</span>' : '') + (o.block ? ' <small>' + T(o.block) + '</small>' : '') + '</button>';
      }).join('') + '</div></section>').join('') + '</div>' +
      '<div class="panel altar-preview"><h2>' + T('altar.preview') + '</h2><div aria-live="polite">' + previewHTML(hero, picked) + '</div>' +
      '<p class="danger-line deadly">' + icon('warn') + ' ' + T('altar.warning', { ad: esc(victim.name) }) + '</p>' +
      '<button type="button" class="primary wide" data-act="sacrifice"' + (picked && !picked.block ? '' : ' disabled') + '>' + icon('altar') + ' ' + T('altar.do') + '</button></div></div>';
    setHTML('altarView', sides + rituals);
  }

  function onAltarClick(ev) {
    const b = ev.target.closest('button');
    if (!b) return;
    if (b.dataset.act === 'recruit') { goRecruit(); return; }
    if (b.dataset.victim) {
      altarVictim = b.dataset.victim;
      altarPick = '';
      redrawFocused('altarView', '[data-victim="' + b.dataset.victim + '"]');
    }
    if (b.dataset.ritual) {
      altarPick = b.dataset.ritual;
      redrawFocused('altarView', '[data-ritual="' + b.dataset.ritual + '"]');
    }
    if (b.dataset.act !== 'sacrifice') return;
    const hero = M.activeHero(chron);
    const victim = chron.roster.find((c) => c.id === altarVictim);
    if (!hero || !victim || !confirm(T('ask.sacrifice', { ad: victim.name, hero: hero.name }))) return;
    const out = M.sacrifice(chron, victim, altarPick);
    if (!out) return;
    altarVictim = altarPick = '';
    heroChanged();
    renderStory();
    A.rebirth();
    openReport('altar.report', () => '<div class="report"><div class="file-strip"><span class="file-no">' + T('card.file') + ' #' + fileNo(victim) + '</span>' + stamp(T('stamp.sacrificed'), 'dead') + '</div>' +
      '<h3>' + icon('altar') + ' ' + T('ritual.' + out.option.ritual) + '</h3><p>' + T('altar.doneText', { ad: esc(victim.name), hero: esc(hero.name) }) + '</p>' +
      (out.failed ? '<p class="danger-line high">' + T('altar.rerollFailed') + '</p>' : out.option.detail === 'reroll' ? trait('weakness', hero.weakness) : '') +
      '<div class="f-sp">' + spBadge(hero.stats) + '</div><div class="f-chips">' + traitTags(hero) + '</div>' + synergyBlock(hero) +
      '<button type="button" class="primary" data-report="close">' + T('seal.go') + '</button></div>', () => $('modal').close());
  }

  /* ------------------------------------------------ AFK Av Kampı */
  const RATES = [[0.99, 'low'], [0.95, 'even'], [0.7, 'high'], [0, 'deadly']];
  let estimate = { key: '' };
  function estimateOf(hero, z, lethal) {
    const key = kitKey(hero) + z + lethal;
    if (estimate.key !== key) estimate = Object.assign({ key }, M.campEstimate(hero, z, lethal));
    return estimate;
  }

  /* 0,3 gibi küçük ödüller tam sayıya yuvarlanmaz. */
  const small = (v) => (v < 100 ? dec(v, 1) : fmt(Math.round(v)));
  const yieldText = (r) => '<span class="yield">+' + small(r.seals) + ' <small>' + T('camp.sealsUnit') + '</small></span> <span class="yield">+' + small(r.xp) + ' <small>XP</small></span>';

  function campLine(e) {
    const foe = esc(M.say(M.zoneOf(e.z).foes[e.i].name));
    const text = e.type === 'kill' ? T('camp.kill', { ad: foe }) : T(e.type === 'death' ? 'camp.logDeath' : 'camp.logRetreat', { ad: foe });
    return '<li class="' + (e.type === 'kill' ? '' : 'rebirth') + '"><small>' + new Date(e.at).toLocaleTimeString(I18N.locale(), { hour: '2-digit', minute: '2-digit' }) + '</small> ' + text +
      (e.seals ? ' <b class="heal">+' + fmt(e.seals) + ' ' + T('camp.sealsUnit') + '</b>' : '') + (e.xp ? ' <b class="heal">+' + fmt(e.xp) + ' XP</b>' : '') + (e.relic ? ' ' + kitTag('relic', e.relic) : '') + '</li>';
  }

  function drawCamp() {
    const camp = chron.camp;
    const hero = M.activeHero(chron);
    const open = M.chaptersOpen(chron);
    campZone = Math.min(campZone, open);
    const here = campBusy && camp.zone === campZone;
    setHTML('zoneList', M.CAMP.zones.map((zone, i) => {
      const z = i + 1;
      const range = M.zoneRange(z);
      return '<li><button type="button" class="' + (z <= open ? 'open' : 'locked') + '" data-zone="' + z + '"' + (z === campZone ? ' aria-current="true"' : '') + (z <= open ? '' : ' disabled') + '><i>' + PI.storyData.chapters[i].code + '</i><span><b>' + esc(M.say(zone.name)) + '</b><small>' +
        (z <= open ? T('camp.sp', { a: range[0], b: range[1] }) : T('camp.zoneLocked', { kod: PI.storyData.chapters[i].code })) + '</small></span><small class="chapter-state">' + (z > open ? icon('lock') : campBusy && z === camp.zone ? '<span class="dot"></span>' : '') + '</small></button></li>';
    }).join(''));

    const zone = M.zoneOf(campZone);
    const range = M.zoneRange(campZone);
    const reward = M.huntReward(campZone, camp.lethal);
    const guess = hero && estimateOf(hero, campZone, camp.lethal);
    const level = guess && RATES.find(([min]) => guess.rate >= min)[1];
    setHTML('zoneView', '<div class="file-strip"><span class="file-no">' + T('camp.zone') + ' ' + PI.storyData.chapters[campZone - 1].code + '</span>' + (camp.lethal ? stamp(T('camp.lethalStamp'), 'dead zone-stamp') : '') + '</div>' +
      '<h2>' + esc(M.say(zone.name)) + '</h2><p class="briefing">' + esc(M.say(zone.desc)) + '</p>' +
      '<ul class="prey">' + zone.foes.map((f) => '<li style="--rarity:' + G.get('rarity', f.rarity).color + '"><b>' + esc(M.say(f.name)) + '</b><small>' + esc(nameOf('race', f.race)) + ' · SP ' + f.sp + '</small></li>').join('') + '</ul>' +
      '<div class="tiles">' + tile(T('camp.targetSp'), range[0] + '–' + range[1]) + tile(T('camp.perKill'), yieldText(reward)) +
      (guess ? tile(T('camp.perHour'), yieldText(guess)) : '') + '</div>' +
      (level ? '<p class="danger-line ' + level + '">' + icon('warn') + ' <b>' + T('camp.rate', { p: I18N.pct(Math.round(guess.rate * 100)) }) + '</b> <small>' + T('danger.note', { ad: esc(hero.name) }) + '</small></p>' : '') +
      '<div class="segmented camp-mode" role="group" aria-label="' + T('camp.mode') + '"><button type="button" data-lethal="0" aria-pressed="' + !camp.lethal + '">' + icon('shield') + ' ' + T('camp.safe') + '</button><button type="button" data-lethal="1" aria-pressed="' + camp.lethal + '">' + icon('death') + ' ' + T('camp.lethal') + '</button></div>' +
      '<p class="' + (camp.lethal ? 'danger-line deadly' : 'hint') + '">' + (camp.lethal ? icon('warn') + ' ' + T('camp.lethalNote', { p: I18N.pct(M.CAMP.hunt.relicChance * 100) }) : T('camp.safeNote')) + '</p>' +
      (hero ? '<div class="actions"><button type="button" class="' + (here ? '' : 'primary') + '" data-act="hunt"' + (campBusy && !camp.running ? ' disabled' : '') + '>' + icon(here ? 'shield' : 'hit') + ' ' + T(here ? 'camp.stop' : camp.running ? 'camp.move' : 'camp.start') + '</button></div>' : noHeroHTML()));
    drawCampLive();
  }

  /* Dövüş panelinin altındaki sayaçlar, günlük ve ganimet sandığı */
  function drawCampLive() {
    const camp = chron.camp;
    const s = camp.session;
    const hours = s.ms / 3600000;
    const last = camp.log[0];
    $('campIdle').hidden = campBusy;
    setHTML('campIdle', last && last.type !== 'kill' ? '<p class="danger-line ' + (last.type === 'death' ? 'deadly' : 'high') + '">' + icon(last.type === 'death' ? 'death' : 'bleed') + ' ' + T(last.type === 'death' ? 'camp.idleDeath' : 'camp.idleRetreat', { ad: esc(M.say(M.zoneOf(last.z).foes[last.i].name)) }) + '</p>' : '<p class="muted">' + T('camp.idle') + '</p>');
    $('campStage').hidden = !campBusy;
    setHTML('campSession', tile(T('story.seals'), '+' + fmt(s.seals)) + tile('XP', '+' + fmt(s.xp)) + tile(T('camp.kills'), fmt(s.kills)) +
      tile(T('camp.perHour'), s.ms ? yieldText({ seals: s.seals / hours, xp: s.xp / hours }) : '—'));
    setHTML('campLog', camp.log.map(campLine).join('') || '<li class="muted">' + T('camp.logEmpty') + '</li>');
    $('campLootBox').hidden = !camp.relics.length;
    setHTML('campLoot', camp.relics.map((id) => '<li>' + kitTag('relic', id) + '<button type="button" class="small" data-loot="' + id + '"' + (M.canEquip(chron) && M.activeHero(chron).relic !== id ? '' : ' disabled') + '>' + T('camp.equip') + '</button></li>').join('') + (M.canEquip(chron) || !M.activeHero(chron) ? '' : '<li class="muted">' + T('camp.equipLocked') + '</li>'));
  }

  function onCampClick(ev) {
    const camp = chron.camp;
    const b = ev.target.closest('button');
    if (!b) return;
    if (b.dataset.act === 'recruit') goRecruit();
    if (b.dataset.zone) {
      campZone = Number(b.dataset.zone);
      redrawFocused('zoneList', '[data-zone="' + b.dataset.zone + '"]');
    }
    if (b.dataset.lethal) {
      camp.lethal = b.dataset.lethal === '1';
      save();
      redrawFocused('zoneView', '[data-lethal="' + b.dataset.lethal + '"]');
    }
    if (b.dataset.loot && M.equipLoot(chron, b.dataset.loot)) {
      heroChanged();
      renderStory();
      A.stamp();
      toast(T('camp.equipped', { ad: M.activeHero(chron).name, relic: nameOf('relic', b.dataset.loot) }));
    }
    if (b.dataset.act !== 'hunt') return;
    if (campBusy && camp.zone === campZone) {
      camp.running = false;
      campSkip = true;
    } else {
      camp.zone = campZone;
      M.startCamp(chron, Date.now());
      campLoop();
      $('campBattle').scrollIntoView({ behavior: reducedMotion ? 'auto' : 'smooth', block: 'nearest' });
    }
    save();
    renderCampDot();
    redrawFocused('zoneView', '[data-act="hunt"]');
  }

  function renderCampDot() {
    $('storyDot').hidden = $('campDot').hidden = !campBusy;
  }

  /* Evrenin süresi dolana, av durdurulana dek ilerleme çubuğunu ve can barlarını yürütür. Süre saatten okunur; arka plandaki sekmede kaymaz. */
  async function campPhaseUntil(key, to, events, stopped) {
    const from = Date.now();
    campPhase = { key, from, to };
    let shown = null;
    while (Date.now() < to && !stopped()) {
      const share = (Date.now() - from) / (to - from);
      const ev = events && events[Math.min(events.length - 1, Math.floor(share * events.length))];
      if (ev && ev !== shown) arenaCamp.frame(shown = ev);
      $('campBar').style.transform = 'scaleX(' + share + ')';
      $('campStatus').textContent = T(key, { n: dec(Math.max(0, to - Date.now()) / 1000, 1) });
      await sleep(Math.min(100, Math.max(0, to - Date.now())));
    }
    if (events) arenaCamp.frame(events[events.length - 1]);
    $('campBar').style.transform = 'scaleX(1)';
  }

  /* Av döngüsü sekmeden bağımsız sürer. Tarayıcı arka planda ya da uykuda zamanlayıcıyı kısarsa kaçan avlar topluca hesaplanır. */
  async function campLoop() {
    if (campBusy) return;
    const camp = chron.camp;
    campBusy = true;
    campSkip = false;
    renderCampDot();
    while (camp.running) {
      $('campStage').dataset.phase = 'rest';
      if (Date.now() < camp.lastSeen) await campPhaseUntil('camp.resting', camp.lastSeen, null, () => !camp.running);
      if (!camp.running) break;
      const now = Date.now();
      const late = now - camp.lastSeen;
      if (late > 3000) {
        const report = M.huntFor(chron, late, now);
        save();
        renderMode();
        if (late >= 5 * 60000 || report.end === 'death') whenFree(() => showCampReport(report));
        renderStory();
        continue;
      }
      const hero = JSON.parse(JSON.stringify(M.activeHero(chron)));
      const hunt = M.campHunt(chron);
      camp.lastSeen += hunt.fightMs + hunt.restMs;
      save(); /* sonuç gösterimden önce yazılır: sekmeyi kapatmak Kanlı Av'daki ölümü geri almaz */
      campSkip = false;
      $('campStage').dataset.phase = 'fight';
      arenaCamp.show(hero, hunt.foe);
      await campPhaseUntil('camp.fighting', now + hunt.fightMs, hunt.result.events, () => campSkip);
      renderMode();
      renderStory();
      if (hunt.relic) toast(T('camp.found', { ad: nameOf('relic', hunt.relic) }), true);
      else if (hunt.levels) toast(T('story.levelUp', { n: M.levelOf(hunt.hero.xp), sp: spNow(hunt.hero) }));
      if (hunt.end === 'retreat') toast(T('camp.retreated', { ad: hero.name }));
      if (hunt.end === 'death') { A.rebirth(); whenFree(() => showDeath(hunt.hero, hunt.legacy)); }
    }
    campBusy = false;
    renderCampDot();
    renderStory();
  }

  function showCampReport(r) {
    openReport('camp.report', () => {
      const time = r.minutes >= 60 ? T('away.hours', { h: Math.floor(r.minutes / 60), m: r.minutes % 60 }) : T('away.minutes', { m: r.minutes });
      const foe = r.foe && esc(M.say(M.zoneOf(r.foe.z).foes[r.foe.i].name));
      return '<div class="report"><div class="file-strip"><span class="file-no">' + T('camp.reportFile') + '</span>' + (r.end === 'death' ? stamp(T('autopsy.stamp'), 'dead') : '') + '</div><h3>' + T('camp.report') + '</h3><p>' + T('camp.reportText', { ad: esc(r.hero.name), zone: esc(M.say(M.zoneOf(r.zone).name)) }) + '</p>' +
        '<div class="tiles">' + tile(T('camp.time'), time) + tile(T('camp.kills'), fmt(r.kills)) + tile(T('story.seals'), '+' + fmt(r.seals)) + tile('XP', '+' + fmt(r.xp)) + '</div>' +
        (r.levels ? '<p>' + T('camp.levels', { n: r.levels, lv: M.levelOf(r.hero.xp) }) + '</p>' : '') +
        (r.relics.length ? '<div class="f-chips">' + r.relics.map((id) => kitTag('relic', id)).join('') + '</div>' : '') +
        (r.end === 'retreat' ? '<p class="danger-line high">' + icon('bleed') + ' ' + T('camp.idleRetreat', { ad: foe }) + '</p>' : r.end === 'death' ? '<p class="danger-line deadly">' + icon('death') + ' ' + T('camp.awayDeath', { ad: esc(r.hero.name), foe, n: fmt(r.legacy) }) + '</p>'
          : r.fights >= M.CAMP.hunt.offline.maxFights ? '<p class="hint">' + T('camp.maxed', { n: r.fights }) + '</p>' : '') +
        '<div class="actions"><button type="button" class="primary" data-report="close">' + T('camp.back') + '</button>' + (r.end === 'death' ? '<button type="button" data-report="file">' + T('death.file') + '</button>' : '') + '</div></div>';
    }, (act) => {
      if (act === 'file') { openCard(r.hero); return; }
      $('modal').close();
      openTab('story');
      if (!storyBusy) openStoryTab('camp');
    });
  }

  /* ================================================================ BAŞLATMA */
  function openTab(id) {
    document.querySelectorAll('[data-tab]').forEach((b) => {
      if (b.dataset.tab === id) b.setAttribute('aria-current', 'page'); else b.removeAttribute('aria-current');
      $('tab-' + b.dataset.tab).hidden = b.dataset.tab !== id;
    });
  }

  function renderSpeed() {
    document.querySelectorAll('[data-speed]').forEach((b) => b.setAttribute('aria-pressed', Number(b.dataset.speed) === state.settings.speed));
  }

  function renderSound() {
    const on = state.settings.sound;
    $('btnSound').innerHTML = icon(on ? 'sound' : 'mute') + ' ' + T('sound.label');
    $('btnSound').setAttribute('aria-pressed', on);
    A.setEnabled(on);
  }

  function renderLangButtons() {
    document.querySelectorAll('[data-lang]').forEach((b) => b.setAttribute('aria-pressed', b.dataset.lang === I18N.lang()));
  }

  /* Sayfayı yenilemeden görünen her şeyi yeni dilde çizer; dönen çark, süren savaş ve yarım kalan düzenleme bozulmaz. */
  function switchLang(code) {
    if (code === I18N.lang()) return;
    I18N.setLang(code);
    state.settings.lang = code;
    save();
    renderStatic();
    renderWheelText();
    drawWheel(wheelNow.layerId, wheelNow.options);
    renderLayers();
    renderSaveButton();
    renderMode();
    redraws.forEach((redraw) => redraw());
    renderForge();
    renderRoster();
    renderBracket();
    renderHistory();
    renderEndless();
    renderAdventure();
    renderStory();
    [arenaRoster, arenaEndless, arenaAdventure, arenaStory, arenaCamp].forEach((arena) => arena.redraw());
    $('tooltip').dataset.shown = '';
    $('toast').classList.remove('show'); /* eski dilde kalmasın */
  }

  function renderStatic() {
    document.documentElement.lang = I18N.lang();
    translateStatic(document);
    renderLangButtons();
    renderSound();
    renderClassPicker();
  }

  function init() {
    document.title = D.name + ' v' + D.version;
    document.querySelector('.brand').innerHTML = esc(D.name) + ' <small>v' + D.version + '</small>';
    renderStatic();
    initTooltip();
    arenaRoster = createArena($('arenaRoster'));
    arenaEndless = createArena($('arenaEndless'));
    arenaAdventure = createArena($('arenaAdventure'));
    arenaStory = createArena($('arenaStory'));
    arenaCamp = createArena($('arenaCamp'));

    document.querySelectorAll('[data-tab]').forEach((b) => b.addEventListener('click', () => openTab(b.dataset.tab)));
    document.querySelectorAll('[data-speed]').forEach((b) => b.addEventListener('click', () => {
      state.settings.speed = Number(b.dataset.speed);
      save();
      renderSpeed();
    }));
    document.querySelectorAll('[data-lang]').forEach((b) => b.addEventListener('click', () => switchLang(b.dataset.lang)));
    document.querySelectorAll('[data-size]').forEach((b) => b.addEventListener('click', () => {
      tourSize = Number(b.dataset.size);
      document.querySelectorAll('[data-size]').forEach((x) => x.setAttribute('aria-pressed', x === b));
    }));

    $('modalClose').innerHTML = icon('close');
    $('btnSound').addEventListener('click', () => {
      state.settings.sound = !state.settings.sound;
      save();
      renderSound();
    });
    $('btnExport').addEventListener('click', exportSave);
    $('btnImport').addEventListener('click', () => $('importFile').click());
    $('importFile').addEventListener('change', (ev) => {
      const file = ev.target.files[0];
      ev.target.value = ''; /* aynı dosya yeniden seçilebilsin */
      if (file) importSave(file);
    });

    $('btnSpin').addEventListener('click', () => spin(false));
    $('btnAutoSpin').addEventListener('click', () => spin(true));
    $('btnQuick').addEventListener('click', quickGenerate);
    $('btnSave').addEventListener('click', saveCreated);

    document.querySelectorAll('[data-mode]').forEach((b) => b.addEventListener('click', () => setMode(b.dataset.mode)));
    $('chapterList').addEventListener('click', (ev) => {
      const b = ev.target.closest('[data-chapter]');
      if (!b) return;
      const first = (Number(b.dataset.chapter) - 1) * 8 + 1;
      selectStage(Math.min(first + 7, Math.max(first, chron.cleared + 1))); /* bölümün sıradaki aşaması */
      $('chapterList').querySelector('[aria-current]').focus();
    });
    $('chapterView').addEventListener('click', (ev) => {
      if (ev.target.closest('[data-act="enter"]')) enterStage();
      const b = ev.target.closest('[data-stage]');
      if (!b) return;
      selectStage(Number(b.dataset.stage));
      $('chapterView').querySelector('[data-stage="' + b.dataset.stage + '"]').focus();
    });
    document.querySelectorAll('[data-story]').forEach((b) => b.addEventListener('click', () => openStoryTab(b.dataset.story)));
    $('story-camp').addEventListener('click', onCampClick);
    $('trainView').addEventListener('click', onTrainClick);
    $('altarView').addEventListener('click', onAltarClick);
    $('storyHero').addEventListener('click', onHeroClick);
    $('storyRoster').addEventListener('click', onHeroClick);
    $('morgueList').addEventListener('click', (ev) => {
      const b = ev.target.closest('[data-grave]');
      if (b) openCard(findChar(b.dataset.grave));
    });

    document.querySelectorAll('[data-bench]').forEach((b) => b.addEventListener('click', () => openBench(b.dataset.bench)));
    $('forgeForm').addEventListener('input', onForgeInput);
    $('forgeForm').addEventListener('change', onForgeChange);
    $('forgeForm').addEventListener('click', onForgeClick);
    $('forgeForm').addEventListener('submit', (ev) => ev.preventDefault());
    document.querySelectorAll('.filters').forEach((box) => box.addEventListener('click', onFilterClick));
    document.querySelectorAll('[data-board]').forEach((b) => b.addEventListener('click', () => {
      endlessBoard = b.dataset.board;
      renderEndless();
    }));

    $('rosterGrid').addEventListener('click', onRosterClick);
    $('rosterSort').addEventListener('change', renderRoster);
    $('codeForm').addEventListener('submit', addByCode);
    $('btnDuel').addEventListener('click', playDuel);
    $('btnTourStart').addEventListener('click', startTournament);
    $('btnTourNext').addEventListener('click', () => playTournament(false));
    $('btnTourAll').addEventListener('click', () => playTournament(true));

    $('btnEndless').addEventListener('click', toggleEndless);
    $('endlessPick').addEventListener('change', syncButtons);
    $('btnAdvToggle').addEventListener('click', toggleAdventure);
    $('btnAdvRebirth').addEventListener('click', onEarlyRebirth);
    $('evoTree').addEventListener('click', onEvolutionClick);
    $('advElement').addEventListener('click', onElementClick);
    $('advAutopsy').addEventListener('click', (ev) => { if (ev.target.closest('[data-act="killer"]')) openCard(state.adventure.autopsy.foe); });

    $('modalClose').addEventListener('click', () => $('modal').close());
    $('modalBack').addEventListener('click', goBack);
    $('modal').addEventListener('close', () => {
      trail.length = 0;
      modalCard = null;
      hideTip();
      document.body.appendChild($('tooltip'));
    });
    $('modal').addEventListener('click', (ev) => { if (ev.target === $('modal')) $('modal').close(); });

    const away = M.simulateOffline(state.adventure, state.roster, Date.now());
    const awayCamp = M.campOffline(chron, Date.now());
    if (away || awayCamp) save();

    /* Bedeli ödenmiş çark sayfa kapanınca yarım kaldıysa aday burada tamamlanır; ne Mühür yanar ne de çark bedava yeniden döner. */
    if (chron.pending) {
      const c = M.enlist(chron, G.generate(null, chron.roster, G.computeUnlocks(chron.cleared)));
      save();
      toast(T('toast.pending', { ad: c.name }));
    }

    renderSpeed();
    resetDraft();
    drawStory();
    startForge(G.generate());
    renderRoster();
    renderHistory();
    renderEndless();
    arenaAdventure.show(M.adventurer(state.adventure), state.adventure.foe);
    renderAdventure();
    /* Yazı tipi sonradan gelir; gelince kadran onunla yeniden çizilir. */
    document.fonts.addEventListener('loadingdone', () => { if (!spinning) drawWheel(wheelNow.layerId, wheelNow.options); });
    if (away) showAwayReport(away);
    if (awayCamp) whenFree(() => showCampReport(awayCamp));
    if (state.adventure.auto) adventureLoop();
    if (chron.camp.running) campLoop();
  }

  PI.ui = { init, openTab };
  init();
})(window.ProjectIdle);
