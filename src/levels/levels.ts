import { LevelDef } from '../game/types';

export const CHAPTER_INFO: Record<
  1 | 2 | 3 | 4 | 5,
  { title: string; subtitle: string; badge: string }
> = {
  1: {
    title: 'İlk Adımlar',
    subtitle: 'Sıcak Ev & Gün Batımı',
    badge: '🏡'
  },
  2: {
    title: 'Denge ve Ağırlık',
    subtitle: 'Saat Kulesi & Makaralar',
    badge: '⚙️'
  },
  3: {
    title: 'Fırtına ve Işık',
    subtitle: 'Yağmurlu Sera & Gece',
    badge: '🌧️'
  },
  4: {
    title: 'Kalp Atışı ve Ayna',
    subtitle: 'Yıldızlı Rüya Katları',
    badge: '🌙'
  },
  5: {
    title: 'Zorlukları Aşıp Kavuşmak',
    subtitle: 'Bulutların Üstünde Şafak',
    badge: '✨'
  }
};

export const LEVELS: LevelDef[] = [
  // =========================================================
  // BÖLÜM 1-4: İLK ADIMLAR (Sıcak Ev & Gün Batımı)
  // =========================================================
  {
    id: 1,
    chapter: 1,
    chapterTitle: CHAPTER_INFO[1].title,
    title: 'İlk Köprü',
    hint: 'Alttaki düğmeye basarak üstteki köprüyü aç, sonra üstteki düğmeyle alttakine yol ver.',
    quote: 'Uzaklık ne kadar olursa olsun, ilk adımı attığımız an yol yarılanır.',
    cols: 12,
    rows: 18,
    grid: [
      '############',
      '#..........#',
      '#..........#',
      '####....#H##',
      '#........H.#',
      '#........H.#',
      '#........H.#',
      '#........H.#',
      '#........H.#',
      '##########H#',
      '#.........H#',
      '#.........H#',
      '#.........H#',
      '#.........H#',
      '#.........H#',
      '#.........H#',
      '#####^^^####',
      '############'
    ],
    spawns: {
      girl: { gx: 1, gy: 2 },
      boy: { gx: 1, gy: 15 }
    },
    meetingZone: { gx: 4, gy: 8, w: 3, h: 1 },
    plates: [
      { id: 'p1', gx: 2, gy: 15, targets: ['b1'], color: '#ff8fab' },
      { id: 'p2', gx: 8, gy: 8, targets: ['b2'], color: '#8ecae6' }
    ],
    bridges: [
      { id: 'b1', gx: 4, gy: 3, w: 4, color: '#ff8fab' },
      { id: 'b2', gx: 5, gy: 16, w: 3, color: '#8ecae6' }
    ]
  },

  {
    id: 2,
    chapter: 1,
    chapterTitle: CHAPTER_INFO[1].title,
    title: 'Karşılıklı Kapılar',
    hint: 'Kolları çekerek birbirinizin önündeki kilitli kapıları sırayla açın.',
    quote: 'Benim anahtarım senin elinde, senin yolun benim kalbimde açılır.',
    cols: 12,
    rows: 18,
    grid: [
      '############',
      '#..........#',
      '#..........#',
      '#########.##',
      '#........H.#',
      '#........H.#',
      '#........H.#',
      '#........H.#',
      '#........H.#',
      '#H#.########',
      '#H.........#',
      '#H.........#',
      '#H.........#',
      '#H.........#',
      '#H.........#',
      '#H.........#',
      '############',
      '############'
    ],
    spawns: {
      boy: { gx: 1, gy: 2 },
      girl: { gx: 10, gy: 15 }
    },
    meetingZone: { gx: 4, gy: 8, w: 3, h: 1 },
    levers: [
      { id: 'l1', gx: 3, gy: 2, targets: ['g1'], color: '#8ecae6' },
      { id: 'l2', gx: 8, gy: 15, targets: ['g2'], color: '#ff8fab' },
      { id: 'l3', gx: 8, gy: 8, targets: ['g3'], color: '#ffd166' },
      { id: 'l4', gx: 2, gy: 8, targets: ['g4'], color: '#b8e0d2' }
    ],
    gates: [
      { id: 'g1', gx: 5, gy: 13, h: 3, color: '#8ecae6' },
      { id: 'g2', gx: 6, gy: 1, h: 2, color: '#ff8fab' },
      { id: 'g3', gx: 3, gy: 7, h: 2, color: '#ffd166' },
      { id: 'g4', gx: 7, gy: 7, h: 2, color: '#b8e0d2' }
    ]
  },

  {
    id: 3,
    chapter: 1,
    chapterTitle: CHAPTER_INFO[1].title,
    title: 'Sarkıtılan İp',
    hint: 'Üstteki partner ip makaralarını (Etkileşim tuşu) aşağı sarkıtsın, alttaki köprüyü açsın.',
    quote: 'Ne zaman düşecek gibi olsam, yukarıdan uzanan elin beni tuttu.',
    cols: 12,
    rows: 18,
    grid: [
      '############',
      '#..........#',
      '#..........#',
      '####...##.##',
      '#..........#',
      '#..........#',
      '#..........#',
      '#..........#',
      '#..........#',
      '##.#########',
      '#..........#',
      '#..........#',
      '#..........#',
      '#..........#',
      '#..........#',
      '#..........#',
      '####^^^#####',
      '############'
    ],
    spawns: {
      girl: { gx: 1, gy: 2 },
      boy: { gx: 9, gy: 15 }
    },
    meetingZone: { gx: 5, gy: 8, w: 2, h: 1 },
    plates: [
      { id: 'p1', gx: 8, gy: 15, targets: ['b1'], color: '#8ecae6' },
      { id: 'p2', gx: 7, gy: 8, targets: ['b2'], color: '#ff8fab' }
    ],
    bridges: [
      { id: 'b1', gx: 4, gy: 3, w: 3, color: '#8ecae6' },
      { id: 'b2', gx: 4, gy: 16, w: 3, color: '#ff8fab' }
    ],
    ropeRolls: [
      { id: 'r1', gx: 9, gy: 2, length: 7 },
      { id: 'r2', gx: 2, gy: 8, length: 8 }
    ]
  },

  {
    id: 4,
    chapter: 1,
    chapterTitle: CHAPTER_INFO[1].title,
    title: 'Çift Kilit',
    hint: 'Orta kapıyı açmak için farklı katlardaki iki kalp mührüne aynı anda basın!',
    quote: 'İki kalp aynı anda attığında, aradaki bütün kilitler kendiliğinden çözülür.',
    cols: 12,
    rows: 18,
    grid: [
      '############',
      '#..........#',
      '#..........#',
      '#H###..#####',
      '#H.........#',
      '#H.........#',
      '#####..#####',
      '#..........#',
      '#..........#',
      '########.#H#',
      '#.........H#',
      '#.........H#',
      '#####..#####',
      '#..........#',
      '#..........#',
      '#..........#',
      '############',
      '############'
    ],
    spawns: {
      boy: { gx: 9, gy: 2 },
      girl: { gx: 2, gy: 15 }
    },
    meetingZone: { gx: 5, gy: 8, w: 2, h: 1 },
    meetingGateId: 'gMeet',
    levers: [
      { id: 'l1', gx: 2, gy: 2, targets: ['gBoy'], color: '#8ecae6' },
      { id: 'l2', gx: 9, gy: 15, targets: ['gGirl'], color: '#ff8fab' }
    ],
    gates: [
      { id: 'gBoy', gx: 5, gy: 13, h: 3, color: '#8ecae6' },
      { id: 'gGirl', gx: 4, gy: 1, h: 2, color: '#ff8fab' },
      { id: 'gMeet', gx: 4, gy: 7, h: 2, color: '#ff6b9d' }
    ],
    dualHearts: [
      { id: 'dh1', a: { gx: 3, gy: 5 }, b: { gx: 8, gy: 11 }, targetGateId: 'gMeet' }
    ],
    ropeRolls: [
      { id: 'rTop', gx: 5, gy: 5, length: 4 },
      { id: 'rBot', gx: 8, gy: 8, length: 4 }
    ]
  },

  // =========================================================
  // BÖLÜM 5-8: DENGE VE AĞIRLIK (Saat Kulesi & Makaralar)
  // =========================================================
  {
    id: 5,
    chapter: 2,
    chapterTitle: CHAPTER_INFO[2].title,
    title: 'Tahterevalli',
    hint: 'Alttaki sağ asansörde beklesin, üstteki sandığı sol asansöre itip kendi de üstüne çıksın!',
    quote: 'Hayatın yükünü birlikte omuzladığımızda en ağır teraziler bile dengelenir.',
    cols: 12,
    rows: 18,
    grid: [
      '############',
      '#..........#',
      '#..........#',
      '##..########',
      '#..........#',
      '#..........#',
      '#..........#',
      '#..........#',
      '#..........#',
      '##..####..##',
      '#..........#',
      '#..........#',
      '#..........#',
      '#..........#',
      '#..........#',
      '#..........#',
      '########..##',
      '############'
    ],
    spawns: {
      girl: { gx: 9, gy: 2 },
      boy: { gx: 5, gy: 15 }
    },
    meetingZone: { gx: 5, gy: 8, w: 2, h: 1 },
    crates: [{ id: 'c1', gx: 6, gy: 2 }],
    pulleys: [
      {
        id: 'pul1',
        a: { gx: 2, minGy: 3, maxGy: 9, startGy: 3, w: 2 },
        b: { gx: 8, minGy: 9, maxGy: 16, startGy: 16, w: 2 }
      }
    ]
  },

  {
    id: 6,
    chapter: 2,
    chapterTitle: CHAPTER_INFO[2].title,
    title: 'Yukarıdan Hediye',
    hint: 'Üstten sandığı kapaklara it; alttaki kapakları sırayla açarak sandığı düğmeye düşürsün.',
    quote: 'Bazen yukarıdan gelen küçük bir destek, aşağıdaki en büyük engeli yıkar.',
    cols: 12,
    rows: 18,
    grid: [
      '############',
      '#..........#',
      '#..........#',
      '#H###..#####',
      '#H.........#',
      '#H.........#',
      '#H###..#####',
      '#H.........#',
      '#H.........#',
      '#####..###H#',
      '#.........H#',
      '#.........H#',
      '#####..###H#',
      '#.........H#',
      '#.........H#',
      '#.........H#',
      '############',
      '############'
    ],
    spawns: {
      boy: { gx: 2, gy: 2 },
      girl: { gx: 2, gy: 15 }
    },
    meetingZone: { gx: 4, gy: 8, w: 3, h: 1 },
    crates: [{ id: 'c1', gx: 3, gy: 2 }],
    trapdoors: [
      { id: 't1', gx: 5, gy: 3, w: 2 },
      { id: 't2', gx: 5, gy: 6, w: 2 },
      { id: 't3', gx: 5, gy: 9, w: 2 },
      { id: 't4', gx: 5, gy: 12, w: 2 }
    ],
    levers: [{ id: 'l1', gx: 1, gy: 15, targets: ['t1', 't2'], color: '#ffd166' }],
    plates: [
      { id: 'pDrop', gx: 8, gy: 15, targets: ['t3', 't4'], color: '#8ecae6' },
      { id: 'pGate', gx: 3, gy: 15, targets: ['gBoy', 'gGirl'], color: '#ff8fab' }
    ],
    gates: [
      { id: 'gBoy', gx: 8, gy: 7, h: 2, color: '#ff8fab' },
      { id: 'gGirl', gx: 9, gy: 13, h: 3, color: '#ff8fab' }
    ]
  },

  {
    id: 7,
    chapter: 2,
    chapterTitle: CHAPTER_INFO[2].title,
    title: 'Zamanlı Çarklar',
    hint: 'Zamanlı saat düğmeleri 5.5 saniye boyunca yol açar; biri basarken diğeri koşsun!',
    quote: 'Zaman akıp giderken bile doğru anda yan yana durmayı bildik.',
    cols: 12,
    rows: 18,
    grid: [
      '############',
      '#..........#',
      '#..........#',
      '##.#########',
      '#..........#',
      '#..........#',
      '#########.##',
      '#..........#',
      '#..........#',
      '###.######H#',
      '#.........H#',
      '#.........H#',
      '#######.##.#',
      '#..........#',
      '#..........#',
      '#..........#',
      '####^^^#####',
      '############'
    ],
    spawns: {
      girl: { gx: 9, gy: 2 },
      boy: { gx: 1, gy: 15 }
    },
    meetingZone: { gx: 5, gy: 8, w: 2, h: 1 },
    timedSwitches: [
      { id: 'ts1', gx: 4, gy: 2, targets: ['bBot'], duration: 5.5, color: '#ffd166' },
      { id: 'ts2', gx: 8, gy: 11, targets: ['gMid', 'bTop'], duration: 5.5, color: '#8ecae6' }
    ],
    bridges: [
      { id: 'bBot', gx: 4, gy: 16, w: 3, color: '#ffd166' },
      { id: 'bTop', gx: 7, gy: 12, w: 1, color: '#8ecae6' }
    ],
    gates: [{ id: 'gMid', gx: 4, gy: 7, h: 2, color: '#8ecae6' }],
    ropeRolls: [
      { id: 'r1', gx: 2, gy: 2, length: 4, initialUnrolled: true },
      { id: 'r2', gx: 9, gy: 5, length: 4, initialUnrolled: true },
      { id: 'r3', gx: 3, gy: 8, length: 4, initialUnrolled: true }
    ]
  },

  {
    id: 8,
    chapter: 2,
    chapterTitle: CHAPTER_INFO[2].title,
    title: 'Büyük Saat',
    hint: 'Sandığı kapaktan makara kefesine düşür, diğer kefeden yüksel ve zamanlı kapıyı aç!',
    quote: 'Bütün dişliler senin gülüşünle dönüyor, bütün yollar sana çıkıyor.',
    cols: 12,
    rows: 18,
    grid: [
      '############',
      '#..........#',
      '#..........#',
      '####..######',
      '#..........#',
      '#..........#',
      '###..#######',
      '#..........#',
      '#..........#',
      '###..###..##',
      '#..........#',
      '#..........#',
      '#..........#',
      '#..........#',
      '#..........#',
      '#..........#',
      '########..##',
      '############'
    ],
    spawns: {
      boy: { gx: 8, gy: 2 },
      girl: { gx: 2, gy: 15 }
    },
    meetingZone: { gx: 5, gy: 8, w: 2, h: 1 },
    meetingGateId: 'gClock',
    crates: [{ id: 'c1', gx: 7, gy: 2 }],
    trapdoors: [
      { id: 't1', gx: 4, gy: 3, w: 2 }
    ],
    levers: [{ id: 'l1', gx: 1, gy: 15, targets: ['t1'], color: '#ffd166' }],
    pulleys: [
      {
        id: 'pulClock',
        a: { gx: 3, minGy: 6, maxGy: 9, startGy: 6, w: 2 },
        b: { gx: 8, minGy: 9, maxGy: 16, startGy: 16, w: 2 }
      }
    ],
    timedSwitches: [{ id: 'ts1', gx: 10, gy: 8, targets: ['gClock'], duration: 6.0, color: '#ff6b9d' }],
    gates: [{ id: 'gClock', gx: 4, gy: 7, h: 2, color: '#ff6b9d' }]
  },

  // =========================================================
  // BÖLÜM 9-12: FIRTINA VE IŞIK (Yağmurlu Sera & Gece)
  // =========================================================
  {
    id: 9,
    chapter: 3,
    chapterTitle: CHAPTER_INFO[3].title,
    title: 'Rüzgarın Kanatları',
    hint: 'Üstten hava akımını çalıştır ki alttaki partner rüzgarla yukarı süzülsün!',
    quote: 'Sen arkamdan estiğinde en dik yokuşlar bile bana kanat oldu.',
    cols: 12,
    rows: 18,
    grid: [
      '############',
      '#..........#',
      '#..........#',
      '#########.##',
      '#..........#',
      '#..........#',
      '###.########',
      '#..........#',
      '#..........#',
      '##..########',
      '#..........#',
      '#..........#',
      '#..........#',
      '#..........#',
      '#..........#',
      '#..........#',
      '############',
      '############'
    ],
    spawns: {
      girl: { gx: 2, gy: 2 },
      boy: { gx: 8, gy: 15 }
    },
    meetingZone: { gx: 5, gy: 8, w: 2, h: 1 },
    plates: [
      { id: 'pFan', gx: 3, gy: 2, targets: ['fan1'], color: '#8ecae6' },
      { id: 'pGate', gx: 4, gy: 8, targets: ['gTop', 'gMid'], color: '#ff8fab' }
    ],
    fans: [{ id: 'fan1', gx: 2, gy: 15, height: 8 }],
    gates: [
      { id: 'gTop', gx: 8, gy: 1, h: 2, color: '#ff8fab' },
      { id: 'gMid', gx: 7, gy: 7, h: 2, color: '#ff8fab' }
    ],
    ropeRolls: [
      { id: 'r1', gx: 9, gy: 2, length: 4, initialUnrolled: true },
      { id: 'r2', gx: 3, gy: 5, length: 4, initialUnrolled: true }
    ]
  },

  {
    id: 10,
    chapter: 3,
    chapterTitle: CHAPTER_INFO[3].title,
    title: 'Karanlıkta Fenerim',
    hint: 'Üstteki feneri rayda iterek aşağıdaki karanlığı aydınlat; ışık değen çiçekler köprü olur!',
    quote: 'Zifiri karanlıkta bile yolumu gösteren tek ışık hep sendin.',
    cols: 12,
    rows: 18,
    grid: [
      '############',
      '#..........#',
      '#..........#',
      '##########.#',
      '#.........H#',
      '#.........H#',
      '#.........H#',
      '#.........H#',
      '#.........H#',
      '##########.#',
      '#.........H#',
      '#.........H#',
      '#.........H#',
      '#.........H#',
      '#.........H#',
      '#.........H#',
      '###^^#^^####',
      '############'
    ],
    spawns: {
      boy: { gx: 1, gy: 2 },
      girl: { gx: 1, gy: 15 }
    },
    meetingZone: { gx: 5, gy: 8, w: 2, h: 1 },
    darkZones: [{ gx: 1, gy: 7, w: 10, h: 10 }],
    spotlights: [{ id: 'sp1', gx: 2, gy: 2, minGx: 2, maxGx: 9, range: 15 }],
    lightBridges: [
      { id: 'lb1', gx: 3, gy: 16, w: 2 },
      { id: 'lb2', gx: 6, gy: 16, w: 2 }
    ],
    levers: [{ id: 'l1', gx: 8, gy: 8, targets: ['gBoy'], color: '#ffd166' }],
    gates: [{ id: 'gBoy', gx: 9, gy: 1, h: 2, color: '#ffd166' }]
  },

  {
    id: 11,
    chapter: 3,
    chapterTitle: CHAPTER_INFO[3].title,
    title: 'Yağmurda Şemsiye',
    hint: 'Kırılgan camlara basınca hızla koş! Fırtına vanasının üstünde durarak alttakine siper ol.',
    quote: 'Dışarıda fırtına kopsa da senin kanatlarının altı hep sıcacık.',
    cols: 12,
    rows: 18,
    grid: [
      '############',
      '#..........#',
      '#..........#',
      '##.#########',
      '#..........#',
      '#..........#',
      '####...##H##',
      '#........H.#',
      '#........H.#',
      '##.####..#H#',
      '#.........H#',
      '#.........H#',
      '#H#....#####',
      '#H.........#',
      '#H.........#',
      '#H.........#',
      '############',
      '############'
    ],
    spawns: {
      girl: { gx: 1, gy: 2 },
      boy: { gx: 9, gy: 15 }
    },
    meetingZone: { gx: 4, gy: 8, w: 3, h: 1 },
    fragiles: [
      { id: 'fr1', gx: 4, gy: 6, w: 3 },
      { id: 'fr2', gx: 7, gy: 9, w: 2 }
    ],
    windHazards: [
      { id: 'wh1', gx: 3, gy: 10, w: 5, h: 2, dir: -1, shieldId: 'sv1' }
    ],
    shieldValves: [{ id: 'sv1', gx: 8, gy: 5, holdMode: true }],
    levers: [{ id: 'l1', gx: 9, gy: 11, targets: ['gGirl'], color: '#8ecae6' }],
    gates: [{ id: 'gGirl', gx: 7, gy: 7, h: 2, color: '#8ecae6' }],
    ropeRolls: [
      { id: 'r1', gx: 2, gy: 2, length: 4, initialUnrolled: true },
      { id: 'r2', gx: 2, gy: 8, length: 4, initialUnrolled: true }
    ]
  },

  {
    id: 12,
    chapter: 3,
    chapterTitle: CHAPTER_INFO[3].title,
    title: 'Fırtına Sonrası',
    hint: 'Işık, rüzgar ve kırılgan camlar bir arada: feneri kaydır, rüzgarı kes ve sırayla ilerleyin.',
    quote: 'Her yağmurun ardından gökyüzümüzü aydınlatan gökkuşağı biziz.',
    cols: 12,
    rows: 18,
    grid: [
      '############',
      '#..........#',
      '#..........#',
      '########.###',
      '#..........#',
      '#..........#',
      '##.#########',
      '#..........#',
      '#..........#',
      '#########.##',
      '#..........#',
      '#..........#',
      '###.#####.##',
      '#..........#',
      '#..........#',
      '#..........#',
      '###^^^######',
      '############'
    ],
    spawns: {
      boy: { gx: 1, gy: 2 },
      girl: { gx: 1, gy: 15 }
    },
    meetingZone: { gx: 5, gy: 8, w: 2, h: 1 },
    darkZones: [{ gx: 1, gy: 10, w: 10, h: 7 }],
    spotlights: [{ id: 'sp1', gx: 2, gy: 2, minGx: 2, maxGx: 7, range: 15 }],
    lightBridges: [{ id: 'lb1', gx: 3, gy: 16, w: 3 }],
    fragiles: [{ id: 'fr1', gx: 7, gy: 6, w: 2 }],
    windHazards: [{ id: 'wh1', gx: 4, gy: 10, w: 4, h: 2, dir: -1, shieldId: 'sv1' }],
    shieldValves: [{ id: 'sv1', gx: 5, gy: 5, holdMode: true }],
    fans: [{ id: 'f1', gx: 9, gy: 15, height: 7 }],
    plates: [{ id: 'pFan', gx: 9, gy: 5, targets: ['f1'], color: '#8ecae6' }],
    levers: [{ id: 'l1', gx: 8, gy: 8, targets: ['g1'], color: '#ffd166' }],
    gates: [{ id: 'g1', gx: 3, gy: 7, h: 2, color: '#ffd166' }],
    ropeRolls: [
      { id: 'r1', gx: 8, gy: 2, length: 4, initialUnrolled: true },
      { id: 'r2', gx: 2, gy: 5, length: 4, initialUnrolled: true }
    ]
  },

  // =========================================================
  // BÖLÜM 13-16: KALP ATIŞI VE AYNA (Yıldızlı Rüya Katları)
  // =========================================================
  {
    id: 13,
    chapter: 4,
    chapterTitle: CHAPTER_INFO[4].title,
    title: 'Kalp Atışı',
    hint: 'Herhangi biriniz zıplayınca pembe ve mavi bloklar yer değiştirir! Ritim tutup yürüyün.',
    quote: 'İkimizin kalp atışı aynı ritme girdiğinde adımlarımız kendiliğinden uyuştu.',
    cols: 12,
    rows: 18,
    grid: [
      '############',
      '#..........#',
      '#..........#',
      '###.....####',
      '#..........#',
      '#..........#',
      '##########.#',
      '#..........#',
      '#..........#',
      '#H#......###',
      '#H.........#',
      '#H.........#',
      '##########.#',
      '#..........#',
      '#..........#',
      '#..........#',
      '###^^^^^^###',
      '############'
    ],
    spawns: {
      girl: { gx: 1, gy: 2 },
      boy: { gx: 1, gy: 15 }
    },
    meetingZone: { gx: 9, gy: 8, w: 2, h: 1 },
    beatBlocks: [
      // Bottom floor crossing (pink -> blue -> pink)
      { id: 'bb1', gx: 3, gy: 16, w: 2, group: 'pink' },
      { id: 'bb2', gx: 5, gy: 16, w: 2, group: 'blue' },
      { id: 'bb3', gx: 7, gy: 16, w: 2, group: 'pink' },
      // Top floor crossing
      { id: 'bb4', gx: 3, gy: 3, w: 2, group: 'pink' },
      { id: 'bb5', gx: 5, gy: 3, w: 3, group: 'blue' },
      // Middle floor final bridge
      { id: 'bb6', gx: 3, gy: 9, w: 3, group: 'pink' },
      { id: 'bb7', gx: 6, gy: 9, w: 3, group: 'blue' }
    ],
    ropeRolls: [
      { id: 'r1', gx: 10, gy: 5, length: 4, initialUnrolled: true },
      { id: 'r2', gx: 10, gy: 11, length: 5, initialUnrolled: true }
    ]
  },

  {
    id: 14,
    chapter: 4,
    chapterTitle: CHAPTER_INFO[4].title,
    title: 'Yıldız Kapısı',
    hint: 'Sandığı ve kendinizi yıldız portallarından ışınlayarak engelleri aşın.',
    quote: 'Yıldızlar arası mesafe bile bizi ayırmaya yetmedi.',
    cols: 12,
    rows: 18,
    grid: [
      '############',
      '#..........#',
      '#..........#',
      '#########.##',
      '#..........#',
      '#..........#',
      '#########.##',
      '#..........#',
      '#..........#',
      '############',
      '#..........#',
      '#..........#',
      '############',
      '#..........#',
      '#..........#',
      '#..........#',
      '############',
      '############'
    ],
    spawns: {
      boy: { gx: 1, gy: 2 },
      girl: { gx: 6, gy: 15 }
    },
    meetingZone: { gx: 5, gy: 8, w: 2, h: 1 },
    crates: [{ id: 'c1', gx: 4, gy: 2 }],
    portals: [
      { id: 'pt1', a: { gx: 10, gy: 2 }, b: { gx: 1, gy: 15 }, color: '#cdb4db' },
      { id: 'pt2', a: { gx: 10, gy: 15 }, b: { gx: 1, gy: 8 }, color: '#8ecae6' },
      { id: 'pt3', a: { gx: 10, gy: 8 }, b: { gx: 8, gy: 8 }, color: '#ff8fab' }
    ],
    plates: [
      { id: 'p1', gx: 4, gy: 15, targets: ['gPort'], color: '#cdb4db' },
      { id: 'p2', gx: 3, gy: 8, targets: ['gBoy'], color: '#8ecae6' }
    ],
    gates: [
      { id: 'gPort', gx: 9, gy: 13, h: 3, color: '#cdb4db' },
      { id: 'gBoy', gx: 8, gy: 1, h: 2, color: '#8ecae6' }
    ],
    ropeRolls: [{ id: 'rFinal', gx: 9, gy: 2, length: 7, initialUnrolled: true }]
  },

  {
    id: 15,
    chapter: 4,
    chapterTitle: CHAPTER_INFO[4].title,
    title: 'Ters Dünya',
    hint: 'Yerçekimi kristaline dokunup tavanda yürüyün; tavan düğmeleriyle yolu açın!',
    quote: 'Dünya baş aşağı dönse bile benim yönüm hep senin olduğun tarafa bakar.',
    cols: 12,
    rows: 18,
    grid: [
      '############',
      '#..........#',
      '#..........#',
      '#########.H#',
      '#.........H#',
      '#.........H#',
      '#######...H#',
      '#..........#',
      '#..........#',
      '#.##########',
      '#..........#',
      '#..........#',
      '#########.H#',
      '#.........H#',
      '#.........H#',
      '#.........H#',
      '###^^^######',
      '############'
    ],
    spawns: {
      girl: { gx: 1, gy: 2 },
      boy: { gx: 1, gy: 15 }
    },
    meetingZone: { gx: 5, gy: 8, w: 2, h: 1 },
    gravityCrystals: [
      { id: 'gc1', gx: 3, gy: 2 },
      { id: 'gc2', gx: 8, gy: 1 },
      { id: 'gc3', gx: 7, gy: 11 },
      { id: 'gc4', gx: 2, gy: 7 }
    ],
    plates: [
      { id: 'pCeil1', gx: 6, gy: 1, targets: ['bBot'], color: '#ff8fab', ceiling: true },
      { id: 'pCeil2', gx: 5, gy: 10, targets: ['gMid'], color: '#8ecae6', ceiling: true }
    ],
    bridges: [{ id: 'bBot', gx: 3, gy: 16, w: 3, color: '#ff8fab' }],
    gates: [{ id: 'gMid', gx: 4, gy: 7, h: 2, color: '#8ecae6' }]
  },

  {
    id: 16,
    chapter: 4,
    chapterTitle: CHAPTER_INFO[4].title,
    title: 'Rüya Labirenti',
    hint: 'Portallar, ritim blokları ve ters yerçekimi: rüyalar katında birbirinizi bulun.',
    quote: 'Her rüyanın sonunda gözlerimi açtığımda yine seni buldum.',
    cols: 12,
    rows: 18,
    grid: [
      '############',
      '#..........#',
      '#..........#',
      '#####..#####',
      '#..........#',
      '#..........#',
      '###.########',
      '#..........#',
      '#..........#',
      '###......###',
      '#..........#',
      '#..........#',
      '#######.##.#',
      '#..........#',
      '#..........#',
      '#..........#',
      '###^^^^^^###',
      '############'
    ],
    spawns: {
      boy: { gx: 1, gy: 2 },
      girl: { gx: 1, gy: 15 }
    },
    meetingZone: { gx: 9, gy: 8, w: 2, h: 1 },
    gravityCrystals: [
      { id: 'gc1', gx: 2, gy: 2 },
      { id: 'gc2', gx: 8, gy: 1 }
    ],
    portals: [{ id: 'pt1', a: { gx: 10, gy: 2 }, b: { gx: 1, gy: 8 }, color: '#cdb4db' }],
    beatBlocks: [
      { id: 'bb1', gx: 3, gy: 16, w: 3, group: 'pink' },
      { id: 'bb2', gx: 6, gy: 16, w: 3, group: 'blue' },
      { id: 'bb3', gx: 3, gy: 9, w: 3, group: 'blue' },
      { id: 'bb4', gx: 6, gy: 9, w: 3, group: 'pink' }
    ],
    plates: [{ id: 'p1', gx: 5, gy: 1, targets: ['gFinal'], color: '#cdb4db', ceiling: true }],
    gates: [{ id: 'gFinal', gx: 8, gy: 7, h: 2, color: '#cdb4db' }],
    ropeRolls: [{ id: 'r1', gx: 10, gy: 11, length: 5, initialUnrolled: true }]
  },

  // =========================================================
  // BÖLÜM 17-20: ZORLUKLARI AŞIP KAVUŞMAK (Bulutların Üstünde Şafak)
  // =========================================================
  {
    id: 17,
    chapter: 5,
    chapterTitle: CHAPTER_INFO[5].title,
    title: 'Senin Yankın',
    hint: 'Yankı taşında Etkileşime basıp 4 saniyelik hareketini kaydet; hayaletin düğmeye bassın!',
    quote: 'Yanında olmadığım anlarda bile sevgimin yankısı yolunu açar.',
    cols: 12,
    rows: 18,
    grid: [
      '############',
      '#..........#',
      '#..........#',
      '#########.##',
      '#........H.#',
      '#........H.#',
      '#########.##',
      '#..........#',
      '#..........#',
      '##.#######H#',
      '#.........H#',
      '#.........H#',
      '#######.##.#',
      '#..........#',
      '#..........#',
      '#..........#',
      '###^^^######',
      '############'
    ],
    spawns: {
      girl: { gx: 1, gy: 2 },
      boy: { gx: 1, gy: 15 }
    },
    meetingZone: { gx: 5, gy: 8, w: 2, h: 1 },
    echoPads: [{ id: 'ep1', gx: 5, gy: 2 }],
    plates: [
      { id: 'pEcho', gx: 2, gy: 2, targets: ['gTop', 'bBot'], color: '#b8e0d2' },
      { id: 'pMid', gx: 8, gy: 8, targets: ['gMid'], color: '#ff8fab' }
    ],
    bridges: [{ id: 'bBot', gx: 3, gy: 16, w: 3, color: '#b8e0d2' }],
    gates: [
      { id: 'gTop', gx: 8, gy: 1, h: 2, color: '#b8e0d2' },
      { id: 'gMid', gx: 3, gy: 7, h: 2, color: '#ff8fab' }
    ],
    ropeRolls: [
      { id: 'r1', gx: 7, gy: 11, length: 5, initialUnrolled: true },
      { id: 'r2', gx: 2, gy: 8, length: 4, initialUnrolled: true }
    ]
  },

  {
    id: 18,
    chapter: 5,
    chapterTitle: CHAPTER_INFO[5].title,
    title: 'Kalp Bağı',
    hint: 'Işık ipi sizi birbirinize bağlar! Üstteki yürüyüp alttakini uçurumun karşısına taşısın.',
    quote: 'Aramızdaki görünmez bağ, düşeceğim dediğim her uçurumu köprüye çevirdi.',
    cols: 12,
    rows: 18,
    grid: [
      '############',
      '#..........#',
      '#..........#',
      '##.#########',
      '#..........#',
      '#..........#',
      '##########.#',
      '#..........#',
      '#..........#',
      '#H##....####',
      '#H.........#',
      '#H.........#',
      '#H##########',
      '#..........#',
      '#..........#',
      '#..........#',
      '############',
      '############'
    ],
    spawns: {
      boy: { gx: 1, gy: 2 },
      girl: { gx: 2, gy: 15 }
    },
    meetingZone: { gx: 9, gy: 8, w: 2, h: 1 },
    tetherZones: [{ gx: 2, gy: 4, w: 8, h: 12, maxDistTiles: 4.3 }],
    levers: [{ id: 'l1', gx: 8, gy: 8, targets: ['gTop'], color: '#ff8fab' }],
    gates: [{ id: 'gTop', gx: 9, gy: 4, h: 2, color: '#ff8fab' }],
    ropeRolls: [
      { id: 'r1', gx: 2, gy: 2, length: 4, initialUnrolled: true },
      { id: 'r2', gx: 10, gy: 5, length: 4, initialUnrolled: true },
      { id: 'r3', gx: 1, gy: 8, length: 8, initialUnrolled: true }
    ]
  },

  {
    id: 19,
    chapter: 5,
    chapterTitle: CHAPTER_INFO[5].title,
    title: 'Son İki Adım',
    hint: 'Rüzgarla yüksel, ritim bloklarından geç ve şafak kapısı için son iki mühre aynı anda bas!',
    quote: 'Zorluklar büyüdükçe bizim el ele tutuşumuz da büyüdü.',
    cols: 12,
    rows: 18,
    grid: [
      '############',
      '#..........#',
      '#..........#',
      '##.#..######',
      '#..........#',
      '#..........#',
      '##.#########',
      '#..........#',
      '#..........#',
      '###..##...##',
      '#..........#',
      '#..........#',
      '#########.##',
      '#..........#',
      '#..........#',
      '#..........#',
      '###^^^######',
      '############'
    ],
    spawns: {
      girl: { gx: 9, gy: 2 },
      boy: { gx: 1, gy: 15 }
    },
    meetingZone: { gx: 5, gy: 8, w: 2, h: 1 },
    meetingGateId: 'gDawn',
    plates: [{ id: 'pFan', gx: 8, gy: 2, targets: ['f1'], color: '#8ecae6' }],
    fans: [{ id: 'f1', gx: 9, gy: 15, height: 5 }],
    beatBlocks: [
      { id: 'bb1', gx: 3, gy: 16, w: 3, group: 'pink' },
      { id: 'bb2', gx: 3, gy: 9, w: 2, group: 'blue' },
      { id: 'bb3', gx: 7, gy: 9, w: 2, group: 'pink' }
    ],
    timedSwitches: [{ id: 'ts1', gx: 7, gy: 11, targets: ['bMid'], duration: 6.0, color: '#ffd166' }],
    bridges: [{ id: 'bMid', gx: 4, gy: 3, w: 2, color: '#ffd166' }],
    dualHearts: [{ id: 'dh1', a: { gx: 3, gy: 5 }, b: { gx: 8, gy: 11 }, targetGateId: 'gDawn' }],
    gates: [{ id: 'gDawn', gx: 4, gy: 7, h: 2, color: '#ff6b9d' }],
    ropeRolls: [
      { id: 'r1', gx: 2, gy: 2, length: 7, initialUnrolled: true },
      { id: 'r2', gx: 9, gy: 8, length: 4, initialUnrolled: true }
    ]
  },

  {
    id: 20,
    chapter: 5,
    chapterTitle: CHAPTER_INFO[5].title,
    title: 'Büyük Kavuşma',
    hint: '7 katlı final kulesi! Işık, sandık, makara, ritim ve son kalp mührüyle ortada buluşun!',
    quote: 'Bütün zorlukları birlikte aştık; artık bu dünyanın ortasında birbirimizin evindeyiz.',
    cols: 12,
    rows: 22,
    grid: [
      '############',
      '#..........#',
      '#..........#',
      '####..######',
      '#..........#',
      '#..........#',
      '##..##.#####',
      '#..........#',
      '#..........#',
      '##..##.#####',
      '#..........#',
      '#..........#',
      '##...##...##',
      '#..........#',
      '#..........#',
      '###.####..H#',
      '#.........H#',
      '#.........H#',
      '#####..#...#',
      '#.........H#',
      '###^^###..##',
      '############'
    ],
    spawns: {
      boy: { gx: 8, gy: 2 },
      girl: { gx: 1, gy: 19 }
    },
    meetingZone: { gx: 5, gy: 11, w: 2, h: 1 },
    meetingGateId: 'gGrand',
    darkZones: [{ gx: 1, gy: 16, w: 10, h: 5 }],
    spotlights: [{ id: 'sp1', gx: 2, gy: 2, minGx: 2, maxGx: 7, range: 19 }],
    lightBridges: [{ id: 'lb1', gx: 3, gy: 20, w: 2 }],
    crates: [{ id: 'c1', gx: 7, gy: 2 }],
    trapdoors: [
      { id: 't1', gx: 4, gy: 3, w: 2 }
    ],
    levers: [{ id: 'l1', gx: 7, gy: 19, targets: ['t1'], color: '#ffd166' }],
    pulleys: [
      {
        id: 'pulGrand',
        a: { gx: 2, minGy: 6, maxGy: 12, startGy: 6, w: 2 },
        b: { gx: 8, minGy: 12, maxGy: 20, startGy: 20, w: 2 }
      }
    ],
    beatBlocks: [
      { id: 'bb1', gx: 4, gy: 12, w: 1, group: 'pink' },
      { id: 'bb2', gx: 7, gy: 12, w: 1, group: 'blue' }
    ],
    fans: [{ id: 'f1', gx: 9, gy: 17, height: 6 }],
    plates: [{ id: 'pFan', gx: 9, gy: 8, targets: ['f1'], color: '#8ecae6' }],
    dualHearts: [{ id: 'dhGrand', a: { gx: 2, gy: 8 }, b: { gx: 7, gy: 14 }, targetGateId: 'gGrand' }],
    gates: [{ id: 'gGrand', gx: 4, gy: 10, h: 2, color: '#ff6b9d' }],
    ropeRolls: [
      { id: 'r1', gx: 6, gy: 5, length: 4, initialUnrolled: true },
      { id: 'r2', gx: 3, gy: 14, length: 4, initialUnrolled: true }
    ]
  }
];

export function getLevelById(id: number): LevelDef {
  return LEVELS.find((l) => l.id === id) ?? LEVELS[0];
}
