/* sigils.js — v3.1
 * Çizim takımı: tek çizgi kalınlığında simgeler ve karakterlere özgü lonca mühürleri. Yalnızca SVG metni üretir, DOM'a dokunmaz.
 *
 *   icon(ad)               24'lük kutuda satır içi simge; boyutunu ve rengini çevresindeki metinden alır
 *   charSigil(char, size)  100'lük kutuda mühür; aynı karakter her zaman aynı mührü alır, eksik taslakta yalnızca bilinen katmanlar çizilir
 *
 * "<" ile başlamayan çizimler tek bir path'in d özelliğidir. */
(function (PI) {
  'use strict';
  const D = PI.data;

  /* ---------------------------------------------------------------- SİMGELER (24 × 24) */
  const SHIELD = 'M12 3l7 3v6c0 4-3 7-7 9-4-2-7-5-7-9V6z';
  const DROP = 'M12 3 6.8 12a6 6 0 1 0 10.4 0z';
  const SPEAKER = 'M4 9v6h4l5 4V5L8 9z';
  const ICONS = {
    /* Statlar */
    hp: 'M12 20 4 12V7l3-3h2l3 3 3-3h2l3 3v5z',
    str: 'M20 4 9 15M20 4h-4M20 4v4M6 12l6 6M8.5 15.5 4 20',
    def: SHIELD + 'M12 3v18M5 11h14',
    spd: 'M4 5l7 7-7 7M12 5l7 7-7 7',
    /* Elementler */
    fire: 'M12 3c1 4 5 6 5 11a5 5 0 0 1-10 0c0-2 1-3 2-4 0 2 1 3 2 3 1-3-1-6 1-10z',
    water: DROP + 'M9 15.5c2 1.5 4 1.5 6 0',
    nature: 'M5 19C5 10 10 5 19 5c0 9-5 14-14 14zM5 19l9-9M9.5 14.5V10M9.5 14.5H14',
    light: '<circle cx="12" cy="12" r="4"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3M5 5l2 2M17 17l2 2M19 5l-2 2M7 17l-2 2"/>',
    dark: 'M19 15A8 8 0 1 1 10 4a7 7 0 0 0 9 11z',
    neutral: '<circle cx="12" cy="12" r="8"/><path d="M4 12h16"/>',
    /* Durum etkileri */
    burn: 'M13 3l3 6-1 3 3-1-2 7H8L6 11l3 1-1-4zM5 21h14',
    poison: 'M9 3h6M10 3v6l-5 9 1 3h12l1-3-5-9V3M8 14h8',
    bleed: 'M9 3 5.6 9.5a4 4 0 1 0 6.8 0zM17 12l-2.2 4.5a2.6 2.6 0 1 0 4.4 0z',
    stun: 'M12 3v5M12 16v5M3 12h5M16 12h5M6 6l3 3M15 15l3 3M18 6l-3 3M9 15l-3 3',
    armorBreak: SHIELD + 'M13 4l-3 6 4 2-3 8',
    chill: 'M12 3v18M4.2 7.5l15.6 9M19.8 7.5l-15.6 9M9.5 4.5 12 7l2.5-2.5M9.5 19.5 12 17l2.5 2.5',
    /* Sicil ve Atölye */
    sp: 'M12 3v18M7 21h10M4 7h16M6 7l-3 8h6zM18 7l-3 8h6z',
    forge: 'M4 7h16v4c-4 0-6 1-6 4h2v5H8v-5h2c0-3-3-4-6-4z',
    warn: 'M12 3l10 18H2zM12 9v6M12 17v2',
    dice: 'M4 4h16v16H4zM8 8h1M15 8h1M12 12h.5M8 16h1M15 16h1',
    /* Kayıt türleri */
    boss: 'M4 19h16M5 15 3 6l5 4 4-6 4 6 5-4-2 9z',
    synergy: 'M9 5l6 7-6 7-6-7zM15 5l6 7-6 7-6-7z',
    relic: 'M6 21h12M8 21V10l4-7 4 7v11M12 10v7M10 12.5h4',
    weakness: 'M12 3l9 9-9 9-9-9zM12 3l-2 6 4 3-3 4 1 5',
    chaos: 'M12 12a1.5 1.5 0 0 1 3 0 3.5 3.5 0 0 1-7 0 5.5 5.5 0 0 1 11 0 7.5 7.5 0 0 1-15 0',
    talent: 'M8 3v18M8 6l8 6-8 6',
    lineage: 'M12 21v-8M12 13 6 8V3M12 13l6-5V3M12 9V3',
    essence: 'M12 3l6 6-6 12L6 9zM6 9h12',
    /* Lonca Kroniği */
    chronicle: 'M6 3h12v15a3 3 0 0 1-3 3H6a3 3 0 0 0 3-3V3M9 8h6M9 12h6M3 18h6M3 18a3 3 0 0 0 3 3',
    wheel: '<circle cx="12" cy="13" r="8"/><path d="M12 5v16M4 13h16M6.4 7.4l11.2 11.2M17.6 7.4 6.4 18.6M10 1h4l-2 4z"/>',
    lock: 'M5 11h14v10H5zM8 11V7a4 4 0 0 1 8 0v4M12 15v3',
    seal: '<circle cx="12" cy="10" r="7"/><circle cx="12" cy="10" r="3"/><path d="M8 16l-2 6 6-2 6 2-2-6"/>',
    morgue: 'M8 2h8l4 7-3 13H7L4 9zM12 7v8M9 10h6',
    altar: 'M3 21h18M6 21v-6h12v6M4 15h16M12 11c-3-2-1-4 0-8 1 4 3 6 0 8z',
    camp: 'M12 4 3 20h18zM12 4l-2-2M12 4l2-2M12 11l-4 9M12 11l4 9',
    train: 'M3 12h18M6 7v10M9 5v14M15 5v14M18 7v10',
    map: 'M4 6l5-2 6 2 5-2v14l-5 2-6-2-5 2zM9 4v14M15 6v14',
    prestige: '<circle cx="12" cy="12" r="9"/><path d="M12 3l-2 6 4 3-3 4 1 5M3 12h5M16 12h5"/>',
    /* Arayüz */
    sound: SPEAKER + 'M16 9a4 4 0 0 1 0 6M18.5 6a8.5 8.5 0 0 1 0 12',
    mute: SPEAKER + 'M16 9l5 6M21 9l-5 6',
    copy: 'M9 9h11v11H9zM15 9V4H4v11h5',
    back: 'M20 12H4M10 6l-6 6 6 6',
    close: 'M5 5l14 14M19 5 5 19',
    /* Savaş tutanağı */
    hit: 'M4 4l12 12M4 4h3M4 4v3M13 18l5-5M15.5 15.5 20 20M20 4 8 16M20 4h-3M20 4v3M11 18l-5-5M8.5 15.5 4 20',
    crit: 'M12 2l2 7 7-3-5 6 6 4-7-.5L14 22l-3-6-7 3 4-6-6-4 7 .5z',
    dodge: 'M3 8h11a3 3 0 1 0-3-3M3 12h16M3 16h11a3 3 0 1 1-3 3',
    voided: '<circle cx="12" cy="12" r="8"/><path d="M6.5 6.5l11 11"/>',
    drain: DROP,
    shield: SHIELD,
    death: 'M7 18v-3c-2-1-3-3-3-5a8 7.5 0 0 1 16 0c0 2-1 4-3 5v3h-3v3h-4v-3zM8 9h3v3H8zM13 9h3v3h-3z',
    trophy: 'M7 4h10v5a5 5 0 0 1-10 0zM7 6H4c0 3 1 5 3 5M17 6h3c0 3-1 5-3 5M12 14v5M8 20h8',
    mimic: 'M5 5h14v7c0 5-4 8-7 8s-7-3-7-8zM8 10h3M13 10h3M9 15h6',
    cry: 'M4 10v4h3l9 5V5l-9 5zM7 14l1 6h3l-1-4M19 9v6',
    bond: '<circle cx="9" cy="12" r="6"/><circle cx="15" cy="12" r="6"/>',
    collapse: 'M4 21h16M7 21V9l3 2 2-3 2 2 3-3v14M4 4h7M14 4h6',
    rebirth: 'M19 12a7 7 0 1 1-2.5-5.4M17 2v5h-5',
    /* Soy aileleri */
    cosmic: '<circle cx="12" cy="12" r="3"/><ellipse cx="12" cy="12" rx="10" ry="4" transform="rotate(-30 12 12)"/>',
    tech: '<circle cx="12" cy="12" r="3"/><path d="M12 3v3M12 18v3M3 12h3M18 12h3M5.6 5.6l2.2 2.2M16.2 16.2l2.2 2.2M18.4 5.6l-2.2 2.2M7.8 16.2l-2.2 2.2"/><circle cx="12" cy="12" r="6"/>',
    blood: DROP + 'M12 9v6',
    wild: 'M5 3c0 8 2 13 5 18M11 3c0 8 1 13 3 18M17 3c0 8 1 13 2 18',
    sacred: '<ellipse cx="12" cy="6" rx="7" ry="3"/><path d="M12 12v9M8 13l-3 7M16 13l3 7"/>',
    shadow: '<circle cx="12" cy="12" r="8"/><path d="M15 4.6a8.5 8.5 0 0 0 0 14.8"/>',
    arcane: 'M12 2v20M12 5l6 4-6 4M12 11l-6 4 6 4',
    martial: 'M12 2l2 3v10h-4V5zM7 15h10M12 15v6M10 21h4',
    /* Evrimler */
    adaptation: 'M7 3c0 6 10 6 10 12 0 3-2 4-2 6M17 3c0 6-10 6-10 12 0 3 2 4 2 6M9 6h6M8 16h8',
    foundation: 'M3 21h18M5 21V10M10 21V10M14 21V10M19 21V10M3 10l9-6 9 6z',
    slot: 'M12 3l9 9-9 9-9-9zM12 8v8M8 12h8',
    dual: 'M9 4v16M15 4v16M5 4h14M5 20h14',
    element: 'M12 4l9 16H3zM7.5 12h9',
    haste: 'M6 3h12M6 21h12M7 3c0 7 10 11 10 18M17 3c0 7-10 11-10 18',
    echo: 'M12 12c-2-4-4-5-5.5-5a5 5 0 0 0 0 10c1.5 0 3.5-1 5.5-5s4-5 5.5-5a5 5 0 0 1 0 10c-1.5 0-3.5-1-5.5-5z',
    /* Yadigârlar */
    r_fists: 'M5 11h14v6l-3 4H8l-3-4zM5 11V7h3.5v4M8.5 11V5H12v6M12 11V5h3.5v6M15.5 11V7H19v4',
    r_cleaver: 'M4 4h13v9H4zM17 9h4M7 7h.5M14 13l6 7',
    r_potlid: 'M3 17c0-6 4-9 9-9s9 3 9 9zM10 8V5h4v3M2 20h20',
    r_rustdagger: 'M12 2l3 5-3 8-3-8zM7 15h10M12 15v7',
    r_slingshot: 'M12 22v-9M12 13 6 8V3M12 13l6-5V3M6 4c3 4 9 4 12 0',
    r_wrench: 'M15 3a5 5 0 0 0-4 7l-8 8 3 3 8-8a5 5 0 0 0 7-5l-3 2-4-4z',
    r_branch: 'M5 21 19 3M10 14.5V8M13 11h6M8 17h7',
    r_flask: 'M10 2h4v4l4 4v11H6V10l4-4zM6 14h12',
    r_matches: 'M4 10h16v10H4zM4 14h16M9 10 7 4M15 10l2-6M6 4h2M16 4h2',
    r_beads: '<path d="M8 5a7.5 7.5 0 1 0 8 0M12 19v4"/><circle cx="8" cy="5" r="1.5"/><circle cx="16" cy="5" r="1.5"/><circle cx="4.5" cy="12" r="1.5"/><circle cx="19.5" cy="12" r="1.5"/>',
    r_mask: 'M4 5h16v7c0 5-4 9-8 9s-8-4-8-9zM8 10h4l-2 3zM15 11h2M9 17h6',
    r_bonedice: 'M12 2l9 5v10l-9 5-9-5V7zM3 7l9 5 9-5M12 12v10M12 7h.5M7 13.5v.5M17 13.5v.5',
    r_leadseal: '<circle cx="12" cy="9" r="6"/><path d="M9 14l-2 8 5-3 5 3-2-8M9.5 9h5M12 6.5v5"/>',
    r_spear: 'M12 22V9M12 9 9 6l3-5 3 5zM8 12h8M10 15h4',
    r_anchor: '<circle cx="12" cy="4.5" r="2"/><path d="M12 6.5V21M7 10h10M4 14c0 4 4 7 8 7s8-3 8-7M4 14l-1 3M20 14l1 3"/>',
    r_net: 'M12 3v18M3 12h18M5.6 5.6l12.8 12.8M18.4 5.6 5.6 18.4M12 7l3.5 1.5L17 12l-1.5 3.5L12 17l-3.5-1.5L7 12l1.5-3.5z',
    r_syringe: 'M15 4l5 5M17.5 6.5 14 10M10 6l8 8M12 8l-8 8v4h4l8-8M4 20l-2 2M8 12l2 2',
    r_mirrorshield: SHIELD + 'M9 8l3-2M8.5 13l6-5M11 16l4-3.5',
    r_bonesaw: 'M3 6h14l4 4v3H3zM4 13l1.5 3L7 13l1.5 3 1.5-3 1.5 3 1.5-3 1.5 3 1.5-3 1.5 3 1.5-3',
    r_horn: 'M3 7c2 9 8 13 17 12l1-5c-6 1-10-2-11-8zM3 7l7-1M15 13l-1 5',
    r_milktooth: 'M6 3h12c2 5-1 8-2 11l-4 8-4-8C7 11 4 8 6 3zM12 7v5',
    r_ragdoll: '<circle cx="12" cy="6" r="3.5"/><path d="M9 11h6l1 8H8zM9 12l-5 3M15 12l5 3M10 19v3M14 19v3M19 3l-6 11"/>',
    r_clockhand: '<circle cx="12" cy="12" r="9"/><path d="M12 12V5M12 12l4 3M12 3v1M21 12h-1M12 21v-1M3 12h1"/>',
    r_lantern: 'M9 5h6M12 5V2M7 8h10l1 10H6zM5 21h14M12 11v4M7 8l2-3M17 8l-2-3',
    r_meltingcrown: 'M4 14 3 5l5 4 4-6 4 6 5-4-1 9zM6 14v5M11 14v7M15 14v3M18 14v6',
    r_diary: 'M5 3h14v18H5zM8 3v18M11 8h5M11 12h5M11 16h2',
    r_spareheart: 'M7 3h10M8 3v3L6 9v12h12V9l-2-3V3M12 18l-3-3v-2h2l1 1 1-1h2v2z',
    r_errorcube: 'M12 2l9 5v10l-9 5-9-5V7zM3 7l9 5 9-5M12 12v10M14.5 14.5l4 2M18.5 13l-4 5',
    r_batcloak: 'M9 3h6l5 15-3-1-2 4-3-3-3 3-2-4-3 1zM9 3c1 2 5 2 6 0M12 9v9',
    r_bell: 'M12 2v2M12 4c-4 0-5 4-5 8l-3 6h16l-3-6c0-4-1-8-5-8zM10 18c0 4 4 4 4 0',
    r_dragonscale: 'M12 2l8 6v7l-8 7-8-7V8zM12 7l4 3v4l-4 4-4-4v-4zM12 2v5M4 8l4 2M20 8l-4 2',
    r_scythe: 'M6 22 17 4M17 4C11 1 5 3 2 9c4-3 8-3 13-1M11 13l3 2',
    r_pocketstar: 'M12 2l2.5 6.5H21l-5 4.5 2 7-6-4-6 4 2-7-5-4.5h6.5z',
    r_seed: 'M12 22c-5-3-7-7-4-13l4-4 4 4c3 6 1 10-4 13zM12 5V2M12 22V11M12 15l2-2',
    r_hourglass: 'M5 3h14M5 21h14M7 3v4l5 5-5 5v4M17 3v4l-5 5 5 5v4M12 9V6M10.5 7.5 12 6l1.5 1.5',
    r_eraser: 'M13 4l7 7-9 9H7l-4-4zM8 9l7 7M11 20h10',
    r_namelesssword: 'M12 2l2 3v10h-4V5zM6 15h12M12 15v5M10 20h4M12 6v6',
    r_offbutton: '<circle cx="12" cy="13" r="8"/><path d="M12 3v9"/>',
    r_inkwell: 'M6 10h12l2 11H4zM9 10V6h6v4M13 6l6-4M8 15h8',
    r_toetag: '<path d="M8 7h8l3 4v10H5V11zM12 7c0-3 4-2 4-5M8 15h8M8 18h5"/><circle cx="12" cy="10.5" r="1"/>',
    r_doorlesskey: '<circle cx="8" cy="8" r="5"/><path d="M11.5 11.5 21 21M17 17l3-3M14 14l2-2M8 6.5v3"/>',
    r_starash: 'M12 2l2 6 6-1-4 5 2 3M12 2l-2 6-6-1 4 5-2 3M3 19c3-3 6 1 9-1s6-1 9 1M6 22h12',
    r_wheelspoke: 'M4 20 14 10M16 8l4-4M12 9l3 1 0 3M20 12a8 8 0 0 1-8 8M12 4a8 8 0 0 0-8 8M3 21l3-1-2-2z',
    r_emptyglove: 'M7 21h9v-5l3-5-2-2-3 3V4h-2v6M12 10V3h-2v7M10 10V5H8v8l-3-2-1 2 3 4zM7 18h9'
  };

  const draw = (body) => (body[0] === '<' ? body : '<path d="' + body + '"/>');
  const icon = (name) => (ICONS[name]
    ? '<svg class="ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="square" stroke-linejoin="miter" aria-hidden="true">' + draw(ICONS[name]) + '</svg>'
    : '');

  /* ---------------------------------------------------------------- IRK ARMALARI (48 × 48) */
  const CRESTS = {
    human: 'M18 22h12l-3 20h-6zM16 22h16M24 4c2 6 7 7 5 14H19c-2-7 4-7 5-14z',
    orc: 'M10 12l14-5 14 5-2 16-6 4v6l-6 4-6-4v-6l-6-4zM15 20l7 3M33 20l-7 3M18 34l-3-10M30 34l3-10M21 37h6',
    elf: 'M24 4v40M24 4c10 8 12 18 0 28-12-10-10-20 0-28zM17 41l7-6 7 6M24 14l5-3M24 20l6-3M24 14l-5-3M24 20l-6-3',
    dwarf: 'M13 6h22v12H13zM21 18v24M27 18v24M8 42h32M13 12h22M18 32h12',
    goblin: 'M2 15l13 3c3-7 15-7 18 0l13-3-11 10c0 9-5 15-11 15s-11-6-11-15zM16 24l5 2M32 24l-5 2M18 32l2 3 4-3 4 3 2-3',
    undead: 'M12 22a12 13 0 0 1 24 0c0 5-2 7-4 9v8H16v-8c-2-2-4-4-4-9zM17 20h5v6h-5zM26 20h5v6h-5zM21 39v-5M27 39v-5M24 9l-2 5 3 3',
    lizard: 'M3 24l21-15 21 15-21 15zM24 13c6 7 6 15 0 22-6-7-6-15 0-22zM24 3v6M24 39v6M10 9l4 6M38 9l-4 6M10 39l4-6M38 39l-4-6',
    siren: 'M12 6c-5 14 3 24 12 24S41 20 36 6M24 6v37M18 8v20M30 8v20M12 6h24M16 43h16',
    fungus: 'M5 25C5 12 13 5 24 5s19 7 19 20zM18 25l-3 18h18l-3-18M13 18h5M24 12h5M32 19h4M21 32v6M27 32v6',
    slime: 'M6 41c0-10 5-12 7-21 1-7 5-12 11-12s10 5 11 12c2 9 7 11 7 21zM18 24v4M30 24v4M19 34c3 2 7 2 10 0M12 41v-4M36 41v-4',
    crowfolk: 'M4 27l14-7c2-8 8-12 14-10 7 2 9 11 7 19l-4 13H21l-4-13zM17 29l3-9M29 19h3M21 42l7-10 3 6 5-5',
    centaur: 'M10 6v17a14 16 0 0 0 28 0V6M17 6v17a7 9 0 0 0 14 0V6M10 6h7M31 6h7M24 45V14M20 18l4-5 4 5M12 27h.5M36 27h-.5',
    werewolf: 'M7 4l9 9h16l9-9-2 21-15 18L9 25zM15 21l6 4M33 21l-6 4M20 33h8l-4 4zM24 13v9',
    golem: 'M13 5h22v13l5 4v21H8V22l5-4zM16 20h6v4h-6zM26 20h6v4h-6zM17 34h14M24 5v9M13 18h22M20 34v4M28 34v4',
    vampire: 'M3 17c8-7 14-4 21-1 7-3 13-6 21 1-6 15-13 19-21 19S9 32 3 17zM13 20l3 12 5-10M35 20l-3 12-5-10M24 36v8M20 6l4 5 4-5',
    bloodmage: 'M24 3 11 23a15.5 15.5 0 1 0 26 0zM24 17l10 17H14zM24 34v-7M19 29h10',
    cyborg: 'M24 5h9l5 9v15l-6 14h-8zM24 5c-9 0-13 6-13 15s4 18 13 23M29 17h5v5h-5zM15 22h5M28 29h10M28 34h7M20 5v6',
    parasite: 'M24 3v42M24 11c-9 0-15 4-15 11M24 11c9 0 15 4 15 11M24 20c-7 0-12 4-12 11M24 20c7 0 12 4 12 11M24 29c-5 0-8 3-8 9M24 29c5 0 8 3 8 9',
    puppet: 'M7 7h34M24 3v8M11 7v18M37 7v18M24 11v8M18 19h12v12H18zM18 31l-4 12M30 31l4 12M11 25l7 2M37 25l-7 2M22 24v1M26 24v1M21 28h6',
    djinn: 'M17 44h14l4-12H13zM24 32c-12-6 8-10 0-17-4-4 4-6 0-12M19 32h10M8 36h5M35 36h5M10 38l5 2',
    gargoyle: 'M24 9l5 7-5 23-5-23zM19 16C12 7 6 10 2 8c1 13 7 21 18 21M29 16c7-9 13-6 17-8-1 13-7 21-18 21M16 44h16M8 12l9 10M40 12l-9 10',
    frostgiant: 'M24 3v42M6 13.5l36 21M42 13.5l-36 21M24 11l-5-4M24 11l5-4M24 37l-5 4M24 37l5 4M24 17l6 3.5v7L24 31l-6-3.5v-7z',
    shadow: '<circle cx="24" cy="24" r="19"/><path d="M9 24c7-9 23-9 30 0-7 9-23 9-30 0zM24 18v12M21 24l3-6 3 6-3 6z"/>',
    dragonkin: 'M5 2l11 13h16L43 2l-4 20-6 7-3 14H18l-3-14-6-7zM16 22l6 3M32 22l-6 3M21 37l3 2 3-2M24 15v9M12 12l2 8M36 12l-2 8',
    demon: 'M9 3C5 13 10 18 16 18h16c6 0 11-5 7-15 9 12 2 19-2 21l-4 12-9 9-9-9-4-12C7 22 0 15 9 3zM17 25l5 3M31 25l-5 3M20 35h8',
    chronoling: 'M11 4h26M11 44h26M14 4c0 14 20 26 20 40M34 4c0 14-20 26-20 40M24 28v8M19 40h10M17 10h14',
    glitch: 'M6 7h15v9H6zM26 7h16v14H26zM6 21h9v8H6zM20 26h11v7H20zM6 34h9v8H6zM36 26h6v16H25M15 25h5M21 11h5',
    starborn: '<path d="M24 2l4 12 12-6-6 12 12 4-12 4 6 12-12-6-4 12-4-12-12 6 6-12L2 24l12-4L8 8l12 6z"/><circle cx="24" cy="24" r="5"/>',
    mechangel: '<ellipse cx="24" cy="6" rx="8" ry="3"/><path d="M19 14h10v20l-5 9-5-9zM19 20h10M24 25v8M19 18 5 9M19 24 2 19M19 30 4 30M29 18l14-9M29 24l17-5M29 30h15"/>',
    fallen: 'M13 8a11 4 0 0 1 15-3M35 9a11 4 0 0 1-13 3M24 14v29M24 20C15 20 9 28 7 42c6-7 11-10 17-10M24 20c9 0 15 8 17 22-6-7-11-10-17-10M20 40l4 4 4-4',
    titan: 'M2 42 17 13l7 11 7-16 15 34zM17 13l-3 13 5 5M31 8l3 16-6 7M10 42l7-9 7 9 7-9 7 9M24 24v7',
    cosmic: '<circle cx="24" cy="24" r="5"/><ellipse cx="24" cy="24" rx="21" ry="7"/><ellipse cx="24" cy="24" rx="21" ry="7" transform="rotate(60 24 24)"/><ellipse cx="24" cy="24" rx="21" ry="7" transform="rotate(120 24 24)"/>',
    /* Adventure'ın Gezgin'i: ırkı yoktur, pusula taşır */
    wanderer: '<circle cx="24" cy="24" r="15"/><path d="M24 3v8M24 37v8M3 24h8M37 24h8M24 12l5 12-5 12-5-12zM19 24h10"/>'
  };

  /* ---------------------------------------------------------------- NADİRLİK ÇERÇEVELERİ (100 × 100) */
  const at = (angle, r) => (50 + r * Math.cos(angle)).toFixed(1) + ' ' + (50 + r * Math.sin(angle)).toFixed(1);
  /* n eşit aralıklı ışın; radius(i) → [iç, dış] */
  const spokes = (n, radius) => Array.from({ length: n }, (_, i) => {
    const [from, to] = radius(i);
    const a = i / n * Math.PI * 2 - Math.PI / 2;
    return 'M' + at(a, from) + 'L' + at(a, to);
  }).join('');
  const polygon = (n, r, turn) => 'M' + Array.from({ length: n }, (_, i) => at((i + (turn || 0)) / n * Math.PI * 2 - Math.PI / 2, r)).join('L') + 'z';
  const arc = (r, from, to) => 'M' + at(from, r) + 'A' + r + ' ' + r + ' 0 ' + (to - from > Math.PI ? 1 : 0) + ' 1 ' + at(to, r);
  const ring = (r) => '<circle cx="50" cy="50" r="' + r + '"/>';

  const FRAMES = {
    common: () => ring(44),
    rare: () => draw(polygon(8, 47, 0.5) + polygon(8, 41, 0.5)),
    epic: () => ring(47) + ring(40) + draw(spokes(48, (i) => [i % 4 ? 44 : 40, 47])),
    legendary: () => ring(39) + ring(36) + draw(spokes(32, (i) => [39, i % 2 ? 43 : i % 8 ? 46 : 49])),
    mythic: (w) => '<path stroke-width="' + w * 3 + '" d="' + arc(43, -2.2, 0.35) + arc(43, 0.95, 2.6) + arc(43, 3, 3.75) + '"/>' +
      draw(arc(38, -0.4, 4.4) + 'M2 13V2h11M87 2h11v11M98 87v11H87M13 98H2V87')
  };

  /* Kimlikten türeyen sabit rastgelelik (FNV-1a + xorshift); Math.random'a dokunmaz. */
  function seeded(text) {
    let h = 2166136261;
    for (const ch of String(text)) h = Math.imul(h ^ ch.codePointAt(0), 16777619);
    return () => {
      h ^= h << 13; h ^= h >>> 17; h ^= h << 5;
      return (h >>> 0) / 4294967296;
    };
  }

  /* İnce yardımcı çizgiler: kimliğe göre köşe sayısı, atlama adımı ve dönüşü değişen bir yıldız çokgen */
  function guides(id) {
    const next = seeded(id);
    const n = 5 + Math.floor(next() * 7);
    const step = 2 + Math.floor(next() * (Math.ceil(n / 2) - 2));
    const turn = next();
    const points = Array.from({ length: n }, (_, i) => at((i + turn) / n * Math.PI * 2, 35));
    return points.map((p, i) => 'M' + p + 'L' + points[(i + step) % n]).join('');
  }

  const find = (list, id) => list.find((x) => x.id === id);
  const FRAME_COLOR = '#5d9c7e'; /* nadirliği olmayan Gezgin */

  /* char: { id, race, lineageFamily, element, rarity }. size pikseldir; küçük mühürde ayrıntı azalır, çizgi görünür kalınlığını korur. */
  function charSigil(char, size) {
    const race = find(D.races, char.race);
    const rarity = find(D.rarities, char.rarity);
    const element = find(D.elements, char.element);
    const family = char.lineageFamily || (race && race.family);
    const crest = race ? race.id : char.id && !rarity ? 'wanderer' : '';
    const detailed = size >= 40;
    const w = (size >= 70 ? 1.3 : 1.1) * 100 / size;
    const box = '<svg class="sigil" width="' + size + '" height="' + size + '" viewBox="0 0 100 100" fill="none" stroke-width="' + w.toFixed(2) + '" stroke-linejoin="miter" aria-hidden="true">';
    const mark = (scale) => (crest ? '<g stroke="#e7dfd0" stroke-width="' + (w / scale).toFixed(2) + '" transform="translate(' + (50 - 24 * scale) + ' ' + (50 - 24 * scale) + ') scale(' + scale + ')">' + draw(CRESTS[crest]) + '</g>' : '');
    if (!detailed) return box + mark(1.9) + '</svg>';
    const tone = element ? element.color : '#696154';
    /* Aile damgası çerçevenin altına oturur; küçük mühürde okunmayacağı için çizilmez. */
    const badge = family && size >= 70 ? '<circle cx="50" cy="88" r="10" fill="#0e0d0b" stroke="' + find(D.lineages, family).color + '"/><g stroke="' + find(D.lineages, family).color + '" stroke-width="' + (w * 1.7).toFixed(2) + '" transform="translate(43 81) scale(.58)">' + draw(ICONS[family]) + '</g>' : '';
    return box +
      (char.id ? '<path stroke="' + tone + '" stroke-opacity=".6" stroke-width="' + (w * 0.7).toFixed(2) + '" d="' + guides(char.id) + '"/>' : '') +
      (element ? '<g stroke="' + tone + '">' + ring(33) + '</g>' : '') +
      (crest ? '<circle cx="50" cy="50" r="25" fill="#0e0d0b"/>' + mark(1.06) : '') +
      '<g stroke="' + (rarity ? rarity.color : crest ? FRAME_COLOR : '#4a4236') + '">' + (FRAMES[char.rarity] || FRAMES.common)(w) + '</g>' + badge + '</svg>';
  }

  PI.sigils = { icon, charSigil, ICONS, CRESTS };
})(window.ProjectIdle);
