window.SU_DATA = (() => {
  const ASSET_BASE = (() => {
    try {
      if (typeof location !== 'undefined' && (location.protocol === 'http:' || location.protocol === 'https:')) {
        const u = new URL(window.SU_BASE || './', location.href);
        return u.pathname.endsWith('/') ? u.pathname : (u.pathname + '/');
      }
    } catch (e) {}
    return window.SU_BASE || '';
  })();
  const IMG = p => ASSET_BASE + p;
  // Строгие, честные шансы (как в v3 и даже чуть строже для настоящего азарта!)
  const RARITIES = {
    COMMON:    { id: 'COMMON',    color: '#64748B', ru: 'Базовый',     en: 'Common',    weight: 620 },
    RARE:      { id: 'RARE',      color: '#2563EB', ru: 'Редкий',      en: 'Rare',      weight: 255 },
    EPIC:      { id: 'EPIC',      color: '#8B5CF6', ru: 'Эпический',   en: 'Epic',      weight: 94 },
    LEGENDARY: { id: 'LEGENDARY', color: '#EC4899', ru: 'Легендарный', en: 'Legendary', weight: 26 },
    MYTHIC:    { id: 'MYTHIC',    color: '#F59E0B', ru: 'Мифический',  en: 'Mythic',    weight: 5 }
  };

  const GAMES = [
    { id: 'UPGRADE', slug: 'upgrade',    ru: 'Апгрейд',    en: 'Upgrade',    img: IMG('img/banner_upgrade.webp'),   online: 1054, badge: null },
    { id: 'STORM', slug: 'storm',      ru: 'Шторм',      en: 'Storm',      img: IMG('img/banner_storm.webp'),     online: 418,  badge: null },
    { id: 'ROCKET', slug: 'rocket',     ru: 'Ракетка',    en: 'Rocket',     img: IMG('img/banner_rocket.webp'),    online: 692,  badge: null },
    { id: 'CASES', slug: 'cases',      ru: 'Кейсы',      en: 'Cases',      img: IMG('img/banner_cases.webp'),     online: 3412, badge: null },
    { id: 'CAT_ROAD', slug: 'cat_road',   ru: 'Котик',      en: 'Cat Road',   img: IMG('img/banner_catroad.webp'),   online: 546,  badge: null },
    { id: 'FLIGHT', slug: 'flight',     ru: 'Рейс',       en: 'Flight',     img: IMG('img/banner_flight.webp'),    online: 294,  badge: null },
    { id: 'MANSION', slug: 'mansion',    ru: 'Особняк',    en: 'Mansion',    img: IMG('img/banner_mansion.webp'),   online: 185,  badge: null },
    { id: 'MINES', slug: 'mines',      ru: 'Мины',       en: 'Mines',      img: IMG('img/banner_mines.webp'),     online: 342,  badge: null },
    { id: 'BLACKJACK', slug: 'blackjack',  ru: 'Блэкджек',   en: 'Blackjack',  img: IMG('img/banner_blackjack.webp'), online: 128,  badge: null },
    { id: 'PLINKO', slug: 'plinko',     ru: 'Plinko',     en: 'Plinko',     img: IMG('img/banner_plinko.webp'),    online: 279,  badge: null },
    { id: 'GIFT_MERGE', slug: 'gift_merge', ru: 'Gift Merge', en: 'Gift Merge', img: IMG('img/banner_merge.webp'),     online: 196,  badge: null },
    { id: 'ARENA', slug: 'arena',      ru: 'Арена',      en: 'Arena',      img: IMG('img/banner_arena.webp'),     online: 234,  badge: 'PvP' }
  ];

  // Все 24 оригинальных скина v3 (клинки, ядра, визоры, модули, перчатки)
  const SKINS = [
    { id: 'su_c1', ru: 'Графитовый Сплиттер',  en: 'Graphite Splitter',   catRu: 'Клинок',   catEn: 'Blade',  rar: 'COMMON',    price: 180,    img: IMG('img/skin_su_c1.webp') },
    { id: 'su_c2', ru: 'Стартовое Ядро',       en: 'Starter Core',        catRu: 'Ядро',     catEn: 'Core',   rar: 'COMMON',    price: 240,    img: IMG('img/skin_su_c2.webp') },
    { id: 'su_c3', ru: 'Серый Визор',          en: 'Slate Visor',         catRu: 'Визор',    catEn: 'Visor',  rar: 'COMMON',    price: 320,    img: IMG('img/skin_su_c3.webp') },
    { id: 'su_c4', ru: 'Базовый Чип',          en: 'Base Chip',           catRu: 'Модуль',   catEn: 'Drive',  rar: 'COMMON',    price: 410,    img: IMG('img/skin_su_c4.webp') },
    { id: 'su_c5', ru: 'Тактик Грип',          en: 'Tactic Grip',         catRu: 'Перчатки', catEn: 'Gloves', rar: 'COMMON',    price: 490,    img: IMG('img/skin_su_c5.webp') },
    { id: 'su_r1', ru: 'Кобальтовый Импульс',  en: 'Cobalt Pulse',        catRu: 'Клинок',   catEn: 'Blade',  rar: 'RARE',      price: 750,    img: IMG('img/skin_su_r1.webp') },
    { id: 'su_r2', ru: 'Аква-Реактор',         en: 'Aqua Reactor',        catRu: 'Ядро',     catEn: 'Core',   rar: 'RARE',      price: 980,    img: IMG('img/skin_su_r2.webp') },
    { id: 'su_r3', ru: 'Оптик-Сканер',         en: 'Optic Scanner',       catRu: 'Визор',    catEn: 'Visor',  rar: 'RARE',      price: 1250,   img: IMG('img/skin_su_r3.webp') },
    { id: 'su_r4', ru: 'Вольт-Драйв',          en: 'Volt Drive',          catRu: 'Модуль',   catEn: 'Drive',  rar: 'RARE',      price: 1600,   img: IMG('img/skin_su_r4.webp') },
    { id: 'su_r5', ru: 'Кибер-Хват Синий',     en: 'Cyber Grip Blue',     catRu: 'Перчатки', catEn: 'Gloves', rar: 'RARE',      price: 2100,   img: IMG('img/skin_su_r5.webp') },
    { id: 'su_e1', ru: 'Ультрафиолет Катана',  en: 'Ultraviolet Edge',    catRu: 'Клинок',   catEn: 'Blade',  rar: 'EPIC',      price: 2900,   img: IMG('img/skin_su_e1.webp') },
    { id: 'su_e2', ru: 'Плазма-Сфера',         en: 'Plasma Sphere',       catRu: 'Ядро',     catEn: 'Core',   rar: 'EPIC',      price: 3800,   img: IMG('img/skin_su_e2.webp') },
    { id: 'su_e3', ru: 'Неон-Призма',          en: 'Neon Prism',          catRu: 'Визор',    catEn: 'Visor',  rar: 'EPIC',      price: 4700,   img: IMG('img/skin_su_e3.webp') },
    { id: 'su_e4', ru: 'Турбо-Синтез',         en: 'Turbo Synth',         catRu: 'Модуль',   catEn: 'Drive',  rar: 'EPIC',      price: 5900,   img: IMG('img/skin_su_e4.webp') },
    { id: 'su_e5', ru: 'Призрачные Перчатки',  en: 'Phantom Gloves',      catRu: 'Перчатки', catEn: 'Gloves', rar: 'EPIC',      price: 7200,   img: IMG('img/skin_su_e5.webp') },
    { id: 'su_l1', ru: 'Кримзон Шифт',         en: 'Crimson Shift',       catRu: 'Клинок',   catEn: 'Blade',  rar: 'LEGENDARY', price: 9500,   img: IMG('img/skin_su_l1.webp') },
    { id: 'su_l2', ru: 'Ядро Сверхновой',      en: 'Supernova Core',      catRu: 'Ядро',     catEn: 'Core',   rar: 'LEGENDARY', price: 12800,  img: IMG('img/skin_su_l2.webp') },
    { id: 'su_l3', ru: 'Холо-Оракул',          en: 'Holo Oracle',         catRu: 'Визор',    catEn: 'Visor',  rar: 'LEGENDARY', price: 16500,  img: IMG('img/skin_su_l3.webp') },
    { id: 'su_l4', ru: 'Гипер-Ключ SU',        en: 'Hyper Key SU',        catRu: 'Модуль',   catEn: 'Drive',  rar: 'LEGENDARY', price: 22000,  img: IMG('img/skin_su_l4.webp') },
    { id: 'su_l5', ru: 'Алый Овердрайв',       en: 'Scarlet Overdrive',   catRu: 'Перчатки', catEn: 'Gloves', rar: 'LEGENDARY', price: 28000,  img: IMG('img/skin_su_l5.webp') },
    { id: 'su_m1', ru: 'Солар Апекс Клинок',   en: 'Solar Apex Blade',    catRu: 'Клинок',   catEn: 'Blade',  rar: 'MYTHIC',    price: 42000,  img: IMG('img/skin_su_m1.webp') },
    { id: 'su_m2', ru: 'Квантум Сингулярность',en: 'Quantum Singularity', catRu: 'Ядро',     catEn: 'Core',   rar: 'MYTHIC',    price: 65000,  img: IMG('img/skin_su_m2.webp') },
    { id: 'su_m3', ru: 'Корона ShiftUp',       en: 'ShiftUp Crown Visor', catRu: 'Визор',    catEn: 'Visor',  rar: 'MYTHIC',    price: 95000,  img: IMG('img/skin_su_m3.webp') },
    { id: 'su_m4', ru: 'Абсолют SU-00',        en: 'Absolute SU-00',      catRu: 'Модуль',   catEn: 'Drive',  rar: 'MYTHIC',    price: 150000, img: IMG('img/skin_su_m4.webp') },
    { id: 'su_c6', ru: 'Титан-Клинок',         en: 'Titan Edge',          catRu: 'Клинок',   catEn: 'Blade',  rar: 'COMMON',    price: 210,    img: IMG('img/skin_su_c6.webp') },
    { id: 'su_c7', ru: 'Магнит-Ядро',          en: 'Magnet Core',         catRu: 'Ядро',     catEn: 'Core',   rar: 'COMMON',    price: 290,    img: IMG('img/skin_su_c7.webp') },
    { id: 'su_c8', ru: 'Кварц-Чип',            en: 'Quartz Chip',         catRu: 'Модуль',   catEn: 'Drive',  rar: 'COMMON',    price: 370,    img: IMG('img/skin_su_c8.webp') },
    { id: 'su_r6', ru: 'Сапфир-Визор',         en: 'Sapphire Visor',      catRu: 'Визор',    catEn: 'Visor',  rar: 'RARE',      price: 890,    img: IMG('img/skin_su_r6.webp') },
    { id: 'su_r7', ru: 'Импульс-Перчатки',     en: 'Pulse Gloves',        catRu: 'Перчатки', catEn: 'Gloves', rar: 'RARE',      price: 1450,   img: IMG('img/skin_su_r7.webp') },
    { id: 'su_r8', ru: 'Крио-Сплиттер',        en: 'Cryo Splitter',       catRu: 'Клинок',   catEn: 'Blade',  rar: 'RARE',      price: 1880,   img: IMG('img/skin_su_r8.webp') },
    { id: 'su_e6', ru: 'Аметист-Реактор',      en: 'Amethyst Reactor',    catRu: 'Ядро',     catEn: 'Core',   rar: 'EPIC',      price: 3350,   img: IMG('img/skin_su_e6.webp') },
    { id: 'su_e7', ru: 'Кибер-Коготь',         en: 'Cyber Claw',          catRu: 'Клинок',   catEn: 'Blade',  rar: 'EPIC',      price: 4250,   img: IMG('img/skin_su_e7.webp') },
    { id: 'su_e8', ru: 'Спектр-Визор',         en: 'Spectrum Visor',      catRu: 'Визор',    catEn: 'Visor',  rar: 'EPIC',      price: 5300,   img: IMG('img/skin_su_e8.webp') },
    { id: 'su_e9', ru: 'Нейро-Модуль',         en: 'Neuro Drive',         catRu: 'Модуль',   catEn: 'Drive',  rar: 'EPIC',      price: 6600,   img: IMG('img/skin_su_e9.webp') },
    { id: 'su_l6', ru: 'Инферно-Катана',       en: 'Inferno Katana',      catRu: 'Клинок',   catEn: 'Blade',  rar: 'LEGENDARY', price: 11200,  img: IMG('img/skin_su_l6.webp') },
    { id: 'su_l7', ru: 'Сингуляр-Перчатки',    en: 'Singular Gloves',     catRu: 'Перчатки', catEn: 'Gloves', rar: 'LEGENDARY', price: 19200,  img: IMG('img/skin_su_l7.webp') },
    { id: 'su_l8', ru: 'Рубин-Оракул',         en: 'Ruby Oracle',         catRu: 'Визор',    catEn: 'Visor',  rar: 'LEGENDARY', price: 25500,  img: IMG('img/skin_su_l8.webp') },
    { id: 'su_m5', ru: 'Эклипс-Клинок',        en: 'Eclipse Blade',       catRu: 'Клинок',   catEn: 'Blade',  rar: 'MYTHIC',    price: 52000,  img: IMG('img/skin_su_m5.webp') },
    { id: 'su_m6', ru: 'Галактик-Ядро',        en: 'Galactic Core',       catRu: 'Ядро',     catEn: 'Core',   rar: 'MYTHIC',    price: 82000,  img: IMG('img/skin_su_m6.webp') },
    { id: 'su_m7', ru: 'Император SU-99',      en: 'Emperor SU-99',       catRu: 'Модуль',   catEn: 'Drive',  rar: 'MYTHIC',    price: 220000, img: IMG('img/skin_su_m7.webp') },
    { id: 'su_c9',  ru: 'Эгида Старт',         en: 'Starter Aegis',       catRu: 'Щит',      catEn: 'Shield', rar: 'COMMON',    price: 150,    img: IMG('img/skin_su_c9.webp') },
    { id: 'su_c11', ru: 'Шторм-Визор',         en: 'Storm Visor',         catRu: 'Визор',    catEn: 'Visor',  rar: 'COMMON',    price: 345,    img: IMG('img/skin_su_c11.webp') },
    { id: 'su_c12', ru: 'Кибер-Хват База',     en: 'Base Cyber Grip',     catRu: 'Перчатки', catEn: 'Gloves', rar: 'COMMON',    price: 455,    img: IMG('img/skin_su_c12.webp') },
    { id: 'su_r9',  ru: 'Кобальт-Эгида',       en: 'Cobalt Aegis',        catRu: 'Щит',      catEn: 'Shield', rar: 'RARE',      price: 820,    img: IMG('img/skin_su_r9.webp') },
    { id: 'su_r11', ru: 'Лазурный Реактор',    en: 'Azure Reactor',       catRu: 'Ядро',     catEn: 'Core',   rar: 'RARE',      price: 1520,   img: IMG('img/skin_su_r11.webp') },
    { id: 'su_r12', ru: 'Гидро-Модуль',        en: 'Hydro Drive',         catRu: 'Модуль',   catEn: 'Drive',  rar: 'RARE',      price: 1980,   img: IMG('img/skin_su_r12.webp') },
    { id: 'su_e10', ru: 'Призма-Эгида',        en: 'Prism Aegis',         catRu: 'Щит',      catEn: 'Shield', rar: 'EPIC',      price: 3150,   img: IMG('img/skin_su_e10.webp') },
    { id: 'su_e12', ru: 'Неон-Перчатки',       en: 'Neon Gloves',         catRu: 'Перчатки', catEn: 'Gloves', rar: 'EPIC',      price: 5550,   img: IMG('img/skin_su_e12.webp') },
    { id: 'su_e13', ru: 'Валькирия-Клинок',    en: 'Valkyrie Blade',      catRu: 'Клинок',   catEn: 'Blade',  rar: 'EPIC',      price: 6900,   img: IMG('img/skin_su_e13.webp') },
    { id: 'su_l9',  ru: 'Кримзон-Эгида',       en: 'Crimson Aegis',       catRu: 'Щит',      catEn: 'Shield', rar: 'LEGENDARY', price: 10400,  img: IMG('img/skin_su_l9.webp') },
    { id: 'su_l11', ru: 'Пульсар-Ядро',        en: 'Pulsar Core',         catRu: 'Ядро',     catEn: 'Core',   rar: 'LEGENDARY', price: 20500,  img: IMG('img/skin_su_l11.webp') },
    { id: 'su_l12', ru: 'Зенит-Ключ',          en: 'Zenith Key',          catRu: 'Модуль',   catEn: 'Drive',  rar: 'LEGENDARY', price: 31500,  img: IMG('img/skin_su_l12.webp') },
    { id: 'su_m8',  ru: 'Апекс-Эгида',         en: 'Apex Aegis',          catRu: 'Щит',      catEn: 'Shield', rar: 'MYTHIC',    price: 58000,  img: IMG('img/skin_su_m8.webp') },
    { id: 'su_m10', ru: 'Солар Катана X',      en: 'Solar Katana X',      catRu: 'Клинок',   catEn: 'Blade',  rar: 'MYTHIC',    price: 185000, img: IMG('img/skin_su_m10.webp') },
    { id: 'su_m11', ru: 'Сингулярность SU-∞',  en: 'Singularity SU-∞',    catRu: 'Ядро',     catEn: 'Core',   rar: 'MYTHIC',    price: 350000, img: IMG('img/skin_su_m11.webp') }
  ];

  // 16 v3-кейсов со строгими шансами (12 из v3 + 4 новых в том же стиле)
  const CASES = [
    { id: 'case_daily', slug: 'daily_crate',   ru: 'Кейс Дня',         en: 'Daily Crate',     subRu: 'Бесплатно раз в 24ч',       subEn: 'Free every 24h',         price: 0,     cat: 'FREE',    free: true,  accent: '#10E5A8', img: IMG('img/case_daily.webp'),   skins: ['su_c1','su_c2','su_c3','su_c4','su_c5','su_r1','su_r2','su_e1'] },
    { id: 'case_pulse', slug: 'pulse_starter',   ru: 'Импульс Старт',    en: 'Pulse Starter',   subRu: 'Доступный старт',           subEn: 'Affordable starter',     price: 350,   cat: 'CLASSIC', free: false, accent: '#00C48C', img: IMG('img/case_pulse.webp'),   skins: ['su_c1','su_c2','su_c3','su_c4','su_c5','su_r1','su_r2'] },
    { id: 'case_frost', slug: 'frost_crystal',   ru: 'Снежный Кристалл', en: 'Frost Crystal',   subRu: 'Холодные клинки и ядра',    subEn: 'Ice blades and cores',   price: 550,   cat: 'CLASSIC', free: false, accent: '#38BDF8', img: IMG('img/case_frost.webp'),   skins: ['su_c2','su_c3','su_c4','su_r1','su_r2','su_r3','su_e1','su_e2'] },
    { id: 'case_wind', slug: 'north_wind',    ru: 'Северный Ветер',   en: 'North Wind',      subRu: 'Редкий кибер-дроп',         subEn: 'Rare cyber drops',       price: 750,   cat: 'CLASSIC', free: false, accent: '#22D3EE', img: IMG('img/case_wind.webp'),    skins: ['su_c3','su_c4','su_c5','su_r1','su_r2','su_r3','su_r4','su_e2','su_e3'] },
    { id: 'case_volt', slug: 'volt_contur',    ru: 'Вольт Контур',     en: 'Volt Circuit',    subRu: 'Модули и эпические ядра',   subEn: 'Drives and epic cores',  price: 1200,  cat: 'CYBER',   free: false, accent: '#3B82F6', img: IMG('img/case_volt.webp'),    skins: ['su_c4','su_c5','su_r1','su_r2','su_r3','su_r4','su_r5','su_e1','su_e2','su_l1'] },
    { id: 'case_cyber', slug: 'cyber_neon',   ru: 'Кибер Неон',       en: 'Cyber Neon',      subRu: 'Яркие визоры и клинки',     subEn: 'Neon visors and blades', price: 1850,  cat: 'CYBER',   free: false, accent: '#06B6D4', img: IMG('img/case_cyber.webp'),   skins: ['su_r1','su_r2','su_r3','su_r4','su_r5','su_e1','su_e3','su_e4','su_l1'] },
    { id: 'case_neon', slug: 'neon_safe',    ru: 'Неон Сейф',        en: 'Neon Vault',      subRu: 'Эпик и редкие легенды',     subEn: 'Epics and rare legends', price: 2500,  cat: 'CYBER',   free: false, accent: '#8B5CF6', img: IMG('img/case_neon.webp'),    skins: ['su_r2','su_r3','su_r4','su_r5','su_e1','su_e2','su_e3','su_e4','su_l1','su_l2'] },
    { id: 'case_eclipse', slug: 'eclipse_su', ru: 'Затмение SU',      en: 'Eclipse SU',      subRu: 'Тёмная коллекция',          subEn: 'Dark cyber collection',  price: 3600,  cat: 'CYBER',   free: false, accent: '#6D28D9', img: IMG('img/case_eclipse.webp'), skins: ['su_r3','su_r5','su_e1','su_e2','su_e3','su_e5','su_l1','su_l2','su_l3'] },
    { id: 'case_katana', slug: 'cyber_katana',  ru: 'Кибер Катана',     en: 'Cyber Katana',    subRu: 'Охота за всеми клинками',   subEn: 'All blade collection',   price: 4500,  cat: 'CYBER',   free: false, accent: '#EC4899', img: IMG('img/case_katana.webp'),  skins: ['su_c1','su_r1','su_e1','su_e4','su_e5','su_l1','su_l3','su_m1'] },
    { id: 'case_visor', slug: 'laser_visor',   ru: 'Лазер Визор',      en: 'Laser Visor',     subRu: 'Шлемы и модули ShiftUp',    subEn: 'Visors and SU drives',   price: 6500,  cat: 'CYBER',   free: false, accent: '#6366F1', img: IMG('img/case_visor.webp'),   skins: ['su_r3','su_r4','su_e3','su_e4','su_e5','su_l3','su_l4','su_m3'] },
    { id: 'case_plasma', slug: 'plasma_reactor',  ru: 'Плазма Реактор',   en: 'Plasma Reactor',  subRu: 'Ядра и перчатки элиты',     subEn: 'Elite cores & gloves',   price: 9500,  cat: 'ELITE',   free: false, accent: '#14B8A6', img: IMG('img/case_plasma.webp'),  skins: ['su_r5','su_e2','su_e4','su_e5','su_l2','su_l4','su_l5','su_m2'] },
    { id: 'case_royal', slug: 'royal_vault',   ru: 'Королевский',      en: 'Royal Vault',     subRu: 'Золотые артефакты',         subEn: 'Golden artifacts',       price: 12500, cat: 'ELITE',   free: false, accent: '#D97706', img: IMG('img/case_royal.webp'),   skins: ['su_e2','su_e4','su_e5','su_l1','su_l2','su_l4','su_l5','su_m1','su_m3'] },
    { id: 'case_apex', slug: 'crimson_apex',    ru: 'Кримзон Апекс',    en: 'Crimson Apex',    subRu: 'Легенды и мифики',          subEn: 'Legends and mythics',    price: 15000, cat: 'ELITE',   free: false, accent: '#E11D48', img: IMG('img/case_apex.webp'),    skins: ['su_e3','su_e4','su_e5','su_l1','su_l2','su_l3','su_l4','su_l5','su_m1','su_m2'] },
    { id: 'case_storm', slug: 'star_storm',   ru: 'Звёздный Шторм',   en: 'Star Storm',      subRu: 'Редчайшие предметы',        subEn: 'Ultra-rare artifacts',   price: 25000, cat: 'ELITE',   free: false, accent: '#A855F7', img: IMG('img/case_storm.webp'),   skins: ['su_e5','su_l1','su_l2','su_l3','su_l4','su_l5','su_m1','su_m2','su_m3'] },
    { id: 'case_omega', slug: 'omega_drive',   ru: 'Омега Драйв',      en: 'Omega Drive',     subRu: 'Максимум легенд',           subEn: 'Legendary overdrive',    price: 35000, cat: 'ELITE',   free: false, accent: '#EF4444', img: IMG('img/case_omega.webp'),   skins: ['su_l1','su_l2','su_l3','su_l4','su_l5','su_m1','su_m2','su_m3','su_m4'] },
    { id: 'case_mythic', slug: 'absolute',  ru: 'Абсолют SU-00',    en: 'Absolute SU-00',  subRu: 'Охота за главным мификом',  subEn: 'Hunt for top Mythic',    price: 45000, cat: 'ELITE',   free: false, accent: '#F59E0B', img: IMG('img/case_mythic.webp'),  skins: ['su_l2','su_l3','su_l4','su_l5','su_m1','su_m2','su_m3','su_m4'] },
    { id: 'case_spark', slug: 'spark_base',   ru: 'Искра База',       en: 'Spark Base',      subRu: 'Минимальный вход',          subEn: 'Lowest entry crate',     price: 250,   cat: 'CLASSIC', free: false, accent: '#2DD4BF', img: IMG('img/case_spark.webp'),   skins: ['su_c1','su_c6','su_c2','su_c7','su_c8','su_c4','su_r1','su_r6'] },
    { id: 'case_aqua', slug: 'aqua_contur',    ru: 'Аква Контур',      en: 'Aqua Circuit',    subRu: 'Крио-клинки и перчатки',    subEn: 'Cryo blades & gloves',   price: 950,   cat: 'CLASSIC', free: false, accent: '#0EA5E9', img: IMG('img/case_aqua.webp'),    skins: ['su_c6','su_c7','su_c8','su_r2','su_r6','su_r7','su_r8','su_e6','su_e7'] },
    { id: 'case_matrix', slug: 'matrix_su',  ru: 'Матрица SU',       en: 'Matrix SU',       subRu: 'Нейро-модули и визоры',     subEn: 'Neuro drives & visors',  price: 1550,  cat: 'CYBER',   free: false, accent: '#10B981', img: IMG('img/case_matrix.webp'),  skins: ['su_c8','su_r3','su_r6','su_r7','su_r8','su_e3','su_e8','su_e9','su_l6'] },
    { id: 'case_phantom', slug: 'phantom_safe', ru: 'Фантом Сейф',      en: 'Phantom Vault',   subRu: 'Кибер-коготь и реакторы',   subEn: 'Cyber claw & reactors',  price: 3100,  cat: 'CYBER',   free: false, accent: '#7C3AED', img: IMG('img/case_phantom.webp'), skins: ['su_r6','su_r7','su_r8','su_e6','su_e7','su_e8','su_e9','su_l6','su_l7'] },
    { id: 'case_inferno', slug: 'inferno_arsenal', ru: 'Инферно Арсенал',  en: 'Inferno Arsenal', subRu: 'Огненные клинки и легенды', subEn: 'Fire blades & legends',  price: 5500,  cat: 'CYBER',   free: false, accent: '#EA580C', img: IMG('img/case_inferno.webp'), skins: ['su_r8','su_e1','su_e7','su_e9','su_l1','su_l6','su_l8','su_m5'] },
    { id: 'case_quantum', slug: 'quantum_sphere', ru: 'Квантум Сфера',    en: 'Quantum Sphere',  subRu: 'Реакторы и галактик-ядро',  subEn: 'Reactors & cosmic core', price: 8000,  cat: 'CYBER',   free: false, accent: '#06B6D4', img: IMG('img/case_quantum.webp'), skins: ['su_e2','su_e6','su_e8','su_e9','su_l2','su_l7','su_l8','su_m2','su_m6'] },
    { id: 'case_titan', slug: 'titan_elite',   ru: 'Титан Элит',       en: 'Titan Elite',     subRu: 'Сингуляр и Рубин-Оракул',   subEn: 'Singular & Ruby Oracle', price: 19000, cat: 'ELITE',   free: false, accent: '#BE185D', img: IMG('img/case_titan.webp'),   skins: ['su_e8','su_e9','su_l5','su_l6','su_l7','su_l8','su_m5','su_m6'] },
    { id: 'case_emperor', slug: 'emperor',  ru: 'Император SU-99',  en: 'Emperor SU-99',   subRu: 'Охота за SU-99',            subEn: 'Hunt for SU-99',         price: 65000,  cat: 'LEGEND',  free: false, accent: '#F59E0B', img: IMG('img/case_emperor.webp'),  skins: ['su_l6','su_l7','su_l8','su_m1','su_m2','su_m5','su_m6','su_m4','su_m7'] },
    { id: 'case_micro', slug: 'micro_start',    ru: 'Микро Старт',      en: 'Micro Start',     subRu: 'Самый доступный кейс',      subEn: 'Most affordable crate',  price: 190,    cat: 'CLASSIC', free: false, accent: '#64748B', img: IMG('img/case_micro.webp'),    skins: ['su_c9','su_c1','su_c6','su_c2','su_c7','su_c11','su_r9'] },
    { id: 'case_breeze', slug: 'breeze_crate',   ru: 'Бриз Кейс',        en: 'Breeze Crate',    subRu: 'Лёгкий дроп и щиты',       subEn: 'Light drops and shields', price: 450,    cat: 'CLASSIC', free: false, accent: '#38BDF8', img: IMG('img/case_breeze.webp'),   skins: ['su_c9','su_c11','su_c12','su_r9','su_r11','su_e10'] },
    { id: 'case_cobalt', slug: 'cobalt_arsenal',   ru: 'Кобальт Арсенал',  en: 'Cobalt Arsenal',  subRu: 'Синяя линейка и щиты',      subEn: 'Blue series & shields',  price: 1100,   cat: 'CLASSIC', free: false, accent: '#2563EB', img: IMG('img/case_cobalt.webp'),   skins: ['su_c11','su_c12','su_r1','su_r9','su_r11','su_r12','su_e10'] },
    { id: 'case_shield', slug: 'aegis_shields',   ru: 'Эгида Щитов',      en: 'Aegis Shields',   subRu: 'Все кибер-щиты ShiftUp',    subEn: 'All ShiftUp shields',    price: 2200,   cat: 'CYBER',   free: false, accent: '#14B8A6', img: IMG('img/case_shield.webp'),   skins: ['su_c9','su_r9','su_r12','su_e10','su_e12','su_l9','su_m8'] },
    { id: 'case_vortex', slug: 'neon_vortex',   ru: 'Вихрь Неона',      en: 'Neon Vortex',     subRu: 'Эпик клинки и перчатки',    subEn: 'Epic blades & gloves',   price: 5100,   cat: 'CYBER',   free: false, accent: '#8B5CF6', img: IMG('img/case_vortex.webp'),   skins: ['su_r11','su_r12','su_e10','su_e12','su_e13','su_l9'] },
    { id: 'case_prism', slug: 'prism_su',    ru: 'Призма SU',        en: 'Prism SU',        subRu: 'Эпик и редкие легенды',     subEn: 'Epics & rare legends',   price: 7400,   cat: 'CYBER',   free: false, accent: '#A855F7', img: IMG('img/case_prism.webp'),    skins: ['su_e10','su_e12','su_e13','su_l9','su_l11','su_m8'] },
    { id: 'case_nova', slug: 'nova_supernova',     ru: 'Нова Сверхновая',  en: 'Nova Supernova',  subRu: 'Высокий тир и ядра',       subEn: 'High tier & cores',     price: 22000,  cat: 'ELITE',   free: false, accent: '#E11D48', img: IMG('img/case_nova.webp'),     skins: ['su_l9','su_l11','su_l12','su_m5','su_m6','su_m8'] },
    { id: 'case_zenith', slug: 'zenith_elite',   ru: 'Зенит Элит',       en: 'Zenith Elite',    subRu: 'Зенит-ключ и мифики',       subEn: 'Zenith key & mythics',   price: 38000,  cat: 'LEGEND',  free: false, accent: '#F97316', img: IMG('img/case_zenith.webp'),   skins: ['su_l11','su_l12','su_m6','su_m8','su_m10'] },
    { id: 'case_celestial', slug: 'celestial_apex',ru: 'Небесный Апекс',   en: 'Celestial Apex',  subRu: 'Топовые мифики ShiftUp',    subEn: 'Top ShiftUp mythics',    price: 85000,  cat: 'LEGEND',  free: false, accent: '#D97706', img: IMG('img/case_celestial.webp'),skins: ['su_l12','su_m2','su_m6','su_m8','su_m10','su_m7','su_m11'] },
    { id: 'case_infinity', slug: 'infinity', ru: 'Бесконечность',    en: 'Infinity SU-∞',   subRu: 'Охота за Сингулярностью',   subEn: 'Hunt for Singularity',   price: 120000, cat: 'LEGEND',  free: false, accent: '#F59E0B', img: IMG('img/case_infinity.webp'), skins: ['su_m5','su_m6','su_m8','su_m4','su_m10','su_m7','su_m11'] }
  ];

  const QUESTS = [
    { id: 'q_case_3',  ru: 'Открой 3 любых кейса',         en: 'Open 3 cases',            target: 3,  reward: 1200 },
    { id: 'q_games_5', ru: 'Сыграй 5 раундов в мини-игры', en: 'Play 5 mini-game rounds', target: 5,  reward: 1800 },
    { id: 'q_upg_3',   ru: 'Выиграй 3 апгрейда',           en: 'Win 3 upgrades',          target: 3,  reward: 2500 },
    { id: 'q_craft_1', ru: 'Сделай 1 крафт-контракт',      en: 'Finish 1 craft contract', target: 1,  reward: 1500 },
    { id: 'q_games_20',ru: 'Сыграй 20 раундов в игры',     en: 'Play 20 game rounds',     target: 20, reward: 5000 }
  ];

  const FAKE_NICKS = [
    'klimov_su','sonewing','reverie','n.llah','nezakom','GRvod','DarkPulse','Kira_77','Vsm_pro',
    'ArtyomX','LinaFox','Misha_09','ZeroCool','MaxShift','NekoPilot','Danya1337','SashaPlay',
    'VikaNeon','CyberKot','Tima_SU','gleb_gg','AlinaStar','Den4ik','StormRider','PixelCat','Vlad_99',
    'OlegTurbo','Mila_Win','YuraApex','Rostik_X','Liza_SU','Koteika','AlexNeon','RomaPro'
  ];
  const AVA_COLORS = ['#6355FF','#00C48C','#EC4899','#3B82F6','#F59E0B','#8B5CF6','#EF4444','#14B8A6'];

  const SVG = {
    diamond: `<svg viewBox="0 0 48 48" width="32" height="32"><defs><linearGradient id="dg" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#E0F2FE"/><stop offset="45%" stop-color="#38BDF8"/><stop offset="100%" stop-color="#0284C7"/></linearGradient></defs><polygon points="24,4 42,18 24,44 6,18" fill="url(#dg)" stroke="#fff" stroke-width="2"/><polygon points="24,4 32,18 24,44 16,18" fill="rgba(255,255,255,0.28)"/><line x1="6" y1="18" x2="42" y2="18" stroke="rgba(255,255,255,0.65)" stroke-width="1.5"/></svg>`,
    bomb: `<svg viewBox="0 0 48 48" width="32" height="32"><defs><radialGradient id="bg" cx="35%" cy="35%"><stop offset="0%" stop-color="#475569"/><stop offset="100%" stop-color="#0F172A"/></radialGradient></defs><circle cx="24" cy="27" r="15" fill="url(#bg)" stroke="#FCA5A5" stroke-width="2"/><path d="M24 12 C24 7 30 6 33 8" stroke="#FBBF24" stroke-width="3" fill="none" stroke-linecap="round"/><circle cx="35" cy="8" r="4" fill="#FEF08A"/><circle cx="19" cy="22" r="3" fill="rgba(255,255,255,0.35)"/></svg>`,
    ghost: `<svg viewBox="0 0 48 48" width="44" height="44"><defs><radialGradient id="ghg" cx="40%" cy="30%"><stop offset="0%" stop-color="#FFFFFF"/><stop offset="100%" stop-color="#C4B5FD"/></radialGradient></defs><path d="M10 42 V22 C10 12 16 6 24 6 C32 6 38 12 38 22 V42 L33 37 L28 42 L24 37 L20 42 L15 37 Z" fill="url(#ghg)"/><circle cx="19" cy="21" r="3.2" fill="#1E1B4B"/><circle cx="29" cy="21" r="3.2" fill="#1E1B4B"/><ellipse cx="24" cy="29" rx="3" ry="4" fill="#7C3AED"/></svg>`,
    door: `<svg viewBox="0 0 48 48" width="42" height="42"><path d="M10 44 V18 C10 10 16 4 24 4 C32 4 38 10 38 18 V44 Z" fill="#581C87" stroke="#FB923C" stroke-width="2.5"/><path d="M24 6 V43" stroke="rgba(255,255,255,0.18)" stroke-width="1.5"/><circle cx="31" cy="26" r="2.8" fill="#FBBF24"/></svg>`,
    treasure: `<svg viewBox="0 0 48 48" width="42" height="42"><polygon points="24,5 43,19 24,43 5,19" fill="#10E5A8" stroke="#FEF08A" stroke-width="2.5"/><polygon points="24,5 32,19 24,43 16,19" fill="rgba(255,255,255,0.38)"/></svg>`,
    stormSyms: [
      { mult: 0.25, svg: `<svg viewBox="0 0 40 40" width="32" height="32"><circle cx="15" cy="15" r="7" fill="#34D399"/><circle cx="25" cy="15" r="7" fill="#10B981"/><circle cx="15" cy="25" r="7" fill="#10B981"/><circle cx="25" cy="25" r="7" fill="#059669"/><circle cx="20" cy="20" r="4" fill="#A7F3D0"/></svg>` },
      { mult: 0.35, svg: `<svg viewBox="0 0 40 40" width="32" height="32"><polygon points="20,4 35,16 20,36 5,16" fill="#38BDF8" stroke="#E0F2FE" stroke-width="1.5"/></svg>` },
      { mult: 0.30, svg: `<svg viewBox="0 0 40 40" width="32" height="32"><polygon points="20,5 34,20 20,35 6,20" fill="#EC4899" stroke="#FBCFE8" stroke-width="1.5"/></svg>` },
      { mult: 0.55, svg: `<svg viewBox="0 0 40 40" width="32" height="32"><circle cx="20" cy="20" r="14" fill="#8B5CF6" stroke="#DDD6FE" stroke-width="2"/><circle cx="16" cy="15" r="4" fill="rgba(255,255,255,0.45)"/></svg>` },
      { mult: 0.95, svg: `<svg viewBox="0 0 40 40" width="32" height="32"><polygon points="6,30 9,12 16,20 20,8 24,20 31,12 34,30" fill="#FBBF24" stroke="#FEF08A" stroke-width="1.5"/></svg>` },
      { mult: 1.60, svg: `<svg viewBox="0 0 40 40" width="32" height="32"><polygon points="23,3 8,22 19,22 16,37 32,17 21,17" fill="#FEF08A" stroke="#F59E0B" stroke-width="1.5"/></svg>` },
      { mult: 0.60, svg: `<svg viewBox="0 0 40 40" width="32" height="32"><rect x="7" y="7" width="26" height="26" rx="7" fill="#14B8A6" stroke="#99F6E4" stroke-width="1.8"/><circle cx="20" cy="20" r="5" fill="#fff"/></svg>` },
      { mult: 0.75, svg: `<svg viewBox="0 0 40 40" width="32" height="32"><circle cx="20" cy="20" r="14" fill="#F59E0B" stroke="#FEF08A" stroke-width="2"/><polygon points="20,10 27,22 23,22 23,29 17,29 17,22 13,22" fill="#FFFBEB"/></svg>` }
    ],
    mergeTiers: [
      { col: '#64748B', label: 'T1', svg: `<svg viewBox="0 0 40 40" width="36" height="36"><circle cx="20" cy="20" r="13" fill="#38BDF8" stroke="#fff" stroke-width="2"/><circle cx="15" cy="15" r="3.5" fill="rgba(255,255,255,0.6)"/></svg>` },
      { col: '#10B981', label: 'T2', svg: `<svg viewBox="0 0 40 40" width="36" height="36"><polygon points="20,4 34,12 34,28 20,36 6,28 6,12" fill="#10B981" stroke="#A7F3D0" stroke-width="2"/><polygon points="20,11 27,20 20,29 13,20" fill="#ECFDF5" opacity="0.85"/></svg>` },
      { col: '#0EA5E9', label: 'T3', svg: `<svg viewBox="0 0 40 40" width="36" height="36"><polygon points="20,5 35,20 20,35 5,20" fill="#2DD4BF" stroke="#fff" stroke-width="2"/></svg>` },
      { col: '#8B5CF6', label: 'T4', svg: `<svg viewBox="0 0 40 40" width="36" height="36"><circle cx="20" cy="20" r="14" fill="#8B5CF6" stroke="#E9D5FF" stroke-width="2"/><polygon points="20,10 26,20 20,30 14,20" fill="#fff"/></svg>` },
      { col: '#A855F7', label: 'T5', svg: `<svg viewBox="0 0 40 40" width="36" height="36"><polygon points="20,4 25,15 37,16 28,24 30,36 20,30 10,36 12,24 3,16 15,15" fill="#C084FC" stroke="#fff" stroke-width="1.5"/></svg>` },
      { col: '#EC4899', label: 'T6', svg: `<svg viewBox="0 0 40 40" width="36" height="36"><circle cx="20" cy="22" r="12" fill="none" stroke="#F472B6" stroke-width="4.5"/><polygon points="20,4 27,12 20,16 13,12" fill="#38BDF8" stroke="#fff" stroke-width="1.2"/></svg>` },
      { col: '#E11D48', label: 'T7', svg: `<svg viewBox="0 0 40 40" width="36" height="36"><polygon points="20,4 36,15 30,35 10,35 4,15" fill="#F43F5E" stroke="#FDA4AF" stroke-width="2"/><circle cx="20" cy="21" r="5" fill="#FEF08A"/></svg>` },
      { col: '#D97706', label: 'T8', svg: `<svg viewBox="0 0 40 40" width="36" height="36"><polygon points="23,3 8,22 19,22 16,37 32,17 21,17" fill="#FBBF24" stroke="#fff" stroke-width="1.5"/></svg>` },
      { col: '#F59E0B', label: 'T9', svg: `<svg viewBox="0 0 40 40" width="36" height="36"><polygon points="5,31 9,11 16,20 20,7 24,20 31,11 35,31" fill="#F59E0B" stroke="#FEF08A" stroke-width="2"/><circle cx="20" cy="24" r="3.5" fill="#fff"/></svg>` }
    ]
  };

  // ZERO parentheses in all RU & EN UI strings!
  const STR = {
    ru: {
      appTitle: 'ShiftUp', tagline: 'ShiftUp 1.0 • 12 игр, 34 кейса и 55 скинов',
      tabGames: 'Игры', tabCases: 'Кейсы', tabInv: 'Инвентарь', tabBonus: 'Бонусы', tabProfile: 'Профиль',
      freeBadge: 'Бесплатно', playing: 'играют', back: 'Назад',
      reg: 'Регистрация', login: 'Вход', nick: 'Никнейм', pass: 'Пароль',
      createBtn: 'Создать аккаунт', startBonus: 'Стартовый баланс: 10 000 SU coins', loginBtn: 'Войти',
      legalTitle: 'Правила и соглашения',
      cOffer: 'Я принимаю Публичную оферту и условия использования',
      cPriv: 'Я согласен с Политикой конфиденциальности (сбор IP, IMEI и E-mail)',
      cVirt: 'Я понимаю, что это бесплатная игра без реальных денег',
      cMarketing: 'Я хочу получать рекламную рассылку, новости и бонусы ShiftUp (необязательно)',
      marketingSec: 'Рекламная рассылка на почту',
      marketingOnToast: 'Вы подписались на рекламную рассылку',
      marketingOffToast: 'Вы отписались от рекламной рассылки',
      cookieBannerTitle: 'Мы используем файлы Cookie',
      cookieBannerText: 'ShiftUp использует обязательные cookie для работы сайта, сохранения темы, языка и входа, а также необязательные аналитические cookie для улучшения игры.',
      cookieAcceptAll: 'Принять все',
      cookieEssentialOnly: 'Только обязательные',
      cookieSettingsBtn: 'Настроить',
      cookieModalTitle: 'Настройки файлов Cookie',
      cookieModalDesc: 'Вы можете управлять категориями файлов cookie. Обязательные cookie нельзя отключить — без них сайт не сможет работать корректно.',
      cookieCatEssTitle: 'Обязательные cookie',
      cookieCatEssDesc: 'Сохраняют ваш выбор согласия, тему оформления, язык, звук и сессию входа.',
      cookieAlwaysOn: 'Всегда вкл.',
      cookieCatAnaTitle: 'Функциональные и аналитические cookie',
      cookieCatAnaDesc: 'Запоминают последнюю открытую вкладку и количество визитов для улучшения интерфейса.',
      cookieSaveBtn: 'Сохранить выбор',
      cookieSavedAll: 'Настройки Cookie сохранены: приняты все',
      cookieSavedEss: 'Настройки Cookie сохранены: только обязательные',
      cookieSec: 'Файлы Cookie',
      cookieStatusAll: 'Все приняты',
      cookieStatusEss: 'Только обязательные',
      cookieStatusNone: 'Не настроены',
      cookieManageBtn: 'Настройки Cookie', cookieActiveList: 'Активные файлы Cookie:', cookieResetBtn: 'Сбросить согласие Cookie',
      cookieT: 'Политика использования Cookie',
      contactSec: 'Связь',
      contactMailDesc: 'Отзывы, предложения и обращения',
      contactMailCopied: 'Почта скопирована: support@shiftup.space',
      chatTitle: 'Онлайн-чат',
      chatSub: 'Общий чат всех игроков ShiftUp в реальном времени',
      chatPh: 'Напиши сообщение в чат...',
      chatSend: 'Отправить',
      chatEmpty: 'В чате пока тихо. Напиши первым!',
      nySec: 'Новогодний дизайн (снег и гирлянды)',
      supportBtn: 'Тех. поддержка на сайте',
      supportTitle: 'Тех. поддержка ShiftUp',
      supportSub: 'Обращения хранятся в базе данных 6 месяцев. Вы можете в любой момент открыть чат и посмотреть ответ.',
      supportNewBtn: '+ Новое обращение',
      supportSubjPh: 'Тема обращения (напр. Вопрос по аккаунту)',
      supportMsgPh: 'Опишите проблему, отзыв или предложение...',
      supportSendBtn: 'Отправить обращение',
      supportEmpty: 'У вас пока нет обращений. Нажмите «+ Новое обращение», чтобы написать в поддержку.',
      supportOpen: 'Открыто',
      supportClosed: 'Закрыто',
      supportClosedHint: 'Обращение закрыто администратором. Создайте новое, если нужен ещё ответ.',
      supportReplyPh: 'Написать сообщение в чат...',
      supportReplyBtn: 'Отправить',
      supportCreatedOk: 'Обращение создано:',
      supportBackList: '← К списку обращений',
      supportTTL: 'Хранится 6 месяцев',
      ratingTitle: 'Рейтинг реальных игроков',
      ratingBtn: '🏆 Рейтинг игроков',
      ratingMyPos: 'Твоя позиция в рейтинге',
      ratingEmpty: 'Загрузка рейтинга реальных игроков...',
      ratingRefresh: 'Обновить',
      weeklyPrizeTitle: 'Еженедельная награда за 1 место',
      weeklyPrizeIn: 'До выдачи:',
      weeklyLastWin: 'Победитель прошлой недели:',
      dS: 'д',
      cookieTxt: 'ПОЛИТИКА ИСПОЛЬЗОВАНИЯ ФАЙЛОВ COOKIE SHIFTUP\n\n1. Что такое cookie: это небольшие текстовые файлы, которые браузер сохраняет на вашем устройстве для корректной работы сайта и запоминания ваших настроек.\n2. Обязательные (технические) cookie: используются всегда для работы сайта (su_cookie_consent — ваш выбор согласия, su_theme — тема оформления, su_lang — язык интерфейса, su_sound — настройки звука, su_session — активная сессия).\n3. Функциональные и аналитические cookie (необязательные): сохраняются только с вашего согласия (su_visits — счётчик визитов, su_last_tab — последняя вкладка). При отказе эти файлы не создаются и немедленно удаляются.\n4. Управление cookie: вы можете в любой момент изменить выбор в разделе «Профиль → Настройки → Настройки Cookie» или удалить cookie в настройках браузера.',
      read: 'Читать', checkHint: 'Отметь все три галочки выше, чтобы начать',
      errEmpty: 'Введи никнейм и пароль', errNick: 'Никнейм должен быть от 3 до 16 символов (буквы, цифры, _ и -)', errPass: 'Пароль должен быть от 6 до 32 символов',
      errPassWeak: 'Пароль слишком слабый: нужны буквы и цифры (без пробелов)',
      nickRule: '3–16 символов: буквы, цифры, _ и -',
      passLbl: 'Надёжность пароля:', passWeak: 'Слабый', passMid: 'Средний', passStrong: 'Надёжный',
      pRuleLen: '6–32 символа', pRuleMix: 'Буквы и цифры', pRuleStrong: 'Заглавная или спецсимвол',
      errExists: 'Такой никнейм уже занят', errLogin: 'Неверный никнейм или пароль',
      emailPh: 'Электронная почта (например, Gmail)', codePh: 'Код из письма (6 цифр)',
      sendCode: 'Отправить код', sendingCode: 'Отправка...', resendIn: 'Повтор',
      spamHint: 'Код отправлен! Если письма нет во «Входящих», проверь папку «Спам».',
      errEmail: 'Введи корректную почту', errCode: 'Введи 6-значный код из письма',
      errEmailExists: 'Эта почта уже привязана к другому аккаунту',
      errCodeExpired: 'Код истёк или не запрашивался — отправь новый',
      errCodeTries: 'Слишком много неверных попыток — запроси новый код',
      errMailFail: 'Не удалось отправить письмо, попробуй через минуту',
      errSrvWake: 'Сервер просыпается (~30 сек). Попробуй ещё раз.',
      nickOrEmail: 'Никнейм или почта',
      forgotBtn: 'Забыл пароль?',
      forgotTitle: 'Восстановление пароля',
      forgotDesc: 'Введи никнейм аккаунта — код придёт на почту, которую ты указывал при регистрации.',
      forgotNickPh: 'Никнейм аккаунта',
      forgotSent: 'Код для восстановления пароля отправлен на привязанную почту. Проверь «Входящие» и «Спам».',
      forgotNewPass: 'Новый пароль (6–32 символа)',
      forgotSubmit: 'Сменить пароль',
      forgotOk: 'Пароль успешно изменён! Войди с новым паролем.',
      forgotNotFound: 'Аккаунт с таким ником не найден',
      forgotNoEmail: 'К этому аккаунту не привязана почта',
      loginCodeTitle: 'Подтверждение входа',
      loginCodeDesc: 'На привязанную электронную почту отправлен 6-значный код для входа в аккаунт. Проверь «Входящие» и «Спам».',
      loginCodeConfirm: 'Подтвердить вход',
      changePassBtn: 'Сменить пароль',
      changePassTitle: 'Смена пароля',
      changePassDesc: 'Введи текущий пароль, подтверди смену 6-значным кодом с привязанной почты и задай новый пароль.',
      changePassCurPh: 'Текущий пароль',
      changePassNewPh: 'Новый пароль (6–32 символа)',
      changePassSent: 'Код для смены пароля отправлен на вашу почту. Проверь «Входящие» и «Спам».',
      changePassSubmit: 'Сохранить пароль',
      changePassOk: 'Пароль успешно изменён!',
      changePassWrongCur: 'Неверный текущий пароль',
      changePassSame: 'Новый пароль совпадает со старым',
      deleteAccBtn: 'Удалить аккаунт',
      deleteAccTitle: 'Удаление аккаунта',
      deleteAccDesc: 'Введите код, который пришёл вам на электронную почту, для подтверждения удаления аккаунта. Аккаунт, баланс и все скины будут удалены навсегда!',
      deleteAccSending: 'Отправляем код подтверждения на вашу почту...',
      deleteAccSent: 'Код для удаления аккаунта отправлен на вашу почту. Проверь «Входящие» и «Спам».',
      deleteAccConfirm: 'Удалить навсегда',
      deleteAccOk: 'Аккаунт полностью удалён.',
      errRateLimit: 'Слишком много запросов. Подожди немного и попробуй снова.',
      bet: 'Ставка', start: 'Начать игру', cashout: 'Забрать', players: 'Игроки в раунде',
      burned: 'сгорела', noCoins: 'Не хватает SU coins', max: 'МАКС', all: 'Все',
      autoOut: 'Автовывод', placeBet: 'Сделать ставку', queueNext: 'Поставить на след. раунд', cancelQueue: 'Отменить ставку',
      stepFwd: 'Шаг вперёд', dEasy: 'Лёгкая', dMid: 'Средняя', dHard: 'Тяжёлая', dHardcore: 'Хардкор',
      roadNight: 'Ночь', roadDay: 'День',
      launchFlight: 'Запустить рейс', fDeck: 'Посадка на платформу!', fCrash: 'Самолёт упал в воду!',
      mDiff1: 'Сумерки', mDiff2: 'Полночь', mDiff3: 'Кошмар', pickDoor: 'Выбери дверь на этаже', ghostHit: 'Вылезло привидение!', floor: 'Этаж',
      mines: 'Мины', bombHit: 'Бум! Ты попал на мину',
      deal: 'Раздать', hit: 'Ещё', stand: 'Хватит', dbl: 'Удвоить', dealer: 'Дилер', you: 'Ты',
      bjWin: 'Победа!', bj21: 'БЛЭКДЖЕК 21!', bjLose: 'Дилер выиграл', bjPush: 'Ничья • возврат ставки',
      dropBall: 'Бросить шарик', rows: 'Ряды',
      mLow: 'Низкая', mMid: 'Средняя', mHigh: 'Высокая', mSpin: 'Запустить слияние',
      arenaPot: 'Банк арены', arenaJoin: 'Войти в банк', arenaRoll: 'Шарик выбирает победителя...', arenaWin: 'Победил:',
      stormSpin: 'КРУТИТЬ',
      casesTitle: 'Кейсы', searchCases: 'Поиск кейса...', searchSkins: 'Поиск скина...',
      sortCheap: 'Дешёвые', sortExp: 'Дорогие', fast: 'Быстро', open: 'Открыть', openFree: 'Открыть бесплатно',
      readyIn: 'Доступно через:', spinning: 'Крутим...', yourDrop: 'Твой дроп', keep: 'В инвентарь', keepAll: 'Забрать всё', sellFor: 'Продать за', contents: 'Содержимое кейса',
      catAll: 'Все', catFree: 'Бесплатно', catClassic: 'Классика', catCyber: 'Кибер', catElite: 'Элита', catLegend: 'Легенды',
      betCoins: 'Балансом', betSkin: 'Скином', yourBet: 'Ваша ставка', target: 'Хочу получить', chance: 'Шанс',
      upgradeBtn: 'УЛУЧШИТЬ', upgWin: 'АПГРЕЙД ЗАШЁЛ! Скин в инвентаре', upgBullseye: '🎯 ТОЧНО В ЦЕЛЬ! Идеальный центр — скин твой!', upgNearMiss: 'Почти попал! Миллиметр до сектора...', upgFail: 'Мимо сектора. Попробуй снова!', upgTargetZone: 'Зона победы', upgNoSkin: 'В инвентаре нет скинов для ставки', topHiddenTag: 'Скрыт в топе', topHiddenMyPos: 'Вне топа (внизу)',
      invTitle: 'Инвентарь', pcs: 'шт.', invVal: 'Стоимость', sellAll: 'Продать всё',
      sellAllMsg: 'Продать все скины на баланс SU coins?', craftBtn: 'Крафт 3 в 1', craftTitle: 'Крафт-контракт',
      craftHint: 'Выбери 3 скина для слияния в новый предмет', craftGo: 'Скрафтить', craftNeed: 'Нужно минимум 3 скина',
      sortPrice: 'Дорогие', sortNew: 'Новые', invEmpty: 'Инвентарь пуст. Открой кейс!', toUpgrade: 'В апгрейд',
      bonusesTitle: 'Бонусы и задания', questsTitle: 'Задания за SU coins', claim: 'Забрать', done: 'Выполнено',
      refillTitle: 'Бесплатное пополнение', refillDesc: 'Баланс ниже 500 SU — забирай +1 000 SU бесплатно', refillBtn: 'Забрать +1 000 SU',
      dailyTitle: 'Ежедневная награда', dailyDesc: 'Получай +2 500 SU coins каждые 24 часа', dailyBtn: 'Забрать +2 500 SU',
      nextIn: 'Следующая через:', hS: 'ч', mS: 'м',
      rank: 'Ранг', stCases: 'Кейсы', stGames: 'Игры', stUpg: 'Апгрейд', stCraft: 'Крафт',
      bestDrop: 'Лучший дроп', noDropYet: 'Открой кейс, чтобы поставить рекорд',
      settings: 'Настройки', themeSec: 'Тема оформления', tLight: 'Белая', tDark: 'Чёрная',
      langSec: 'Язык', soundSec: 'Звук и вибрация', on: 'Включено', off: 'Выключено',
      docsSec: 'Документы', offerT: 'Публичная оферта', privT: 'Политика конфиденциальности', virtT: 'Правила симулятора',
      devSec: 'Разработчик', adminBtn: 'Админ-панель', adminUnlockedTag: 'Вход без пароля',
      adminPrompt: 'Введи ключ доступа администратора',
      adminOpen: 'Открыть', adminErr: 'Неверный ключ доступа', adminTitle: 'ShiftUp Admin Console',
      adminHint: 'Команда, например help или add 5000', logout: 'Выйти из аккаунта', close: 'Закрыть', confirm: 'Подтвердить', cancel: 'Отмена',
      serverSec: 'Сервер мультиплеера', serverHint: 'Адрес сервера, например wss://example.com', serverConnect: 'Подключиться', serverDisconnect: 'Отключиться',
      serverConnected: 'Онлайн-сервер', serverOffline: 'Локальный режим', topPlayersTitle: 'Топ игроков сервера',
      adRewardTitle: 'Бонус за видео', adRewardDesc: 'Посмотри короткий ролик и получи +1 500 SU coins', adRewardBtn: 'Получить +1 500 SU', adRewardOk: 'Начислено +1 500 SU coins!',
      yandexCloudTag: 'Облако Яндекс Игр', versionTag: 'Версия 1.0', yourIdLabel: 'Ваш ID:', idCopied: 'ID скопирован!', deviceLimitErr: 'На этом устройстве уже создан аккаунт', bannedTitle: 'Аккаунт заблокирован', bannedForever: 'Навсегда', checkUnban: 'Проверить разбан', unbannedMsg: 'Блокировка снята администратором!', stillBanned: 'Блокировка ещё активна', bannedUntil: 'До:', bannedReason: 'Причина:',
      offerTxt: 'ПУБЛИЧНАЯ ОФЕРТА И ПРАВИЛА SHIFTUP\n\n1. ShiftUp — бесплатная развлекательная игра-симулятор без реальных денег и азартных игр.\n2. SU coins и скины не имеют реальной денежной стоимости, не продаются и не выводятся.\n3. Используя игру, пользователь соглашается на сбор и обработку технических данных: IP-адреса, IMEI устройства и электронной почты (E-mail) для регистрации, подтверждения аккаунта и защиты от нарушений.\n4. Администрация ShiftUp вправе ограничивать доступ к аккаунту, удалять аккаунт или блокировать доступ по IP-адресу (временно или навсегда) при нарушении правил.\n5. На одном устройстве допускается несколько аккаунтов при условии: 1 E-mail = 1 аккаунт и уникальный никнейм.',
      privTxt: 'ПОЛИТИКА КОНФИДЕНЦИАЛЬНОСТИ SHIFTUP\n\n1. Какие данные мы собираем: при регистрации, входе и использовании игры ShiftUp собирает и хранит ваш IP-адрес, IMEI устройства, электронную почту (E-mail), никнейм, игровой прогресс и логи действий (автоочистка игровых логов каждые 24 часа).\n2. Как защищён IMEI: IMEI устройства шифруется с уникальной солью перед записью в базу данных (AES-256-GCM + солёный хеш SHA-256).\n3. Хранение E-mail и IP: электронная почта (E-mail) и IP-адрес хранятся в базе данных без соли для отправки кодов подтверждения, входа в аккаунт, модерации и работы системы IP-банов.\n4. Защита паролей: пароли никогда не хранятся в открытом виде — они защищены уникальной солью и хешированием SHA-256.\n5. Файлы Cookie: сайт использует обязательные cookie (тема, язык, сессия, согласие) и, только при вашем выборе, необязательные аналитические cookie. Подробнее — в Политике использования Cookie.\n6. Согласие: отмечая галочку при регистрации, вы подтверждаете согласие на сбор и хранение IP, IMEI и E-mail на указанных условиях.',
      virtTxt: 'ПРАВИЛА ВИРТУАЛЬНОГО СИМУЛЯТОРА\n\n• Ноль реальных донатов и выводов.\n• Стартовый баланс 10 000 SU coins выдаётся бесплатно.\n• Ежедневный бесплатный кейс, награда +2 500 SU и задания.\n• При балансе ниже 500 SU доступно бесплатное пополнение +1 000 SU.'
    },
    en: {
      appTitle: 'ShiftUp', tagline: 'ShiftUp 1.0 • 12 games, 34 cases and 55 skins',
      tabGames: 'Games', tabCases: 'Cases', tabInv: 'Inventory', tabBonus: 'Bonuses', tabProfile: 'Profile',
      freeBadge: 'Free', playing: 'playing', back: 'Back',
      reg: 'Sign Up', login: 'Log In', nick: 'Nickname', pass: 'Password',
      createBtn: 'Create Account', startBonus: 'Starter balance: 10,000 SU coins', loginBtn: 'Sign In',
      legalTitle: 'Rules & Agreements',
      cOffer: 'I accept the Public Offer and Terms of Use',
      cPriv: 'I agree to the Privacy Policy (IP, IMEI & E-mail collection)',
      cVirt: 'I understand this is a free simulator with no real money',
      cMarketing: 'I want to receive ShiftUp promotional emails, news & bonuses (optional)',
      marketingSec: 'Promotional Email Newsletter',
      marketingOnToast: 'Subscribed to promotional emails',
      marketingOffToast: 'Unsubscribed from promotional emails',
      cookieBannerTitle: 'We use Cookies',
      cookieBannerText: 'ShiftUp uses essential cookies for core functionality (theme, language, session) and optional analytics cookies to improve your experience.',
      cookieAcceptAll: 'Accept All',
      cookieEssentialOnly: 'Essential Only',
      cookieSettingsBtn: 'Customize',
      cookieModalTitle: 'Cookie Preferences',
      cookieModalDesc: 'Manage your cookie categories below. Essential cookies cannot be disabled because they are required for the site to work.',
      cookieCatEssTitle: 'Essential Cookies',
      cookieCatEssDesc: 'Store your consent choice, theme, language, sound preference, and active session.',
      cookieAlwaysOn: 'Always On',
      cookieCatAnaTitle: 'Functional & Analytics Cookies',
      cookieCatAnaDesc: 'Remember your last visited tab and visit count to improve the interface.',
      cookieSaveBtn: 'Save Preferences',
      cookieSavedAll: 'Cookie preferences saved: All accepted',
      cookieSavedEss: 'Cookie preferences saved: Essential only',
      cookieSec: 'Cookies',
      cookieStatusAll: 'All accepted',
      cookieStatusEss: 'Essential only',
      cookieStatusNone: 'Not set',
      cookieManageBtn: 'Cookie Settings', cookieActiveList: 'Active Cookies:', cookieResetBtn: 'Reset Cookie Consent',
      cookieT: 'Cookie Policy',
      contactSec: 'Contact',
      contactMailDesc: 'Feedback, suggestions & inquiries',
      contactMailCopied: 'Email copied: support@shiftup.space',
      chatTitle: 'Online Chat',
      chatSub: 'Live global chat for all ShiftUp players',
      chatPh: 'Type a message...',
      chatSend: 'Send',
      chatEmpty: 'Chat is quiet. Say hello first!',
      nySec: 'New Year Theme (snow & garlands)',
      supportBtn: 'On-Site Tech Support',
      supportTitle: 'ShiftUp Tech Support',
      supportSub: 'Tickets are stored for 6 months. Open any ticket chat anytime to read replies.',
      supportNewBtn: '+ New Ticket',
      supportSubjPh: 'Subject (e.g. Account issue)',
      supportMsgPh: 'Describe your issue, feedback or suggestion...',
      supportSendBtn: 'Submit Ticket',
      supportEmpty: 'No tickets yet. Tap "+ New Ticket" to contact support.',
      supportOpen: 'Open',
      supportClosed: 'Closed',
      supportClosedHint: 'This ticket was closed by admin. Create a new ticket if needed.',
      supportReplyPh: 'Type a message...',
      supportReplyBtn: 'Send',
      supportCreatedOk: 'Ticket created:',
      supportBackList: '← Back to tickets',
      supportTTL: 'Stored for 6 months',
      ratingTitle: 'Real Players Leaderboard',
      ratingBtn: '🏆 Players Rating',
      ratingMyPos: 'Your Rating Position',
      ratingEmpty: 'Loading real players leaderboard...',
      ratingRefresh: 'Refresh',
      weeklyPrizeTitle: 'Weekly #1 Top Reward',
      weeklyPrizeIn: 'Next payout in:',
      weeklyLastWin: 'Last week winner:',
      dS: 'd',
      cookieTxt: 'SHIFTUP COOKIE POLICY\n\n1. What are cookies: small text files saved by your browser to keep the website working smoothly and remember your preferences.\n2. Essential cookies: always active for core operation (su_cookie_consent — your consent choice, su_theme — theme, su_lang — language, su_sound — sound setting, su_session — active session).\n3. Functional & analytics cookies (optional): set only with your explicit consent (su_visits — visit counter, su_last_tab — last opened tab). If declined, they are not set and any existing optional cookies are deleted immediately.\n4. Managing cookies: you can change your preferences anytime under Profile → Settings → Cookie Settings, or clear cookies in your browser.',
      read: 'Read', checkHint: 'Check all three boxes above to begin',
      errEmpty: 'Enter nickname and password', errNick: 'Nickname must be 3–16 chars (letters, digits, _ and -)', errPass: 'Password must be 6–32 characters',
      errPassWeak: 'Password is too weak: use both letters and digits (no spaces)',
      nickRule: '3–16 chars: letters, digits, _ and -',
      passLbl: 'Password strength:', passWeak: 'Weak', passMid: 'Medium', passStrong: 'Strong',
      pRuleLen: '6–32 chars', pRuleMix: 'Letters + digits', pRuleStrong: 'Uppercase or symbol',
      errExists: 'Nickname is already taken', errLogin: 'Invalid nickname or password',
      emailPh: 'Email address (e.g. Gmail)', codePh: '6-digit email code',
      sendCode: 'Send code', sendingCode: 'Sending...', resendIn: 'Resend',
      spamHint: 'Code sent! If you do not see it in Inbox, check your Spam folder.',
      errEmail: 'Enter a valid email address', errCode: 'Enter the 6-digit code from email',
      errEmailExists: 'This email is already linked to another account',
      errCodeExpired: 'Code expired or not requested — send a new one',
      errCodeTries: 'Too many wrong attempts — request a new code',
      errMailFail: 'Failed to send email, please try again in a minute',
      errSrvWake: 'Server is waking up (~30s). Please try again.',
      nickOrEmail: 'Nickname or email',
      forgotBtn: 'Forgot password?',
      forgotTitle: 'Password Recovery',
      forgotDesc: 'Enter your account nickname — a recovery code will be sent to your registered email.',
      forgotNickPh: 'Account nickname',
      forgotSent: 'A recovery code has been sent to the linked email. Check your Inbox and Spam folder.',
      forgotNewPass: 'New password (6–32 chars)',
      forgotSubmit: 'Change Password',
      forgotOk: 'Password changed! Sign in with your new password.',
      forgotNotFound: 'Account not found',
      forgotNoEmail: 'No email is linked to this account',
      loginCodeTitle: 'Verify Sign In',
      loginCodeDesc: 'A 6-digit login code has been sent to your linked email. Check your Inbox and Spam folder.',
      loginCodeConfirm: 'Confirm Sign In',
      changePassBtn: 'Change Password',
      changePassTitle: 'Change Password',
      changePassDesc: 'Enter your current password, verify with a 6-digit code sent to your linked email, and set a new password.',
      changePassCurPh: 'Current password',
      changePassNewPh: 'New password (6–32 chars)',
      changePassSent: 'Password change code sent to your email. Check Inbox and Spam.',
      changePassSubmit: 'Save Password',
      changePassOk: 'Password changed successfully!',
      changePassWrongCur: 'Incorrect current password',
      changePassSame: 'New password matches the current one',
      deleteAccBtn: 'Delete Account',
      deleteAccTitle: 'Delete Account',
      deleteAccDesc: 'Enter the 6-digit code sent to your email to confirm account deletion. Your account, balance, and all skins will be permanently erased!',
      deleteAccSending: 'Sending confirmation code to your email...',
      deleteAccSent: 'Deletion code sent to your email. Check Inbox and Spam.',
      deleteAccConfirm: 'Delete Permanently',
      deleteAccOk: 'Account permanently deleted.',
      errRateLimit: 'Too many requests. Please wait a moment and try again.',
      bet: 'Bet', start: 'Start Game', cashout: 'Cash Out', players: 'Players in round',
      burned: 'crashed', noCoins: 'Not enough SU coins', max: 'MAX', all: 'All',
      autoOut: 'Auto Cashout', placeBet: 'Place Bet', queueNext: 'Bet Next Round', cancelQueue: 'Cancel Queued Bet',
      stepFwd: 'Step Forward', dEasy: 'Easy', dMid: 'Medium', dHard: 'Hard', dHardcore: 'Hardcore',
      roadNight: 'Night', roadDay: 'Day',
      launchFlight: 'Launch Flight', fDeck: 'Carrier deck landing!', fCrash: 'Plane splashed into ocean!',
      mDiff1: 'Dusk', mDiff2: 'Midnight', mDiff3: 'Nightmare', pickDoor: 'Pick a door on this floor', ghostHit: 'A ghost jumped out!', floor: 'Floor',
      mines: 'Mines', bombHit: 'Boom! You hit a mine',
      deal: 'Deal', hit: 'Hit', stand: 'Stand', dbl: 'Double', dealer: 'Dealer', you: 'You',
      bjWin: 'You Win!', bj21: 'BLACKJACK 21!', bjLose: 'Dealer Wins', bjPush: 'Push • Bet Refunded',
      dropBall: 'Drop Ball', rows: 'Rows',
      mLow: 'Low', mMid: 'Medium', mHigh: 'High', mSpin: 'Start Merge',
      arenaPot: 'Arena Pot', arenaJoin: 'Join Pot', arenaRoll: 'Ball is picking winner...', arenaWin: 'Winner:',
      stormSpin: 'SPIN',
      casesTitle: 'Cases', searchCases: 'Search case...', searchSkins: 'Search skin...',
      sortCheap: 'Cheapest', sortExp: 'Priciest', fast: 'Fast', open: 'Open', openFree: 'Open Free',
      readyIn: 'Ready in:', spinning: 'Spinning...', yourDrop: 'Your Drop', keep: 'Keep Item', keepAll: 'Keep All', sellFor: 'Sell for', contents: 'Case Contents',
      catAll: 'All', catFree: 'Free', catClassic: 'Classic', catCyber: 'Cyber', catElite: 'Elite', catLegend: 'Legends',
      betCoins: 'Balance', betSkin: 'Skin', yourBet: 'Your Bet', target: 'Target Item', chance: 'Chance',
      upgradeBtn: 'UPGRADE', upgWin: 'UPGRADE WON! Skin in inventory', upgBullseye: '🎯 DEAD CENTER! Bullseye hit — skin is yours!', upgNearMiss: 'So close! Millimeters away from the target...', upgFail: 'Missed the zone. Try again!', upgTargetZone: 'Win Zone', upgNoSkin: 'No skins in inventory to bet', topHiddenTag: 'Hidden from Top', topHiddenMyPos: 'Pinned at bottom',
      invTitle: 'Inventory', pcs: 'items', invVal: 'Total Value', sellAll: 'Sell All',
      sellAllMsg: 'Sell every item for SU coins?', craftBtn: 'Craft 3 to 1', craftTitle: 'Craft Contract',
      craftHint: 'Pick 3 skins to fuse into a new item', craftGo: 'Craft', craftNeed: 'Need at least 3 skins',
      sortPrice: 'Price', sortNew: 'Newest', invEmpty: 'Inventory is empty. Open a case!', toUpgrade: 'Upgrade',
      bonusesTitle: 'Bonuses & Quests', questsTitle: 'Quests for SU coins', claim: 'Claim', done: 'Done',
      refillTitle: 'Free Refill', refillDesc: 'Under 500 SU? Claim +1,000 SU for free', refillBtn: 'Claim +1,000 SU',
      dailyTitle: 'Daily Reward', dailyDesc: 'Claim +2,500 SU coins every 24 hours', dailyBtn: 'Claim +2,500 SU',
      nextIn: 'Next in:', hS: 'h', mS: 'm',
      rank: 'Rank', stCases: 'Cases', stGames: 'Games', stUpg: 'Upgrades', stCraft: 'Crafts',
      bestDrop: 'Best Drop', noDropYet: 'Open a case to set a record',
      settings: 'Settings', themeSec: 'Theme', tLight: 'White', tDark: 'Black',
      langSec: 'Language', soundSec: 'Sound & Haptics', on: 'Enabled', off: 'Muted',
      docsSec: 'Documents', offerT: 'Public Offer', privT: 'Privacy Policy', virtT: 'Simulator Rules',
      devSec: 'Developer', adminBtn: 'Admin Panel', adminUnlockedTag: 'Auto-Login Active',
      adminPrompt: 'Enter administrator access key',
      adminOpen: 'Unlock', adminErr: 'Invalid access key', adminTitle: 'ShiftUp Admin Console',
      adminHint: 'Command, e.g. help or add 5000', logout: 'Log Out', close: 'Close', confirm: 'Confirm', cancel: 'Cancel',
      serverSec: 'Multiplayer Server', serverHint: 'Server URL, e.g. wss://example.com', serverConnect: 'Connect', serverDisconnect: 'Disconnect',
      serverConnected: 'Online Server', serverOffline: 'Offline Mode', topPlayersTitle: 'Global Top Players',
      adRewardTitle: 'Rewarded Bonus', adRewardDesc: 'Watch a short video and claim +1,500 SU coins', adRewardBtn: 'Claim +1,500 SU', adRewardOk: 'Added +1,500 SU coins!',
      yandexCloudTag: 'Yandex Cloud Sync', versionTag: 'Version 1.0', yourIdLabel: 'Your ID:', idCopied: 'ID copied!', deviceLimitErr: 'An account already exists on this device', bannedTitle: 'Account Banned', bannedForever: 'Permanent', checkUnban: 'Check Unban', unbannedMsg: 'Your ban has been lifted!', stillBanned: 'Ban is still active', bannedUntil: 'Until:', bannedReason: 'Reason:',
      offerTxt: 'SHIFTUP PUBLIC OFFER & RULES\n\n1. ShiftUp is a free entertainment simulator with no real money or gambling.\n2. SU coins and skins hold zero real monetary value and cannot be bought or withdrawn.\n3. By using ShiftUp, you consent to the collection of IP address, device IMEI, and E-mail for registration, verification, and moderation.\n4. ShiftUp administration may restrict or delete accounts, or issue temporary/permanent IP bans for rule violations.\n5. Multiple accounts per device are permitted under the rule: 1 E-mail = 1 account and unique nickname.',
      privTxt: 'SHIFTUP PRIVACY POLICY\n\n1. Data we collect: ShiftUp collects and stores your IP address, device IMEI, E-mail address, nickname, game progress, and activity logs (auto-cleared every 24 hours).\n2. IMEI protection: Device IMEI is stored strictly encrypted with a unique per-account salt (AES-256-GCM + salted SHA-256).\n3. E-mail & IP storage: E-mail and IP address are stored without salt for verification codes, login, moderation, and IP ban enforcement.\n4. Passwords are never stored in plain text — they are protected with salted SHA-256 hashing.\n5. Cookies: ShiftUp uses essential cookies (theme, language, session, consent) and, only with your permission, optional analytics cookies. See our Cookie Policy for details.\n6. By checking the box at sign-up, you agree to the collection and storage of IP, IMEI, and E-mail.',
      virtTxt: 'VIRTUAL SIMULATOR RULES\n\n• Zero real-money donations or withdrawals.\n• Every account starts with 10,000 free SU coins.\n• Daily free crate, +2,500 SU daily reward, and quests.\n• Free +1,000 SU refill under 500 SU.'
    }
  };

  function getSkin(id) { return SKINS.find(s => s.id === id) || null; }

  const RAR_MULT = { COMMON: 1.0, RARE: 0.92, EPIC: 0.84, LEGENDARY: 0.72, MYTHIC: 0.56 };

  // Сбалансированные шансы кейсов: умеренный окуп (1.05x-2.2x) выпадает ощутимо чаще,
  // а супер-мифики (5x+) остаются редкими и захватывающими
  function effectiveWeight(skin, casePrice, minPoolPrice) {
    const ref = casePrice > 0 ? casePrice : Math.max(220, (minPoolPrice || 180) * 1.40);
    const ratio = skin.price / ref;
    let w;
    if (ratio <= 1.0) {
      w = 900 / Math.pow(Math.max(0.35, ratio), 0.55);
    } else if (ratio <= 2.3) {
      w = 520 / Math.pow(ratio, 1.32);
    } else {
      w = 240 / Math.pow(ratio, 1.95);
    }
    return Math.max(8.0, w * (RAR_MULT[skin.rar] || 0.75));
  }

  function dropChance(c, skin) {
    const pool = c.skins.map(getSkin).filter(Boolean);
    const minP = pool.reduce((m, x) => Math.min(m, x.price), Infinity);
    const total = pool.reduce((a, b) => a + effectiveWeight(b, c.price, minP), 0) || 1;
    return (effectiveWeight(skin, c.price, minP) * 100) / total;
  }

  function rollCase(c, luckOverride, waveMult = 1.0) {
    const pool = c.skins.map(getSkin).filter(Boolean);
    if (luckOverride && luckOverride >= 80) {
      const top = [...pool].sort((a, b) => b.price - a.price).slice(0, 2);
      return top[Math.floor(Math.random() * top.length)];
    }
    const minP = pool.reduce((m, x) => Math.min(m, x.price), Infinity);
    const refP = c.price > 0 ? c.price : Math.max(220, minP * 1.4);
    const adjW = sk => {
      const baseW = effectiveWeight(sk, c.price, minP);
      if (sk.price > refP) return Math.max(1.0, baseW * waveMult);
      return Math.max(1.0, baseW / Math.max(0.75, Math.min(1.25, waveMult)));
    };
    const total = pool.reduce((a, b) => a + adjW(b), 0);
    let r = Math.random() * total;
    for (const sk of pool) {
      r -= adjW(sk);
      if (r <= 0) return sk;
    }
    return pool[0];
  }

  function oneFakeBet(min = 40, max = 3800) {
    const nick = FAKE_NICKS[Math.floor(Math.random() * FAKE_NICKS.length)];
    const bet = Math.max(10, Math.floor((min + Math.random() * (max - min)) / 10) * 10);
    const target = 1.14 + Math.random() * Math.random() * 6.8;
    return { nick, color: AVA_COLORS[Math.floor(Math.random() * AVA_COLORS.length)], bet, target, cashed: false, burned: false, win: 0 };
  }

  function fakeBets(count = 10, min = 40, max = 3800) {
    const shuffled = [...FAKE_NICKS].sort(() => Math.random() - 0.5).slice(0, count);
    return shuffled.map(nick => {
      const bet = Math.max(10, Math.floor((min + Math.random() * (max - min)) / 10) * 10);
      const target = 1.14 + Math.random() * Math.random() * 6.8;
      return { nick, color: AVA_COLORS[Math.floor(Math.random() * AVA_COLORS.length)], bet, target, cashed: false, burned: false, win: 0 };
    }).sort((a, b) => b.bet - a.bet);
  }

  function oneLiveDrop() {
    const nick = FAKE_NICKS[Math.floor(Math.random() * FAKE_NICKS.length)];
    const color = AVA_COLORS[Math.floor(Math.random() * AVA_COLORS.length)];
    // Bias live drop feed toward cool rare/epic/legendary skins so feed feels alive like RubUp!
    const coolPool = SKINS.slice(5);
    const skin = coolPool[Math.floor(Math.random() * coolPool.length)];
    const mult = (1.3 + Math.random() * 7.5).toFixed(1);
    return { nick, color, skin, mult, win: skin.price };
  }

  function fakeTicker(count = 7) {
    return Array.from({ length: count }, () => oneLiveDrop());
  }

  return { ASSET_BASE, RARITIES, GAMES, SKINS, CASES, QUESTS, SVG, STR, getSkin, dropChance, rollCase, oneFakeBet, fakeBets, oneLiveDrop, fakeTicker };
})();
