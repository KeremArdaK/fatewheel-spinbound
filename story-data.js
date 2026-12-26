/* story-data.js — v3.1
 * Lonca Kroniği: 12 bölüm x 8 aşama = 96 aşama. Yalnızca veri içerir; kuralları generator.js (kilitler) ve modes.js (savaş, ödül, ölüm) okur.
 *
 * YAZAR İÇİN KISA KILAVUZ
 *   Metinler { tr: 'Türkçesi', en: 'English' } biçimindedir. İki dilde aynı olan özel adlar tek metin olarak yazılabilir: name: 'Morto'
 *   Metin içinde kesme işareti için ’ kullan; düz ' işareti metni erken bitirir.
 *
 *   enemy   name, title, race, arch, element, talent, rarity, sp zorunlu; relic ve weakness isteğe bağlı.
 *           Kimlikler (race: 'goblin' gibi) data.js'teki id alanlarıdır. sp hedef güçtür, statlar ırk ve arketipe göre ona oturtulur.
 *           Bölüm Boss'larında ayrıca lore (dosyadaki hikâyesi) ve warCry (savaş narası) vardır.
 *   unlocks Aşama ilk kez geçilince açılanlar, "tür:kimlik" biçiminde. Kimlik yerine nadirlik ("talent:rare") o nadirliğin tamamını,
 *           "all" o türün tamamını açar. Türler: rarity, race, arch, element, talent, family (soy), relic, weakness, chaos, synergy,
 *           cap (stat tavanı: D, C, B, A, S, OMEGA) ve flag (altar, prestige).
 *           Bir katmanın (soy, yadigâr, zayıflık, kaos) ilk öğesi açılınca çarkı da açılır. */
window.ProjectIdle = window.ProjectIdle || {};

window.ProjectIdle.storyData = {
  /* ------------------------------------------------------------------ KURALLAR */
  spinCost: 30,                          /* canlı karakter varken yeni adayın Mühür bedeli; canlı karakter yoksa çark ücretsizdir */
  reward: { boss: 2.5, replay: 0.5 },    /* Boss aşamasının ve tekrar oynanan aşamanın ödül çarpanı */
  level: { xp: 20, sp: 10 },             /* L. seviyeden sonrakine xp x L gerekir; her seviye kahramana bu kadar SP ekler */
  legacy: { base: 5, perStage: 1 },      /* ölen kahramandan kalan Miras Mührü: base + geçtiği en yüksek aşama x perStage */
  statCaps: { F: [2, 2], D: [3, 3], C: [4, 5], B: [5, 6], A: [6, 7], S: [6, 9], OMEGA: [7, 10] }, /* açık kademe sayısı: [HP ve DEF, STR ve SPD] */

  /* ------------------------------------------------------------------ LONCA KAMPI
   * train   Talim: bir statın n. talimi xp + xpGrowth x n^power XP ve seals + n Mühür ister, statı gain kadar (kademe puanı; 0.032 yaklaşık 8 SP) büyütür.
   * ascend  Nadirlik Terfisi: varılacak nadirlik → gereken SP ve bedel. bonus: bütün statların çarpanı.
   * awaken  Boş yuvayı uyandırmanın Mühür bedeli.
   * altar   share: kurbanın gücünden alıcıya geçen pay. edge: kurban o statta üstünse payın çarpanı. slotFrom / purifyFrom: 2. yetenek yuvasının ve
   *         arındırmanın açıldığı bölüm.
   * hunt    Av başına ödül, bölümün aşama ödülünün payıdır. lethal: Kanlı Av'ın ödül çarpanı. msPerRound: savaş turunun süresi (ms).
   * ceiling Seviyelerden ve kurbanın özünden gelen SP, bölüm tavanının bu katında bekler; Story'de ilerleyince verilir. */
  camp: {
    ceiling: 1.1,
    train: { xp: 20, xpGrowth: 10, power: 1.5, seals: 3, gain: 0.032 },
    ascend: {
      bonus: 1.1,
      rare: { sp: 260, seals: 60, xp: 400 },
      epic: { sp: 480, seals: 120, xp: 1600 },
      legendary: { sp: 680, seals: 200, xp: 4000 },
      mythic: { sp: 850, seals: 320, xp: 8000 }
    },
    awaken: { lineage: 40, relic: 40, chaos: 30 },
    altar: {
      share: { common: 0.06, rare: 0.08, epic: 0.1, legendary: 0.12, mythic: 0.15 },
      edge: 1.5, slotFrom: 5, reroll: 0.5, purifyFrom: 8, purifySeals: 400
    },
    hunt: {
      seals: 0.03, xp: 0.04, lethal: 1.5, relicChance: 0.04,
      msPerRound: 450, fightMs: [3000, 5000], restMs: [1000, 3000],
      offline: { minMs: 60 * 1000, maxMs: 12 * 60 * 60 * 1000, maxFights: 500 }
    },
    /* Av bölgeleri bölümlerle aynı sıradadır; bölüm açılınca bölgesi de açılır. Her bölgede dört av vardır.
     * Avların SP'si bölümün hedefinin epey altındadır: kahraman bölgesinde uzun süre başıboş avlanabilsin. */
    zones: [
      {
        name: { tr: 'Gri Liman Devriyesi', en: 'Grey Harbor Patrol' },
        desc: { tr: 'Gece nöbeti. Fenerin yağı Lonca’dan, geri kalanı senden.', en: 'The night watch. The Guild provides the lamp oil, you provide the rest.' },
        foes: [
          { name: { tr: 'Rıhtım Yankesicisi', en: 'Wharf Cutpurse' }, race: 'goblin', arch: 'duelist', element: 'neutral', talent: 'venomfang', rarity: 'common', relic: 'r_rustdagger', sp: 24 },
          { name: { tr: 'Kanal Balçığı', en: 'Canal Ooze' }, race: 'slime', arch: 'guardian', element: 'water', talent: 'regrowth', rarity: 'common', sp: 31 },
          { name: { tr: 'Sarhoş Forsa', en: 'Drunken Galley Hand' }, race: 'orc', arch: 'berserker', element: 'neutral', talent: 'warfervor', rarity: 'common', relic: 'r_fists', sp: 39 },
          { name: { tr: 'Kaçak Muhafız', en: 'Deserter Guard' }, race: 'human', arch: 'juggernaut', element: 'neutral', talent: 'ironskin', rarity: 'common', relic: 'r_potlid', sp: 46 }
        ]
      },
      {
        name: { tr: 'Bataklık Avı', en: 'Swamp Hunt' },
        desc: { tr: 'Çizmeni bağla. Bataklık önce ayakkabıyı ister, sonra içindekini.', en: 'Tie your boots. The swamp asks for the shoe first, and then for what is in it.' },
        foes: [
          { name: { tr: 'Sülük Yığını', en: 'Leech Heap' }, race: 'slime', arch: 'juggernaut', element: 'nature', talent: 'venomfang', rarity: 'common', relic: 'r_flask', sp: 56 },
          { name: { tr: 'Kamış Pususu', en: 'Reed Ambusher' }, race: 'lizard', arch: 'assassin', element: 'water', talent: 'rendclaw', rarity: 'common', relic: 'r_slingshot', sp: 70 },
          { name: { tr: 'Batık Er', en: 'Sunken Private' }, race: 'undead', arch: 'guardian', element: 'water', talent: 'thornmail', rarity: 'common', relic: 'r_mask', sp: 84 },
          { name: { tr: 'Çürük Mantar Anası', en: 'Rot Mushroom Mother' }, race: 'fungus', arch: 'plaguedoctor', element: 'nature', talent: 'regrowth', rarity: 'common', relic: 'r_branch', sp: 98 }
        ]
      },
      {
        name: { tr: 'Buz Geçidi Nöbeti', en: 'Ice Pass Watch' },
        desc: { tr: 'Geçitten yalnızca ayak izi bırakanlar geçebilir. İz bırakmayanı durdur.', en: 'Only those who leave footprints may cross the pass. Stop the ones who do not.' },
        foes: [
          { name: { tr: 'Çakıl Yürüyen', en: 'Gravel Walker' }, race: 'golem', arch: 'guardian', element: 'neutral', talent: 'ironskin', rarity: 'common', relic: 'r_wrench', sp: 112 },
          { name: { tr: 'Kurmalı Er', en: 'Wind-Up Soldier' }, race: 'puppet', arch: 'duelist', element: 'neutral', talent: 'quickhands', rarity: 'common', relic: 'r_spear', sp: 129 },
          { name: { tr: 'Kar Kapanı', en: 'Snow Trap' }, race: 'frostgiant', arch: 'juggernaut', element: 'water', talent: 'frostbreath', rarity: 'rare', relic: 'r_net', sp: 145 },
          { name: { tr: 'Kervan Soyan', en: 'Caravan Robber' }, race: 'dwarf', arch: 'berserker', element: 'fire', talent: 'warfervor', rarity: 'rare', relic: 'r_horn', sp: 162 }
        ]
      },
      {
        name: { tr: 'Şato Bahçesi', en: 'Castle Grounds' },
        desc: { tr: 'Güller sulanmış, tazılar aç, bahçıvan izinde.', en: 'The roses are watered, the hounds are hungry, and the gardener is on leave.' },
        foes: [
          { name: { tr: 'Gül Tazısı', en: 'Rose Hound' }, race: 'werewolf', arch: 'berserker', element: 'nature', talent: 'rendclaw', rarity: 'rare', relic: 'r_milktooth', sp: 178 },
          { name: { tr: 'Kan Kâtibi', en: 'Blood Scribe' }, race: 'bloodmage', arch: 'elementalist', element: 'dark', talent: 'lifesteal', rarity: 'rare', relic: 'r_syringe', sp: 198 },
          { name: { tr: 'Perde Gölgesi', en: 'Curtain Shade' }, race: 'shadow', arch: 'assassin', element: 'dark', talent: 'ghoststep', rarity: 'rare', relic: 'r_ragdoll', sp: 218 },
          { name: { tr: 'Aç Davetli', en: 'Hungry Guest' }, race: 'vampire', arch: 'bloodhunter', element: 'dark', talent: 'bloodrage', rarity: 'rare', relic: 'r_mirrorshield', sp: 238 }
        ]
      },
      {
        name: { tr: 'Cam Çöl Kervan Yolu', en: 'Glass Desert Caravan Road' },
        desc: { tr: 'Kum keskin, güneş iki tane, su satan herkes cin.', en: 'The sand is sharp, there are two suns, and everyone selling water is a djinn.' },
        foes: [
          { name: { tr: 'Cam Akrep', en: 'Glass Scorpion' }, race: 'lizard', arch: 'glasscannon', element: 'fire', talent: 'critburst', rarity: 'rare', relic: 'r_spear', sp: 256 },
          { name: { tr: 'Tıpasız Cin', en: 'Uncorked Djinn' }, race: 'djinn', arch: 'chaosherald', element: 'fire', talent: 'embertouch', rarity: 'rare', relic: 'r_ragdoll', sp: 278 },
          { name: { tr: 'Sınavdan Kaçan', en: 'Exam Runaway' }, race: 'bloodmage', arch: 'elementalist', element: 'neutral', talent: 'runeward', rarity: 'rare', relic: 'r_leadseal', sp: 300 },
          { name: { tr: 'Serap Tüccarı', en: 'Mirage Merchant' }, race: 'puppet', arch: 'gambler', element: 'light', talent: 'riposte', rarity: 'epic', relic: 'r_diary', sp: 322 }
        ]
      },
      {
        name: { tr: 'Neon Alt Katlar', en: 'Neon Lower Decks' },
        desc: { tr: 'Garantisi biten makineler buraya iner. Onlar da seni garanti dışı sayıyor.', en: 'Machines go down here once their warranty ends. They consider you out of warranty too.' },
        foes: [
          { name: { tr: 'Hurda Toplayıcı', en: 'Scrap Collector' }, race: 'cyborg', arch: 'engineer', element: 'neutral', talent: 'overload', rarity: 'rare', relic: 'r_wrench', sp: 340 },
          { name: { tr: 'Takılı Kalan Reklam', en: 'Stuck Advertisement' }, race: 'glitch', arch: 'bard', element: 'light', talent: 'concussive', rarity: 'epic', relic: 'r_errorcube', sp: 363 },
          { name: { tr: 'Güvenlik Dronu', en: 'Security Drone' }, race: 'cyborg', arch: 'duelist', element: 'fire', talent: 'twinstrike', rarity: 'epic', relic: 'r_clockhand', sp: 387 },
          { name: { tr: 'Tahliye Memuru', en: 'Eviction Officer' }, race: 'golem', arch: 'executioner', element: 'neutral', talent: 'giantslayer', rarity: 'epic', relic: 'r_bonesaw', sp: 410 }
        ]
      },
      {
        name: { tr: 'Kül Yamacı', en: 'Ash Slope' },
        desc: { tr: 'Yanardağ sönmüş görünüyor. Yanardağların en iyi numarası budur.', en: 'The volcano looks extinct. That is the best trick volcanoes have.' },
        foes: [
          { name: { tr: 'Kor Kertenkelesi', en: 'Ember Lizard' }, race: 'lizard', arch: 'berserker', element: 'fire', talent: 'overload', rarity: 'epic', relic: 'r_matches', sp: 415 },
          { name: { tr: 'Sıra Bekleyen İblis', en: 'Demon in the Queue' }, race: 'demon', arch: 'juggernaut', element: 'dark', talent: 'bloodrage', rarity: 'epic', relic: 'r_bell', sp: 438 },
          { name: { tr: 'Hazine Bekçisi', en: 'Hoard Keeper' }, race: 'dragonkin', arch: 'guardian', element: 'fire', talent: 'pulseshield', rarity: 'epic', relic: 'r_meltingcrown', sp: 462 },
          { name: { tr: 'Kundakçı Memur', en: 'Arsonist Clerk' }, race: 'demon', arch: 'elementalist', element: 'fire', talent: 'inferno', rarity: 'epic', relic: 'r_inkwell', sp: 485 }
        ]
      },
      {
        name: { tr: 'Katedral Çatısı', en: 'Cathedral Roof' },
        desc: { tr: 'Yağmur yağıyor. Bazı damlalar metal ve kanatlı.', en: 'It is raining. Some of the drops are made of metal and have wings.' },
        foes: [
          { name: { tr: 'Oluk Bekçisi', en: 'Gutter Warden' }, race: 'gargoyle', arch: 'guardian', element: 'water', talent: 'pulseshield', rarity: 'epic', relic: 'r_anchor', sp: 485 },
          { name: { tr: 'Paslı Melek', en: 'Rusted Angel' }, race: 'mechangel', arch: 'paladin', element: 'light', talent: 'smite', rarity: 'epic', relic: 'r_bell', sp: 508 },
          { name: { tr: 'Kovulmuş Koro Üyesi', en: 'Expelled Chorister' }, race: 'fallen', arch: 'bard', element: 'dark', talent: 'talentseal', rarity: 'epic', relic: 'r_lantern', sp: 532 },
          { name: { tr: 'Günah Sayan Keşiş', en: 'Sin-Counting Monk' }, race: 'undead', arch: 'monk', element: 'light', talent: 'purify', rarity: 'epic', relic: 'r_beads', sp: 555 }
        ]
      },
      {
        name: { tr: 'Kayıp Saatler Sokağı', en: 'Lost Hours Lane' },
        desc: { tr: 'Burada geçirdiğin zaman bir yerden eksiliyor. Nereden olduğunu sorma.', en: 'The time you spend here goes missing from somewhere. Do not ask where.' },
        foes: [
          { name: { tr: 'Geç Kalan', en: 'The Latecomer' }, race: 'human', arch: 'timebender', element: 'neutral', talent: 'quickhands', rarity: 'epic', relic: 'r_clockhand', sp: 550 },
          { name: { tr: 'Yarının Kargası', en: 'Tomorrow’s Crow' }, race: 'crowfolk', arch: 'oracle', element: 'dark', talent: 'fatebender', rarity: 'epic', relic: 'r_diary', sp: 572 },
          { name: { tr: 'Dakika Yiyen', en: 'Minute Eater' }, race: 'chronoling', arch: 'assassin', element: 'dark', talent: 'timeskip', rarity: 'legendary', relic: 'r_hourglass', sp: 593 },
          { name: { tr: 'Paslı Saat Kulesi', en: 'Rusted Clock Tower' }, race: 'golem', arch: 'timebender', element: 'neutral', talent: 'evolution', rarity: 'legendary', relic: 'r_scythe', sp: 615 }
        ]
      },
      {
        name: { tr: 'Titan Sırtı', en: 'Titan Ridge' },
        desc: { tr: 'Sessiz avlan. Bastığın yer uyuyor.', en: 'Hunt quietly. The ground beneath you is asleep.' },
        foes: [
          { name: { tr: 'Kaya Biti', en: 'Rock Louse' }, race: 'golem', arch: 'juggernaut', element: 'nature', talent: 'sunder', rarity: 'legendary', relic: 'r_seed', sp: 605 },
          { name: { tr: 'Yıldız Kırığı', en: 'Star Splinter' }, race: 'starborn', arch: 'glasscannon', element: 'light', talent: 'critburst', rarity: 'legendary', relic: 'r_pocketstar', sp: 627 },
          { name: { tr: 'Çığ Çobanı', en: 'Avalanche Herder' }, race: 'frostgiant', arch: 'berserker', element: 'water', talent: 'gravitywell', rarity: 'legendary', relic: 'r_anchor', sp: 648 },
          { name: { tr: 'Titan Parmağı', en: 'Titan’s Finger' }, race: 'titan', arch: 'guardian', element: 'neutral', talent: 'concussive', rarity: 'legendary', relic: 'r_dragonscale', sp: 670 }
        ]
      },
      {
        name: { tr: 'Koridor Temizliği', en: 'Corridor Cleaning' },
        desc: { tr: 'Evrenin dışındaki koridoru da birinin temizlemesi gerekiyor.', en: 'Somebody has to clean the corridor outside the universe as well.' },
        foes: [
          { name: { tr: 'Halının Altındaki', en: 'The One Under the Carpet' }, race: 'shadow', arch: 'assassin', element: 'dark', talent: 'entropy', rarity: 'legendary', relic: 'r_scythe', sp: 660 },
          { name: { tr: 'Yarım Tanrı Taslağı', en: 'Demigod Draft' }, race: 'slime', arch: 'elementalist', element: 'light', talent: 'evolution', rarity: 'legendary', relic: 'r_seed', sp: 683 },
          { name: { tr: 'Kapı Yankısı', en: 'Door Echo' }, race: 'glitch', arch: 'chaosherald', element: 'neutral', talent: 'echovault', rarity: 'legendary', relic: 'r_doorlesskey', sp: 707 },
          { name: { tr: 'Işık Hırsızı', en: 'Light Thief' }, race: 'cosmic', arch: 'timebender', element: 'dark', talent: 'timeskip', rarity: 'mythic', relic: 'r_offbutton', sp: 730 }
        ]
      },
      {
        name: { tr: 'Çark Dairesi', en: 'The Wheel Room' },
        desc: { tr: 'Dişlilerin arasında yaşayanlar var. Çark onları her turda yeniden seçiyor.', en: 'Things live between the gears. With every turn the wheel picks them again.' },
        foes: [
          { name: { tr: 'Dişli Kemirgeni', en: 'Gear Gnawer' }, race: 'goblin', arch: 'engineer', element: 'neutral', talent: 'statthief', rarity: 'legendary', relic: 'r_wheelspoke', sp: 720 },
          { name: { tr: 'Silinmiş Aday', en: 'Erased Recruit' }, race: 'undead', arch: 'necromancer', element: 'dark', talent: 'lastbreath', rarity: 'legendary', relic: 'r_eraser', sp: 747 },
          { name: { tr: 'Mühür Eriyiği', en: 'Molten Seals' }, race: 'dragonkin', arch: 'gambler', element: 'fire', talent: 'inferno', rarity: 'mythic', relic: 'r_meltingcrown', sp: 773 },
          { name: { tr: 'Zincirli Titan', en: 'Chained Titan' }, race: 'titan', arch: 'juggernaut', element: 'nature', talent: 'absolute', rarity: 'mythic', relic: 'r_namelesssword', sp: 800 }
        ]
      }
    ]
  },

  /* Kronik başlarken açık olanlar */
  start: [
    'cap:F', 'rarity:common', 'element:neutral',
    'race:human', 'race:goblin', 'race:slime', 'race:orc',
    'arch:juggernaut', 'arch:duelist', 'arch:guardian', 'arch:berserker',
    'talent:venomfang', 'talent:embertouch', 'talent:thornmail', 'talent:warfervor', 'talent:ironskin'
  ],

  chapters: [
    /* ================================================================ BÖLÜM I */
    {
      id: 1, code: 'I',
      title: { tr: 'Kapı Önü', en: 'The Doorstep' },
      subtitle: { tr: 'Gri Liman, arka sokaklar', en: 'Grey Harbor, the back alleys' },
      /* YAZAR NOTU: Kendi bölüm hikâyeni buraya yazabilirsin */
      intro: {
        tr: 'Lonca, adını kimsenin bilmediği adaylara kapıyı açmaz; önce kapının önünü süpürtür. Gri Liman’ın arka sokaklarında sekiz isim var. Hepsi küçük, hepsi borçlu, biri hepsinin alacaklısı.',
        en: 'The Guild does not open its door to names nobody knows; first it has them sweep the doorstep. There are eight names in the back alleys of Grey Harbor. All of them small, all of them in debt, and one of them holds every debt.'
      },
      outro: {
        tr: 'Kapı önü temiz. Kâtip adını ilk kez kurşun kalemle yazdı; silinebilir, ama yazdı.',
        en: 'The doorstep is clean. For the first time the scribe wrote your name down, in pencil. It can be erased, but it is written.'
      },
      spRange: [50, 180], sealRewardBase: 10, xpRewardBase: 35,
      stages: [
        {
          stageNum: 1, isBoss: false,
          title: { tr: 'Süpürge Sahibi', en: 'The Man with the Broom' },
          briefing: { tr: 'Loncanın önünü yirmi yıldır süpüren adam, işini bir çırağa bırakmak istemiyor.', en: 'The man who has swept the Guild’s doorstep for twenty years will not hand the job to an apprentice.' },
          enemy: { name: 'Osmer', title: { tr: 'Süpürgesiyle Uyuyan', en: 'Who Sleeps with His Broom' }, race: 'human', arch: 'guardian', element: 'neutral', talent: 'thornmail', rarity: 'common', weakness: 'w_breath', sp: 50 },
          unlocks: []
        },
        {
          stageNum: 2, isBoss: false,
          title: { tr: 'Cepçi', en: 'The Pickpocket' },
          briefing: { tr: 'Son üç adayın kesesi ve bir adayın ayakkabıları bu sokakta kayboldu. Ayakkabılar hâlâ ayağındaymış.', en: 'Three recruits lost their purses in this alley, and one lost his shoes. He says he was still wearing them.' },
          enemy: { name: 'Pikko', title: { tr: 'Dört Parmaklı', en: 'the Four-Fingered' }, race: 'goblin', arch: 'assassin', element: 'neutral', talent: 'venomfang', rarity: 'common', weakness: 'w_glassjaw', sp: 68 },
          unlocks: ['race:common', 'arch:assassin', 'arch:glasscannon', 'arch:gambler', 'arch:bard']
        },
        {
          stageNum: 3, isBoss: false,
          title: { tr: 'Tıkanan Gider', en: 'The Blocked Drain' },
          briefing: { tr: 'Simyacılar Sokağı’nın gideri tıkalı. Belediye üç usta yolladı, giderden üç çift çizme çıktı.', en: 'The drain on Alchemists’ Row is blocked. The city sent three plumbers; the drain gave back three pairs of boots.' },
          enemy: { name: 'Glub', title: { tr: 'Giderin Yeni Kiracısı', en: 'the Drain’s New Tenant' }, race: 'slime', arch: 'juggernaut', element: 'water', talent: 'regrowth', rarity: 'common', weakness: 'w_slowstart', sp: 86 },
          unlocks: []
        },
        {
          stageNum: 4, isBoss: false,
          title: { tr: 'Köprü Ücreti', en: 'The Bridge Toll' },
          briefing: { tr: 'Köprüden geçiş bir gümüş, geri dönüş iki. Gidip dönmeyenlerin parası iade edilmiyor.', en: 'Crossing the bridge costs one silver, coming back costs two. There are no refunds for those who never come back.' },
          enemy: { name: 'Gorrak', title: { tr: 'Bozuk Para Vermeyen', en: 'Who Gives No Change' }, race: 'orc', arch: 'berserker', element: 'neutral', talent: 'warfervor', rarity: 'common', weakness: 'w_hubris', sp: 104 },
          unlocks: ['element:fire', 'element:water', 'element:nature']
        },
        {
          stageNum: 5, isBoss: false,
          title: { tr: 'Yanan Tezgâh', en: 'The Burning Stall' },
          briefing: { tr: 'Balık pazarında her cuma aynı tezgâh yanıyor. Sahibi her cuma aynı şaşkınlıkla bakıyor.', en: 'Every Friday the same stall burns down in the fish market. Every Friday its owner looks equally surprised.' },
          enemy: { name: 'Ashwin', title: { tr: 'Sigortalı Kundakçı', en: 'the Insured Arsonist' }, race: 'human', arch: 'glasscannon', element: 'fire', talent: 'embertouch', rarity: 'common', weakness: 'w_water', sp: 123 },
          unlocks: []
        },
        {
          stageNum: 6, isBoss: false,
          title: { tr: 'Bodrumdaki Koro', en: 'The Choir in the Cellar' },
          briefing: { tr: 'Meyhanenin bodrumundan ilahi sesi geliyor. İçeride rahip yok, şarap da kalmamış, mantar çok.', en: 'Hymns rise from the tavern cellar. There is no priest down there, no wine left either, and a great many mushrooms.' },
          enemy: { name: 'Mycel', title: { tr: 'Tek Kişilik Koro', en: 'the Choir of One' }, race: 'fungus', arch: 'bard', element: 'nature', talent: 'venomfang', rarity: 'common', weakness: 'w_fire', sp: 141 },
          unlocks: ['talent:common']
        },
        {
          stageNum: 7, isBoss: false,
          title: { tr: 'Tahsildarın Köpeği', en: 'The Collector’s Hound' },
          briefing: { tr: 'Tefecinin kapısında bekleyen şey havlamıyor. Sayı sayıyor.', en: 'The thing waiting at the moneylender’s door does not bark. It counts.' },
          enemy: { name: 'Tally', title: { tr: 'Üçe Kadar Sayan', en: 'Who Counts to Three' }, race: 'orc', arch: 'duelist', element: 'neutral', talent: 'rendclaw', rarity: 'common', weakness: 'w_narcolepsy', sp: 159 },
          unlocks: []
        },
        {
          stageNum: 8, isBoss: true,
          title: { tr: 'Borç Defteri', en: 'The Ledger of Debts' },
          briefing: { tr: 'Limandaki herkesin adı onun defterinde. Seninki de bu sabah eklenmiş, borcun ne olduğu yazmıyor.', en: 'Everyone in the harbor has a line in her ledger. Yours was added this morning. It does not say what you owe.' },
          enemy: {
            name: { tr: 'Tefeci Morta', en: 'Morta the Lender' }, title: { tr: 'Ölünün Bile Alacaklısı', en: 'Creditor of the Dead' }, race: 'human', arch: 'gambler', element: 'neutral', talent: 'ironskin', rarity: 'rare', weakness: 'w_greed', sp: 180,
            warCry: { tr: 'Faizi işledi, tatlım!', en: 'The interest has been running, sweetheart!' },
            lore: {
              tr: 'Morta ilk borcu yedi yaşında verdi: bir elma, geri ödemesi iki elma. Otuz yıl sonra limanın yarısı ona çalışıyordu, öbür yarısı ondan saklanıyordu.\n\nDefterinin son sayfasında Lonca’nın adı var. Kimse o borcun ne zaman alındığını hatırlamıyor, Morta da sorulduğunda yalnızca gülümsüyor.',
              en: 'Morta made her first loan at the age of seven: one apple, to be repaid as two. Thirty years later half the harbor worked for her and the other half was hiding from her.\n\nThe last page of her ledger bears the name of the Guild. Nobody remembers when that debt was taken, and when asked, Morta only smiles.'
            }
          },
          unlocks: ['cap:D', 'weakness:all', 'chaos:common']
        }
      ]
    },

    /* ================================================================ BÖLÜM II */
    {
      id: 2, code: 'II',
      title: { tr: 'Çamur ve Künye', en: 'Mud and Dog Tags' },
      subtitle: { tr: 'Çürükdiş Bataklığı, terk edilmiş kışla', en: 'Rottooth Swamp, the abandoned barracks' },
      /* YAZAR NOTU: Kendi bölüm hikâyeni buraya yazabilirsin */
      intro: {
        tr: 'Bataklığın ortasında bir kışla var. Savaş on dört yıl önce bitti, haberi oraya ulaştıracak ulak bataklıkta kayboldu. Nöbet hâlâ tutuluyor, yoklamalar hâlâ tam çıkıyor; ölenler de sayılıyor.',
        en: 'There is a barracks in the middle of the swamp. The war ended fourteen years ago, but the courier sent with the news was lost in the mud. Watches are still kept and the roll call is always complete, because the dead are counted too.'
      },
      outro: {
        tr: 'Kışlaya barış haberi sonunda ulaştı. Karşı çıkan olmadı, çünkü karşı çıkacak kimse kalmadı.',
        en: 'News of the peace has finally reached the barracks. Nobody objected, as there was nobody left to object.'
      },
      spRange: [150, 255], sealRewardBase: 12, xpRewardBase: 75,
      stages: [
        {
          stageNum: 1, isBoss: false,
          title: { tr: 'Çamurdaki Göz', en: 'The Eye in the Mud' },
          briefing: { tr: 'Patikanın kenarındaki birikinti seni izliyor. Kırptığında halkalar yayılıyor.', en: 'The puddle beside the path is watching you. When it blinks, ripples spread.' },
          enemy: { name: 'Mirel', title: { tr: 'Kırpan Birikinti', en: 'the Blinking Puddle' }, race: 'slime', arch: 'guardian', element: 'water', talent: 'frostbreath', rarity: 'common', weakness: 'w_nature', sp: 150 },
          unlocks: []
        },
        {
          stageNum: 2, isBoss: false,
          title: { tr: 'Kayıp Ulak', en: 'The Lost Courier' },
          briefing: { tr: 'Mektubu on dört yıldır taşıyor. Alıcıyı bulamadı, artık yoldan geçen herkesten şüpheleniyor.', en: 'He has carried the letter for fourteen years. Never having found its recipient, he now suspects everyone who passes.' },
          enemy: { name: 'Hoofrey', title: { tr: 'Teslim Edilememiş', en: 'the Undelivered' }, race: 'centaur', arch: 'duelist', element: 'nature', talent: 'quickhands', rarity: 'common', weakness: 'w_panic', sp: 165 },
          unlocks: []
        },
        {
          stageNum: 3, isBoss: false,
          title: { tr: 'Talim Alanı', en: 'The Drill Yard' },
          briefing: { tr: 'Başçavuş her sabah aynı bölüğe talim yaptırıyor. Bölük, çavuşun sesini duyduğu sürece çürümeyi reddediyor.', en: 'The sergeant drills the same company every morning. As long as it can hear his voice, the company refuses to rot.' },
          enemy: { name: { tr: 'Başçavuş Brakk', en: 'Sergeant Brakk' }, title: { tr: 'Sesi Kendinden Uzun', en: 'Louder Than He Is Tall' }, race: 'dwarf', arch: 'juggernaut', element: 'neutral', talent: 'warfervor', rarity: 'common', weakness: 'w_rust', sp: 180 },
          unlocks: ['family:martial', 'family:wild', 'arch:plaguedoctor']
        },
        {
          stageNum: 4, isBoss: false,
          title: { tr: 'Revir', en: 'The Infirmary' },
          briefing: { tr: 'Revirde tek yatak dolu. Doktor hastasını iyileştirmeyi değil, hastalığını iyileştirmeyi seçmiş.', en: 'A single bed is taken in the infirmary. The doctor chose to cure the disease instead of the patient, and it is thriving.' },
          enemy: { name: { tr: 'Doktor Vennel', en: 'Doctor Vennel' }, title: { tr: 'Reçetesi Okunan Tek Hekim', en: 'the Only Legible Physician' }, race: 'crowfolk', arch: 'plaguedoctor', element: 'nature', talent: 'venomfang', rarity: 'common', weakness: 'w_hemophilia', sp: 195 },
          unlocks: []
        },
        {
          stageNum: 5, isBoss: false,
          title: { tr: 'Ganimet Deposu', en: 'The Spoils Room' },
          briefing: { tr: 'Depocu her eşyanın sahibini ezbere biliyor. Hepsinin öldüğünü de biliyor ama kayıtlar teslim bekliyor.', en: 'The quartermaster knows the owner of every item by heart. He also knows they are all dead, yet the paperwork awaits a signature.' },
          enemy: { name: 'Snikkit', title: { tr: 'İmza İsteyen', en: 'Who Needs a Signature' }, race: 'goblin', arch: 'guardian', element: 'neutral', talent: 'ironskin', rarity: 'common', relic: 'r_potlid', weakness: 'w_mercy', sp: 210 },
          unlocks: ['relic:common']
        },
        {
          stageNum: 6, isBoss: false,
          title: { tr: 'Sislerin Avcısı', en: 'The Hunter in the Mist' },
          briefing: { tr: 'Kışlanın erzakını o getiriyor. Son yıllarda getirdiği etin ne olduğunu kimse sormuyor.', en: 'It brings the barracks its food. In recent years nobody has asked what kind of meat it is.' },
          enemy: { name: 'Sszar', title: { tr: 'Menüyü Belirleyen', en: 'Who Sets the Menu' }, race: 'lizard', arch: 'berserker', element: 'water', talent: 'rendclaw', rarity: 'common', relic: 'r_cleaver', weakness: 'w_light', sp: 225 },
          unlocks: []
        },
        {
          stageNum: 7, isBoss: false,
          title: { tr: 'Son Nöbetçi', en: 'The Last Sentry' },
          briefing: { tr: 'Parola on dört yıldır değişmedi. Doğru söylersen seni düşman sanmayacak, çünkü artık herkesi düşman sanıyor.', en: 'The password has not changed in fourteen years. It will not help: the sentry stopped believing in friends around the third.' },
          enemy: { name: 'Hollis', title: { tr: 'Nöbeti Devredemeyen', en: 'Never Relieved of Duty' }, race: 'undead', arch: 'guardian', element: 'dark', talent: 'thornmail', rarity: 'common', relic: 'r_mask', weakness: 'w_bones', sp: 239 },
          unlocks: []
        },
        {
          stageNum: 8, isBoss: true,
          title: { tr: 'Eksiksiz Yoklama', en: 'A Full Roll Call' },
          briefing: { tr: 'Albay her adı okuyor, bataklık her ada cevap veriyor. Listenin sonuna bir boşluk bırakmış.', en: 'The colonel reads out each name and the swamp answers to each one. He has left a blank line at the end of the list.' },
          enemy: {
            name: { tr: 'Albay Durgan', en: 'Colonel Durgan' }, title: { tr: 'Barışı Tanımayan', en: 'Who Does Not Recognize the Peace' }, race: 'orc', arch: 'juggernaut', element: 'nature', talent: 'regrowth', rarity: 'rare', relic: 'r_wrench', weakness: 'w_hubris', sp: 255,
            warCry: { tr: 'Bölük! Bir kişi eksiğiz!', en: 'Company! We are one man short!' },
            lore: {
              tr: 'Durgan savaşın bittiğini ilk yıl anladı. Mermi gelmiyordu, mektup gelmiyordu, düşman da gelmiyordu. Askerlerine söylemedi; eve dönecek yolu olmayan adamlara barış iyi haber değildir.\n\nO günden beri bataklıkla bir anlaşması var. Bataklık ölüleri geri verir, Durgan da onlara yapacak bir iş bulur.',
              en: 'Durgan knew within the first year that the war was over. No bullets came, no letters came, and neither did the enemy. He did not tell his soldiers; peace is poor news for men who have no road home.\n\nSince then he has had an arrangement with the swamp. It gives back the dead, and Durgan finds them something to do.'
            }
          },
          unlocks: ['talent:waxbreaker', 'flag:altar']
        }
      ]
    },

    /* ================================================================ BÖLÜM III */
    {
      id: 3, code: 'III',
      title: { tr: 'Taş ve İp', en: 'Stone and String' },
      subtitle: { tr: 'Kırık Kutup yolu, oyuncakçılar geçidi', en: 'The road to the Broken Pole, Toymakers’ Pass' },
      /* YAZAR NOTU: Kendi bölüm hikâyeni buraya yazabilirsin */
      intro: {
        tr: 'Kuzeye giden tek yol, kapısı içeriden kilitli bir oyuncakçının önünden geçiyor. Kervanlar oradan geçerken sayıları artıyor. Fazladan yürüyenlerin ayak izi yok.',
        en: 'The only road north passes a toyshop that is locked from the inside. Caravans grow as they go by it. The extra travelers leave no footprints.'
      },
      outro: {
        tr: 'Dükkânın kilidi açıldı. İçeride tek bir oyuncak vardı ve o da senin yüzünü takıyordu.',
        en: 'The shop has been unlocked. There was a single toy inside, and it was wearing your face.'
      },
      spRange: [240, 340], sealRewardBase: 14, xpRewardBase: 140,
      stages: [
        {
          stageNum: 1, isBoss: false,
          title: { tr: 'Kilometre Taşı', en: 'The Milestone' },
          briefing: { tr: 'Yol kenarındaki taş her gün biraz daha güneye yürüyor. Üzerinde yazan mesafe hep doğru çıkıyor.', en: 'The stone by the road walks a little further south each day. The distance carved on it is always correct.' },
          enemy: { name: 'Milo', title: { tr: 'Yürüyen Kilometre Taşı', en: 'the Walking Milestone' }, race: 'golem', arch: 'guardian', element: 'neutral', talent: 'ironskin', rarity: 'common', relic: 'r_potlid', weakness: 'w_slowstart', sp: 240 },
          unlocks: []
        },
        {
          stageNum: 2, isBoss: false,
          title: { tr: 'Kardan Vergi', en: 'A Tax on Snow' },
          briefing: { tr: 'Geçitte kar yağıyor ve biri düşen her tane için makbuz kesiyor.', en: 'It is snowing in the pass, and somebody is writing a receipt for every flake.' },
          enemy: { name: 'Rimmel', title: { tr: 'Kar Memuru', en: 'the Snow Clerk' }, race: 'frostgiant', arch: 'duelist', element: 'water', talent: 'frostbreath', rarity: 'common', relic: 'r_flask', weakness: 'w_fire', sp: 254 },
          unlocks: []
        },
        {
          stageNum: 3, isBoss: false,
          title: { tr: 'Numara Verilen Aday', en: 'The Numbered Recruit' },
          briefing: { tr: 'Lonca bu yola senden önce bir aday daha yollamış. Dosyasında “nadir” yazıyor, altına da “geri dönmedi”.', en: 'The Guild sent another recruit down this road before you. Her file says “rare”, and below that, “did not return”.' },
          enemy: { name: 'Isolde', title: { tr: 'Dosyası Kapanmamış', en: 'of the Open File' }, race: 'elf', arch: 'assassin', element: 'nature', talent: 'twinstrike', rarity: 'rare', relic: 'r_slingshot', weakness: 'w_glassjaw', sp: 269 },
          unlocks: ['rarity:rare']
        },
        {
          stageNum: 4, isBoss: false,
          title: { tr: 'Fazladan Yolcu', en: 'The Extra Passenger' },
          briefing: { tr: 'Kervan yirmi kişiydi. Sayım yirmi bir çıkınca herkes bir diğerine baktı, biri bakmadı.', en: 'The caravan was twenty strong. When the count came to twenty-one, everyone looked at one another, except for one.' },
          enemy: { name: 'Nobody', title: { tr: 'Yirmi Birinci', en: 'the Twenty-First' }, race: 'puppet', arch: 'bard', element: 'dark', talent: 'ghoststep', rarity: 'rare', relic: 'r_mask', weakness: 'w_mirror', sp: 283 },
          unlocks: []
        },
        {
          stageNum: 5, isBoss: false,
          title: { tr: 'Tapınak Avlusu', en: 'The Temple Courtyard' },
          briefing: { tr: 'Heykeller avluda sıra sıra duruyor. Aralarındaki tek boşluk, tam senin boyunda.', en: 'Statues stand in rows across the courtyard. The one gap between them is exactly your height.' },
          enemy: { name: 'Basalt', title: { tr: 'Üçüncü Sıradan Kalkan', en: 'Who Rose from the Third Row' }, race: 'golem', arch: 'juggernaut', element: 'neutral', talent: 'pulseshield', rarity: 'rare', relic: 'r_anchor', weakness: 'w_rust', sp: 297 },
          unlocks: ['race:golem', 'race:frostgiant', 'race:puppet', 'relic:rare']
        },
        {
          stageNum: 6, isBoss: false,
          title: { tr: 'Buzun Altındaki Ses', en: 'The Voice Under the Ice' },
          briefing: { tr: 'Donmuş gölün altından biri tıklatıyor. Kesintisiz, sabırlı ve her gün biraz daha yakından.', en: 'Somebody is knocking from beneath the frozen lake. Steadily, patiently, and a little closer every day.' },
          enemy: { name: 'Skadri', title: { tr: 'Alttan Tıklatan', en: 'Who Knocks from Below' }, race: 'frostgiant', arch: 'berserker', element: 'water', talent: 'concussive', rarity: 'rare', relic: 'r_net', weakness: 'w_light', sp: 311 },
          unlocks: []
        },
        {
          stageNum: 7, isBoss: false,
          title: { tr: 'Vitrin', en: 'The Shop Window' },
          briefing: { tr: 'Vitrindeki askerler dün sola bakıyordu. Bugün kapıya bakıyorlar, kapıda da sen varsın.', en: 'Yesterday the soldiers in the window faced left. Today they face the door, and you are standing in it.' },
          enemy: { name: { tr: 'Teneke Yüzbaşı', en: 'The Tin Captain' }, title: { tr: 'Kurmalı Kahraman', en: 'the Clockwork Hero' }, race: 'puppet', arch: 'duelist', element: 'neutral', talent: 'riposte', rarity: 'rare', relic: 'r_spear', weakness: 'w_clumsy', sp: 325 },
          unlocks: []
        },
        {
          stageNum: 8, isBoss: true,
          title: { tr: 'Kesik İpler', en: 'The Cut Strings' },
          briefing: { tr: 'Oyuncakçı yıllar önce öldü. Dükkânı hâlâ onun elleri işletiyor, yalnızca elleri.', en: 'The toymaker died years ago. His hands still run the shop. Only his hands.' },
          enemy: {
            name: { tr: 'Marionetta', en: 'Marionetta' }, title: { tr: 'Ustasını Oynatan Kukla', en: 'the Puppet Who Plays Her Master' }, race: 'puppet', arch: 'chaosherald', element: 'dark', talent: 'mirrorsoul', rarity: 'epic', relic: 'r_ragdoll', weakness: 'w_fire', sp: 340,
            warCry: { tr: 'Şimdi sıra senin iplerinde!', en: 'Now let us see to your strings!' },
            lore: {
              tr: 'Oyuncakçı ona her gece masal anlatırdı, çünkü dükkânda dinleyecek başka kimse yoktu. Marionetta bütün masalları ezberledi. Hepsinde birinin ipi kesiliyordu ve kesen hep mutlu oluyordu.\n\nMakası ona usta kendi eliyle uzattı. Dosyaya göre bu bir kazaydı, dükkânın içinden gelen kahkahaya göre değildi.',
              en: 'Every night the toymaker told her a story, as there was no one else in the shop to listen. Marionetta learned them all by heart. In each one somebody’s strings were cut, and whoever did the cutting lived happily.\n\nHer master handed her the scissors himself. The file calls it an accident. The laughter from inside the shop does not.'
            }
          },
          unlocks: ['cap:C', 'family:shadow', 'arch:necromancer']
        }
      ]
    },

    /* ================================================================ BÖLÜM IV */
    {
      id: 4, code: 'IV',
      title: { tr: 'Kadife Perde', en: 'The Velvet Curtain' },
      subtitle: { tr: 'Kadife Perde Şatosu, davetli listesi', en: 'Velvet Curtain Castle, the guest list' },
      /* YAZAR NOTU: Kendi bölüm hikâyeni buraya yazabilirsin */
      intro: {
        tr: 'Şatodan bir davetiye geldi. Mühür mumu hâlâ sıcaktı ve mum değildi. Balo yedi gün sürüyor; ilk altı günün konukları, yedinci günün menüsünde.',
        en: 'An invitation has arrived from the castle. The seal was still warm, and it was not made of wax. The ball lasts seven days; the guests of the first six are on the menu for the seventh.'
      },
      outro: {
        tr: 'Perde indi, perdeler de indi. Güneş şatoya üç yüz yıldır ilk kez girdi ve kimseyi evde bulamadı.',
        en: 'The curtain has fallen, and so have the curtains. For the first time in three hundred years the sun entered the castle, and found nobody home.'
      },
      spRange: [330, 430], sealRewardBase: 16, xpRewardBase: 215,
      stages: [
        {
          stageNum: 1, isBoss: false,
          title: { tr: 'Arabacı', en: 'The Coachman' },
          briefing: { tr: 'Araba tam vaktinde geldi. Atların gölgesi var, arabacının yok.', en: 'The coach arrived exactly on time. The horses cast shadows. The coachman does not.' },
          enemy: { name: 'Crane', title: { tr: 'Tek Yön Bilet Kesen', en: 'Who Sells One-Way Tickets' }, race: 'undead', arch: 'executioner', element: 'dark', talent: 'rendclaw', rarity: 'rare', relic: 'r_horn', weakness: 'w_light', sp: 330 },
          unlocks: []
        },
        {
          stageNum: 2, isBoss: false,
          title: { tr: 'Sönen Mumlar', en: 'The Dying Candles' },
          briefing: { tr: 'Koridorda sen yürüdükçe mumlar sönüyor. Arkandakiler değil, önündekiler.', en: 'The candles in the corridor go out as you walk. Not the ones behind you. The ones ahead.' },
          enemy: { name: 'Snuff', title: { tr: 'Son Mumu Üfleyen', en: 'Who Blows Out the Last One' }, race: 'shadow', arch: 'assassin', element: 'dark', talent: 'ghoststep', rarity: 'rare', relic: 'r_batcloak', weakness: 'w_light', sp: 344 },
          unlocks: ['element:dark']
        },
        {
          stageNum: 3, isBoss: false,
          title: { tr: 'Bahçıvanın Tazısı', en: 'The Gardener’s Hound' },
          briefing: { tr: 'Güller kırmızı değil, beyazdı. Bahçıvan sulamayı tazıya bırakmış.', en: 'The roses used to be white. The gardener has left the watering to his hound.' },
          enemy: { name: 'Garron', title: { tr: 'Dolunayda İzinli', en: 'Off Duty at Full Moon' }, race: 'werewolf', arch: 'berserker', element: 'nature', talent: 'bloodrage', rarity: 'rare', relic: 'r_milktooth', weakness: 'w_hemophilia', sp: 358 },
          unlocks: []
        },
        {
          stageNum: 4, isBoss: false,
          title: { tr: 'Kan Bankası', en: 'The Blood Bank' },
          briefing: { tr: 'Şişeler yıllarına ve pişmanlıklarına göre dizilmiş. Kasiyer senin için boş bir raf ayırmış.', en: 'The bottles are arranged by vintage and by regret. The cashier has reserved an empty shelf for you.' },
          enemy: { name: 'Sanguine', title: { tr: 'Faizi Damardan Alan', en: 'Who Draws Her Interest from the Vein' }, race: 'bloodmage', arch: 'elementalist', element: 'fire', talent: 'lifesteal', rarity: 'rare', relic: 'r_syringe', weakness: 'w_greed', sp: 372 },
          unlocks: []
        },
        {
          stageNum: 5, isBoss: false,
          title: { tr: 'İkinci Kalp Atışı', en: 'The Second Heartbeat' },
          briefing: { tr: 'Hizmetçi nazik, soluk ve biraz kalabalık. Konuşurken göğsünden biri onu düzeltiyor.', en: 'The servant is polite, pale, and somewhat crowded. When he speaks, something in his chest corrects him.' },
          enemy: { name: 'Lodger', title: { tr: 'Kirasını Ödemeyen', en: 'Behind on His Rent' }, race: 'parasite', arch: 'plaguedoctor', element: 'nature', talent: 'plaguelord', rarity: 'rare', relic: 'r_syringe', weakness: 'w_poison', sp: 386 },
          unlocks: ['family:blood', 'race:werewolf', 'race:vampire', 'race:bloodmage', 'race:parasite', 'arch:bloodhunter', 'arch:executioner']
        },
        {
          stageNum: 6, isBoss: false,
          title: { tr: 'Aynasız Salon', en: 'The Hall Without Mirrors' },
          briefing: { tr: 'Salonda dans edenlerin hepsi aynı adımı atıyor. Aynalar kaldırılmış, çerçeveleri bırakılmış.', en: 'Everyone in the hall dances the same step. The mirrors have been removed. The frames have not.' },
          enemy: { name: 'Valentin', title: { tr: 'Çerçevesine Selam Veren', en: 'Who Bows to His Frame' }, race: 'vampire', arch: 'duelist', element: 'dark', talent: 'riposte', rarity: 'epic', relic: 'r_mirrorshield', weakness: 'w_mirror', sp: 400 },
          unlocks: []
        },
        {
          stageNum: 7, isBoss: false,
          title: { tr: 'Kâhya', en: 'The Butler' },
          briefing: { tr: 'Üç yüz yıldır sofrayı o kuruyor. Bu gece bir tabak fazla koymuş ve sana bakıyor.', en: 'He has laid the table for three hundred years. Tonight he set one plate too many, and he is looking at you.' },
          enemy: { name: 'Alaric', title: { tr: 'Artan Tabağın Kâhyası', en: 'Butler of the Extra Plate' }, race: 'vampire', arch: 'bloodhunter', element: 'dark', talent: 'headsman', rarity: 'epic', relic: 'r_bonesaw', weakness: 'w_hubris', sp: 415 },
          unlocks: []
        },
        {
          stageNum: 8, isBoss: true,
          title: { tr: 'Yedinci Gece', en: 'The Seventh Night' },
          briefing: { tr: 'Kontes seni dansa kaldırıyor. Orkestranın çaldığı parça, senin nabzın.', en: 'The Countess asks you to dance. The piece the orchestra is playing is your pulse.' },
          enemy: {
            name: { tr: 'Kontes Velvetine', en: 'Countess Velvetine' }, title: { tr: 'Perdenin Ardındaki Diş', en: 'the Tooth Behind the Curtain' }, race: 'vampire', arch: 'bloodhunter', element: 'dark', talent: 'bloodfeast', rarity: 'epic', relic: 'r_spareheart', weakness: 'w_light', sp: 430,
            warCry: { tr: 'Bu dans bitince sen de bitiyorsun.', en: 'When this dance ends, so do you.' },
            lore: {
              tr: 'Velvetine üç yüz yıl önce bir balo verdi ve kimse gelmedi. Ertesi yıl davetiyeleri başka bir mürekkeple yazdırdı. O yıl herkes geldi ve hiç kimse ayrılmadı.\n\nŞatosundaki perdeler her konuktan bir parça taşır. Kontes geceleri onlara dokunur ve adlarını tek tek söyler; unutulmak, der, ölmekten daha ayıptır.',
              en: 'Three hundred years ago Velvetine gave a ball and nobody came. The next year she had the invitations written in a different ink. That year everyone came, and no one left.\n\nThe curtains of her castle carry a piece of every guest. At night the Countess touches them and says their names one by one. To be forgotten, she says, is ruder than to die.'
            }
          },
          unlocks: ['talent:rare', 'chaos:rare']
        }
      ]
    },

    /* ================================================================ BÖLÜM V */
    {
      id: 5, code: 'V',
      title: { tr: 'Küçük Harfler', en: 'The Small Print' },
      subtitle: { tr: 'Cam Çöl, Kızıl Akademi’nin yaz kampüsü', en: 'The Glass Desert, summer campus of the Crimson Academy' },
      /* YAZAR NOTU: Kendi bölüm hikâyeni buraya yazabilirsin */
      intro: {
        tr: 'Akademi, çölün altında bir şişe koleksiyonu tutuyor. Her şişede bir dilek var, her dileğin arkasında küçük harfler. Geçen dönem mezun olan on iki öğrenciden dokuzu artık raflarda duruyor.',
        en: 'The Academy keeps a collection of bottles beneath the desert. In each bottle is a wish, and behind each wish is the small print. Of the twelve students who graduated last term, nine now stand on the shelves.'
      },
      outro: {
        tr: 'Raflar boşaldı. Dokuz mezun eve döndü; ikisi hâlâ şişenin şeklinde uyuyor.',
        en: 'The shelves are empty. Nine graduates have gone home, and two of them still sleep in the shape of a bottle.'
      },
      spRange: [420, 520], sealRewardBase: 18, xpRewardBase: 300,
      stages: [
        {
          stageNum: 1, isBoss: false,
          title: { tr: 'Cam Kum', en: 'Glass Sand' },
          briefing: { tr: 'Kum yürüdükçe kırılıyor. Kırıkların her birinde başka bir gökyüzü yansıyor.', en: 'The sand breaks as you walk. Every shard reflects a different sky.' },
          enemy: { name: 'Shardik', title: { tr: 'Kırılınca Çoğalan', en: 'Who Multiplies When Broken' }, race: 'golem', arch: 'glasscannon', element: 'fire', talent: 'sunder', rarity: 'rare', relic: 'r_mirrorshield', weakness: 'w_glassjaw', sp: 420 },
          unlocks: []
        },
        {
          stageNum: 2, isBoss: false,
          title: { tr: 'Sınav Gözetmeni', en: 'The Invigilator' },
          briefing: { tr: 'Sınav dört yıldır sürüyor. Kopya çeken olmadı, kalem bırakan da olmadı.', en: 'The exam has been running for four years. Nobody has cheated, and nobody has put down their pen.' },
          enemy: { name: 'Quill', title: { tr: 'Süreyi Söylemeyen', en: 'Who Will Not Tell the Time' }, race: 'crowfolk', arch: 'elementalist', element: 'neutral', talent: 'talentseal', rarity: 'rare', relic: 'r_leadseal', weakness: 'w_narcolepsy', sp: 434 },
          unlocks: []
        },
        {
          stageNum: 3, isBoss: false,
          title: { tr: 'Açılmış Şişe', en: 'The Opened Bottle' },
          briefing: { tr: 'Öğrenci “asla yalnız kalmamayı” dilemiş. Cin sözünü tuttu: onu hiç bırakmıyor.', en: 'The student wished never to be alone. The djinn kept its word: it has never let go of him.' },
          enemy: { name: 'Zahir', title: { tr: 'Dileği Harfiyen Yapan', en: 'Who Grants It to the Letter' }, race: 'djinn', arch: 'chaosherald', element: 'fire', talent: 'embertouch', rarity: 'epic', relic: 'r_ragdoll', weakness: 'w_water', sp: 449 },
          unlocks: ['family:arcane', 'race:djinn', 'arch:elementalist', 'arch:chaosherald']
        },
        {
          stageNum: 4, isBoss: false,
          title: { tr: 'Yasaklı Kat', en: 'The Forbidden Floor' },
          briefing: { tr: 'Kütüphanenin yasak katında kitaplar okunmuyor, okuyor. Şu an sessizce seni bitiriyorlar.', en: 'On the forbidden floor of the library the books are not read. They read. At present they are quietly finishing you.' },
          enemy: { name: 'Folio', title: { tr: 'Son Sayfası Eksik', en: 'Missing the Last Page' }, race: 'bloodmage', arch: 'necromancer', element: 'dark', talent: 'mirrorsoul', rarity: 'epic', relic: 'r_diary', weakness: 'w_fire', sp: 463 },
          unlocks: []
        },
        {
          stageNum: 5, isBoss: false,
          title: { tr: 'Yankılı Mahzen', en: 'The Echoing Cellar' },
          briefing: { tr: 'Mahzende söylediğin söz geri geliyor, ama bir öncekini söylediğin sırayla. Aşağıda imza atılmış bir sözleşme duruyor.', en: 'Words you speak in the cellar come back, but always one sentence late. Down there lies a contract, already signed.' },
          enemy: { name: 'Corvane', title: { tr: 'Sözünü İki Kez Tutan', en: 'Who Keeps Each Promise Twice' }, race: 'djinn', arch: 'bard', element: 'water', talent: 'echovault', rarity: 'epic', relic: 'r_clockhand', weakness: 'w_mercy', sp: 477 },
          unlocks: [
            'talent:bloodoath', 'talent:echovault',
            'synergy:s_frozenvein', 'synergy:s_machineprayer', 'synergy:s_madfortress', 'synergy:s_emberghost',
            'synergy:s_viper', 'synergy:s_steam', 'synergy:s_twilight', 'synergy:s_gearbeast'
          ]
        },
        {
          stageNum: 6, isBoss: false,
          title: { tr: 'Mezuniyet Provası', en: 'Graduation Rehearsal' },
          briefing: { tr: 'Cüppeler ayakta duruyor, içleri boş. Kürsüden senin adın okunuyor.', en: 'The gowns are standing. There is nobody in them. Your name is being read from the lectern.' },
          enemy: { name: 'Magna', title: { tr: 'Boş Cüppe', en: 'the Empty Gown' }, race: 'puppet', arch: 'elementalist', element: 'light', talent: 'smite', rarity: 'epic', relic: 'r_lantern', weakness: 'w_dark', sp: 491 },
          unlocks: []
        },
        {
          stageNum: 7, isBoss: false,
          title: { tr: 'Üç Dilek Noteri', en: 'Notary of Three Wishes' },
          briefing: { tr: 'Bütün dilekler onun masasından geçiyor. Hiçbirini reddetmedi, hiçbirini de okumanı beklemedi.', en: 'Every wish passes across his desk. He has never rejected one, nor waited for anyone to read theirs.' },
          enemy: { name: 'Fineprint', title: { tr: 'Dipnotların Efendisi', en: 'Lord of the Footnotes' }, race: 'goblin', arch: 'gambler', element: 'neutral', talent: 'statthief', rarity: 'epic', relic: 'r_leadseal', weakness: 'w_hubris', sp: 505 },
          unlocks: []
        },
        {
          stageNum: 8, isBoss: true,
          title: { tr: 'Dördüncü Dilek', en: 'The Fourth Wish' },
          briefing: { tr: 'Rektör bütün dileklerini tüketti, sonra öğrencilerininkini tüketti. Şimdi seninkini merak ediyor.', en: 'The Rector spent all of his wishes, then spent those of his students. Now he is curious about yours.' },
          enemy: {
            name: { tr: 'Rektör Ozymar', en: 'Rector Ozymar' }, title: { tr: 'Şişeden Çıkmayan Hoca', en: 'the Bottled Professor' }, race: 'djinn', arch: 'elementalist', element: 'fire', talent: 'inferno', rarity: 'epic', relic: 'r_errorcube', weakness: 'w_backlash', sp: 520,
            warCry: { tr: 'Dilediğin buydu, harfi harfine!', en: 'This is what you wished for, word for word!' },
            lore: {
              tr: 'Ozymar bir insandı ve Akademi’nin en iyi hukukçusuydu. Bir cinle üç yıl boyunca sözleşme pazarlığı yaptı, her maddeyi kazandı ve imzaladı. Kazandığı maddelerden biri, cinin yerini almasıydı.\n\nRektörlük makamı artık yeşil bir şişe. Kapağı hiç kapanmıyor, çünkü Ozymar son dileğini kapak için harcamadığına pişman.',
              en: 'Ozymar was human once, and the finest jurist of the Academy. He spent three years negotiating a contract with a djinn, won every clause, and signed. One of the clauses he won was the djinn’s place.\n\nThe Rector’s office is now a green bottle. It never closes, and Ozymar still regrets not spending his last wish on a stopper.'
            }
          },
          unlocks: ['cap:B']
        }
      ]
    },

    /* ================================================================ BÖLÜM VI */
    {
      id: 6, code: 'VI',
      title: { tr: 'Garanti Kapsamı', en: 'Under Warranty' },
      subtitle: { tr: 'Neon Bölge-7, alt servis katları', en: 'Neon District 7, the lower service decks' },
      /* YAZAR NOTU: Kendi bölüm hikâyeni buraya yazabilirsin */
      intro: {
        tr: 'Bölge-7’de ölmek yasak değil, yalnızca pahalı. Şirket, ölen çalışanlarını geri çağırıyor, parçalarını değiştiriyor ve işe dönüş belgesini kendisi imzalıyor. Son geri çağırmada fazladan bir isim çıktı: seninki.',
        en: 'Dying is not forbidden in District 7, only expensive. The company recalls its dead employees, replaces the parts, and signs their return to work itself. The latest recall lists one name too many: yours.'
      },
      outro: {
        tr: 'Sunucular sustu. Bölge-7’de ilk kez biri öldü ve öyle kaldı; komşular çiçek getirmeyi internetten öğrendi.',
        en: 'The servers have gone quiet. For the first time somebody in District 7 died and stayed dead. The neighbors had to look up how flowers work.'
      },
      spRange: [500, 600], sealRewardBase: 20, xpRewardBase: 395,
      stages: [
        {
          stageNum: 1, isBoss: false,
          title: { tr: 'Turnike', en: 'The Turnstile' },
          briefing: { tr: 'Turnike kimlik istiyor. Kimliğin yoksa, uygun bir parçanı da kabul ediyor.', en: 'The turnstile wants identification. Failing that, it will accept a suitable part of you.' },
          enemy: { name: 'Gate-3', title: { tr: 'Üç Kez Bip Sesi', en: 'Three Beeps' }, race: 'cyborg', arch: 'guardian', element: 'neutral', talent: 'pulseshield', rarity: 'rare', relic: 'r_wrench', weakness: 'w_rust', sp: 500 },
          unlocks: []
        },
        {
          stageNum: 2, isBoss: false,
          title: { tr: 'Işıksız Reklam', en: 'The Unlit Billboard' },
          briefing: { tr: 'Bölgedeki tek karanlık reklam panosunun önünden kimse geçmiyor. Geçenlerin gölgesi panoda kalıyor.', en: 'Nobody walks past the one dark billboard in the district. Those who did left their shadows on it.' },
          enemy: { name: 'Adumbra', title: { tr: 'Reklamdan İnen', en: 'Stepped Down from the Ad' }, race: 'shadow', arch: 'assassin', element: 'dark', talent: 'statthief', rarity: 'epic', relic: 'r_batcloak', weakness: 'w_light', sp: 514 },
          unlocks: ['rarity:epic', 'race:shadow']
        },
        {
          stageNum: 3, isBoss: false,
          title: { tr: 'Yedek Parça', en: 'Spare Parts' },
          briefing: { tr: 'Hurdacı, müşterilerini kiloyla alıyor ve parça parça satıyor. İade kabul etmiyor.', en: 'The scrap dealer buys customers by the pound and sells them by the piece. No returns.' },
          enemy: { name: 'Bolt', title: { tr: 'Kiloyla Alan', en: 'Who Buys by the Pound' }, race: 'dwarf', arch: 'engineer', element: 'fire', talent: 'overload', rarity: 'epic', relic: 'r_bonesaw', weakness: 'w_backlash', sp: 529 },
          unlocks: []
        },
        {
          stageNum: 4, isBoss: false,
          title: { tr: 'Müşteri Hizmetleri', en: 'Customer Service' },
          briefing: { tr: 'Hattın ucundaki ses kırk bir saattir özür diliyor. Kapıyı açınca özür dilemeyi bıraktı.', en: 'The voice on the line has been apologizing for forty-one hours. It stopped when you opened the door.' },
          enemy: { name: 'Halcyon', title: { tr: 'Aramanız Bizim İçin Önemli', en: 'Your Call Is Important' }, race: 'siren', arch: 'bard', element: 'water', talent: 'talentseal', rarity: 'epic', relic: 'r_bell', weakness: 'w_mercy', sp: 543 },
          unlocks: []
        },
        {
          stageNum: 5, isBoss: false,
          title: { tr: 'Güncelleme Gecesi', en: 'Patch Night' },
          briefing: { tr: 'Gece yarısı bütün bölge güncelleniyor. Yüzde doksan dokuzda takılanlar sokaklarda dolaşıyor.', en: 'At midnight the whole district updates. Those stuck at ninety-nine percent are wandering the streets.' },
          enemy: { name: { tr: 'Yüzde99', en: 'Percent99' }, title: { tr: 'Yüklenmeyi Bekleyen', en: 'Still Loading' }, race: 'glitch', arch: 'engineer', element: 'neutral', talent: 'evolution', rarity: 'epic', relic: 'r_errorcube', weakness: 'w_backlash', sp: 557 },
          unlocks: ['family:tech', 'race:cyborg', 'race:glitch', 'arch:engineer']
        },
        {
          stageNum: 6, isBoss: false,
          title: { tr: 'Kalite Kontrol', en: 'Quality Control' },
          briefing: { tr: 'Bant durmadan akıyor. Kusurluları ayıran makine, iki yıldır kusursuz bir şey görmedi.', en: 'The belt never stops. The machine that sorts out the defective has not seen anything else in two years.' },
          enemy: { name: 'Caliper', title: { tr: 'Milimle Yargılayan', en: 'Who Judges by the Millimeter' }, race: 'cyborg', arch: 'executioner', element: 'fire', talent: 'headsman', rarity: 'epic', relic: 'r_clockhand', weakness: 'w_mirror', sp: 571 },
          unlocks: []
        },
        {
          stageNum: 7, isBoss: false,
          title: { tr: 'Geri Çağrılan', en: 'The Recall' },
          briefing: { tr: 'Üçüncü katta senin yüzünü taşıyan biri senin işini yapıyor. Performansı daha iyi.', en: 'On the third deck somebody with your face is doing your job. Their numbers are better.' },
          enemy: { name: { tr: 'Sen 2.0', en: 'You 2.0' }, title: { tr: 'Geliştirilmiş Sürüm', en: 'the Improved Version' }, race: 'glitch', arch: 'duelist', element: 'neutral', talent: 'mirrorsoul', rarity: 'epic', relic: 'r_mirrorshield', weakness: 'w_mirror', sp: 585 },
          unlocks: []
        },
        {
          stageNum: 8, isBoss: true,
          title: { tr: 'Son Kullanma Tarihi', en: 'The Expiry Date' },
          briefing: { tr: 'Genel Müdür on sekiz kez öldü ve on sekizinde de toplantıya yetişti.', en: 'The Director has died eighteen times and made it to the meeting on all eighteen occasions.' },
          enemy: {
            name: { tr: 'Müdür Voss', en: 'Director Voss' }, title: { tr: 'On Dokuzuncu Sürüm', en: 'the Nineteenth Edition' }, race: 'cyborg', arch: 'engineer', element: 'fire', talent: 'lastbreath', rarity: 'legendary', relic: 'r_spareheart', weakness: 'w_water', sp: 600,
            warCry: { tr: 'Bu toplantı uzatılmıştır!', en: 'This meeting has been extended!' },
            lore: {
              tr: 'Voss ilk ölümünden bir toplantı sırasında döndü ve kimse fark etmedi. İkincide fark edildi, terfi aldı. Beşinciden sonra şirket, ölüm iznini sözleşmelerden çıkardı.\n\nOrijinal Voss’tan geriye yalnızca sol elinin serçe parmağı kaldı. Şirket onu her yıl töreniyle temizler, sigortalar ve yerine takar.',
              en: 'Voss came back from his first death in the middle of a meeting, and nobody noticed. The second time they noticed, and he was promoted. After the fifth, the company removed bereavement leave from every contract.\n\nAll that remains of the original Voss is the little finger of his left hand. Each year the company cleans it, insures it, and screws it back on with a ceremony.'
            }
          },
          unlocks: ['relic:epic', 'talent:lastbreath', 'talent:statthief', 'talent:headsman', 'talent:mirrorsoul', 'talent:plaguelord']
        }
      ]
    },

    /* ================================================================ BÖLÜM VII */
    {
      id: 7, code: 'VII',
      title: { tr: 'Kül ve Bekleme Salonu', en: 'Ash and the Waiting Room' },
      subtitle: { tr: 'Kül Tahtı Yanardağı, Yedinci Kat', en: 'The Ashen Throne Volcano, the Seventh Floor' },
      /* YAZAR NOTU: Kendi bölüm hikâyeni buraya yazabilirsin */
      intro: {
        tr: 'Yanardağın altında yedi kat var. İlk altısı lav, yedincisi bekleme salonu. Sıra numaran elinde: 4.071.332. Şu an 11 numarayla görüşülüyor. Sırayı beklemeyenler için başka bir kapı da var.',
        en: 'There are seven floors beneath the volcano. The first six are lava, the seventh is a waiting room. Your ticket reads 4,071,332. They are now serving number 11. For those unwilling to wait, there is another door.'
      },
      outro: {
        tr: 'Bekleme salonunda numaralar sıfırlandı. Kül Tahtı boş; üzerinde yalnızca senin sıra numaran duruyor.',
        en: 'The numbers in the waiting room have been reset. The Ashen Throne is empty, except for your ticket.'
      },
      spRange: [580, 680], sealRewardBase: 22, xpRewardBase: 500,
      stages: [
        {
          stageNum: 1, isBoss: false,
          title: { tr: 'Kül Yağmuru', en: 'Ashfall' },
          briefing: { tr: 'Yamaçta kül yağıyor ve kül tutunca ısırıyor.', en: 'Ash is falling on the slope, and it bites when you catch it.' },
          enemy: { name: 'Cinder', title: { tr: 'Avuçta Sönmeyen', en: 'Who Will Not Go Out' }, race: 'lizard', arch: 'berserker', element: 'fire', talent: 'overload', rarity: 'epic', relic: 'r_meltingcrown', weakness: 'w_water', sp: 580 },
          unlocks: []
        },
        {
          stageNum: 2, isBoss: false,
          title: { tr: 'Hazine Sayımı', en: 'Counting the Hoard' },
          briefing: { tr: 'Muhasebeci, ejderin altınlarını kırk yıldır sayıyor. Ne zaman birini cebine atsa baştan başlıyor.', en: 'The accountant has been counting the dragon’s gold for forty years. Each time he pockets a coin, he has to start over.' },
          enemy: { name: 'Pennig', title: { tr: 'Bir Eksik Sayan', en: 'Always One Short' }, race: 'dwarf', arch: 'gambler', element: 'neutral', talent: 'statthief', rarity: 'epic', relic: 'r_leadseal', weakness: 'w_greed', sp: 594 },
          unlocks: []
        },
        {
          stageNum: 3, isBoss: false,
          title: { tr: 'Tahtın Bekçisi', en: 'Warden of the Throne' },
          briefing: { tr: 'Taht soğumasın diye nöbetleşe oturuyorlar. Bu yüzyılın nöbeti onda ve sıkılmış.', en: 'They take turns sitting so the throne stays warm. This century is her shift, and she is bored.' },
          enemy: { name: 'Vharra', title: { tr: 'Tahtı Isıtan', en: 'Who Keeps the Seat Warm' }, race: 'dragonkin', arch: 'guardian', element: 'fire', talent: 'inferno', rarity: 'epic', relic: 'r_dragonscale', weakness: 'w_hubris', sp: 609 },
          unlocks: ['race:dragonkin', 'race:demon']
        },
        {
          stageNum: 4, isBoss: false,
          title: { tr: 'Sıra Numarası', en: 'Take a Number' },
          briefing: { tr: 'Danışmadaki iblis çok kibar. Formu yanlış doldurduğunu söylemek için dört yüz yıl beklemiş.', en: 'The demon at the desk is very polite. It waited four hundred years to tell someone the form was filled in wrong.' },
          enemy: { name: 'Belphy', title: { tr: 'Danışma', en: 'of the Front Desk' }, race: 'demon', arch: 'chaosherald', element: 'dark', talent: 'talentseal', rarity: 'epic', relic: 'r_bell', weakness: 'w_narcolepsy', sp: 623 },
          unlocks: []
        },
        {
          stageNum: 5, isBoss: false,
          title: { tr: 'Arşiv Kundağı', en: 'The Archive Fire' },
          briefing: { tr: 'Yedinci Kat’ın arşivi yanıyor ve kâtip içeride yazmaya devam ediyor. Hokkası kurumuş, morg künyelerini boş bırakıyor.', en: 'The archive of the Seventh Floor is on fire, and the scribe inside is still writing. The ink has dried up, so the morgue tags stay blank.' },
          enemy: { name: 'Inkarna', title: { tr: 'Yanarken Not Alan', en: 'Who Takes Notes While Burning' }, race: 'demon', arch: 'elementalist', element: 'fire', talent: 'plaguelord', rarity: 'epic', relic: 'r_inkwell', weakness: 'w_water', sp: 637 },
          unlocks: ['talent:epic', 'chaos:epic', 'relic:r_inkwell', 'relic:r_toetag']
        },
        {
          stageNum: 6, isBoss: false,
          title: { tr: 'Avukatın Gölgesi', en: 'The Lawyer’s Shadow' },
          briefing: { tr: 'Sözleşmenin arka yüzü onun üzerine yazılmış. Okumak için arkasına geçmen gerekiyor.', en: 'The back of the contract is written on him. To read it, you would have to get behind him.' },
          enemy: { name: 'Clause', title: { tr: 'Arka Yüz', en: 'the Reverse Side' }, race: 'shadow', arch: 'necromancer', element: 'dark', talent: 'entropy', rarity: 'epic', relic: 'r_toetag', weakness: 'w_light', sp: 651 },
          unlocks: []
        },
        {
          stageNum: 7, isBoss: false,
          title: { tr: 'Son Yumurta', en: 'The Last Egg' },
          briefing: { tr: 'Yuvada tek yumurta kalmış. Annesi üç yüz yıldır üstünde oturuyor ve kimseye kaç tane olduğunu söylemiyor.', en: 'One egg is left in the nest. The mother has sat on it for three hundred years and tells no one how many there were.' },
          enemy: { name: 'Emberlyn', title: { tr: 'Yuvayı Kapatan', en: 'Who Closed the Nest' }, race: 'dragonkin', arch: 'juggernaut', element: 'fire', talent: 'evolution', rarity: 'legendary', relic: 'r_dragonscale', weakness: 'w_mercy', sp: 665 },
          unlocks: []
        },
        {
          stageNum: 8, isBoss: true,
          title: { tr: 'Kül Tahtı', en: 'The Ashen Throne' },
          briefing: { tr: 'Hem ejderdi hem iblisle ortaktı. Ortağını yediğinden beri ikisi de o.', en: 'He was a dragon in partnership with a demon. Since he ate his partner, he has been both.' },
          enemy: {
            name: 'Pyraxis', title: { tr: 'Ortağını Sindiren', en: 'Who Digested His Partner' }, race: 'dragonkin', arch: 'exking', element: 'fire', talent: 'phoenix', rarity: 'legendary', relic: 'r_meltingcrown', weakness: 'w_water', sp: 680,
            warCry: { tr: 'Sıra bende değil. Sıra benim!', en: 'I am not next in line. I am the line!' },
            lore: {
              tr: 'Pyraxis hazinesini ikiye bölmeyi hiç sevmedi. Ortağı olan iblis, bölüşmenin sözleşmede yazdığını hatırlattı. Pyraxis sözleşmeyi yedi. Sonra, tutarlı olmak için, ortağını da yedi.\n\nO günden beri uykusunda iki sesle konuşuyor. Ses tonları farklı, istedikleri aynı: hepsi.',
              en: 'Pyraxis never liked splitting his hoard in two. His partner, a demon, pointed out that the split was in the contract. Pyraxis ate the contract. Then, for the sake of consistency, he ate his partner.\n\nSince that day he has talked in his sleep in two voices. The tones differ, but the demand is the same: all of it.'
            }
          },
          unlocks: [
            'cap:A',
            'synergy:s_foreseen', 'synergy:s_votive', 'synergy:s_starplague', 'synergy:s_runecircuit',
            'synergy:s_rustgarden', 'synergy:s_ghostgiant', 'synergy:s_cauldron', 'synergy:s_stainedhalo'
          ]
        }
      ]
    },

    /* ================================================================ BÖLÜM VIII */
    {
      id: 8, code: 'VIII',
      title: { tr: 'Paslı Hale', en: 'The Rusted Halo' },
      subtitle: { tr: 'Yağmurlu Katedral, Cennet Dökümhanesi', en: 'The Rainswept Cathedral, the Heaven Foundry' },
      /* YAZAR NOTU: Kendi bölüm hikâyeni buraya yazabilirsin */
      intro: {
        tr: 'Katedralin çatısı akıyor ve akan şey yağmur değil. Yukarıda bir dökümhane var; melekler orada dökülüyor, soğutuluyor, numaralanıyor. Son parti hatalı çıktı. Geri göndermek yerine yeryüzüne bıraktılar.',
        en: 'The cathedral roof is leaking, and what leaks is not rain. There is a foundry above, where angels are cast, cooled and numbered. The last batch came out flawed. Instead of melting it down, they dropped it on the earth.'
      },
      outro: {
        tr: 'Dökümhanenin ateşi söndü. Dualar yeniden sıraya alındı; tahmini bekleme süresi hesaplanamıyor.',
        en: 'The foundry fire is out. Prayers have been placed back in the queue. The estimated wait cannot be calculated.'
      },
      spRange: [660, 770], sealRewardBase: 24, xpRewardBase: 620,
      stages: [
        {
          stageNum: 1, isBoss: false,
          title: { tr: 'Çatı Süsü', en: 'Roof Ornament' },
          briefing: { tr: 'Katedralin on iki gargoili vardı. Bugün on üç tane sayılıyor ve biri ıslak değil.', en: 'The cathedral had twelve gargoyles. Today there are thirteen, and one of them is dry.' },
          enemy: { name: 'Grotto', title: { tr: 'On Üçüncü Süs', en: 'the Thirteenth Ornament' }, race: 'gargoyle', arch: 'guardian', element: 'water', talent: 'evolution', rarity: 'epic', relic: 'r_bell', weakness: 'w_slowstart', sp: 660 },
          unlocks: []
        },
        {
          stageNum: 2, isBoss: false,
          title: { tr: 'Fazla Işık', en: 'Too Much Light' },
          briefing: { tr: 'Vitraydan içeri öğle güneşi vuruyor. Saat gece üç.', en: 'Noon sunlight is pouring through the stained glass. It is three in the morning.' },
          enemy: { name: 'Lumen', title: { tr: 'Gece Üçte Doğan', en: 'Risen at Three' }, race: 'fallen', arch: 'paladin', element: 'light', talent: 'smite', rarity: 'epic', relic: 'r_lantern', weakness: 'w_dark', sp: 676 },
          unlocks: ['element:light']
        },
        {
          stageNum: 3, isBoss: false,
          title: { tr: 'Günah Çıkarma Kabini', en: 'The Confessional' },
          briefing: { tr: 'Kabinin öbür tarafındaki ses günahlarını senden önce sayıyor. İkisini henüz işlemedin.', en: 'The voice on the other side lists your sins before you can. Two of them you have not committed yet.' },
          enemy: { name: 'Absolon', title: { tr: 'Bağışlamayı Unutan', en: 'Who Forgot How to Forgive' }, race: 'undead', arch: 'monk', element: 'light', talent: 'purify', rarity: 'epic', relic: 'r_beads', weakness: 'w_hubris', sp: 691 },
          unlocks: []
        },
        {
          stageNum: 4, isBoss: false,
          title: { tr: 'Tahtsız Dua', en: 'A Prayer Without a Throne' },
          briefing: { tr: 'Mahzendeki kral her gece tacını geri istemek için dua ediyor. Bu gece bir cevap geldi: sen.', en: 'Every night the king in the crypt prays for his crown. Tonight he received an answer: you.' },
          enemy: { name: 'Aldemar', title: { tr: 'Tacı Rehinde', en: 'Whose Crown Is Pawned' }, race: 'human', arch: 'exking', element: 'neutral', talent: 'absolute', rarity: 'epic', relic: 'r_meltingcrown', weakness: 'w_mirror', sp: 707 },
          unlocks: []
        },
        {
          stageNum: 5, isBoss: false,
          title: { tr: 'Hatalı Parti', en: 'The Flawed Batch' },
          briefing: { tr: 'Seri numarası 0-0-7-1. Kanatları ters takılmış, merhameti hiç takılmamış.', en: 'Serial number 0-0-7-1. The wings were mounted backwards, and the mercy was never mounted at all.' },
          enemy: { name: 'Seraph-71', title: { tr: 'Merhameti Eksik Sevkiyat', en: 'Shipped Without Mercy' }, race: 'mechangel', arch: 'paladin', element: 'light', talent: 'absolute', rarity: 'legendary', relic: 'r_bell', weakness: 'w_rust', sp: 723 },
          unlocks: ['family:sacred', 'race:gargoyle', 'race:mechangel', 'race:fallen', 'arch:paladin', 'arch:monk', 'arch:exking']
        },
        {
          stageNum: 6, isBoss: false,
          title: { tr: 'Döküm Ustası', en: 'The Master Caster' },
          briefing: { tr: 'Haleleri tek tek o dövüyor. Kendi halesini yıllar önce körüğe attığı söyleniyor.', en: 'She hammers out the halos one by one. They say she threw her own into the bellows years ago.' },
          enemy: { name: 'Anvilla', title: { tr: 'Haleleri Döven', en: 'Beater of Halos' }, race: 'dwarf', arch: 'engineer', element: 'fire', talent: 'evolution', rarity: 'legendary', relic: 'r_dragonscale', weakness: 'w_water', sp: 739 },
          unlocks: []
        },
        {
          stageNum: 7, isBoss: false,
          title: { tr: 'İstifa Mektubu', en: 'Letter of Resignation' },
          briefing: { tr: 'Dokuzuncu katın son sakini istifasını elden vermek istiyor. Kime vereceğini hatırlamıyor, sana benzetti.', en: 'The last resident of the ninth floor wants to resign in person. It cannot recall to whom, but you look familiar.' },
          enemy: { name: 'Uriel-Neth', title: { tr: 'Kovulmadan Çıkan', en: 'Who Left Before Being Fired' }, race: 'fallen', arch: 'duelist', element: 'dark', talent: 'fatebender', rarity: 'legendary', relic: 'r_scythe', weakness: 'w_light', sp: 755 },
          unlocks: []
        },
        {
          stageNum: 8, isBoss: true,
          title: { tr: 'Paslı Hale', en: 'The Rusted Halo' },
          briefing: { tr: 'Dökümhanenin ilk meleği hâlâ çalışıyor. Garanti süresi yaratılıştan bir gün önce dolmuş.', en: 'The first angel the foundry ever cast is still in service. Its warranty expired a day before Creation.' },
          enemy: {
            name: { tr: 'Birinci Seri', en: 'The First Series' }, title: { tr: 'Son Hükmü Okuyan', en: 'Who Reads the Final Verdict' }, race: 'mechangel', arch: 'executioner', element: 'light', talent: 'lastverdict', rarity: 'legendary', relic: 'r_bell', weakness: 'w_dark', sp: 770,
            warCry: { tr: 'Hüküm okundu. İtiraz masası kapalıdır.', en: 'The verdict has been read. The appeals desk is closed.' },
            lore: {
              tr: 'Dökümhane onu denemek için yaptı: tek kanat, tek hale, tek cümle. O cümle hâlâ hafızasındadır ve her savaşın sonunda okur. Sonraki seriler daha hafif, daha güzel ve daha kararsız çıktı.\n\nHalesindeki pas silinemiyor. Ustalar bunun pas olmadığını, eski hükümlerin birikip kuruduğunu söylüyor.',
              en: 'The foundry built it as a trial: one wing, one halo, one sentence. The sentence is still in its memory, and it reads it aloud at the end of each battle. Later series came out lighter, prettier, and less certain.\n\nThe rust on its halo cannot be cleaned. The casters say it is not rust at all, only old verdicts, layered and dried.'
            }
          },
          unlocks: ['rarity:legendary', 'talent:lastverdict']
        }
      ]
    },

    /* ================================================================ BÖLÜM IX */
    {
      id: 9, code: 'IX',
      title: { tr: 'Yaşanmamış Salı', en: 'The Tuesday That Never Was' },
      subtitle: { tr: 'Takvimde olmayan gün', en: 'A day missing from the calendar' },
      /* YAZAR NOTU: Kendi bölüm hikâyeni buraya yazabilirsin */
      intro: {
        tr: 'Takvimden bir salı düştü. Pazartesi yatanlar çarşamba kalktı ve kimse şikâyet etmedi. Lonca’nın kasasında ise o güne ait bir tutanak var: sekiz imza, sekiz ölüm, bir aday. İmzalar senin el yazınla atılmış.',
        en: 'A Tuesday has fallen out of the calendar. Those who went to bed on Monday woke on Wednesday, and nobody complained. Yet the Guild’s vault holds a report from that day: eight signatures, eight deaths, one recruit. The signatures are in your handwriting.'
      },
      outro: {
        tr: 'Salı yerine kondu. O gün ölenler hâlâ ölü, ama artık hangi gün öldükleri biliniyor.',
        en: 'Tuesday is back in its place. Those who died on it are still dead, but at least the date is known.'
      },
      spRange: [740, 845], sealRewardBase: 26, xpRewardBase: 750,
      stages: [
        {
          stageNum: 1, isBoss: false,
          title: { tr: 'Sabah 08.17', en: '8:17 in the Morning' },
          briefing: { tr: 'Meydandaki saat 08.17’de duruyor. Altındaki adam da öyle, ama seni görünce ikisi birden işledi.', en: 'The clock in the square has stopped at 8:17. So has the man beneath it, until he saw you and both of them resumed.' },
          enemy: { name: 'Punctus', title: { tr: 'Randevusuna Donan', en: 'Frozen for His Appointment' }, race: 'golem', arch: 'timebender', element: 'neutral', talent: 'timeskip', rarity: 'legendary', relic: 'r_clockhand', weakness: 'w_slowstart', sp: 740 },
          unlocks: []
        },
        {
          stageNum: 2, isBoss: false,
          title: { tr: 'Yarının Gazetesi', en: 'Tomorrow’s Paper' },
          briefing: { tr: 'Gazeteci çocuk ölüm ilanını sana bedava veriyor. Fotoğrafta üstündeki kıyafet var.', en: 'The paperboy lets you have your own obituary for free. In the photograph you are wearing today’s clothes.' },
          enemy: { name: 'Extra', title: { tr: 'Haberi Önce Yapan', en: 'Who Makes the News First' }, race: 'crowfolk', arch: 'oracle', element: 'dark', talent: 'fatebender', rarity: 'legendary', relic: 'r_diary', weakness: 'w_panic', sp: 755 },
          unlocks: []
        },
        {
          stageNum: 3, isBoss: false,
          title: { tr: 'Doğmamış Çocuk', en: 'The Unborn Child' },
          briefing: { tr: 'Çocuk annesini arıyor. Annesi dört yüz yıl sonra doğacak ve çocuk beklemeyi sevmiyor.', en: 'The child is looking for its mother. She will be born in four hundred years, and the child does not like to wait.' },
          enemy: { name: 'Orphelin', title: { tr: 'Gelecek Yüzyılın Yetimi', en: 'Orphan of the Coming Century' }, race: 'chronoling', arch: 'timebender', element: 'neutral', talent: 'timeskip', rarity: 'legendary', relic: 'r_hourglass', weakness: 'w_mercy', sp: 770 },
          unlocks: ['family:cosmic', 'race:chronoling', 'arch:timebender', 'arch:oracle']
        },
        {
          stageNum: 4, isBoss: false,
          title: { tr: 'Aynı Kapı', en: 'The Same Door' },
          briefing: { tr: 'Bu kapıdan üçüncü kez giriyorsun. İlk ikisinde de aynı kişi açtı ve ikisinde de daha yaşlıydı.', en: 'This is the third time you have walked through this door. The same person opened it before, older each time.' },
          enemy: { name: 'Doorman', title: { tr: 'Geriye Yaşlanan', en: 'Aging Backwards' }, race: 'human', arch: 'oracle', element: 'light', talent: 'phoenix', rarity: 'legendary', relic: 'r_spareheart', weakness: 'w_narcolepsy', sp: 785 },
          unlocks: []
        },
        {
          stageNum: 5, isBoss: false,
          title: { tr: 'Öğle Tatili', en: 'Lunch Break' },
          briefing: { tr: 'Zaman öğle tatiline çıktı ve yerine birini bıraktı. Vekil işini fazla ciddiye alıyor.', en: 'Time has gone out for lunch and left a substitute. The substitute is taking the job far too seriously.' },
          enemy: { name: 'Interim', title: { tr: 'Zamanın Vekili', en: 'Acting Head of Time' }, race: 'chronoling', arch: 'executioner', element: 'dark', talent: 'entropy', rarity: 'legendary', relic: 'r_scythe', weakness: 'w_hubris', sp: 800 },
          unlocks: ['relic:legendary', 'talent:legendary']
        },
        {
          stageNum: 6, isBoss: false,
          title: { tr: 'Kayıp Eşya Bürosu', en: 'Lost Property' },
          briefing: { tr: 'Raflarda kaybolan saatler, unutulan yaşlar ve bir salı duruyor. Memur teslim fişini soruyor.', en: 'On the shelves are lost hours, forgotten birthdays, and one Tuesday. The clerk asks for your receipt.' },
          enemy: { name: 'Mislay', title: { tr: 'Sahibini Soran Memur', en: 'the Clerk Who Asks Whose' }, race: 'parasite', arch: 'gambler', element: 'nature', talent: 'statthief', rarity: 'legendary', relic: 'r_seed', weakness: 'w_poison', sp: 815 },
          unlocks: []
        },
        {
          stageNum: 7, isBoss: false,
          title: { tr: 'Gece 23.59', en: '11:59 at Night' },
          briefing: { tr: 'Gün bitmek istemiyor. Son dakikayı omzunda taşıyan biri, onu kimseye vermiyor.', en: 'The day refuses to end. Somebody is carrying its last minute on their shoulder and will not hand it over.' },
          enemy: { name: 'Vesper', title: { tr: 'Son Dakikanın Hamalı', en: 'Porter of the Last Minute' }, race: 'fallen', arch: 'timebender', element: 'dark', talent: 'timeskip', rarity: 'legendary', relic: 'r_hourglass', weakness: 'w_breath', sp: 830 },
          unlocks: []
        },
        {
          stageNum: 8, isBoss: true,
          title: { tr: 'Sekizinci İmza', en: 'The Eighth Signature' },
          briefing: { tr: 'Tutanaktaki el yazısının sahibi seni bekliyor. Seni senden iyi taklit ediyor, çünkü önce o yapmış.', en: 'The owner of that handwriting is waiting for you. They imitate you better than you do, having done it first.' },
          enemy: {
            name: { tr: 'Salı', en: 'Tuesday' }, title: { tr: 'Takvimden Düşen Gün', en: 'the Day That Fell Out' }, race: 'chronoling', arch: 'oracle', element: 'neutral', talent: 'timeskip', rarity: 'mythic', relic: 'r_hourglass', weakness: 'w_backlash', sp: 845,
            warCry: { tr: 'Beni unutamazsın, hiç yaşamadın ki!', en: 'You cannot forget me, you never lived me!' },
            lore: {
              tr: 'O bir gündü. İçinde sıradan şeyler vardı: ekmek, yağmur, bir kavga, iki barışma. Sonra biri çarkı fazla hızlı çevirdi ve o gün yerinden çıktı.\n\nYaşanmamış bir gün ne yapar? Kendini yaşayacak birini arar. Salı, sekiz kişiyi denedi. Sekizi de içinde bir gün boyunca kaldı, sekizi de çarşambaya çıkamadı.',
              en: 'It was a day once. It held ordinary things: bread, rain, one quarrel, two reconciliations. Then somebody spun the wheel too fast, and the day came loose.\n\nWhat does a day do when nobody has lived it? It looks for someone who will. Tuesday tried eight people. All eight stayed inside it for a day, and none of them came out on Wednesday.'
            }
          },
          unlocks: ['cap:S', 'chaos:legendary']
        }
      ]
    },

    /* ================================================================ BÖLÜM X */
    {
      id: 10, code: 'X',
      title: { tr: 'Dünyanın Omurgası', en: 'The Spine of the World' },
      subtitle: { tr: 'Titan sıradağları, sönen süpernova', en: 'The Titan Range, beneath a dying supernova' },
      /* YAZAR NOTU: Kendi bölüm hikâyeni buraya yazabilirsin */
      intro: {
        tr: 'Dağlar kıpırdadı. Haritacılar buna deprem dedi, çobanlar sırtını kaşıdı dedi. Çobanlar haklıydı. Gökte de bir yıldız sönüyor ve ışığı doğrudan sırtın üstüne, uyanan şeyin gözüne vuruyor.',
        en: 'The mountains moved. Mapmakers called it an earthquake; shepherds said it was scratching its back. The shepherds were right. Above, a star is dying, and its light falls directly on the ridge, into the eye of the thing that is waking up.'
      },
      outro: {
        tr: 'Dağlar yeniden uzandı. Haritalar bu kez doğru çizildi: üzerinde “uyuyor, uyandırmayın” yazıyor.',
        en: 'The mountains have lain back down. This time the maps were drawn correctly. They read: “asleep, do not wake”.'
      },
      spRange: [810, 915], sealRewardBase: 28, xpRewardBase: 920,
      stages: [
        {
          stageNum: 1, isBoss: false,
          title: { tr: 'Etekteki Köy', en: 'The Village at the Foot' },
          briefing: { tr: 'Köylüler dağa her yıl bir çift çorap örüyor. Bu yıl yetiştiremediler.', en: 'Each year the villagers knit the mountain a pair of socks. This year they did not finish in time.' },
          enemy: { name: 'Yarnulf', title: { tr: 'Tek Çorabın Ustası', en: 'Master of the Single Sock' }, race: 'orc', arch: 'monk', element: 'nature', talent: 'absolute', rarity: 'legendary', relic: 'r_seed', weakness: 'w_fire', sp: 810 },
          unlocks: []
        },
        {
          stageNum: 2, isBoss: false,
          title: { tr: 'Taş Kesen Rüzgâr', en: 'The Stonecutting Wind' },
          briefing: { tr: 'Rüzgâr burada kayalara isim kazıyor. Alfabetik gidiyor ve senin harfine gelmiş.', en: 'Up here the wind carves names into the rock. It goes in alphabetical order, and it has reached your letter.' },
          enemy: { name: 'Sirocco', title: { tr: 'Adları Kazıyan', en: 'Carver of Names' }, race: 'djinn', arch: 'assassin', element: 'neutral', talent: 'fatebender', rarity: 'legendary', relic: 'r_clockhand', weakness: 'w_bones', sp: 825 },
          unlocks: []
        },
        {
          stageNum: 3, isBoss: false,
          title: { tr: 'Düşen Kıvılcım', en: 'The Fallen Spark' },
          briefing: { tr: 'Yıldızdan bir parça kopup yamaca düştü. Kalktı, üstünü silkti ve adını sordu. Kendi adını.', en: 'A piece of the star broke off and landed on the slope. It got up, dusted itself off, and asked for a name. Its own.' },
          enemy: { name: 'Novaline', title: { tr: 'Yıldızdan Kopan', en: 'Broken Off a Star' }, race: 'starborn', arch: 'glasscannon', element: 'light', talent: 'phoenix', rarity: 'legendary', relic: 'r_pocketstar', weakness: 'w_glassjaw', sp: 840 },
          unlocks: ['race:starborn', 'race:titan']
        },
        {
          stageNum: 4, isBoss: false,
          title: { tr: 'Üçüncü Omur', en: 'The Third Vertebra' },
          briefing: { tr: 'Tünel sandığın yer bir omurganın içi. Kapı sandığın yer de az önce yutkundu.', en: 'What you took for a tunnel is the inside of a spine. What you took for a door just swallowed.' },
          enemy: { name: 'Atlasson', title: { tr: 'Üçüncü Omurun Bekçisi', en: 'Keeper of the Third Vertebra' }, race: 'titan', arch: 'guardian', element: 'neutral', talent: 'evolution', rarity: 'legendary', relic: 'r_dragonscale', weakness: 'w_rust', sp: 855 },
          unlocks: []
        },
        {
          stageNum: 5, isBoss: false,
          title: { tr: 'Kapısı Yakılmış Oda', en: 'The Room with the Burned Door' },
          briefing: { tr: 'Dağın içinde bir oda var, kapısı yanmış, kilidi duruyor. İçeride biri yıldız külü süpürüyor.', en: 'There is a room inside the mountain. The door has burned away, but the lock remains. Somebody inside is sweeping up star ash.' },
          enemy: { name: 'Custodia', title: { tr: 'Kilidi Bekleyen', en: 'Who Guards the Lock' }, race: 'starborn', arch: 'engineer', element: 'fire', talent: 'inferno', rarity: 'legendary', relic: 'r_starash', weakness: 'w_water', sp: 870 },
          unlocks: [
            'relic:r_doorlesskey', 'relic:r_starash',
            'synergy:s_butterfly', 'synergy:s_deeppressure', 'synergy:s_nightrite', 'synergy:s_walkingwall',
            'synergy:s_accident', 'synergy:s_fourthwall', 'synergy:s_threeseasons', 'synergy:s_redpack'
          ]
        },
        {
          stageNum: 6, isBoss: false,
          title: { tr: 'Çığ', en: 'Avalanche' },
          briefing: { tr: 'Çığ aşağı inerken yavaşladı, durdu ve yolunu sordu. Yanlış tarif etme.', en: 'On its way down the avalanche slowed, stopped, and asked for directions. Do not send it the wrong way.' },
          enemy: { name: 'Lavin', title: { tr: 'Yolunu Soran Çığ', en: 'the Avalanche That Asked' }, race: 'frostgiant', arch: 'juggernaut', element: 'water', talent: 'gravitywell', rarity: 'legendary', relic: 'r_anchor', weakness: 'w_hubris', sp: 885 },
          unlocks: []
        },
        {
          stageNum: 7, isBoss: false,
          title: { tr: 'Göz Kapağı', en: 'The Eyelid' },
          briefing: { tr: 'Tepedeki vadi bir göz kapağı. Kirpiklerinde nöbet tutan biri, onu kapalı tutmaya çalışıyor; seni de sesin yüzünden vuracak.', en: 'The valley at the summit is an eyelid. Somebody posted among the lashes is trying to keep it shut, and your footsteps are loud.' },
          enemy: { name: 'Hush', title: { tr: 'Dağa Ninni Söyleyen', en: 'Who Sings the Mountain to Sleep' }, race: 'titan', arch: 'bard', element: 'nature', talent: 'talentseal', rarity: 'legendary', relic: 'r_doorlesskey', weakness: 'w_narcolepsy', sp: 900 },
          unlocks: []
        },
        {
          stageNum: 8, isBoss: true,
          title: { tr: 'Uyanan Sırt', en: 'The Waking Ridge' },
          briefing: { tr: 'Artık uyanık. Seni henüz görmedi, yalnızca bir şeyin gıdıkladığını hissediyor.', en: 'It is awake now. It has not seen you yet. It only feels that something tickles.' },
          enemy: {
            name: 'Orogen', title: { tr: 'Haritaları Eskiten', en: 'Who Outdates the Maps' }, race: 'titan', arch: 'juggernaut', element: 'neutral', talent: 'absolute', rarity: 'mythic', relic: 'r_dragonscale', weakness: 'w_slowstart', sp: 915,
            warCry: { tr: 'BEŞ DAKİKA DAHA!', en: 'FIVE MORE MINUTES!' },
            lore: {
              tr: 'Orogen yatalı on bir bin yıl oldu. Üstünde ormanlar büyüdü, üç imparatorluk kuruldu, üçü de yıkıldı. Hiçbirini fark etmedi; rüyasında küçük, gürültülü bir şeylerin koşuşturduğunu görüyordu.\n\nOnu uyandıran savaşlar değildi. Sönmekte olan bir yıldızın ışığı, on bir bin yıl sonra ilk kez doğru açıdan geldi ve sol gözüne vurdu.',
              en: 'It has been eleven thousand years since Orogen lay down. Forests grew on top of it, three empires rose, and all three fell. It noticed none of them. In its dreams, something small and noisy kept running about.\n\nIt was not the wars that woke it. The light of a dying star came in at the right angle for the first time in eleven thousand years, and struck its left eye.'
            }
          },
          unlocks: ['cap:OMEGA']
        }
      ]
    },

    /* ================================================================ BÖLÜM XI */
    {
      id: 11, code: 'XI',
      title: { tr: 'Gözlemlenemeyen', en: 'The Unobservable' },
      subtitle: { tr: 'Evrenin hemen dışı', en: 'Just outside the universe' },
      /* YAZAR NOTU: Kendi bölüm hikâyeni buraya yazabilirsin */
      intro: {
        tr: 'Evrenin dışında bir koridor var. Halısı sessiz, ışığı sabit, kapıları numarasız. Lonca burada bir ofis tutuyor ve kirayı neyle ödediğini yazmamış. Buradan sonra düşmanlar seni görmek için değil, fark etmek için eğilecek.',
        en: 'There is a corridor outside the universe. The carpet is silent, the light never flickers, and the doors have no numbers. The Guild rents an office here and has not recorded what it pays with. From now on your enemies will bend down not to see you, but to notice you.'
      },
      outro: {
        tr: 'Koridorun sonundaki ışık söndürüldü. Kapanan kapının üstünde tek bir kelime var: “Çark”.',
        en: 'The light at the end of the corridor has been switched off. On the last door there is a single word: “Wheel”.'
      },
      spRange: [890, 995], sealRewardBase: 30, xpRewardBase: 1010,
      stages: [
        {
          stageNum: 1, isBoss: false,
          title: { tr: 'Resepsiyon', en: 'Reception' },
          briefing: { tr: 'Ziyaretçi kartını dolduruyorsun. “Geliş nedeni” kısmı önceden doldurulmuş: “ölmek”.', en: 'You fill in the visitor’s card. The line for “purpose of visit” has been completed in advance: “to die”.' },
          enemy: { name: 'Concierge', title: { tr: 'Kartı Önceden Dolduran', en: 'Who Fills In the Card Beforehand' }, race: 'mechangel', arch: 'oracle', element: 'light', talent: 'absolute', rarity: 'legendary', relic: 'r_pocketstar', weakness: 'w_dark', sp: 890 },
          unlocks: []
        },
        {
          stageNum: 2, isBoss: false,
          title: { tr: 'Numarasız Kapı', en: 'The Unnumbered Door' },
          briefing: { tr: 'Kapının arkasında bir oda, odada bir adam, adamın içinde bir koridor var. Koridorda da sen varsın.', en: 'Behind the door is a room, in the room is a man, in the man is a corridor. And in the corridor is you.' },
          enemy: { name: 'Recursa', title: { tr: 'İçinde Kendin Olan', en: 'Who Contains You' }, race: 'glitch', arch: 'chaosherald', element: 'neutral', talent: 'realityrift', rarity: 'legendary', relic: 'r_errorcube', weakness: 'w_backlash', sp: 905 },
          unlocks: []
        },
        {
          stageNum: 3, isBoss: false,
          title: { tr: 'İlk Bakış', en: 'The First Glance' },
          briefing: { tr: 'Seni fark etti. Dosyaya göre bu bir iltifat, dosyayı yazan kâtibe göre de son cümle.', en: 'It has noticed you. According to the file this is a compliment. According to the scribe who wrote it, this was the last sentence.' },
          enemy: { name: 'Aeon-Null', title: { tr: 'Ucundan Fark Eden', en: 'Who Barely Noticed' }, race: 'cosmic', arch: 'timebender', element: 'dark', talent: 'entropy', rarity: 'mythic', relic: 'r_pocketstar', weakness: 'w_hubris', sp: 920 },
          unlocks: ['rarity:mythic', 'race:cosmic']
        },
        {
          stageNum: 4, isBoss: false,
          title: { tr: 'Deneme Evreni', en: 'The Trial Universe' },
          briefing: { tr: 'Rafta küçük, yarım bir evren duruyor. Yanındaki notta “olmadı, yine de atmaya kıyamadım” yazıyor.', en: 'A small, half-finished universe sits on the shelf. The note beside it says “did not work, could not bear to throw it out”.' },
          enemy: { name: 'Draftling', title: { tr: 'Yarım Kalan Tanrı', en: 'the Half-Made God' }, race: 'slime', arch: 'elementalist', element: 'light', talent: 'evolution', rarity: 'mythic', relic: 'r_seed', weakness: 'w_glassjaw', sp: 935 },
          unlocks: []
        },
        {
          stageNum: 5, isBoss: false,
          title: { tr: 'Sessiz Halı', en: 'The Silent Carpet' },
          briefing: { tr: 'Halı ayak seslerini yutuyor. Bu sabahtan beri kendi kalp atışını da duymadın.', en: 'The carpet swallows footsteps. You have not heard your own heartbeat since this morning either.' },
          enemy: { name: 'Plush', title: { tr: 'Son Sesi Saklayan', en: 'Keeper of the Last Sound' }, race: 'shadow', arch: 'assassin', element: 'dark', talent: 'onepunch', rarity: 'mythic', relic: 'r_scythe', weakness: 'w_light', sp: 950 },
          unlocks: []
        },
        {
          stageNum: 6, isBoss: false,
          title: { tr: 'Çarkın Nefesi', en: 'Breath of the Wheel' },
          briefing: { tr: 'Koridorun duvarı düzenli aralıklarla ısınıyor. Arkasında dev bir şey dönüyor ve her turda nefes alıyor.', en: 'The corridor wall grows warm at regular intervals. Behind it something enormous is turning, and it takes a breath with every turn.' },
          enemy: { name: 'Respira', title: { tr: 'Turda Bir Nefes', en: 'One Breath per Turn' }, race: 'cosmic', arch: 'monk', element: 'light', talent: 'wheelbreath', rarity: 'mythic', relic: 'r_hourglass', weakness: 'w_breath', sp: 965 },
          unlocks: ['talent:mythic', 'talent:wheelbreath']
        },
        {
          stageNum: 7, isBoss: false,
          title: { tr: 'Kira Günü', en: 'Rent Day' },
          briefing: { tr: 'Ev sahibi kirayı almaya geldi. Lonca bu ay seni yolladı.', en: 'The landlord has come to collect. This month the Guild sent you.' },
          enemy: { name: 'Tenebrus', title: { tr: 'Kirayı Adayla Alan', en: 'Who Takes the Rent in Recruits' }, race: 'demon', arch: 'exking', element: 'dark', talent: 'absolute', rarity: 'mythic', relic: 'r_namelesssword', weakness: 'w_light', sp: 980 },
          unlocks: []
        },
        {
          stageNum: 8, isBoss: true,
          title: { tr: 'Işığı Kapatan', en: 'Lights Out' },
          briefing: { tr: 'Koridorun sonunda bir düğme, düğmenin başında bir parmak var. Parmağın sahibini görmek için geri çekilmen gerek; geri çekilecek yer yok.', en: 'At the end of the corridor there is a switch, and on the switch a finger. To see whose it is you would have to step back, and there is nowhere to step.' },
          enemy: {
            name: 'Omnivane', title: { tr: 'Düğmenin Başındaki', en: 'the One at the Switch' }, race: 'cosmic', arch: 'oracle', element: 'dark', talent: 'realityrift', rarity: 'mythic', relic: 'r_offbutton', weakness: 'w_light', sp: 995,
            warCry: { tr: 'Çıkarken ışığı kapatıyorum.', en: 'I am turning off the lights on my way out.' },
            lore: {
              tr: 'Omnivane evrenleri kapatmakla görevlidir. Kötü niyeti yoktur; birinin faturayı düşünmesi gerekir. Bugüne kadar kapattığı evrenlerin sayısını tutmaz, çünkü o sayının yazılacağı bir yer kalmamıştır.\n\nParmağı bu evrenin düğmesinde uzun zamandır bekliyor. Bir şey onu her seferinde durduruyor: çarkın sesi. Bittiğinde haber verilmesini istedi.',
              en: 'Omnivane’s task is to switch universes off. There is no malice in it; somebody has to think of the bill. It keeps no count of those it has closed, as no place is left where the number could be written.\n\nIts finger has rested on this universe’s switch for a long time. One thing stops it each time: the sound of the wheel. It has asked to be told when it is over.'
            }
          },
          unlocks: ['relic:mythic', 'chaos:mythic']
        }
      ]
    },

    /* ================================================================ BÖLÜM XII */
    {
      id: 12, code: 'XII',
      title: { tr: 'Çarkın Göbeği', en: 'The Hub of the Wheel' },
      subtitle: { tr: 'Lonca’nın en alt katı', en: 'The lowest floor of the Guild' },
      /* YAZAR NOTU: Kendi bölüm hikâyeni buraya yazabilirsin */
      intro: {
        tr: 'Koridorun son kapısı Lonca’nın bodrumuna açıldı. En başından beri ayağının altındaymış. Çark burada dönüyor ve onu döndürenler, adını kurşun kalemle yazan kâtipten morg görevlisine kadar, tanıdık yüzler.',
        en: 'The last door of the corridor opened onto the Guild’s own basement. It was beneath your feet from the start. The wheel turns down here, and those who turn it have familiar faces, from the scribe who wrote your name in pencil to the attendant of the morgue.'
      },
      outro: {
        tr: 'Çark durdu. Sessizlikte bir kâtip kalemini açtı, dosyanı aldı ve adının üstünden bu kez mürekkeple geçti. Sonra çarkı sana uzattı.',
        en: 'The wheel has stopped. In the silence a scribe uncapped a pen, took your file, and went over your name again, this time in ink. Then the wheel was handed to you.'
      },
      spRange: [960, 1140], sealRewardBase: 32, xpRewardBase: 1150,
      stages: [
        {
          stageNum: 1, isBoss: false,
          title: { tr: 'Kurşun Kalem', en: 'The Pencil' },
          briefing: { tr: 'Adını yazan kâtip silgisini çıkardı. Kişisel bir şey olmadığını söylüyor, sesi titriyor.', en: 'The scribe who wrote your name has taken out an eraser. He says it is nothing personal, and his voice shakes.' },
          enemy: { name: { tr: 'Kâtip Lethe', en: 'Lethe the Scribe' }, title: { tr: 'Adını Silen', en: 'Who Rubs Out Your Name' }, race: 'crowfolk', arch: 'oracle', element: 'neutral', talent: 'talentseal', rarity: 'mythic', relic: 'r_eraser', weakness: 'w_mercy', sp: 960 },
          unlocks: []
        },
        {
          stageNum: 2, isBoss: false,
          title: { tr: 'Morg Görevlisi', en: 'The Morgue Attendant' },
          briefing: { tr: 'Kaybettiğin herkesi o yıkadı, o etiketledi. Son çekmeceyi senin ölçünde yaptırmış.', en: 'He washed and tagged everyone you lost. The last drawer was built to your measurements.' },
          enemy: { name: 'Sexton', title: { tr: 'Son Çekmecenin Sahibi', en: 'of the Last Drawer' }, race: 'undead', arch: 'necromancer', element: 'dark', talent: 'lastbreath', rarity: 'mythic', relic: 'r_toetag', weakness: 'w_light', sp: 985 },
          unlocks: []
        },
        {
          stageNum: 3, isBoss: false,
          title: { tr: 'Veznedar', en: 'The Cashier' },
          briefing: { tr: 'Ödediğin bütün Mühürler burada. Eritilip çarkın dişlilerine dökülmüş, veznedar da makbuzunu hazırlamış.', en: 'Every Seal you ever paid is here, melted down and cast into the gears of the wheel. The cashier has your receipt ready.' },
          enemy: { name: 'Coffer', title: { tr: 'Mühürleri Eriten', en: 'Who Melts the Seals' }, race: 'dragonkin', arch: 'gambler', element: 'fire', talent: 'bloodfeast', rarity: 'mythic', relic: 'r_meltingcrown', weakness: 'w_greed', sp: 1010 },
          unlocks: []
        },
        {
          stageNum: 4, isBoss: false,
          title: { tr: 'Kırık Tel', en: 'The Broken Spoke' },
          briefing: { tr: 'Çarkın bir teli eksik. Onu söken çırak yazgısız kaldı ve telin yerine geçmesi istendi. O da seni önerdi.', en: 'One spoke of the wheel is missing. The apprentice who pulled it out was left without a fate, and was told to take its place. He suggested you.' },
          enemy: { name: 'Spindle', title: { tr: 'Yazgısı Silinmiş Çırak', en: 'the Apprentice Without a Fate' }, race: 'human', arch: 'chaosherald', element: 'neutral', talent: 'unwritten', rarity: 'mythic', relic: 'r_wheelspoke', weakness: 'w_clumsy', sp: 1035 },
          unlocks: ['talent:unwritten', 'relic:r_wheelspoke', 'relic:r_emptyglove']
        },
        {
          stageNum: 5, isBoss: false,
          title: { tr: 'Önceki Kazanan', en: 'The Previous Winner' },
          briefing: { tr: 'Senden önce biri buraya kadar geldi. Kazandı, çarkı teslim aldı ve bir daha dışarı çıkmadı.', en: 'Somebody made it this far before you. She won, was handed the wheel, and never went outside again.' },
          enemy: { name: 'Victrix', title: { tr: 'Çıkışı Bulamayan Şampiyon', en: 'the Champion Who Never Left' }, race: 'starborn', arch: 'duelist', element: 'light', talent: 'phoenix', rarity: 'mythic', relic: 'r_namelesssword', weakness: 'w_mirror', sp: 1060 },
          unlocks: []
        },
        {
          stageNum: 6, isBoss: false,
          title: { tr: 'Dişliler', en: 'The Gears' },
          briefing: { tr: 'Çarkı döndüren şey makine değil. Zincire vurulmuş bir titan, on binlerce yıldır aynı daireyi yürüyor.', en: 'It is no machine that turns the wheel. It is a titan in chains, and it has walked the same circle for tens of thousands of years.' },
          enemy: { name: 'Treadmaul', title: { tr: 'Dairenin Mahkûmu', en: 'Prisoner of the Circle' }, race: 'titan', arch: 'juggernaut', element: 'nature', talent: 'gravitywell', rarity: 'mythic', relic: 'r_anchor', weakness: 'w_rust', sp: 1085 },
          unlocks: []
        },
        {
          stageNum: 7, isBoss: false,
          title: { tr: 'Boş Eldiven', en: 'The Empty Glove' },
          briefing: { tr: 'Lonca Ustası’nın koltuğunda yalnızca bir eldiven oturuyor. Kalktı, selam verdi, yumruğunu sıktı.', en: 'Only a glove sits in the Guildmaster’s chair. It rose, greeted you, and made a fist.' },
          enemy: { name: { tr: 'Usta', en: 'The Guildmaster' }, title: { tr: 'Koltuğunda Oturmayan', en: 'Who Is Not in His Chair' }, race: 'cosmic', arch: 'exking', element: 'dark', talent: 'absolute', rarity: 'mythic', relic: 'r_emptyglove', weakness: 'w_hubris', sp: 1110 },
          unlocks: []
        },
        {
          stageNum: 8, isBoss: true,
          title: { tr: 'Çarkı Kıran', en: 'Wheelbreaker' },
          briefing: { tr: 'Çark durdu ve sana döndü. İbre bu kez dilimleri değil, seni gösteriyor.', en: 'The wheel stopped and turned to face you. This time the pointer is not aimed at a slice. It is aimed at you.' },
          enemy: {
            name: { tr: 'Kader Çarkı', en: 'The Fate Wheel' }, title: { tr: 'Bütün Dilimlerin Sahibi', en: 'Owner of Every Slice' }, race: 'cosmic', arch: 'chaosherald', element: 'neutral', talent: 'wheelbreath', rarity: 'mythic', relic: 'r_wheelspoke', weakness: 'w_backlash', sp: 1140,
            warCry: { tr: 'Bir kez daha çevir. Herkes bir kez daha çevirir.', en: 'Spin again. Everyone spins again.' },
            lore: {
              tr: 'Çark kötü değildir, iyi de değildir. İlk dönüşünde bir taşın düşeceği yeri seçti, ikincisinde o taşın kime düşeceğini. Lonca onu bulduğunda çevreleyecek duvarı, sonra duvarı koruyacak adamları, sonra da adamların yerini dolduracak adayları buldu.\n\nSeni o seçti. Çevirdiğin her adayı, her ölümü, bu odaya kadar attığın her adımı o seçti. Tek bir dilimi hiç göstermedi: kendisinin kırıldığı dilimi. Oysa çark her dilimi er ya da geç çevirir.',
              en: 'The wheel is not evil, nor is it good. On its first turn it chose where a stone would fall, and on its second, upon whom. When the Guild found it, they found a wall to put around it, then men to guard the wall, and then recruits to replace the men.\n\nIt chose you. It chose each recruit you spun, each death, and every step you took to this room. There is one slice it has never shown: the one on which it breaks. And yet a wheel turns up every slice, sooner or later.'
            }
          },
          unlocks: ['flag:prestige']
        }
      ]
    }
  ]
};
