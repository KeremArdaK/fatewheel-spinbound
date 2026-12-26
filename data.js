/* data.js — v3.1
 * Oyunun kural içeriği burada, saf veri olarak durur. Lore metinleri lore-data.js'te, mantık diğer dosyalardadır.
 *
 * KOŞULLU AĞIRLIK
 *   stat  : { hp, str, def, spd } kademe eğilimi. + yukarı, - aşağı büker (yaklaşık -2..+2). Merkezi nadirlik belirler, eğilim onu az kaydırır.
 *   likes : { etiket: çarpan }. Sonraki katmanlarda bu etiketi taşıyan öğelerin ağırlığını çarpar.
 *   tags  : öğenin taşıdığı etiketler. Element kimlikleri de etikettir (fire, water, ...).
 *
 * SAVAŞ ETKİLERİ (yetenek, soy gücü, yadigâr, sinerji, zayıflık ve kaos aynı biçimi kullanır; yorumlayan: combat.js)
 *   on    : start | turn | attack | defend | hit | damaged | death
 *   do    : status | heal | buff | debuff | steal | dmgMul | trueDmg | percentDmg | strike |
 *           shield | reflect | survive | revive | cleanse | selfDamage | selfStatus | seal |
 *           swapHp | shiftElement
 *   koşul : chance, every, once, hpBelow, foeHpBelow, foeElement, sameElement, fromRound, untilRound
 *   mods  : crit, critMul, critTaken, dodge, lifesteal, pen, healMul, taken_<durum>
 */
window.ProjectIdle = window.ProjectIdle || {};

window.ProjectIdle.data = {
  /* Oyunun adı yalnızca buradan okunur: sekme başlığı, logo, yedek dosyasının adı ve metinler. */
  name: 'Fatewheel: Spinbound',
  version: '3.1',

  /* ------------------------------------------------------------------ NADİRLİK
   * weight: çarktaki payı. Stat kademelerinin dağılımı bir çan eğrisidir:
   *   target: eğrinin merkezi (0 en alt, 1 en üst kademe). spread: eğrinin genişliği.
   *   miracle: her kademeye eklenen sabit pay; merkezden uzak kademeleri nadir ama mümkün kılar. */
  rarities: [
    { id: 'common', name: 'Common', weight: 50, color: '#8c8578', target: 0.11, spread: 0.14, miracle: 0.0025 },
    { id: 'rare', name: 'Rare', weight: 25, color: '#5c8eb8', target: 0.30, spread: 0.16, miracle: 0.004 },
    { id: 'epic', name: 'Epic', weight: 15, color: '#9c73b8', target: 0.52, spread: 0.17, miracle: 0.006 },
    { id: 'legendary', name: 'Legendary', weight: 8, color: '#d19b38', target: 0.76, spread: 0.15, miracle: 0.005 },
    { id: 'mythic', name: 'Mythic', weight: 2, color: '#d63e47', target: 0.94, spread: 0.13, miracle: 0.002 }
  ],
  /* Irk, arketip ve element eğilimlerinin toplamı merkezi bu oranda kaydırır; merkez lo–hi dışına çıkmaz. */
  statRules: { pull: 0.085, lo: 0.03, hi: 0.98 },

  /* ------------------------------------------------------------------ SIKLETLER
   * min: sıkletin başladığı Overall SP; bir sonrakinin başladığı yerde biter.
   * guest: turnuvada bu sıklete üretilen konukların nadirliği. */
  spClasses: [
    { id: 'F', name: 'F · Sokak', min: 0, color: '#8c8578', guest: 'common' },
    { id: 'D', name: 'D · Bölge', min: 200, color: '#7a9b8c', guest: 'common' },
    { id: 'C', name: 'C · Şehir', min: 350, color: '#5c8eb8', guest: 'rare' },
    { id: 'B', name: 'B · Kıta', min: 500, color: '#8b75b8', guest: 'epic' },
    { id: 'A', name: 'A · Gezegen', min: 650, color: '#c89b46', guest: 'legendary' },
    { id: 'S', name: 'S · Yıldız', min: 800, color: '#d96b38', guest: 'mythic' },
    { id: 'OMEGA', name: 'Ω · İlahi', min: 930, color: '#c43b35', guest: 'mythic' }
  ],

  /* ------------------------------------------------------------------ ATÖLYE
   * statCap: standart üst sınır, kademe tavanının katı. god: Tanrı Modu'nun stat sınırları. */
  workshop: {
    statCap: 1.5,
    god: { stats: { hp: 999999, str: 99999, def: 99999, spd: 99999 }, extraTalents: 3, synergies: 3 }
  },

  /* ------------------------------------------------- POWERSCALING KADEMELERİ
   * min: kademenin başladığı sayısal değer. max: son kademenin üst sınırı.
   * Değerler bilerek sıkıştırılmıştır; "Evrensel" bir karakter "Sokak" seviyesini ezer ama tek atmaz. */
  stats: {
    hp: {
      name: 'HP', long: 'Dayanıklılık', desc: 'Yere yığılmadan önce dayanabileceğin toplam hasar.', max: 390, avg: 200,
      tiers: [
        { name: 'Kırılgan', min: 130 },
        { name: 'Çelik', min: 150 },
        { name: 'Kale', min: 175 },
        { name: 'Titanyum', min: 205 },
        { name: 'Tektonik', min: 240 },
        { name: 'Kozmik', min: 280 },
        { name: 'Ölümsüz (Immortal)', min: 330 }
      ]
    },
    str: {
      name: 'STR', long: 'Saldırı Gücü', desc: 'Temel saldırı gücü. Darbelerin, gerçek hasarın ve Yanma, Zehir, Kanama hasarının büyüklüğünü belirler.', max: 55, avg: 23,
      tiers: [
        { name: 'Sokak', min: 14 },
        { name: 'Bina', min: 16 },
        { name: 'Şehir Bloğu', min: 18.5 },
        { name: 'Şehir', min: 21 },
        { name: 'Dağ', min: 24 },
        { name: 'Kıta', min: 27.5 },
        { name: 'Gezegen', min: 31.5 },
        { name: 'Yıldız', min: 36 },
        { name: 'Galaksi', min: 41 },
        { name: 'Evrensel (Universal)', min: 47 }
      ]
    },
    def: {
      name: 'DEF', long: 'Savunma', desc: 'Alınan darbe hasarını azaltır. Gerçek hasarı ve durum etkilerini durdurmaz.', max: 55, avg: 17,
      tiers: [
        { name: 'Kırılgan', min: 6 },
        { name: 'Çelik', min: 9 },
        { name: 'Kale', min: 13 },
        { name: 'Titanyum', min: 18 },
        { name: 'Tektonik', min: 24 },
        { name: 'Kozmik', min: 32 },
        { name: 'Ölümsüz (Immortal)', min: 42 }
      ]
    },
    spd: {
      name: 'SPD', long: 'Hız', desc: 'Turda ilk vuranı belirler. Rakipten hızlı olmak kaçınma şansını artırır ve ek hamle şansı verir.', max: 75, avg: 22,
      tiers: [
        { name: 'Salyangoz / Yavaş', min: 10 },
        { name: 'Ortalama', min: 13 },
        { name: 'Atletik', min: 16 },
        { name: 'Subsonic', min: 20 },
        { name: 'Supersonic', min: 24 },
        { name: 'Hypersonic', min: 29 },
        { name: 'Işık Hızı (Relativistic)', min: 35 },
        { name: 'FTL', min: 42 },
        { name: 'MFTL+', min: 50 },
        { name: 'Ölçülemez (Immeasurable)', min: 60 }
      ]
    }
  },

  /* ------------------------------------------------------------------ ELEMENTLER */
  elementRules: { advantage: 1.2, disadvantage: 0.88 },
  elements: [
    { id: 'fire', name: 'Ateş', color: '#c9693c', weight: 18, tags: ['fire'], beats: ['nature'], stat: { str: 0.5, def: -0.3 }, likes: { fire: 3, guc: 1.4, water: 0.3 } },
    { id: 'nature', name: 'Doğa', color: '#7f9e58', weight: 18, tags: ['nature'], beats: ['water'], stat: { hp: 0.5, spd: -0.2 }, likes: { nature: 3, zehir: 2, vahsi: 1.5 } },
    { id: 'water', name: 'Su', color: '#5f94a8', weight: 18, tags: ['water'], beats: ['fire'], stat: { def: 0.4, str: -0.2 }, likes: { water: 3, savunma: 1.4, fire: 0.3 } },
    { id: 'light', name: 'Işık', color: '#d6c28a', weight: 14, tags: ['light'], beats: ['dark'], stat: { spd: 0.5 }, likes: { light: 3, kutsal: 2.5, dark: 0.4 } },
    { id: 'dark', name: 'Karanlık', color: '#8a7ba6', weight: 14, tags: ['dark'], beats: ['light'], stat: { str: 0.3, hp: -0.2 }, likes: { dark: 3, kan: 1.8, ruh: 1.8, kutsal: 0.3 } },
    { id: 'neutral', name: 'Nötr', color: '#a39a88', weight: 18, tags: ['neutral'], beats: [], stat: { def: 0.2, spd: 0.2 }, likes: { neutral: 2, tekno: 1.6, kritik: 1.3 } }
  ],

  /* ------------------------------------------------------------------ IRKLAR (32)
   * yurt: "-de/-da" ekli yer bilgisi; lore şablonlarında olduğu gibi kullanılır. */
  races: [
    { id: 'human', name: 'İnsan', rarity: 'common', family: 'martial', stat: { spd: 0.2, str: 0.1 }, likes: { neutral: 1.8, kaos: 1.4, tekno: 1.3 }, yurt: 'Gri Liman şehrinde', desc: 'Hiçbir konuda en iyi değil, her konuda ısrarcı.' },
    { id: 'orc', name: 'Ork', rarity: 'common', family: 'wild', stat: { hp: 1.3, str: 1.5, spd: -1.4 }, likes: { vahsi: 2, guc: 2.2, fire: 1.6 }, yurt: 'Kızılkaya Bozkırları’nda', desc: 'Selam vermek yerine kafa atan bir halk.' },
    { id: 'elf', name: 'Elf', rarity: 'common', family: 'wild', stat: { spd: 1.0, hp: -0.6 }, likes: { nature: 2.5, kritik: 1.7, light: 1.4 }, yurt: 'Gümüşdal Ormanı’nda', desc: 'Üç yüz yaşında ve hâlâ “gençliğim” diye söze başlıyor.' },
    { id: 'dwarf', name: 'Cüce', rarity: 'common', family: 'martial', stat: { def: 1.4, hp: 0.6, spd: -1.0 }, likes: { savunma: 2, fire: 1.6, tekno: 1.5 }, yurt: 'Derinocak Madenleri’nde', desc: 'Taşı insandan, birayı taştan çok sever.' },
    { id: 'goblin', name: 'Goblin', rarity: 'common', family: 'martial', stat: { spd: 1.0, str: -0.6, hp: -0.8 }, likes: { zehir: 2, kaos: 2, kritik: 1.4 }, yurt: 'Çürükdiş Bataklığı’nda', desc: 'Cebindeki her şey başkasına ait.' },
    { id: 'undead', name: 'Hortlak', rarity: 'common', family: 'shadow', stat: { hp: 0.9, spd: -1.1 }, likes: { dark: 2.3, ruh: 2, zehir: 1.5, kutsal: 0.4 }, yurt: 'Sessiz Mezarlık Ovası’nda', desc: 'Bir kere öldü, pek etkilenmedi.' },
    { id: 'lizard', name: 'Kertenkele Savaşçı', rarity: 'common', family: 'wild', stat: { def: 0.7, str: 0.3 }, likes: { water: 2.2, zehir: 1.8, vahsi: 1.6 }, yurt: 'Buharlı Delta’da', desc: 'Soğukkanlı. Hem mecazen hem gerçekten.' },
    { id: 'siren', name: 'Siren', rarity: 'common', family: 'arcane', stat: { spd: 0.6, def: -0.5 }, likes: { water: 4, buyu: 1.8, ruh: 1.4 }, yurt: 'Batık Koro Resifleri’nde', desc: 'Şarkısı güzeldir. Nakaratı ölümcüldür.' },
    { id: 'fungus', name: 'Mantar Kolonisi', rarity: 'common', family: 'wild', stat: { hp: 1.2, spd: -1.2 }, likes: { nature: 3, zehir: 2.8 }, yurt: 'Nemli Altdünya’da', desc: 'Kendinden “biz” diye bahseder, çünkü haklıdır.' },
    { id: 'slime', name: 'Balçık', rarity: 'common', family: 'arcane', stat: { hp: 1.5, str: -0.9 }, likes: { savunma: 1.8, water: 1.8, zehir: 1.6 }, yurt: 'terk edilmiş bir simya laboratuvarının giderinde', desc: 'Kemiği yok, omurgası var.' },
    { id: 'crowfolk', name: 'Karga Halkı', rarity: 'common', family: 'shadow', stat: { spd: 0.9, def: -0.6 }, likes: { kritik: 2, dark: 1.6, kaos: 1.3 }, yurt: 'Bin Tünek Kulesi’nde', desc: 'Parlak eşyaları ve eski kinleri biriktirir.' },
    { id: 'centaur', name: 'Sentor', rarity: 'common', family: 'wild', stat: { spd: 0.9, hp: 0.4, def: -0.3 }, likes: { nature: 1.8, vahsi: 1.8, hiz: 1.8 }, yurt: 'Sonsuz Çayır’da', desc: 'Merdivenlerle arası hiçbir zaman iyi olmadı.' },
    { id: 'werewolf', name: 'Kurtadam', rarity: 'rare', family: 'blood', stat: { str: 0.9, spd: 0.9, def: -0.6 }, likes: { vahsi: 2.8, kan: 2.2, nature: 1.4 }, yurt: 'Ayyutan Tepeleri’nde', desc: 'Dolunayda işe gelmemesiyle tanınır.' },
    { id: 'golem', name: 'Taş Golem', rarity: 'rare', family: 'martial', stat: { def: 1.9, hp: 1.2, spd: -1.9 }, likes: { savunma: 2.8, nature: 1.7, neutral: 1.4 }, yurt: 'Unutulmuş Tapınak Avlusu’nda', desc: 'Acele etmez. Edemez de.' },
    { id: 'vampire', name: 'Vampir', rarity: 'rare', family: 'blood', stat: { str: 0.6, spd: 0.8 }, likes: { kan: 3.2, dark: 2.6, kutsal: 0.3 }, yurt: 'Kadife Perde Şatosu’nda', desc: 'Davet edilmeden giremez ama çok ısrarcıdır.' },
    { id: 'bloodmage', name: 'Kan Büyücüsü', rarity: 'rare', family: 'blood', stat: { str: 1.2, hp: 0.3, def: -1.0 }, likes: { kan: 3.8, buyu: 2.2, dark: 1.5 }, yurt: 'Kızıl Akademi’nin yasaklı katında', desc: 'Büyü maliyetini kendi damarlarından öder.' },
    { id: 'cyborg', name: 'Siborg', rarity: 'rare', family: 'tech', stat: { def: 1.0, str: 0.6, hp: -0.2 }, likes: { tekno: 3.8, neutral: 2.2, kritik: 1.4 }, yurt: 'Neon Bölge-7’de', desc: 'Yüzde altmışı garanti kapsamında.' },
    { id: 'parasite', name: 'Parazit', rarity: 'rare', family: 'blood', stat: { hp: 0.8, str: -0.4, spd: 0.4 }, likes: { zehir: 3.2, kan: 2, nature: 1.5 }, yurt: 'başka birinin göğüs kafesinde', desc: 'Kiracı olarak girdi, ev sahibi oldu.' },
    { id: 'puppet', name: 'Lanetli Kukla', rarity: 'rare', family: 'shadow', stat: { def: 0.6, hp: -0.7, spd: 0.4 }, likes: { ruh: 2.4, kaos: 2.4, dark: 1.8 }, yurt: 'kapısı içeriden kilitli bir oyuncakçıda', desc: 'İpleri kesik. Yine de oynuyor.' },
    { id: 'djinn', name: 'Cin', rarity: 'rare', family: 'arcane', stat: { spd: 0.8, str: 0.4, def: -0.6 }, likes: { buyu: 2.8, kaos: 2.2, fire: 1.8 }, yurt: 'Cam Çöl’ün altındaki bir şişede', desc: 'Dileğinizi yerine getirir, tam olarak söylediğiniz gibi.' },
    { id: 'gargoyle', name: 'Gargoyle', rarity: 'rare', family: 'sacred', stat: { def: 1.5, spd: -0.4 }, likes: { savunma: 2.2, dark: 1.6, kutsal: 1.6 }, yurt: 'Yağmurlu Katedral’in çatısında', desc: 'Gündüzleri dekorasyon, geceleri problem.' },
    { id: 'frostgiant', name: 'Buzul Devi', rarity: 'rare', family: 'wild', stat: { hp: 1.4, str: 0.8, spd: -1.3 }, likes: { water: 3.2, guc: 1.8, savunma: 1.5, fire: 0.3 }, yurt: 'Kırık Kutup’ta', desc: 'Sıcak karşılamaları kişisel algılar.' },
    { id: 'shadow', name: 'Kadim Gölge', rarity: 'epic', family: 'shadow', stat: { spd: 1.8, hp: -1.5, str: 0.3 }, likes: { dark: 3.2, ruh: 2.8, kritik: 1.6, light: 0.3 }, yurt: 'ışığın hiç uğramadığı bir çatlakta', desc: 'Sahibi çoktan öldü, o hâlâ yerde duruyor.' },
    { id: 'dragonkin', name: 'Ejder Soylu', rarity: 'epic', family: 'wild', stat: { str: 1.3, hp: 0.9, spd: -0.2 }, likes: { fire: 3.2, guc: 2.2, vahsi: 1.6 }, yurt: 'Kül Tahtı Yanardağı’nda', desc: 'Hazinesini sayarken rahatsız edilmemeli.' },
    { id: 'demon', name: 'İblis', rarity: 'epic', family: 'arcane', stat: { str: 1.4, def: 0.2, hp: 0.3 }, likes: { fire: 2.2, dark: 2.6, kaos: 2, kutsal: 0.2 }, yurt: 'Yedinci Kat’ın bekleme salonunda', desc: 'Sözleşmenin arka yüzünü okumanızı önermez.' },
    { id: 'chronoling', name: 'Zaman Yetimi', rarity: 'epic', family: 'cosmic', stat: { spd: 1.6, hp: -0.8 }, likes: { zaman: 4.5, buyu: 1.6, kozmik: 1.6 }, yurt: 'henüz yaşanmamış bir salı gününde', desc: 'Ailesiyle ancak gelecek yüzyılda tanışacak.' },
    { id: 'glitch', name: 'Bozuk Veri', rarity: 'epic', family: 'tech', stat: { spd: 0.7, str: 0.5, def: -0.5 }, likes: { kaos: 4, tekno: 2.4, neutral: 1.8 }, yurt: 'silinmiş bir harita dosyasında', desc: 'Varlığı h4t4 v3r1y0r ama dövüşüyor.' },
    { id: 'starborn', name: 'Yıldız Doğumlu', rarity: 'legendary', family: 'cosmic', stat: { str: 1.0, spd: 1.3 }, likes: { kozmik: 3.4, light: 2.8, fire: 1.6 }, yurt: 'sönmekte olan bir süpernovada', desc: 'Doğum lekesi değil, güneş lekesi var.' },
    { id: 'mechangel', name: 'Meka-Melek', rarity: 'legendary', family: 'tech', stat: { def: 1.2, spd: 0.9, str: 0.3 }, likes: { tekno: 2.8, kutsal: 3.4, light: 3.2 }, yurt: 'Cennet Dökümhanesi’nde', desc: 'Dualarınız sıraya alındı. Tahmini bekleme: 400 yıl.' },
    { id: 'fallen', name: 'Düşmüş Melek', rarity: 'legendary', family: 'sacred', stat: { str: 1.1, def: 0.6, spd: 0.4 }, likes: { dark: 2.2, light: 2, kutsal: 2, ruh: 1.8 }, yurt: 'göğün silinen dokuzuncu katında', desc: 'Kovulmadı, istifa etti. Kendi anlatımı bu.' },
    { id: 'titan', name: 'Titan', rarity: 'legendary', family: 'martial', stat: { hp: 2.0, str: 1.5, spd: -1.7 }, likes: { guc: 3, savunma: 1.8, nature: 1.5 }, yurt: 'dünyanın omurgası sayılan sıradağların içinde', desc: 'Esnediğinde haritalar yeniden çizilir.' },
    { id: 'cosmic', name: 'Kozmik Varlık', rarity: 'mythic', family: 'cosmic', stat: { hp: 1.0, str: 1.2, def: 0.8, spd: 1.2 }, likes: { kozmik: 5, zaman: 2.4, neutral: 1.6 }, yurt: 'gözlemlenebilir evrenin hemen dışında', desc: 'Sizi fark etmesi bile bir iltifat.' }
  ],

  /* ------------------------------------------------------------------ ARKETİPLER (20) */
  archetypes: [
    { id: 'assassin', name: 'Suikastçı', weight: 10, tags: ['hiz', 'kritik', 'dark'], family: 'shadow', stat: { spd: 1.3, str: 0.5, hp: -0.8 }, likes: { kritik: 2.8, hiz: 2, zehir: 1.8 } },
    { id: 'juggernaut', name: 'Juggernaut', weight: 10, tags: ['savunma', 'guc'], family: 'martial', stat: { hp: 1.4, def: 1.0, spd: -1.2 }, likes: { savunma: 2.6, guc: 2 } },
    { id: 'glasscannon', name: 'Cam Topu', weight: 9, tags: ['guc', 'kritik', 'buyu'], family: 'arcane', stat: { str: 2.0, hp: -1.2, def: -1.2 }, likes: { guc: 2.6, kritik: 2.2, savunma: 0.4 } },
    { id: 'necromancer', name: 'Nekromanser', weight: 8, tags: ['ruh', 'dark', 'buyu'], family: 'shadow', stat: { hp: 0.5, str: 0.2, spd: -0.4 }, likes: { ruh: 3.2, dark: 1.8, zehir: 1.6, kan: 1.5 } },
    { id: 'timebender', name: 'Zaman Bükücü', weight: 5, tags: ['zaman', 'buyu', 'kozmik'], family: 'cosmic', stat: { spd: 1.5, def: -0.4 }, likes: { zaman: 4.5, buyu: 1.6 } },
    { id: 'chaosherald', name: 'Kaos Elçisi', weight: 6, tags: ['kaos', 'buyu'], family: 'arcane', stat: { str: 0.7, def: -0.5, spd: 0.4 }, likes: { kaos: 4 } },
    { id: 'paladin', name: 'Paladin', weight: 9, tags: ['kutsal', 'savunma', 'light'], family: 'sacred', stat: { def: 1.1, hp: 0.6, spd: -0.4 }, likes: { kutsal: 3.5, savunma: 1.8, light: 1.6 } },
    { id: 'berserker', name: 'Berserker', weight: 10, tags: ['vahsi', 'guc', 'kan'], family: 'wild', stat: { str: 1.4, hp: 0.4, def: -0.9 }, likes: { vahsi: 2.8, guc: 2, kan: 1.8 } },
    { id: 'plaguedoctor', name: 'Veba Doktoru', weight: 8, tags: ['zehir', 'nature'], family: 'wild', stat: { hp: 0.6, def: 0.3, str: -0.3 }, likes: { zehir: 4 } },
    { id: 'duelist', name: 'Düellocu', weight: 10, tags: ['hiz', 'kritik'], family: 'martial', stat: { spd: 0.9, str: 0.4 }, likes: { hiz: 2.4, kritik: 2.2 } },
    { id: 'elementalist', name: 'Element Ustası', weight: 9, tags: ['buyu', 'fire', 'water', 'nature'], family: 'arcane', stat: { str: 0.8, def: -0.4 }, likes: { fire: 1.8, water: 1.8, nature: 1.8, light: 1.8, buyu: 2 } },
    { id: 'bloodhunter', name: 'Kan Avcısı', weight: 8, tags: ['kan', 'hiz', 'vahsi'], family: 'blood', stat: { spd: 0.7, str: 0.6, def: -0.4 }, likes: { kan: 3.5, kritik: 1.5 } },
    { id: 'guardian', name: 'Muhafız', weight: 10, tags: ['savunma'], family: 'martial', stat: { def: 1.7, hp: 0.5, str: -0.6 }, likes: { savunma: 3.4 } },
    { id: 'gambler', name: 'Kumarbaz', weight: 7, tags: ['kaos', 'kritik'], family: 'arcane', stat: { spd: 0.4 }, likes: { kaos: 3, kritik: 2.2 } },
    { id: 'monk', name: 'Keşiş', weight: 9, tags: ['kutsal', 'hiz', 'neutral'], family: 'sacred', stat: { spd: 0.7, def: 0.6, str: -0.1 }, likes: { hiz: 2, kutsal: 2, savunma: 1.4 } },
    { id: 'engineer', name: 'Savaş Mühendisi', weight: 8, tags: ['tekno', 'neutral'], family: 'tech', stat: { def: 0.8, str: 0.4, spd: -0.4 }, likes: { tekno: 4 } },
    { id: 'oracle', name: 'Kâhin', weight: 7, tags: ['zaman', 'ruh', 'light'], family: 'cosmic', stat: { spd: 0.6, hp: 0.3, str: -0.3 }, likes: { zaman: 2.6, ruh: 2, kozmik: 1.8 } },
    { id: 'bard', name: 'Savaş Ozanı', weight: 8, tags: ['buyu', 'neutral', 'kaos'], family: 'arcane', stat: { spd: 0.5, hp: 0.2 }, likes: { ruh: 1.7, buyu: 1.8, kaos: 1.7 } },
    { id: 'exking', name: 'Devrik Hükümdar', weight: 4, tags: ['guc', 'kozmik', 'kutsal'], family: 'sacred', stat: { str: 0.9, hp: 0.8, def: 0.5 }, likes: { guc: 2.2, kozmik: 2.2, ruh: 1.4 } },
    { id: 'executioner', name: 'Cellat', weight: 7, tags: ['guc', 'dark', 'kan'], family: 'blood', stat: { str: 1.5, spd: -0.8, hp: 0.4 }, likes: { guc: 2.4, kan: 1.8, dark: 1.6 } }
  ],

  /* ------------------------------------------------------------------ DURUM ETKİLERİ
   * dmg: uygulayanın STR değerinin oranı (tur başına, v ile çarpılır). */
  statuses: {
    burn: { name: 'Yanma', turns: 3, dmg: 0.22, max: 2, desc: 'Tur başında sabit hasar.' },
    poison: { name: 'Zehir', turns: 4, dmg: 0.075, stack: true, max: 8, desc: 'Her birikimde hasarı katlanır (en çok 8).' },
    bleed: { name: 'Kanama', turns: 3, dmg: 0.24, max: 2, desc: 'Hamle sonunda hasar verir, iyileşmeyi yarıya indirir.' },
    stun: { name: 'Sersemletme', turns: 1, max: 1, desc: 'Bir sonraki hamleyi atlatır. Ardından 2 tur bağışıklık.' },
    armorBreak: { name: 'Zırh Kırma', turns: 3, max: 1, defMul: 0.55, desc: 'Kalkanı parçalar, DEF değerini %45 düşürür.' },
    chill: { name: 'Ayaz', turns: 3, max: 1, spdMul: 0.6, desc: 'SPD değerini %40 düşürür.' }
  },

  /* ------------------------------------------------------------------ YETENEKLER (46)
   * exclusive: Kronik Özel. Serbest Çark'ta hep görünür, Lonca Kroniği'nde story-data.js'teki aşaması geçilince havuza girer. */
  talents: [
    { id: 'venomfang', name: 'Zehirli Diş', rarity: 'common', tags: ['zehir', 'vahsi'], desc: 'Vuruşların %55 ihtimalle 1 birikim Zehir bulaştırır.', effects: [{ on: 'hit', chance: 0.55, do: 'status', status: 'poison', v: 1 }] },
    { id: 'embertouch', name: 'Kor Dokunuşu', rarity: 'common', tags: ['fire'], desc: 'Vuruşların %45 ihtimalle Yanma uygular.', effects: [{ on: 'hit', chance: 0.45, do: 'status', status: 'burn', v: 1 }] },
    { id: 'thornmail', name: 'Dikenli Zırh', rarity: 'common', tags: ['savunma', 'nature'], desc: 'Aldığın darbe hasarının %25’ini geri yansıtır.', effects: [{ on: 'damaged', do: 'reflect', v: 0.25 }] },
    { id: 'warfervor', name: 'Savaş Coşkusu', rarity: 'common', tags: ['guc', 'vahsi'], desc: 'Her tur başında STR %5 artar.', effects: [{ on: 'turn', do: 'buff', stat: 'str', v: 0.05 }] },
    { id: 'ironskin', name: 'Demir Deri', rarity: 'common', tags: ['savunma', 'tekno'], desc: 'Alınan tüm darbe hasarı %15 azalır.', effects: [{ on: 'defend', do: 'dmgMul', v: 0.85, quiet: true }] },
    { id: 'regrowth', name: 'Yenilenme', rarity: 'common', tags: ['nature', 'water'], desc: 'Her tur başında maksimum HP’nin %2,5’i kadar iyileşir.', effects: [{ on: 'turn', do: 'heal', v: 0.025 }] },
    { id: 'rendclaw', name: 'Yırtıcı Pençe', rarity: 'common', tags: ['kan', 'vahsi'], desc: 'Vuruşların %45 ihtimalle Kanama açar.', effects: [{ on: 'hit', chance: 0.45, do: 'status', status: 'bleed', v: 1 }] },
    { id: 'runeward', name: 'Rün Kalkanı', rarity: 'common', tags: ['savunma', 'buyu'], desc: 'Savaşa maksimum HP’nin %22’si kadar Kalkan ile başlar.', effects: [{ on: 'start', do: 'shield', v: 0.22 }] },
    { id: 'frostbreath', name: 'Ayaz Nefesi', rarity: 'common', tags: ['water'], desc: 'Vuruşların %40 ihtimalle Ayaz uygular; ayrıca buzun ısırığı hasarı %8 artırır.', effects: [{ on: 'hit', chance: 0.4, do: 'status', status: 'chill', v: 1 }, { on: 'attack', do: 'dmgMul', v: 1.08, quiet: true }] },
    { id: 'quickhands', name: 'Çevik Eller', rarity: 'common', tags: ['hiz'], desc: 'SPD her tur %4 artar, kaçınma +%5.', mods: { dodge: 0.05 }, effects: [{ on: 'turn', do: 'buff', stat: 'spd', v: 0.04 }] },

    { id: 'lifesteal', name: 'Can Çalma', rarity: 'rare', tags: ['kan', 'dark'], desc: 'Verdiğin darbe hasarının %22’si kadar iyileşirsin.', mods: { lifesteal: 0.22 } },
    { id: 'critburst', name: 'Kritik Patlaması', rarity: 'rare', tags: ['kritik'], desc: 'Kritik ihtimali +%18, kritik hasarı +%40.', mods: { crit: 0.18, critMul: 0.4 } },
    { id: 'concussive', name: 'Sarsıcı Yumruk', rarity: 'rare', tags: ['guc'], desc: 'Vuruşların %18 ihtimalle Sersemletir.', effects: [{ on: 'hit', chance: 0.18, do: 'status', status: 'stun', v: 1 }] },
    { id: 'sunder', name: 'Zırh Kıran', rarity: 'rare', tags: ['guc', 'tekno'], desc: 'DEF’in %20’sini yok sayar, %35 ihtimalle Zırh Kırma uygular.', mods: { pen: 0.2 }, effects: [{ on: 'hit', chance: 0.35, do: 'status', status: 'armorBreak', v: 1 }] },
    { id: 'twinstrike', name: 'Çifte Vuruş', rarity: 'rare', tags: ['hiz', 'kritik'], desc: 'Vuruştan sonra %28 ihtimalle %70 güçte ikinci darbe.', effects: [{ on: 'hit', chance: 0.28, do: 'strike', v: 0.7 }] },
    { id: 'pulseshield', name: 'Nabız Kalkanı', rarity: 'rare', tags: ['savunma', 'tekno'], desc: 'Her 3 turda bir maksimum HP’nin %11’i kadar Kalkan kazanır.', effects: [{ on: 'turn', every: 3, do: 'shield', v: 0.11 }] },
    { id: 'giantslayer', name: 'Dev Avcısı', rarity: 'rare', tags: ['kritik', 'vahsi'], desc: 'Her vuruş, hedefin maksimum HP’sinin %1,5’i kadar ek gerçek hasar verir.', effects: [{ on: 'hit', do: 'percentDmg', v: 0.015 }] },
    { id: 'ghoststep', name: 'Hayalet Adım', rarity: 'rare', tags: ['hiz', 'ruh', 'dark'], desc: 'Kaçınma ihtimali +%16.', mods: { dodge: 0.16 } },
    { id: 'riposte', name: 'Karşı Saldırı', rarity: 'rare', tags: ['hiz', 'savunma'], desc: 'Darbe alınca %28 ihtimalle %65 güçte karşılık verir.', effects: [{ on: 'damaged', chance: 0.28, do: 'strike', v: 0.65 }] },
    { id: 'bloodrage', name: 'Öfke Kanı', rarity: 'rare', tags: ['vahsi', 'kan'], desc: 'HP %50’nin altındayken hasarı %40 artar.', effects: [{ on: 'attack', hpBelow: 0.5, do: 'dmgMul', v: 1.4 }] },
    { id: 'purify', name: 'Arınma Işığı', rarity: 'rare', tags: ['kutsal', 'light'], desc: 'Her 3 turda bir tüm olumsuz durumları temizler ve %7 HP iyileşir.', effects: [{ on: 'turn', every: 3, do: 'cleanse' }, { on: 'turn', every: 3, do: 'heal', v: 0.07 }] },
    { id: 'smite', name: 'Kutsal Ceza', rarity: 'rare', tags: ['kutsal', 'light'], desc: 'Her vuruşta STR’nin %14’ü kadar gerçek hasar. Karanlık hedeflere %20 fazla hasar.', effects: [{ on: 'hit', do: 'trueDmg', v: 0.14 }, { on: 'attack', foeElement: 'dark', do: 'dmgMul', v: 1.2 }] },
    { id: 'overload', name: 'Aşırı Yükleme', rarity: 'rare', tags: ['tekno', 'fire'], desc: 'Her 3. turda hasarı %75 artar.', effects: [{ on: 'attack', every: 3, do: 'dmgMul', v: 1.75 }] },

    { id: 'lastbreath', name: 'Son Nefes', rarity: 'epic', tags: ['ruh', 'vahsi'], desc: 'Ölümcül darbede bir kez 1 HP ile ayakta kalır ve STR %60 artar.', effects: [{ on: 'death', once: true, do: 'survive' }, { on: 'death', once: true, do: 'buff', stat: 'str', v: 0.6 }] },
    { id: 'statthief', name: 'Stat Hırsızı', rarity: 'epic', tags: ['kaos', 'ruh'], desc: 'Her tur başında rakibin rastgele bir statının %5’ini çalar.', effects: [{ on: 'turn', do: 'steal', stat: 'random', v: 0.05 }] },
    { id: 'headsman', name: 'İnfaz', rarity: 'epic', tags: ['guc', 'kritik'], desc: 'HP’si %40’ın altındaki hedefe %55 fazla hasar.', effects: [{ on: 'attack', foeHpBelow: 0.4, do: 'dmgMul', v: 1.55 }] },
    { id: 'mirrorsoul', name: 'Ayna Ruhu', rarity: 'epic', tags: ['ruh', 'buyu'], desc: 'Darbe alınca %40 ihtimalle hasarın %80’ini geri yansıtır.', effects: [{ on: 'damaged', chance: 0.4, do: 'reflect', v: 0.8 }] },
    { id: 'plaguelord', name: 'Veba Lordu', rarity: 'epic', tags: ['zehir', 'nature'], desc: 'Her tur başında rakibe otomatik olarak 1 birikim Zehir bulaştırır.', effects: [{ on: 'turn', do: 'status', status: 'poison', v: 1 }] },
    { id: 'inferno', name: 'Cehennem Çemberi', rarity: 'epic', tags: ['fire', 'buyu'], desc: 'Savaş yangınla başlar. Vuruşların %50 ihtimalle güçlü Yanma (x1,5) uygular.', effects: [{ on: 'start', do: 'status', status: 'burn', v: 1.5 }, { on: 'hit', chance: 0.5, do: 'status', status: 'burn', v: 1.5 }] },
    { id: 'gravitywell', name: 'Kütleçekim Kuyusu', rarity: 'epic', tags: ['kozmik'], desc: 'Rakip savaşa %35 SPD kaybıyla başlar; ezilme etkisi hasarı %15 artırır.', effects: [{ on: 'start', do: 'debuff', stat: 'spd', v: 0.35 }, { on: 'attack', do: 'dmgMul', v: 1.15, quiet: true }] },
    { id: 'evolution', name: 'Uyum Evrimi', rarity: 'epic', tags: ['nature', 'tekno', 'savunma'], desc: 'Aldığın her darbe DEF’i %7, STR’yi %3 artırır.', effects: [{ on: 'damaged', do: 'buff', stat: 'def', v: 0.07 }, { on: 'damaged', do: 'buff', stat: 'str', v: 0.03, quiet: true }] },
    { id: 'talentseal', name: 'Yetenek Mührü', rarity: 'epic', tags: ['buyu', 'kutsal'], desc: 'Rakibin yeteneğini ilk 5 tur mühürler ve STR’sini %10 düşürür.', effects: [{ on: 'start', do: 'seal', v: 5 }, { on: 'start', do: 'debuff', stat: 'str', v: 0.1 }] },

    { id: 'phoenix', name: 'Anka Külleri', rarity: 'legendary', tags: ['fire', 'kutsal'], desc: 'Ölünce bir kez %40 HP ile küllerinden doğar.', effects: [{ on: 'death', once: true, do: 'revive', v: 0.4 }] },
    { id: 'timeskip', name: 'Zaman Sıçraması', rarity: 'legendary', tags: ['zaman'], desc: 'Her 3 turda bir zamanı durdurup fazladan tam güçte saldırır. Kaçınma +%5.', mods: { dodge: 0.05 }, effects: [{ on: 'turn', every: 3, do: 'strike', v: 1 }] },
    { id: 'bloodfeast', name: 'Kan Şöleni', rarity: 'legendary', tags: ['kan'], desc: '%28 can çalma. Her vuruş STR’yi %3 artırır.', mods: { lifesteal: 0.28 }, effects: [{ on: 'hit', do: 'buff', stat: 'str', v: 0.03 }] },
    { id: 'fatebender', name: 'Kader Bükücü', rarity: 'legendary', tags: ['kaos', 'zaman'], desc: '%18 ihtimalle darbeyi yok sayar, %18 ihtimalle iki kat vurur.', effects: [{ on: 'defend', chance: 0.18, do: 'dmgMul', v: 0 }, { on: 'attack', chance: 0.18, do: 'dmgMul', v: 2 }] },
    { id: 'entropy', name: 'Entropi', rarity: 'legendary', tags: ['kozmik', 'dark'], desc: 'Her tur rakibin STR ve DEF değeri %5 erir.', effects: [{ on: 'turn', do: 'debuff', stat: 'str', v: 0.05 }, { on: 'turn', do: 'debuff', stat: 'def', v: 0.05, quiet: true }] },

    { id: 'onepunch', name: 'Tek Yumruk', rarity: 'mythic', tags: ['guc', 'kritik'], desc: 'Her saldırıda %10 ihtimalle 5 KAT hasar.', effects: [{ on: 'attack', chance: 0.1, do: 'dmgMul', v: 5 }] },
    { id: 'absolute', name: 'Mutlak Varlık', rarity: 'mythic', tags: ['kozmik', 'kutsal'], desc: 'Alınan hasar %18 azalır, her tur %2 HP iyileşir ve STR %4 artar.', effects: [{ on: 'defend', do: 'dmgMul', v: 0.82, quiet: true }, { on: 'turn', do: 'heal', v: 0.02 }, { on: 'turn', do: 'buff', stat: 'str', v: 0.04 }] },
    { id: 'realityrift', name: 'Gerçeklik Yırtığı', rarity: 'mythic', tags: ['kozmik', 'kaos', 'zaman'], desc: 'Her vuruş hedefin maksimum HP’sinin %3’ü kadar gerçek hasar verir, %25 ihtimalle Zırh Kırar.', effects: [{ on: 'hit', do: 'percentDmg', v: 0.03 }, { on: 'hit', chance: 0.25, do: 'status', status: 'armorBreak', v: 1 }] },

    { id: 'waxbreaker', name: 'Mühür Kıran', rarity: 'rare', exclusive: true, tags: ['guc', 'buyu'], desc: 'Her 4. turda darbeden önce rakibin zırhını kırar ve hasarı %45 artar.', effects: [{ on: 'turn', every: 4, do: 'status', status: 'armorBreak', v: 1 }, { on: 'attack', every: 4, do: 'dmgMul', v: 1.45 }] },
    { id: 'bloodoath', name: 'Kanla İmza', rarity: 'epic', exclusive: true, tags: ['kan', 'kutsal'], desc: 'Hasarı %24 artar, bedeli her tur HP’nin %1’idir. HP %30’un altına inince sözleşme bir kez %18 HP geri öder.', effects: [{ on: 'attack', do: 'dmgMul', v: 1.24, quiet: true }, { on: 'turn', do: 'selfDamage', v: 0.01, quiet: true }, { on: 'turn', hpBelow: 0.3, once: true, do: 'heal', v: 0.18 }] },
    { id: 'echovault', name: 'Yankı Mahzeni', rarity: 'epic', exclusive: true, tags: ['zaman', 'ruh'], desc: 'Her 2. turda önceki darbesi yankılanır: %55 güçte ek saldırı.', effects: [{ on: 'turn', every: 2, do: 'strike', v: 0.55 }] },
    { id: 'lastverdict', name: 'Son Hüküm', rarity: 'legendary', exclusive: true, tags: ['kutsal', 'guc'], desc: 'Rakibin yeteneğini ilk 2 tur susturur. HP’si %35’in altındaki hedefe her vuruş, maksimum HP’sinin %9’u kadar ek gerçek hasar verir.', effects: [{ on: 'start', do: 'seal', v: 2 }, { on: 'hit', foeHpBelow: 0.35, do: 'percentDmg', v: 0.09 }] },
    { id: 'wheelbreath', name: 'Çarkın Nefesi', rarity: 'mythic', exclusive: true, tags: ['kaos', 'zaman', 'kozmik'], desc: 'Ölünce çark bir kez daha döner: %30 HP ile kalkar ve STR %35 artar.', effects: [{ on: 'death', once: true, do: 'revive', v: 0.3 }, { on: 'death', once: true, do: 'buff', stat: 'str', v: 0.35 }] },
    { id: 'unwritten', name: 'Yazgısı Silinmiş', rarity: 'mythic', exclusive: true, tags: ['ruh', 'kaos', 'guc'], desc: 'İlk 3 tur aldığı darbe hasarı %40 azalır. 4. turdan sonra verdiği hasar %32 artar.', effects: [{ on: 'defend', untilRound: 3, do: 'dmgMul', v: 0.6 }, { on: 'attack', fromRound: 4, do: 'dmgMul', v: 1.32 }] }
  ],

  /* Adventure oyuncusunun tek yeteneği; çark havuzunda yer almaz. */
  endlessTalent: { id: 'endless', name: 'Endless Potential', rarity: 'mythic', desc: 'Öldürdüğün her düşmanın baskın statına uyum sağlar ve kalıcı olarak güçlenirsin.', effects: [] },

  /* ------------------------------------------------------------------ ZAYIFLIKLAR (20) */
  weaknesses: [
    { id: 'w_fire', name: 'Ateş Fobisi', weight: 9, tags: ['nature'], desc: 'Ateş elementinden %25 fazla hasar alır.', effects: [{ on: 'defend', foeElement: 'fire', do: 'dmgMul', v: 1.25 }] },
    { id: 'w_water', name: 'Su Geçirgenliği', weight: 9, tags: ['tekno', 'fire'], desc: 'Su elementinden %25 fazla hasar alır.', effects: [{ on: 'defend', foeElement: 'water', do: 'dmgMul', v: 1.25 }] },
    { id: 'w_nature', name: 'Polen Alerjisi', weight: 9, tags: ['water', 'neutral'], desc: 'Doğa elementinden %25 fazla hasar alır.', effects: [{ on: 'defend', foeElement: 'nature', do: 'dmgMul', v: 1.25 }] },
    { id: 'w_light', name: 'Işık Hassasiyeti', weight: 8, tags: ['dark', 'kan'], desc: 'Işık elementinden %25 fazla hasar alır.', effects: [{ on: 'defend', foeElement: 'light', do: 'dmgMul', v: 1.25 }] },
    { id: 'w_dark', name: 'Karanlık Korkusu', weight: 8, tags: ['light', 'kutsal'], desc: 'Karanlık elementinden %25 fazla hasar alır.', effects: [{ on: 'defend', foeElement: 'dark', do: 'dmgMul', v: 1.25 }] },
    { id: 'w_bones', name: 'Kırılgan Kemikler', weight: 10, tags: ['hiz', 'ruh'], desc: 'Kritik darbe alma ihtimali +%12.', mods: { critTaken: 0.12 } },
    { id: 'w_hemophilia', name: 'Hemofili', weight: 8, tags: ['kan'], desc: 'Kanama iki kat hasar verir. Darbe alınca %10 ihtimalle kendi kendine kanar.', mods: { taken_bleed: 1 }, effects: [{ on: 'damaged', chance: 0.1, do: 'selfStatus', status: 'bleed', v: 1 }] },
    { id: 'w_poison', name: 'Hassas Mide', weight: 8, tags: ['vahsi', 'zehir'], desc: 'Zehir iki kat hasar verir. Her 5 turda bir midesi bozulur.', mods: { taken_poison: 1 }, effects: [{ on: 'turn', every: 5, do: 'selfStatus', status: 'poison', v: 1 }] },
    { id: 'w_breath', name: 'Kısa Nefes', weight: 10, tags: ['guc', 'savunma'], desc: '6. turdan sonra her tur STR %4 düşer.', effects: [{ on: 'turn', fromRound: 6, do: 'buff', stat: 'str', v: -0.04 }] },
    { id: 'w_hubris', name: 'Aşırı Özgüven', weight: 9, tags: ['kozmik', 'guc', 'light'], desc: 'İlk 3 tur %25 fazla hasar alır.', effects: [{ on: 'defend', untilRound: 3, do: 'dmgMul', v: 1.25 }] },
    { id: 'w_narcolepsy', name: 'Narkolepsi', weight: 7, tags: ['zaman', 'water'], desc: 'Her tur başında %7 ihtimalle uyuyakalır.', effects: [{ on: 'turn', chance: 0.07, do: 'selfStatus', status: 'stun', v: 1 }] },
    { id: 'w_glassjaw', name: 'Cam Çene', weight: 8, tags: ['hiz', 'kritik'], desc: 'Darbe alınca %7 ihtimalle Sersemler.', effects: [{ on: 'damaged', chance: 0.07, do: 'selfStatus', status: 'stun', v: 1 }] },
    { id: 'w_panic', name: 'Panik Atak', weight: 10, tags: ['neutral', 'ruh'], desc: 'HP %35’in altındayken %25 az hasar verir.', effects: [{ on: 'attack', hpBelow: 0.35, do: 'dmgMul', v: 0.75 }] },
    { id: 'w_greed', name: 'Doymayan Açlık', weight: 8, tags: ['kan', 'zehir', 'dark'], desc: 'Tüm iyileşme %50 azalır. Her tur %0,5 HP kaybeder.', mods: { healMul: -0.5 }, effects: [{ on: 'turn', do: 'selfDamage', v: 0.005, quiet: true }] },
    { id: 'w_slowstart', name: 'Geç Isınan', weight: 9, tags: ['tekno', 'nature'], desc: 'İlk 2 tur %35 az hasar verir.', effects: [{ on: 'attack', untilRound: 2, do: 'dmgMul', v: 0.65 }] },
    { id: 'w_rust', name: 'Paslı Eklemler', weight: 8, tags: ['tekno', 'savunma'], desc: 'Her tur SPD %5, DEF %2 düşer.', effects: [{ on: 'turn', do: 'buff', stat: 'spd', v: -0.05 }, { on: 'turn', do: 'buff', stat: 'def', v: -0.02, quiet: true }] },
    { id: 'w_backlash', name: 'Kararsız Çekirdek', weight: 8, tags: ['kaos', 'buyu', 'kozmik'], desc: 'Vuruşlarında %20 ihtimalle kendi HP’sinin %3’ünü yakar.', effects: [{ on: 'hit', chance: 0.2, do: 'selfDamage', v: 0.03 }] },
    { id: 'w_mirror', name: 'Ayna Fobisi', weight: 7, tags: ['neutral', 'ruh', 'dark'], desc: 'Kendi elementinden rakiplerden %30 fazla hasar alır.', effects: [{ on: 'defend', sameElement: true, do: 'dmgMul', v: 1.3 }] },
    { id: 'w_mercy', name: 'Yersiz Merhamet', weight: 8, tags: ['kutsal', 'light'], desc: 'HP’si %30’un altındaki rakibe %30 az hasar verir.', effects: [{ on: 'attack', foeHpBelow: 0.3, do: 'dmgMul', v: 0.7 }] },
    { id: 'w_clumsy', name: 'Sakarlık', weight: 9, tags: ['vahsi', 'guc', 'kaos'], desc: 'Saldırılarının %7’si tamamen boşa gider.', effects: [{ on: 'attack', chance: 0.07, do: 'dmgMul', v: 0 }] }
  ],

  /* ------------------------------------------------------------------ KAOS FAKTÖRLERİ (20)
   * stats: üretim anında çarpan. special: generator.js'te işlenen dönüşüm. */
  chaos: [
    { id: 'dud', name: 'Hiçbir Şey (Dud)', rarity: 'common', weight: 30, tags: ['neutral'], desc: 'Kaos bu sefer uğramadı. Kendisi de şaşkın.' },
    { id: 'glass', name: 'Glass Cannon', rarity: 'common', weight: 12, tags: ['guc', 'kritik'], desc: 'STR x1,5 — HP x0,7.', stats: { str: 1.5, hp: 0.7 } },
    { id: 'colossus', name: 'Dev Kütle', rarity: 'common', weight: 11, tags: ['savunma', 'guc'], desc: 'HP x1,35 — SPD x0,6.', stats: { hp: 1.35, spd: 0.6 } },
    { id: 'feather', name: 'Tüy Beden', rarity: 'common', weight: 11, tags: ['hiz', 'ruh'], desc: 'SPD x1,7 — DEF x0,6.', stats: { spd: 1.7, def: 0.6 } },
    { id: 'curse', name: 'Lanetli Kan', rarity: 'common', weight: 10, tags: ['kan', 'dark'], desc: 'STR x1,3 ama her tur HP’nin %1,5’ini kaybeder.', stats: { str: 1.3 }, effects: [{ on: 'turn', do: 'selfDamage', v: 0.015 }] },
    { id: 'statswap', name: 'Stat Swap', rarity: 'rare', weight: 9, tags: ['kaos', 'zaman'], desc: 'En yüksek ve en düşük statının kademeleri yer değiştirir.', special: 'swap' },
    { id: 'equalize', name: 'Kozmik Denge', rarity: 'rare', weight: 7, tags: ['kozmik', 'kutsal', 'neutral'], desc: 'Tüm statlar ortalamada eşitlenir, sonra hepsi x1,08.', special: 'equalize', stats: { hp: 1.08, str: 1.08, def: 1.08, spd: 1.08 } },
    { id: 'storm', name: 'Kaos Fırtınası', rarity: 'rare', weight: 8, tags: ['kaos', 'buyu'], desc: 'Her stat ayrı ayrı x0,7 ile x1,5 arasında rastgele çarpılır.', special: 'storm' },
    { id: 'dice', name: 'Kumarbazın Zarı', rarity: 'rare', weight: 8, tags: ['kaos', 'kritik'], desc: 'Her saldırının hasarı x0,4 ile x1,9 arasında zar atar.', effects: [{ on: 'attack', do: 'dmgMul', v: 1, dice: [0.4, 1.9] }] },
    { id: 'doubledown', name: 'Double Down', rarity: 'rare', weight: 8, tags: ['kaos', 'guc'], desc: 'Yeteneğin etkisi iki katına çıkar. Zayıflığın da.', double: true },
    { id: 'frenzy', name: 'Kan Sarhoşluğu', rarity: 'rare', weight: 8, tags: ['kan', 'vahsi'], desc: 'HP %50’nin altında: +%45 hasar verir, %20 fazla hasar alır.', effects: [{ on: 'attack', hpBelow: 0.5, do: 'dmgMul', v: 1.45 }, { on: 'defend', hpBelow: 0.5, do: 'dmgMul', v: 1.2, quiet: true }] },
    { id: 'tax', name: 'Kader Vergisi', rarity: 'rare', weight: 7, tags: ['neutral', 'kutsal'], desc: 'HP ve DEF x0,92 ama kritik ihtimali +%20.', stats: { hp: 0.92, def: 0.92 }, mods: { crit: 0.2 } },
    { id: 'shift', name: 'Element Kayması', rarity: 'rare', weight: 7, tags: ['buyu', 'fire', 'water', 'nature'], desc: 'Her 2 turda bir rakibe üstün gelen elemente dönüşür.', effects: [{ on: 'turn', every: 2, do: 'shiftElement' }] },
    { id: 'mimic', name: 'Mimic', rarity: 'epic', weight: 6, tags: ['kaos', 'ruh', 'zehir'], desc: 'Savaş başında rakibin yeteneğini kopyalar ve kendininkine ekler.', mimic: true },
    { id: 'deathpact', name: 'Ölümle Pazarlık', rarity: 'epic', weight: 5, tags: ['ruh', 'dark'], desc: 'HP x0,85 ama ölünce bir kez %30 HP ile geri döner.', stats: { hp: 0.85 }, effects: [{ on: 'death', once: true, do: 'revive', v: 0.3 }] },
    { id: 'paradox', name: 'Zaman Paradoksu', rarity: 'epic', weight: 5, tags: ['zaman', 'kozmik'], desc: '7. turda, HP yüzdesi rakibinden düşükse iki tarafın HP yüzdesi yer değiştirir.', effects: [{ on: 'turn', fromRound: 7, once: true, do: 'swapHp' }] },
    { id: 'voidseal', name: 'Boşluk Mührü', rarity: 'epic', weight: 5, tags: ['kozmik', 'dark', 'savunma'], desc: 'Bu karakterin savaşlarında element üstünlüğü işlemez. DEF x1,25.', stats: { def: 1.25 }, noElement: true },
    { id: 'twinsoul', name: 'İkiz Ruh', rarity: 'legendary', weight: 3.5, tags: ['ruh', 'kutsal'], desc: 'İkinci bir rastgele yeteneğe sahip olur.', special: 'secondTalent' },
    { id: 'ascension', name: 'Ascension', rarity: 'legendary', weight: 3, tags: ['kozmik', 'kutsal', 'light'], desc: 'Tüm statlar x1,2.', stats: { hp: 1.2, str: 1.2, def: 1.2, spd: 1.2 } },
    { id: 'godshard', name: 'Tanrı Kırığı', rarity: 'mythic', weight: 1, tags: ['kozmik', 'guc'], desc: 'Tüm statlar x1,15 ve yeteneğin etkisi iki katına çıkar.', stats: { hp: 1.15, str: 1.15, def: 1.15, spd: 1.15 }, doubleTalent: true }
  ],

  /* ------------------------------------------------------------------ SOY AİLELERİ (8 aile, 80 güç)
   * Irk ve arketipteki "family" alanı buraya bağlanır. Her aile çarkta yalnızca kendi "powers" havuzunu çevirir.
   * archChance: ırk ile arketip farklı ailedense arketip ailesinin devreye girme ihtimali. */
  lineageRules: { archChance: 0.35 },
  lineages: [
    {
      id: 'cosmic', name: 'Gerçeklik Yasası', color: '#7f8cb8', powers: [
        { id: 'l_timeecho', name: 'Zaman Yankısı', rarity: 'common', tags: ['zaman', 'buyu'], desc: 'Vuruştan sonra %20 ihtimalle aynı an tekrarlanır: %45 güçte ek darbe.', effects: [{ on: 'hit', chance: 0.2, do: 'strike', v: 0.45 }] },
        { id: 'l_inertia', name: 'Eylemsizlik Yasası', rarity: 'common', tags: ['kozmik', 'savunma'], desc: 'İlk 3 tur alınan darbe hasarı %18 azalır.', effects: [{ on: 'defend', untilRound: 3, do: 'dmgMul', v: 0.82 }] },
        { id: 'l_stardust', name: 'Yıldız Tozu İzi', rarity: 'common', tags: ['kozmik', 'light'], desc: 'Her 4 turda bir rakibe STR’nin %45’i kadar gerçek hasar yağar.', effects: [{ on: 'turn', every: 4, do: 'trueDmg', v: 0.45 }] },
        { id: 'l_foresight', name: 'Yarının Hatırası', rarity: 'common', tags: ['zaman', 'ruh'], desc: 'Kaçınma +%3, kritik ihtimali +%5.', mods: { dodge: 0.03, crit: 0.05 } },
        { id: 'l_redshift', name: 'Kızıla Kayma', rarity: 'rare', tags: ['kozmik', 'hiz'], desc: 'Her tur rakibin SPD’si %4 düşer, kendi SPD’si %3 artar.', effects: [{ on: 'turn', do: 'debuff', stat: 'spd', v: 0.04 }, { on: 'turn', do: 'buff', stat: 'spd', v: 0.03, quiet: true }] },
        { id: 'l_causality', name: 'Nedensellik Borcu', rarity: 'rare', tags: ['zaman', 'kaos'], desc: 'Darbe alınca %25 ihtimalle hasarın %45’i sahibine döner.', effects: [{ on: 'damaged', chance: 0.25, do: 'reflect', v: 0.45 }] },
        { id: 'l_horizon', name: 'Olay Ufku', rarity: 'rare', tags: ['kozmik', 'dark'], desc: 'HP’si %35’in altına inen rakibe %28 fazla hasar.', effects: [{ on: 'attack', foeHpBelow: 0.35, do: 'dmgMul', v: 1.28 }] },
        { id: 'l_loop', name: 'Kırık Döngü', rarity: 'epic', tags: ['zaman', 'ruh'], desc: 'Ölümcül darbede bir kez an geri sarılır ve %16 HP ile döner.', effects: [{ on: 'death', once: true, do: 'revive', v: 0.16 }] },
        { id: 'l_constant', name: 'Evrensel Sabit', rarity: 'epic', tags: ['kozmik', 'kutsal', 'neutral'], desc: 'Verdiği hasar %7 artar, aldığı darbe hasarı %7 azalır.', effects: [{ on: 'attack', do: 'dmgMul', v: 1.07, quiet: true }, { on: 'defend', do: 'dmgMul', v: 0.93, quiet: true }] },
        { id: 'l_bigcrunch', name: 'Büyük Çöküş', rarity: 'legendary', tags: ['kozmik', 'guc'], desc: '5. turdan itibaren her vuruş, hedefin maksimum HP’sinin %2’si kadar gerçek hasar verir.', effects: [{ on: 'hit', fromRound: 5, do: 'percentDmg', v: 0.02 }] }
      ]
    },
    {
      id: 'tech', name: 'Sistem & Protokol', color: '#6f9c9e', powers: [
        { id: 'l_overheat', name: 'Aşırı Isınma Protokolü', rarity: 'common', tags: ['tekno', 'fire'], desc: 'HP %40’ın altındayken hasarı %25 artar ama her tur HP’sinin %1’i yanar.', effects: [{ on: 'attack', hpBelow: 0.4, do: 'dmgMul', v: 1.25 }, { on: 'turn', hpBelow: 0.4, do: 'selfDamage', v: 0.01 }] },
        { id: 'l_corepatch', name: 'Çekirdek Yaması', rarity: 'common', tags: ['tekno', 'savunma'], desc: 'Her 5 turda bir olumsuz durumları siler ve %5 HP onarır.', effects: [{ on: 'turn', every: 5, do: 'cleanse' }, { on: 'turn', every: 5, do: 'heal', v: 0.05 }] },
        { id: 'l_firewall', name: 'Güvenlik Duvarı', rarity: 'common', tags: ['tekno', 'savunma', 'fire'], desc: 'Savaşa maksimum HP’nin %7’si kadar Kalkan ile başlar. Yanma ve Zehir %40 az hasar verir.', mods: { taken_burn: -0.4, taken_poison: -0.4 }, effects: [{ on: 'start', do: 'shield', v: 0.07 }] },
        { id: 'l_targeting', name: 'Hedefleme Modülü', rarity: 'common', tags: ['tekno', 'kritik'], desc: 'Kritik ihtimali +%5, DEF’in %6’sını yok sayar.', mods: { crit: 0.05, pen: 0.06 } },
        { id: 'l_overclock', name: 'Saat Hızı Aşımı', rarity: 'rare', tags: ['tekno', 'hiz'], desc: 'İlk 4 tur boyunca SPD her tur %8 artar.', effects: [{ on: 'turn', untilRound: 4, do: 'buff', stat: 'spd', v: 0.08 }] },
        { id: 'l_emp', name: 'EMP Darbesi', rarity: 'rare', tags: ['tekno', 'buyu'], desc: 'Rakibin yeteneğini ilk 2 tur mühürler. 6. turda bir kez Sersemletir.', effects: [{ on: 'start', do: 'seal', v: 2 }, { on: 'turn', fromRound: 6, once: true, do: 'status', status: 'stun', v: 1 }] },
        { id: 'l_backup', name: 'Yedek Güç Ünitesi', rarity: 'rare', tags: ['tekno', 'neutral'], desc: 'HP %50’nin altına indiğinde bir kez maksimum HP’nin %15’i kadar Kalkan açar.', effects: [{ on: 'turn', hpBelow: 0.5, once: true, do: 'shield', v: 0.15 }] },
        { id: 'l_nanoswarm', name: 'Nano Sürü', rarity: 'epic', tags: ['tekno', 'zehir'], desc: 'Her 2 turda bir rakibe 1 birikim Zehir bulaştırır ve %2 HP onarır.', effects: [{ on: 'turn', every: 2, do: 'status', status: 'poison', v: 1 }, { on: 'turn', every: 2, do: 'heal', v: 0.02 }] },
        { id: 'l_recursion', name: 'Özyineleme Hatası', rarity: 'epic', tags: ['tekno', 'kaos'], desc: 'Her saldırıda %12 ihtimalle hasar kendini tekrar çağırır: x2,2.', effects: [{ on: 'attack', chance: 0.12, do: 'dmgMul', v: 2.2 }] },
        { id: 'l_finalbuild', name: 'Son Sürüm', rarity: 'legendary', tags: ['tekno', 'zaman'], desc: 'Her tur STR, DEF ve SPD %3 artar.', effects: [{ on: 'turn', do: 'buff', stat: 'str', v: 0.03 }, { on: 'turn', do: 'buff', stat: 'def', v: 0.03, quiet: true }, { on: 'turn', do: 'buff', stat: 'spd', v: 0.03, quiet: true }] }
      ]
    },
    {
      id: 'blood', name: 'Kan Yemini', color: '#c4524c', powers: [
        { id: 'l_blooddebt', name: 'Kan Borcu', rarity: 'common', tags: ['kan', 'kaos'], desc: 'Hasarı %13 artar ama her vuruş kendi HP’sinin %1’ine mal olur.', effects: [{ on: 'attack', do: 'dmgMul', v: 1.13, quiet: true }, { on: 'hit', do: 'selfDamage', v: 0.01 }] },
        { id: 'l_clot', name: 'Çabuk Pıhtı', rarity: 'common', tags: ['kan', 'savunma'], desc: 'Kanama %60 az hasar verir. Her 4 turda bir %5 HP iyileşir.', mods: { taken_bleed: -0.6 }, effects: [{ on: 'turn', every: 4, do: 'heal', v: 0.05 }] },
        { id: 'l_scent', name: 'Kan Kokusu', rarity: 'common', tags: ['kan', 'vahsi'], desc: 'HP’si %50’nin altındaki rakibe %14 fazla hasar.', effects: [{ on: 'attack', foeHpBelow: 0.5, do: 'dmgMul', v: 1.14 }] },
        { id: 'l_leech', name: 'Sülük Öpücüğü', rarity: 'common', tags: ['kan', 'water'], desc: 'Verdiği darbe hasarının %7’si kadar iyileşir.', mods: { lifesteal: 0.07 } },
        { id: 'l_oathwound', name: 'Yemin Yarası', rarity: 'rare', tags: ['kan', 'kutsal'], desc: 'Rakip savaşa Kanama ile başlar. Vuruşlar %20 ihtimalle yarayı yeniden açar.', effects: [{ on: 'start', do: 'status', status: 'bleed', v: 1 }, { on: 'hit', chance: 0.2, do: 'status', status: 'bleed', v: 1 }] },
        { id: 'l_transfusion', name: 'Zorunlu Bağış', rarity: 'rare', tags: ['kan', 'buyu'], desc: 'Her 3 turda bir rakibin maksimum HP’sinin %2’sini alır, kendisi %3 HP iyileşir.', effects: [{ on: 'turn', every: 3, do: 'percentDmg', v: 0.02 }, { on: 'turn', every: 3, do: 'heal', v: 0.03 }] },
        { id: 'l_pulse', name: 'Öfkeli Nabız', rarity: 'rare', tags: ['kan', 'hiz'], desc: 'Aldığı her darbe SPD’yi %4, STR’yi %2 artırır.', effects: [{ on: 'damaged', do: 'buff', stat: 'spd', v: 0.04 }, { on: 'damaged', do: 'buff', stat: 'str', v: 0.02, quiet: true }] },
        { id: 'l_crimsonpact', name: 'Kızıl Sözleşme', rarity: 'epic', tags: ['kan', 'ruh'], desc: 'Ölümcül darbede bir kez 1 HP ile ayakta kalır ve rakibe STR’nin %60’ı kadar gerçek hasar verir.', effects: [{ on: 'death', once: true, do: 'survive' }, { on: 'death', once: true, do: 'trueDmg', v: 0.6 }] },
        { id: 'l_hunger', name: 'Bitmeyen Susuzluk', rarity: 'epic', tags: ['kan', 'dark'], desc: '%9 can çalma. HP %50’nin altındayken hasarı %18 artar.', mods: { lifesteal: 0.09 }, effects: [{ on: 'attack', hpBelow: 0.5, do: 'dmgMul', v: 1.18 }] },
        { id: 'l_ancestor', name: 'Ata Kanı', rarity: 'legendary', tags: ['kan', 'guc'], desc: 'Her tur rakipten %4 STR çalar. %6 can çalma.', mods: { lifesteal: 0.06 }, effects: [{ on: 'turn', do: 'steal', stat: 'str', v: 0.04 }] }
      ]
    },
    {
      id: 'wild', name: 'İlkel İçgüdü', color: '#8f9d52', powers: [
        { id: 'l_patience', name: 'Avcı Sabrı', rarity: 'common', tags: ['vahsi', 'kritik'], desc: '3. turdan itibaren hasarı %9 artar.', effects: [{ on: 'attack', fromRound: 3, do: 'dmgMul', v: 1.09, quiet: true }] },
        { id: 'l_thickhide', name: 'Kalın Post', rarity: 'common', tags: ['vahsi', 'savunma'], desc: 'Kritik darbe alma ihtimali −%5, aldığı darbe hasarı −%5.', mods: { critTaken: -0.05 }, effects: [{ on: 'defend', do: 'dmgMul', v: 0.95, quiet: true }] },
        { id: 'l_hibernation', name: 'Kış Uykusu', rarity: 'common', tags: ['nature', 'water'], desc: 'HP %50’nin altındayken her tur %2 HP iyileşir.', effects: [{ on: 'turn', hpBelow: 0.5, do: 'heal', v: 0.02 }] },
        { id: 'l_spores', name: 'Spor Bulutu', rarity: 'common', tags: ['zehir', 'nature'], desc: 'Darbe alınca %25 ihtimalle saldırgana 1 birikim Zehir bulaştırır.', effects: [{ on: 'damaged', chance: 0.25, do: 'status', status: 'poison', v: 1 }] },
        { id: 'l_firstbite', name: 'İlk Isırık', rarity: 'rare', tags: ['vahsi', 'hiz'], desc: 'Savaş başlar başlamaz %55 güçte bir darbe indirir.', effects: [{ on: 'start', do: 'strike', v: 0.55 }] },
        { id: 'l_molt', name: 'Deri Değişimi', rarity: 'rare', tags: ['nature', 'zehir'], desc: 'Her 4 turda bir olumsuz durumları üstünden atar ve DEF %10 artar.', effects: [{ on: 'turn', every: 4, do: 'cleanse' }, { on: 'turn', every: 4, do: 'buff', stat: 'def', v: 0.1 }] },
        { id: 'l_stampede', name: 'İzdiham', rarity: 'rare', tags: ['vahsi', 'guc'], desc: 'Her 4. turda hasarı %45 artar ve vuruşu Zırh Kırma uygular.', effects: [{ on: 'attack', every: 4, do: 'dmgMul', v: 1.45 }, { on: 'hit', every: 4, do: 'status', status: 'armorBreak', v: 1 }] },
        { id: 'l_apex', name: 'Besin Zincirinin Tepesi', rarity: 'epic', tags: ['vahsi', 'kritik'], desc: 'Kritik ihtimali +%8, kritik hasarı +%25, kaçınma +%3.', mods: { crit: 0.08, critMul: 0.25, dodge: 0.03 } },
        { id: 'l_symbiosis', name: 'Ortak Yaşam', rarity: 'epic', tags: ['nature', 'ruh'], desc: 'Her vuruş %1 HP iyileştirir ve DEF’i %2 artırır.', effects: [{ on: 'hit', do: 'heal', v: 0.01 }, { on: 'hit', do: 'buff', stat: 'def', v: 0.02, quiet: true }] },
        { id: 'l_firsthunter', name: 'İlk Avcı', rarity: 'legendary', tags: ['vahsi', 'guc', 'fire'], desc: 'Her tur STR %3 artar. HP’si %50’nin altındaki rakibe %15 fazla hasar.', effects: [{ on: 'turn', do: 'buff', stat: 'str', v: 0.03 }, { on: 'attack', foeHpBelow: 0.5, do: 'dmgMul', v: 1.15 }] }
      ]
    },
    {
      id: 'sacred', name: 'İlahi Mühür', color: '#d3b978', powers: [
        { id: 'l_brokenoath', name: 'Kırık Yemin', rarity: 'common', tags: ['kutsal', 'dark'], desc: 'HP %30’un altındayken aldığı darbe hasarı %25 azalır.', effects: [{ on: 'defend', hpBelow: 0.3, do: 'dmgMul', v: 0.75 }] },
        { id: 'l_vigil', name: 'Gece Nöbeti', rarity: 'common', tags: ['kutsal', 'savunma'], desc: 'Savaşa %6 Kalkan ve +%6 DEF ile başlar.', effects: [{ on: 'start', do: 'shield', v: 0.06 }, { on: 'start', do: 'buff', stat: 'def', v: 0.06, quiet: true }] },
        { id: 'l_tithe', name: 'Ondalık', rarity: 'common', tags: ['kutsal', 'neutral'], desc: 'Rakip bağışını peşin öder: savaşa %7 STR kaybıyla başlar.', effects: [{ on: 'start', do: 'debuff', stat: 'str', v: 0.07 }] },
        { id: 'l_mercyseal', name: 'Bağışlama Mührü', rarity: 'common', tags: ['kutsal', 'water'], desc: 'Tüm iyileşme %20 artar. Her tur %1 HP iyileşir.', mods: { healMul: 0.2 }, effects: [{ on: 'turn', do: 'heal', v: 0.01 }] },
        { id: 'l_judgement', name: 'Hüküm Saati', rarity: 'rare', tags: ['kutsal', 'guc'], desc: '6. turda bir kez STR’nin %130’u kadar gerçek hasar indirir.', effects: [{ on: 'turn', fromRound: 6, once: true, do: 'trueDmg', v: 1.3 }] },
        { id: 'l_halo', name: 'Çatlak Hale', rarity: 'rare', tags: ['light', 'kutsal'], desc: 'Darbe alınca %10 ihtimalle parlar ve saldırganı Sersemletir.', effects: [{ on: 'damaged', chance: 0.1, do: 'status', status: 'stun', v: 1 }] },
        { id: 'l_devoted', name: 'Adanmış Beden', rarity: 'rare', tags: ['kutsal', 'kan'], desc: 'Aldığı her darbe STR’yi %3 artırır ve hasarın %8’ini geri yansıtır.', effects: [{ on: 'damaged', do: 'buff', stat: 'str', v: 0.03 }, { on: 'damaged', do: 'reflect', v: 0.08 }] },
        { id: 'l_crownless', name: 'Taçsız Hüküm', rarity: 'epic', tags: ['guc', 'kutsal', 'kozmik'], desc: 'Rakibin yeteneğini ilk 3 tur mühürler. Hasarı %6 artar.', effects: [{ on: 'start', do: 'seal', v: 3 }, { on: 'attack', do: 'dmgMul', v: 1.06, quiet: true }] },
        { id: 'l_threshold', name: 'Dokunulmaz Eşik', rarity: 'epic', tags: ['kutsal', 'savunma'], desc: 'İlk 2 tur aldığı darbe hasarı %40 azalır. Her 5 turda bir %6 Kalkan kazanır.', effects: [{ on: 'defend', untilRound: 2, do: 'dmgMul', v: 0.6 }, { on: 'turn', every: 5, do: 'shield', v: 0.06 }] },
        { id: 'l_returnedwings', name: 'İade Edilen Kanatlar', rarity: 'legendary', tags: ['kutsal', 'light'], desc: 'Ölünce bir kez %22 HP ile geri döner ve SPD %30 artar.', effects: [{ on: 'death', once: true, do: 'revive', v: 0.22 }, { on: 'death', once: true, do: 'buff', stat: 'spd', v: 0.3 }] }
      ]
    },
    {
      id: 'shadow', name: 'Öte-Dünya Fısıltısı', color: '#94829f', powers: [
        { id: 'l_gravechill', name: 'Mezar Soğuğu', rarity: 'common', tags: ['ruh', 'water'], desc: 'Vuruşlar %20 ihtimalle Ayaz uygular.', effects: [{ on: 'hit', chance: 0.2, do: 'status', status: 'chill', v: 1 }] },
        { id: 'l_whisper', name: 'Ense Fısıltısı', rarity: 'common', tags: ['dark', 'ruh'], desc: 'Her tur %30 ihtimalle rakibin DEF’i %6 düşer.', effects: [{ on: 'turn', chance: 0.3, do: 'debuff', stat: 'def', v: 0.06 }] },
        { id: 'l_cutstrings', name: 'Kesik İpler', rarity: 'common', tags: ['ruh', 'kaos'], desc: 'Kaçınma ihtimali +%5. İpi olmayan bir şeyi çekemezsiniz.', mods: { dodge: 0.05 } },
        { id: 'l_blackfeather', name: 'Kara Tüy Alameti', rarity: 'common', tags: ['dark', 'kritik'], desc: 'Kritik ihtimali +%3, kritik hasarı +%25.', mods: { crit: 0.03, critMul: 0.25 } },
        { id: 'l_shadowtwin', name: 'Gölge İkizi', rarity: 'rare', tags: ['dark', 'hiz'], desc: 'Her 4 turda bir gölgesi %60 güçte ayrıca saldırır.', effects: [{ on: 'turn', every: 4, do: 'strike', v: 0.6 }] },
        { id: 'l_unfinished', name: 'Yarım Kalmış İş', rarity: 'rare', tags: ['ruh', 'neutral'], desc: 'Ölünce bir kez, %50 ihtimalle %20 HP ile geri kalkar.', effects: [{ on: 'death', chance: 0.5, once: true, do: 'revive', v: 0.2 }] },
        { id: 'l_borrowedface', name: 'Ödünç Yüz', rarity: 'rare', tags: ['dark', 'kaos'], desc: 'Her 3 turda bir rakibin rastgele bir statının %7’sini çalar.', effects: [{ on: 'turn', every: 3, do: 'steal', stat: 'random', v: 0.07 }] },
        { id: 'l_crowdedgrave', name: 'Kalabalık Mezar', rarity: 'epic', tags: ['ruh', 'dark'], desc: 'İçindekiler her tur rakibe STR’nin %10’u kadar gerçek hasar verir.', effects: [{ on: 'turn', do: 'trueDmg', v: 0.1 }] },
        { id: 'l_innereclipse', name: 'İçeriden Tutulma', rarity: 'epic', tags: ['dark', 'kozmik'], desc: 'Rakip savaşa %12 SPD ve %12 DEF kaybıyla başlar.', effects: [{ on: 'start', do: 'debuff', stat: 'spd', v: 0.12 }, { on: 'start', do: 'debuff', stat: 'def', v: 0.12 }] },
        { id: 'l_witness', name: 'Unutulanların Tanığı', rarity: 'legendary', tags: ['ruh', 'dark', 'zaman'], desc: 'HP %45’in altındayken hasarı %30 artar, aldığı darbe hasarı %18 azalır.', effects: [{ on: 'attack', hpBelow: 0.45, do: 'dmgMul', v: 1.3 }, { on: 'defend', hpBelow: 0.45, do: 'dmgMul', v: 0.82 }] }
      ]
    },
    {
      id: 'arcane', name: 'Yasak Rün', color: '#a878a0', powers: [
        { id: 'l_unstablerune', name: 'Kararsız Rün', rarity: 'common', tags: ['buyu', 'kaos'], desc: 'Her saldırının hasarı x0,8 ile x1,35 arasında dalgalanır.', effects: [{ on: 'attack', do: 'dmgMul', v: 1, dice: [0.8, 1.35] }] },
        { id: 'l_inkskin', name: 'Mürekkep Deri', rarity: 'common', tags: ['buyu', 'savunma'], desc: 'Her 4 turda bir dövmeleri %6 Kalkan örer.', effects: [{ on: 'turn', every: 4, do: 'shield', v: 0.06 }] },
        { id: 'l_sparkrune', name: 'Kıvılcım Rünü', rarity: 'common', tags: ['fire', 'buyu'], desc: 'Vuruşlar %20 ihtimalle Yanma uygular.', effects: [{ on: 'hit', chance: 0.2, do: 'status', status: 'burn', v: 1 }] },
        { id: 'l_misspell', name: 'Yanlış Telaffuz', rarity: 'common', tags: ['kaos', 'kritik'], desc: 'Darbe alınca %20 ihtimalle ağzından çıkan söz saldırganın STR’sini %5 düşürür.', effects: [{ on: 'damaged', chance: 0.2, do: 'debuff', stat: 'str', v: 0.05 }] },
        { id: 'l_counterspell', name: 'Karşı Büyü', rarity: 'rare', tags: ['buyu', 'hiz'], desc: '%9 ihtimalle gelen darbeyi tamamen siler.', effects: [{ on: 'defend', chance: 0.09, do: 'dmgMul', v: 0 }] },
        { id: 'l_tidecall', name: 'Gelgit Çağrısı', rarity: 'rare', tags: ['water', 'buyu'], desc: 'Her 4 turda bir rakibe Ayaz uygular ve %5 HP iyileşir.', effects: [{ on: 'turn', every: 4, do: 'status', status: 'chill', v: 1 }, { on: 'turn', every: 4, do: 'heal', v: 0.05 }] },
        { id: 'l_loadeddice', name: 'Hileli Zar', rarity: 'rare', tags: ['kaos', 'kritik'], desc: 'Her saldırıda %25 ihtimalle %45 fazla hasar.', effects: [{ on: 'attack', chance: 0.25, do: 'dmgMul', v: 1.45 }] },
        { id: 'l_prism', name: 'Kırık Prizma', rarity: 'epic', tags: ['buyu', 'light', 'nature'], desc: 'Her 3 turda bir rakibe üstün gelen elemente bürünür. Hasarı %6 artar.', effects: [{ on: 'turn', every: 3, do: 'shiftElement' }, { on: 'attack', do: 'dmgMul', v: 1.06, quiet: true }] },
        { id: 'l_forbiddenpage', name: 'Yasak Sayfa', rarity: 'epic', tags: ['buyu', 'dark'], desc: 'İlk 5 tur hasarı %20 artar. Sayfa bitince büyü de biter.', effects: [{ on: 'attack', untilRound: 5, do: 'dmgMul', v: 1.2 }] },
        { id: 'l_namelessrune', name: 'İsimsiz Rün', rarity: 'legendary', tags: ['buyu', 'kozmik', 'fire'], desc: 'Rakip savaşa güçlü Yanma (x2) ve Ayaz ile başlar. Her vuruş, hedefin maksimum HP’sinin %1’i kadar gerçek hasar ekler.', effects: [{ on: 'start', do: 'status', status: 'burn', v: 2 }, { on: 'start', do: 'status', status: 'chill', v: 1 }, { on: 'hit', do: 'percentDmg', v: 0.01 }] }
      ]
    },
    {
      id: 'martial', name: 'Savaş Doktrini', color: '#bd8055', powers: [
        { id: 'l_shieldwall', name: 'Kalkan Duvarı', rarity: 'common', tags: ['savunma', 'neutral'], desc: 'Savaşa DEF +%14 ile başlar.', effects: [{ on: 'start', do: 'buff', stat: 'def', v: 0.14 }] },
        { id: 'l_highground', name: 'Yüksek Zemin', rarity: 'common', tags: ['guc', 'hiz'], desc: 'İlk 2 tur hasarı %18 artar.', effects: [{ on: 'attack', untilRound: 2, do: 'dmgMul', v: 1.18 }] },
        { id: 'l_logistics', name: 'İkmal Hattı', rarity: 'common', tags: ['neutral', 'tekno'], desc: 'Her 3 turda bir %3 HP iyileşir.', effects: [{ on: 'turn', every: 3, do: 'heal', v: 0.03 }] },
        { id: 'l_drill', name: 'Sabah Talimi', rarity: 'common', tags: ['guc', 'neutral'], desc: 'Her 2 turda bir STR %4 artar.', effects: [{ on: 'turn', every: 2, do: 'buff', stat: 'str', v: 0.04 }] },
        { id: 'l_feint', name: 'Aldatma Hamlesi', rarity: 'rare', tags: ['hiz', 'kritik'], desc: 'Kaçınma +%3. Darbe alınca %14 ihtimalle %55 güçte karşılık verir.', mods: { dodge: 0.03 }, effects: [{ on: 'damaged', chance: 0.14, do: 'strike', v: 0.55 }] },
        { id: 'l_siege', name: 'Kuşatma Düzeni', rarity: 'rare', tags: ['guc', 'tekno'], desc: 'DEF’in %12’sini yok sayar. Vuruşlar %15 ihtimalle Zırh Kırma uygular.', mods: { pen: 0.12 }, effects: [{ on: 'hit', chance: 0.15, do: 'status', status: 'armorBreak', v: 1 }] },
        { id: 'l_veteran', name: 'Gazi İçgüdüsü', rarity: 'rare', tags: ['savunma', 'vahsi'], desc: 'Kritik darbe alma ihtimali −%4. Aldığı her darbe DEF’i %4 artırır.', mods: { critTaken: -0.04 }, effects: [{ on: 'damaged', do: 'buff', stat: 'def', v: 0.04 }] },
        { id: 'l_offensive', name: 'Topyekûn Taarruz', rarity: 'epic', tags: ['guc', 'fire'], desc: 'Her 5. turda hasarı iki katına çıkar.', effects: [{ on: 'attack', every: 5, do: 'dmgMul', v: 2 }] },
        { id: 'l_laststand', name: 'Son Siper', rarity: 'epic', tags: ['savunma', 'ruh'], desc: 'Ölümcül darbede bir kez 1 HP ile ayakta kalır ve %12 Kalkan açar.', effects: [{ on: 'death', once: true, do: 'survive' }, { on: 'death', once: true, do: 'shield', v: 0.12 }] },
        { id: 'l_warlord', name: 'Ordusuz Komutan', rarity: 'legendary', tags: ['guc', 'savunma', 'hiz'], desc: 'Vuruştan sonra %20 ihtimalle %60 güçte ek darbe. İlk 3 tur aldığı darbe hasarı %15 azalır.', effects: [{ on: 'hit', chance: 0.2, do: 'strike', v: 0.6 }, { on: 'defend', untilRound: 3, do: 'dmgMul', v: 0.85 }] }
      ]
    }
  ],

  /* ------------------------------------------------------------------ İMZA YADİGÂRLAR (44)
   * flavor: kartta görünen tek cümlelik geçmiş; savaşa etkisi yoktur. */
  relics: [
    { id: 'r_fists', name: 'Çıplak Yumruk (Silahsız)', rarity: 'common', tags: ['neutral', 'guc'], desc: 'Taşıyacak yükü yok: savaşa SPD +%8 ile başlar, hasarı %4 artar.', flavor: 'Kılıcını kumarda kaybetti, yumruklarını kimse masaya kabul etmedi.', effects: [{ on: 'start', do: 'buff', stat: 'spd', v: 0.08 }, { on: 'attack', do: 'dmgMul', v: 1.04, quiet: true }] },
    { id: 'r_cleaver', name: 'Kasap Dükkânından Satır', rarity: 'common', tags: ['kan', 'guc'], desc: 'Vuruşlar %20 ihtimalle Kanama açar.', flavor: 'Üzerinde hâlâ “kuzu, 2 kilo” yazan bir etiket var.', effects: [{ on: 'hit', chance: 0.2, do: 'status', status: 'bleed', v: 1 }] },
    { id: 'r_potlid', name: 'Büyükannenin Tencere Kapağı', rarity: 'common', tags: ['savunma', 'neutral'], desc: 'Aldığı darbe hasarı %6 azalır.', flavor: 'Üç kuşak çorbayı ve iki kuşatmayı aynı ciddiyetle atlattı.', effects: [{ on: 'defend', do: 'dmgMul', v: 0.94, quiet: true }] },
    { id: 'r_rustdagger', name: 'Paslı Hançer', rarity: 'common', tags: ['zehir', 'hiz'], desc: 'Vuruşlar %25 ihtimalle 1 birikim Zehir bulaştırır.', flavor: 'Pasını silmeyi teklif eden herkes ertesi gün hastalandı.', effects: [{ on: 'hit', chance: 0.25, do: 'status', status: 'poison', v: 1 }] },
    { id: 'r_slingshot', name: 'Okul Kaçkınının Sapanı', rarity: 'common', tags: ['hiz', 'kritik'], desc: 'Kritik ihtimali +%6.', flavor: 'Kırdığı ilk cam müdürün odasınındı, isabet tesadüf değildi.', mods: { crit: 0.06 } },
    { id: 'r_wrench', name: 'Yarım Kalmış İngiliz Anahtarı', rarity: 'common', tags: ['tekno', 'neutral'], desc: 'Her 4 turda bir DEF %7, STR %4 artar.', flavor: 'Diğer yarısını arayan bir usta var ve usta acele ediyor.', effects: [{ on: 'turn', every: 4, do: 'buff', stat: 'def', v: 0.07 }, { on: 'turn', every: 4, do: 'buff', stat: 'str', v: 0.04 }] },
    { id: 'r_branch', name: 'Şimşek Çarpmış Dal', rarity: 'common', tags: ['nature', 'buyu'], desc: 'Her 2 turda bir %2 HP iyileşir.', flavor: 'Ağaç öldü, dal bunu henüz duymadı.', effects: [{ on: 'turn', every: 2, do: 'heal', v: 0.02 }] },
    { id: 'r_flask', name: 'Dipsiz Matara', rarity: 'common', tags: ['water', 'nature'], desc: 'Yanma %50 az hasar verir. Vuruşlar %12 ihtimalle Ayaz uygular.', flavor: 'İçindeki deniz, sahibinden daha uzun süredir susuz.', mods: { taken_burn: -0.5 }, effects: [{ on: 'hit', chance: 0.12, do: 'status', status: 'chill', v: 1 }] },
    { id: 'r_matches', name: 'Islak Kibrit Kutusu', rarity: 'common', tags: ['fire', 'kaos'], desc: 'Her tur %15 ihtimalle biri tutuşur ve rakibe Yanma uygular.', flavor: 'Kutuda tek kibrit kalmıştı, otuz yıldır tek kibrit kalıyor.', effects: [{ on: 'turn', chance: 0.15, do: 'status', status: 'burn', v: 1 }] },
    { id: 'r_beads', name: 'Bir Boncuğu Eksik Tespih', rarity: 'common', tags: ['kutsal', 'ruh'], desc: 'Her 5 turda bir %6 HP iyileşir.', flavor: 'Otuz üçüncü boncuğu kimin aldığını herkes biliyor, kimse söylemiyor.', effects: [{ on: 'turn', every: 5, do: 'heal', v: 0.06 }] },
    { id: 'r_mask', name: 'Tek Gözlü Maske', rarity: 'common', tags: ['dark', 'ruh'], desc: 'Rakip savaşa %5 STR kaybıyla başlar.', flavor: 'Göz deliği tek, ama iki gözün de baktığı hissediliyor.', effects: [{ on: 'start', do: 'debuff', stat: 'str', v: 0.05 }] },
    { id: 'r_bonedice', name: 'Kemik Zar', rarity: 'common', tags: ['kaos', 'kritik'], desc: 'Her saldırıda %15 ihtimalle %40 fazla hasar.', flavor: 'Kimin kemiği olduğu sorusuna hep aynı cevap verilir: “Kaybedenin.”', effects: [{ on: 'attack', chance: 0.15, do: 'dmgMul', v: 1.4 }] },

    { id: 'r_leadseal', name: 'Vergi Memurunun Kurşun Mührü', rarity: 'rare', tags: ['neutral', 'kaos'], desc: 'Her 3 turda bir rakibin STR’sinin %5’ini vergi olarak keser ve kendine yazar.', flavor: 'Ölümden kaçanı çok gördü, kendisinden kaçabileni hiç görmedi.', effects: [{ on: 'turn', every: 3, do: 'steal', stat: 'str', v: 0.05 }] },
    { id: 'r_spear', name: 'Eski Sahibini Arayan Mızrak', rarity: 'rare', tags: ['ruh', 'hiz'], desc: 'DEF’in %10’unu yok sayar. Vuruştan sonra %12 ihtimalle %50 güçte kendi kendine saplanır.', flavor: 'Her dövüşte titrer, çünkü her rakibi bir anlığına eski sahibi sanır.', mods: { pen: 0.1 }, effects: [{ on: 'hit', chance: 0.12, do: 'strike', v: 0.5 }] },
    { id: 'r_anchor', name: 'Batık Kalyonun Çapası', rarity: 'rare', tags: ['water', 'guc'], desc: 'Hasarı %14 artar ama savaşa SPD −%8 ile başlar.', flavor: 'Gemi battığında çapa yukarıdaydı, bunu kimse açıklayamadı.', effects: [{ on: 'attack', do: 'dmgMul', v: 1.14, quiet: true }, { on: 'start', do: 'buff', stat: 'spd', v: -0.08 }] },
    { id: 'r_net', name: 'Görünmez Balıkçının Ağı', rarity: 'rare', tags: ['water', 'hiz'], desc: 'Rakip savaşa %16 SPD kaybıyla başlar.', flavor: 'Ağ her sabah dolu çekilir, balıkçıyı ise gören olmadı.', effects: [{ on: 'start', do: 'debuff', stat: 'spd', v: 0.16 }] },
    { id: 'r_syringe', name: 'Veba Yılından Kalma Şırınga', rarity: 'rare', tags: ['zehir', 'kan'], desc: 'Rakip savaşa 2 birikim Zehir ile başlar. Vuruşlar %15 ihtimalle 1 birikim ekler.', flavor: 'Etiketinde “ilaç” yazıyor, altına kurşun kalemle bir soru işareti konmuş.', effects: [{ on: 'start', do: 'status', status: 'poison', v: 2 }, { on: 'hit', chance: 0.15, do: 'status', status: 'poison', v: 1 }] },
    { id: 'r_mirrorshield', name: 'Sırrı Dökülmüş Ayna Kalkan', rarity: 'rare', tags: ['light', 'savunma'], desc: 'Aldığı darbe hasarının %12’sini geri yansıtır.', flavor: 'Yansımanız içinde yarım saniye geç hareket ediyor.', effects: [{ on: 'damaged', do: 'reflect', v: 0.12 }] },
    { id: 'r_bonesaw', name: 'Cerrahın Kemik Testeresi', rarity: 'rare', tags: ['kan', 'tekno'], desc: 'Kritik hasarı +%15. Vuruşlar %20 ihtimalle Zırh Kırma uygular.', flavor: 'Cerrah diplomasını hiç göstermedi, testeresini herkese gösterdi.', mods: { critMul: 0.15 }, effects: [{ on: 'hit', chance: 0.2, do: 'status', status: 'armorBreak', v: 1 }] },
    { id: 'r_horn', name: 'Cevapsız Av Borusu', rarity: 'rare', tags: ['vahsi', 'guc'], desc: 'Savaşa STR +%7 ile başlar. HP %50’nin altına indiğinde bir kez daha öter: STR +%12.', flavor: 'Ormandan bir kez cevap geldi ve o günden beri köyde boru çalınmıyor.', effects: [{ on: 'start', do: 'buff', stat: 'str', v: 0.07 }, { on: 'turn', hpBelow: 0.5, once: true, do: 'buff', stat: 'str', v: 0.12 }] },
    { id: 'r_milktooth', name: 'Kurdun Süt Dişi', rarity: 'rare', tags: ['vahsi', 'kan'], desc: '%5 can çalma. HP’si %40’ın altındaki rakibe %12 fazla hasar.', flavor: 'Kurt büyüdü, dişini geri istemeye utanıyor.', mods: { lifesteal: 0.05 }, effects: [{ on: 'attack', foeHpBelow: 0.4, do: 'dmgMul', v: 1.12 }] },
    { id: 'r_ragdoll', name: 'İğneli Bez Bebek', rarity: 'rare', tags: ['dark', 'kaos'], desc: 'Darbe alınca %22 ihtimalle saldırgana STR’nin %35’i kadar gerçek hasar verir.', flavor: 'Kime benzediğini söylemek ayıp kaçar, ama düğme gözler aynı onun.', effects: [{ on: 'damaged', chance: 0.22, do: 'trueDmg', v: 0.35 }] },

    { id: 'r_clockhand', name: 'Kırık Saat Kulesi’nin Akrebi', rarity: 'epic', tags: ['zaman', 'tekno'], desc: 'Her 3. turda hasarı %30 artar ve rakibin SPD’si %6 düşer.', flavor: 'Kule yıkıldı ama akrep hâlâ üçü on yedi geçeyi gösteriyor.', effects: [{ on: 'turn', every: 3, do: 'debuff', stat: 'spd', v: 0.06 }, { on: 'attack', every: 3, do: 'dmgMul', v: 1.3 }] },
    { id: 'r_lantern', name: 'Güneşin Unuttuğu Fener', rarity: 'epic', tags: ['light', 'kutsal'], desc: 'Her 3 turda bir STR’nin %40’ı kadar gerçek hasar saçar. Karanlık rakiplere %12 fazla hasar.', flavor: 'Güneş onu bir akşam yanında getirmeyi unuttu, fener hâlâ alıngan.', effects: [{ on: 'turn', every: 3, do: 'trueDmg', v: 0.4 }, { on: 'attack', foeElement: 'dark', do: 'dmgMul', v: 1.12 }] },
    { id: 'r_meltingcrown', name: 'Eriyen Taç', rarity: 'epic', tags: ['fire', 'guc'], desc: 'Savaşa STR +%20 ile başlar, taç eridikçe her tur STR %1 düşer.', flavor: 'Her hükümdarın alnında aynı yanık izini bıraktı.', effects: [{ on: 'start', do: 'buff', stat: 'str', v: 0.2 }, { on: 'turn', do: 'buff', stat: 'str', v: -0.01, quiet: true }] },
    { id: 'r_diary', name: 'Kendini Yazan Defter', rarity: 'epic', tags: ['buyu', 'zaman'], desc: 'Her tur %40 ihtimalle galibiyeti bir satır daha yazar: STR %7 artar.', flavor: 'Son sayfası dolu ve herkes onu okumadan kapatıyor.', effects: [{ on: 'turn', chance: 0.4, do: 'buff', stat: 'str', v: 0.07 }] },
    { id: 'r_spareheart', name: 'Kavanozdaki Yedek Kalp', rarity: 'epic', tags: ['kan', 'ruh'], desc: 'HP %35’in altına indiğinde bir kez %18 HP iyileşir.', flavor: 'Kapağı her gece aynı saatte içeriden iki kez tıklatılıyor.', effects: [{ on: 'turn', hpBelow: 0.35, once: true, do: 'heal', v: 0.18 }] },
    { id: 'r_errorcube', name: 'Hesap Hatası Küpü', rarity: 'epic', tags: ['tekno', 'kaos'], desc: 'Her saldırının hasarı x0,75 ile x1,55 arasında yuvarlanır.', flavor: 'Yedi yüzü var, sayan herkes altı buluyor.', effects: [{ on: 'attack', do: 'dmgMul', v: 1, dice: [0.75, 1.55] }] },
    { id: 'r_batcloak', name: 'Yarasa Derisinden Pelerin', rarity: 'epic', tags: ['dark', 'hiz'], desc: 'Kaçınma +%7, kritik ihtimali +%5.', flavor: 'Baş aşağı asılmazsa kırışıyor ve küsüyor.', mods: { dodge: 0.07, crit: 0.05 } },
    { id: 'r_bell', name: 'Kimsenin Çalmadığı Çan', rarity: 'epic', tags: ['kutsal', 'savunma'], desc: 'Çan kendiliğinden çalar: rakip savaşa Sersemlemiş başlar, ilk hamlesini kaçırır.', flavor: 'Köyde ip yok, zangoç yok, ama her cenazeden bir gün önce ses var.', effects: [{ on: 'start', do: 'status', status: 'stun', v: 1 }] },

    { id: 'r_dragonscale', name: 'Ejderin Rehin Bıraktığı Pul', rarity: 'legendary', tags: ['fire', 'savunma', 'vahsi'], desc: 'Aldığı darbe hasarı %11 azalır. Darbe alınca %20 ihtimalle saldırgana Yanma uygular.', flavor: 'Ejder borcunu ödeyince geri alacağını söyledi, tefeci hâlâ bekliyor.', effects: [{ on: 'defend', do: 'dmgMul', v: 0.89, quiet: true }, { on: 'damaged', chance: 0.2, do: 'status', status: 'burn', v: 1 }] },
    { id: 'r_scythe', name: 'Emekli Ölümün Tırpanı', rarity: 'legendary', tags: ['ruh', 'dark', 'guc'], desc: 'HP’si %35’in altındaki rakibe %48 fazla hasar.', flavor: 'Eski sahibi artık bahçeyle uğraşıyor ve domatesleri hiç ölmüyor.', effects: [{ on: 'attack', foeHpBelow: 0.35, do: 'dmgMul', v: 1.48 }] },
    { id: 'r_pocketstar', name: 'Cepte Taşınan Yıldız', rarity: 'legendary', tags: ['kozmik', 'light'], desc: 'Hasarı %8 artar. Her tur rakibe STR’nin %8’i kadar gerçek hasar yayar.', flavor: 'Gökyüzünde bir boşluk var, astronomlar suçluyu cebinden tanıyor.', effects: [{ on: 'attack', do: 'dmgMul', v: 1.08, quiet: true }, { on: 'turn', do: 'trueDmg', v: 0.08 }] },
    { id: 'r_seed', name: 'Dünya Ağacının Son Tohumu', rarity: 'legendary', tags: ['nature', 'kutsal'], desc: 'Tüm iyileşme %15 artar. Her tur %2 HP iyileşir.', flavor: 'Dikilecek toprağı bin yıldır arıyor ve hepsini biraz tuzlu buluyor.', mods: { healMul: 0.15 }, effects: [{ on: 'turn', do: 'heal', v: 0.02 }] },
    { id: 'r_hourglass', name: 'Tersine Akan Kum Saati', rarity: 'legendary', tags: ['zaman', 'kozmik'], desc: 'Ölünce bir kez kum geri akar ve %25 HP ile döner.', flavor: 'İçinde tam olarak bir ömürlük kum var, kimin ömrü olduğu yazmıyor.', effects: [{ on: 'death', once: true, do: 'revive', v: 0.25 }] },

    { id: 'r_eraser', name: 'Kaderin Silgisi', rarity: 'mythic', tags: ['kaos', 'zaman', 'kozmik'], desc: 'Rakibin yeteneğini ilk 4 tur siler. %13 ihtimalle gelen darbe hiç yaşanmamış olur.', flavor: 'Kullanıldığı günlerden geriye takvimde küçük, pembe kırıntılar kalıyor.', effects: [{ on: 'start', do: 'seal', v: 4 }, { on: 'defend', chance: 0.13, do: 'dmgMul', v: 0 }] },
    { id: 'r_namelesssword', name: 'Adı Söylenmeyen Kılıç', rarity: 'mythic', tags: ['guc', 'kritik', 'dark'], desc: 'DEF’in %20’sini yok sayar. Kritik ihtimali +%10, kritik hasarı +%30.', flavor: 'Adını öğrenen son demirci, cümlesini bitiremeden sustu.', mods: { pen: 0.2, crit: 0.1, critMul: 0.3 } },
    { id: 'r_offbutton', name: 'Evrenin Kapatma Düğmesi', rarity: 'mythic', tags: ['tekno', 'kozmik'], desc: '5. turda bir kez hedefin maksimum HP’sinin %18’i kadar gerçek hasar verir. Hasarı %6 artar.', flavor: 'Altında küçük harflerle “lütfen basmayınız, denendi” yazıyor.', effects: [{ on: 'turn', fromRound: 5, once: true, do: 'percentDmg', v: 0.18 }, { on: 'attack', do: 'dmgMul', v: 1.06, quiet: true }] },

    { id: 'r_inkwell', name: 'Kâtibin Kuruyan Hokkası', rarity: 'epic', exclusive: true, tags: ['buyu', 'neutral'], desc: 'Her 2 turda bir rakibin rastgele bir statının %5’ini tutanaktan siler ve sahibine yazar.', flavor: 'Mürekkebi yüz yıldır kuru, yine de her ölümden sonra kapağı ıslak bulunuyor.', effects: [{ on: 'turn', every: 2, do: 'steal', stat: 'random', v: 0.05 }] },
    { id: 'r_toetag', name: 'Adı Boş Bırakılmış Morg Künyesi', rarity: 'epic', exclusive: true, tags: ['ruh', 'dark'], desc: 'Ölümcül darbede bir kez 1 HP ile ayakta kalır ve rakibe STR’nin %70’i kadar gerçek hasar verir.', flavor: 'Görevli ismi sormuş, cevabı duyunca kalemi bırakıp istifa etmiş.', effects: [{ on: 'death', once: true, do: 'survive' }, { on: 'death', once: true, do: 'trueDmg', v: 0.7 }] },
    { id: 'r_doorlesskey', name: 'Kapısı Yakılmış Anahtar', rarity: 'legendary', exclusive: true, tags: ['tekno', 'zaman'], desc: 'Savaşa %12 Kalkan ile başlar. Her 4 turda bir olumsuz durumları temizler ve %9 Kalkan daha açar.', flavor: 'Kapı yandı, duvar yıkıldı, anahtar hâlâ her gece bir kez dönüyor.', effects: [{ on: 'start', do: 'shield', v: 0.12 }, { on: 'turn', every: 4, do: 'cleanse' }, { on: 'turn', every: 4, do: 'shield', v: 0.09 }] },
    { id: 'r_starash', name: 'Sönmüş Yıldızın Külü', rarity: 'legendary', exclusive: true, tags: ['kozmik', 'fire'], desc: 'Rakip savaşa Yanma ile başlar. 4. turdan sonra küller yeniden kızarır: hasarı %26 artar.', flavor: 'Avuçta soğuk duruyor, ama gölgeniz hep onun ters tarafına düşüyor.', effects: [{ on: 'start', do: 'status', status: 'burn', v: 1 }, { on: 'attack', fromRound: 4, do: 'dmgMul', v: 1.26 }] },
    { id: 'r_wheelspoke', name: 'Kader Çarkının Kırık Teli', rarity: 'mythic', exclusive: true, tags: ['kaos', 'kozmik', 'guc'], desc: 'Her saldırıda %20 ihtimalle x2,1 hasar. Gelen darbeyi %8 ihtimalle bir sonraki dilime atlatır.', flavor: 'Lonca çarkın eksiksiz olduğunu söylüyor, dilimleri sayan kâtip bulunamıyor.', effects: [{ on: 'attack', chance: 0.2, do: 'dmgMul', v: 2.1 }, { on: 'defend', chance: 0.08, do: 'dmgMul', v: 0 }] },
    { id: 'r_emptyglove', name: 'Lonca Ustasının Boş Eldiveni', rarity: 'mythic', exclusive: true, tags: ['kutsal', 'savunma', 'guc'], desc: 'Aldığı darbe hasarı %10 azalır. Her 3 turda bir eldiven kendi kendine sıkılır: STR %14 artar.', flavor: 'İçinde el yok, ama tokalaşan herkes nabız saydığını yemin ederek anlatıyor.', effects: [{ on: 'defend', do: 'dmgMul', v: 0.9, quiet: true }, { on: 'turn', every: 3, do: 'buff', stat: 'str', v: 0.14 }] }
  ],

  /* Etiketlerin ekranda görünen adları (elementler kendi adını kullanır). */
  tagNames: {
    kan: 'Kan', zehir: 'Zehir', hiz: 'Hız', kritik: 'Kritik', savunma: 'Savunma', ruh: 'Ruh', tekno: 'Tekno',
    kozmik: 'Kozmik', kaos: 'Kaos', zaman: 'Zaman', buyu: 'Büyü', vahsi: 'Vahşi', kutsal: 'Kutsal', guc: 'Güç'
  },

  /* ------------------------------------------------------------------ GİZLİ SİNERJİLER (24)
   * requires: karakterde baskın olması gereken 2-3 etiket. Etiketler ırk, arketip, element, yetenekler,
   * soy gücü, yadigâr ve kaostan toplanır; en az minSources ayrı kaynakta geçen etiket baskındır.
   * Irkın etiketi yoktur, güçlü eğilimleri (likes >= strongLike) onun yerine sayılır.
   * minSources 1 olsaydı karakterlerin %94'ünde sinerji uyanırdı; 2 ile bu oran yaklaşık %30. */
  synergyRules: { strongLike: 2, minSources: 2, max: 2 },
  synergies: [
    { id: 's_frozenvein', name: 'Damarda Duran An', requires: ['zaman', 'kan'], desc: 'HP %40’ın altına indiğinde bir kez kan geriye akar: %14 HP iyileşir, SPD %20 artar.', effects: [{ on: 'turn', hpBelow: 0.4, once: true, do: 'heal', v: 0.14 }, { on: 'turn', hpBelow: 0.4, once: true, do: 'buff', stat: 'spd', v: 0.2 }] },
    { id: 's_machineprayer', name: 'Makinedeki Dua', requires: ['tekno', 'kutsal'], desc: 'Her 4 turda bir olumsuz durumları siler ve %8 Kalkan kazanır.', effects: [{ on: 'turn', every: 4, do: 'cleanse' }, { on: 'turn', every: 4, do: 'shield', v: 0.08 }] },
    { id: 's_madfortress', name: 'Çıldıran Kale', requires: ['kaos', 'savunma'], desc: 'Darbe alınca %22 ihtimalle hasarın %60’ını geri yansıtır.', effects: [{ on: 'damaged', chance: 0.22, do: 'reflect', v: 0.6 }] },
    { id: 's_emberghost', name: 'Köz Hayaleti', requires: ['fire', 'ruh'], desc: 'Vuruşlar %28 ihtimalle güçlü Yanma (x1,5) uygular.', effects: [{ on: 'hit', chance: 0.28, do: 'status', status: 'burn', v: 1.5 }] },
    { id: 's_viper', name: 'Engerek Refleksi', requires: ['zehir', 'hiz'], desc: 'Kaçınma +%3. Vuruşlar %35 ihtimalle 1 birikim Zehir bulaştırır.', mods: { dodge: 0.03 }, effects: [{ on: 'hit', chance: 0.35, do: 'status', status: 'poison', v: 1 }] },
    { id: 's_steam', name: 'Buhar Patlaması', requires: ['water', 'fire'], desc: 'Her 4 turda bir STR’nin %70’i kadar gerçek hasar patlatır.', effects: [{ on: 'turn', every: 4, do: 'trueDmg', v: 0.7 }] },
    { id: 's_twilight', name: 'Alacakaranlık Dengesi', requires: ['light', 'dark'], desc: 'Her 2. turda hasarı %22 artar.', effects: [{ on: 'attack', every: 2, do: 'dmgMul', v: 1.22 }] },
    { id: 's_gearbeast', name: 'Dişli Canavar', requires: ['tekno', 'vahsi'], desc: 'DEF’in %10’unu yok sayar. Vuruşlar %22 ihtimalle Kanama açar.', mods: { pen: 0.1 }, effects: [{ on: 'hit', chance: 0.22, do: 'status', status: 'bleed', v: 1 }] },
    { id: 's_foreseen', name: 'Önceden Görülmüş Darbe', requires: ['zaman', 'kritik'], desc: 'Kritik ihtimali +%9, kritik hasarı +%20.', mods: { crit: 0.09, critMul: 0.2 } },
    { id: 's_votive', name: 'Adak Kanı', requires: ['kutsal', 'kan'], desc: '%8 can çalma, tüm iyileşme %20 artar.', mods: { lifesteal: 0.08, healMul: 0.2 } },
    { id: 's_starplague', name: 'Yıldız Vebası', requires: ['kozmik', 'zehir'], desc: 'Her 2 turda bir hedefin maksimum HP’sinin %2’si kadar gerçek hasar verir.', effects: [{ on: 'turn', every: 2, do: 'percentDmg', v: 0.02 }] },
    { id: 's_runecircuit', name: 'Rün Devresi', requires: ['tekno', 'buyu'], desc: 'Savaşa %8 Kalkan ile başlar. İlk 4 tur hasarı %12 artar.', effects: [{ on: 'start', do: 'shield', v: 0.08 }, { on: 'attack', untilRound: 4, do: 'dmgMul', v: 1.12 }] },
    { id: 's_rustgarden', name: 'Paslı Bahçe', requires: ['nature', 'tekno'], desc: 'Her tur %1 HP iyileşir. Aldığı her darbe DEF’i %3 artırır.', effects: [{ on: 'turn', do: 'heal', v: 0.01 }, { on: 'damaged', do: 'buff', stat: 'def', v: 0.03 }] },
    { id: 's_ghostgiant', name: 'Devin Hayaleti', requires: ['ruh', 'guc'], desc: 'Ölümcül darbede bir kez 1 HP ile ayakta kalır ve STR %25 artar.', effects: [{ on: 'death', once: true, do: 'survive' }, { on: 'death', once: true, do: 'buff', stat: 'str', v: 0.25 }] },
    { id: 's_cauldron', name: 'Cadı Kazanı', requires: ['zehir', 'buyu'], desc: 'Rakip savaşa 1 birikim Zehir ile başlar. Her 3 turda bir 2 birikim daha eklenir.', effects: [{ on: 'start', do: 'status', status: 'poison', v: 1 }, { on: 'turn', every: 3, do: 'status', status: 'poison', v: 2 }] },
    { id: 's_stainedhalo', name: 'Lekeli Hale', requires: ['dark', 'kutsal'], desc: 'Rakip savaşa %8 STR ve %8 DEF kaybıyla başlar.', effects: [{ on: 'start', do: 'debuff', stat: 'str', v: 0.08 }, { on: 'start', do: 'debuff', stat: 'def', v: 0.08 }] },
    { id: 's_butterfly', name: 'Kelebek Etkisi', requires: ['kaos', 'zaman'], desc: 'Her saldırıda %18 ihtimalle %60 fazla hasar.', effects: [{ on: 'attack', chance: 0.18, do: 'dmgMul', v: 1.6 }] },
    { id: 's_deeppressure', name: 'Derin Basınç', requires: ['water', 'guc'], desc: 'Vuruşlar %20 ihtimalle Ayaz, %15 ihtimalle Zırh Kırma uygular.', effects: [{ on: 'hit', chance: 0.2, do: 'status', status: 'chill', v: 1 }, { on: 'hit', chance: 0.15, do: 'status', status: 'armorBreak', v: 1 }] },
    { id: 's_nightrite', name: 'Gece Ayini', requires: ['kan', 'ruh', 'dark'], desc: 'Her tur rakipten %3 STR çalar. %4 can çalma.', mods: { lifesteal: 0.04 }, effects: [{ on: 'turn', do: 'steal', stat: 'str', v: 0.03 }] },
    { id: 's_walkingwall', name: 'Yürüyen Sur', requires: ['guc', 'savunma', 'kutsal'], desc: 'Savaşa DEF +%10 ile başlar. Aldığı darbe hasarı %8 azalır.', effects: [{ on: 'start', do: 'buff', stat: 'def', v: 0.1 }, { on: 'defend', do: 'dmgMul', v: 0.92, quiet: true }] },
    { id: 's_accident', name: 'Kaza Süsü', requires: ['hiz', 'kritik', 'kaos'], desc: 'Kaçınma +%3. Her saldırıda %10 ihtimalle iki kat hasar.', mods: { dodge: 0.03 }, effects: [{ on: 'attack', chance: 0.1, do: 'dmgMul', v: 2 }] },
    { id: 's_fourthwall', name: 'Dördüncü Duvar', requires: ['kozmik', 'zaman', 'buyu'], desc: '%8 ihtimalle gelen darbe senaryodan çıkarılır. Her 5 turda bir %80 güçte fazladan saldırır.', effects: [{ on: 'defend', chance: 0.08, do: 'dmgMul', v: 0 }, { on: 'turn', every: 5, do: 'strike', v: 0.8 }] },
    { id: 's_threeseasons', name: 'Aynı Günde Üç Mevsim', requires: ['fire', 'nature', 'water'], desc: 'Her 2 turda bir rakibe üstün gelen elemente dönüşür. Hasarı %4 artar.', effects: [{ on: 'turn', every: 2, do: 'shiftElement' }, { on: 'attack', do: 'dmgMul', v: 1.04, quiet: true }] },
    { id: 's_redpack', name: 'Kızıl Sürü', requires: ['vahsi', 'kan', 'guc'], desc: 'Her vuruş STR’yi %2 artırır. HP’si %50’nin altındaki rakibe %12 fazla hasar.', effects: [{ on: 'hit', do: 'buff', stat: 'str', v: 0.02 }, { on: 'attack', foeHpBelow: 0.5, do: 'dmgMul', v: 1.12 }] }
  ],

  /* ------------------------------------------------------------------ MOD DENGESİ */
  balance: {
    /* Çarpan = base * e^(rate*stage + accel*stage²). maxExp sayıların taşmasını önler. */
    endless: { base: 0.5, rate: 0.05, accel: 0.0005, maxExp: 600, heal: 0.4 },
    /* Çarpan = base * growth^(stage-1). maxStage'ten sonra düşman artık güçlenmez (sayı taşması koruması). */
    adventure: {
      base: 0.28, growth: 1.075, maxStage: 8000,
      start: { hp: 200, str: 22, def: 15, spd: 20 },
      gain: 0.22,
      /* Azalan verim: emilen stat / düşmanın ortalama statı "at" oranını aşınca kazanç hızla düşer.
       * Bu olmadan sabit üstel eğride birkaç rebirth sonra oyuncu ölümsüzleşir. */
      saturation: { at: 0.6, power: 2.5 },
      multPerPoint: 0.06, multPower: 0.62,
      boss: { every: 10, power: 1.25, wanderChance: 0.25 },
      essence: { perStage: 0.5, power: 1.25 },
      secondShare: 0.5,
      offline: { minMs: 60 * 1000, maxMs: 12 * 60 * 60 * 1000, msPerFight: 5000, maxFights: 400 },
      /* v1.0 eğrisi; yalnızca eski kayıtların süren turunu yeni eğriye taşımak için. */
      legacy: { base: 0.32, rate: 0.03, accel: 0.0004, maxExp: 600 }
    }
  },

  /* ------------------------------------------------------------------ EVRİM AĞACI
   * Seviye bedeli = cost * costGrowth^mevcutSeviye (Evrim Özü). value: seviye başına etki. max: Infinity = sınırsız. */
  evolution: [
    { id: 'adaptation', name: 'Hızlı Adaptasyon', max: 10, value: 0.2, cost: 12, costGrowth: 1.6, desc: 'Düşmanlardan emilen stat miktarı seviye başına +%20.' },
    { id: 'foundation', name: 'Kadim Temel', max: 10, value: 0.15, cost: 10, costGrowth: 1.55, desc: 'Her yeni tura seviye başına +%15 başlangıç statı ile girersin.' },
    { id: 'slot', name: 'Yetenek Yuvası', max: 2, value: 1, cost: 80, costGrowth: 5, desc: 'Boss’lardan aynı anda emilebilecek yetenek sayısı +1.' },
    { id: 'dual', name: 'Çifte Uyum', max: 5, value: 0.15, cost: 30, costGrowth: 1.9, desc: 'Seviye başına +%15 ihtimalle düşmanın ikinci baskın statından da yarım güçte büyürsün.' },
    { id: 'element', name: 'Element Ustalığı', max: 1, value: 1, cost: 60, costGrowth: 1, desc: 'Kendi elementini istediğin an değiştirebilirsin.' },
    { id: 'haste', name: 'Zaman İvmesi', max: 5, value: 0.15, cost: 15, costGrowth: 1.7, desc: 'Otomatik savaşlar arasındaki bekleme seviye başına %15 kısalır. Çevrimdışıyken de aynı oranda daha sık savaşılır.' },
    { id: 'echo', name: 'Sonsuz Yankı', max: Infinity, value: 0.06, cost: 100, costGrowth: 1.35, desc: 'Üst sınırı yoktur. Seviye başına tüm başlangıç statları +%6, düşmandan emilen stat +%6.' }
  ],

  /* ------------------------------------------------------------------ İSİM HECELERİ */
  names: {
    start: ['Ka', 'Vor', 'Zey', 'Mor', 'Al', 'Tar', 'Ny', 'Xar', 'Er', 'Bal', 'Se', 'Dra', 'Ul', 'Kha', 'Rha', 'Ti', 'Gor', 'Ae', 'Fen', 'Kor', 'Li', 'Sa', 'Oz', 'Ira', 'Vel', 'Bö', 'Yıl', 'Cem', 'Ash', 'Qu', 'Hel', 'Tun', 'Ne', 'Zu'],
    mid: ['', '', '', 'ra', 'li', 'zo', 'the', 'va', 'mi', 'ga', 'ru', 'sa', 'ki', 'no', 'da', 'ze'],
    end: ['ros', 'thar', 'nur', 'dor', 'mir', 'lia', 'gan', 'rak', 'vyn', 'sel', 'kan', 'tul', 'ion', 'zar', 'beth', 'mus', 'han', 'riel', 'goth', 'dil', 'nex', 'ya', 'kut', 'var', 'lun', 'tay', 'bora', 'shi', 'dun', 'ra']
  }
};
