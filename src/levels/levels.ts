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
  // BÖLÜM 1-4: İLK ADIMLAR (5 Katlı Kuleler)
  // =========================================================
  {
    id: 1,
    chapter: 1,
    chapterTitle: CHAPTER_INFO[1].title,
    title: 'İlk Köprü',
    hint: 'Köprüleri ve kapıları sırayla birbirinize açarak 5 katlı kulenin ortasında buluşun.',
    quote: 'Uzaklık ne kadar olursa olsun, ilk adımı attığımız an yol yarılanır.',
    cols: 12,
    rows: 18,
    grid: [
      '############',
      '#..........#',
      '#..........#',
      '####...###H#',
      '#.........H#',
      '#.........H#',
      '#H##########',
      '#H.........#',
      '#H.........#',
      '#########H##',
      '#........H.#',
      '#........H.#',
      '##########H#',
      '#.........H#',
      '#.........H#',
      '#.........H#',
      '######^^####',
      '############'
    ],
    spawns: {
      girl: { gx: 1, gy: 2 },
      boy: { gx: 1, gy: 15 }
    },
    meetingZone: { gx: 5, gy: 8, w: 2, h: 1 },
    plates: [
      { id: 'p1', gx: 3, gy: 15, targets: ['b1'], color: '#8ecae6' },
      { id: 'p2', gx: 6, gy: 5, targets: ['bBot'], color: '#ff8fab' },
      { id: 'p4', gx: 3, gy: 8, targets: ['gBoy'], color: '#ff8fab' }
    ],
    levers: [
      { id: 'l1', gx: 2, gy: 11, targets: ['gGirl'], color: '#8ecae6' }
    ],
    bridges: [
      { id: 'b1', gx: 4, gy: 3, w: 3, color: '#8ecae6' },
      { id: 'bBot', gx: 6, gy: 16, w: 2, color: '#ff8fab' }
    ],
    gates: [
      { id: 'gGirl', gx: 2, gy: 4, h: 2, color: '#8ecae6' },
      { id: 'gBoy', gx: 8, gy: 7, h: 2, color: '#ff8fab' }
    ]
  },

  {
    id: 2,
    chapter: 1,
    chapterTitle: CHAPTER_INFO[1].title,
    title: 'Kilit ve Kollar',
    hint: 'Her katta bir kol diğerinin kilitli kapısını açar; sırayla tırmanıp ortada kavuşun!',
    quote: 'Senin elinin değdiği her kilit, benim yolumu aydınlatan bir kapıya dönüşür.',
    cols: 12,
    rows: 18,
    grid: [
      '############',
      '#..........#',
      '#..........#',
      '####..####H#',
      '#.........H#',
      '#.........H#',
      '#H##########',
      '#H.........#',
      '#H.........#',
      '##########H#',
      '#.........H#',
      '#.........H#',
      '#H##########',
      '#H.........#',
      '#H.........#',
      '#H.........#',
      '############',
      '############'
    ],
    spawns: {
      girl: { gx: 1, gy: 2 },
      boy: { gx: 10, gy: 15 }
    },
    meetingZone: { gx: 5, gy: 8, w: 2, h: 1 },
    levers: [
      { id: 'l1', gx: 3, gy: 2, targets: ['b1'], color: '#ff8fab' },
      { id: 'l2', gx: 9, gy: 2, targets: ['gBot'], color: '#ff8fab' },
      { id: 'l3', gx: 2, gy: 15, targets: ['gGirl1'], color: '#8ecae6' },
      { id: 'l4', gx: 3, gy: 5, targets: ['gBoy2'], color: '#ff8fab' },
      { id: 'l5', gx: 9, gy: 11, targets: ['gMeetL'], color: '#8ecae6' },
      { id: 'l6', gx: 4, gy: 8, targets: ['gMeetR'], color: '#ff8fab' }
    ],
    bridges: [{ id: 'b1', gx: 4, gy: 3, w: 2, color: '#ff8fab' }],
    gates: [
      { id: 'gBot', gx: 6, gy: 13, h: 3, color: '#ff8fab' },
      { id: 'gGirl1', gx: 4, gy: 4, h: 2, color: '#8ecae6' },
      { id: 'gBoy2', gx: 8, gy: 10, h: 2, color: '#ff8fab' },
      { id: 'gMeetL', gx: 3, gy: 7, h: 2, color: '#8ecae6' },
      { id: 'gMeetR', gx: 8, gy: 7, h: 2, color: '#ff8fab' }
    ]
  },

  {
    id: 3,
    chapter: 1,
    chapterTitle: CHAPTER_INFO[1].title,
    title: 'İp Merdivenler',
    hint: 'Yukarıdaki katlardan ipleri çözüp birbirinize sarkıtın ve köprüleri açın!',
    quote: 'Sen yukarıdan elini uzattığında tırmanamayacağım yükseklik yok.',
    cols: 13,
    rows: 18,
    grid: [
      '#############',
      '#...........#',
      '#...........#',
      '#####...###.#',
      '#...........#',
      '#...........#',
      '##.##########',
      '#...........#',
      '#...........#',
      '##########.##',
      '#...........#',
      '#...........#',
      '###########H#',
      '#..........H#',
      '#..........H#',
      '#..........H#',
      '######^^^####',
      '#############'
    ],
    spawns: {
      girl: { gx: 1, gy: 2 },
      boy: { gx: 1, gy: 15 }
    },
    meetingZone: { gx: 5, gy: 8, w: 3, h: 1 },
    plates: [
      { id: 'p1', gx: 3, gy: 15, targets: ['b1'], color: '#8ecae6' },
      { id: 'p2', gx: 4, gy: 5, targets: ['bBot'], color: '#ff8fab' }
    ],
    bridges: [
      { id: 'b1', gx: 5, gy: 3, w: 3, color: '#8ecae6' },
      { id: 'bBot', gx: 6, gy: 16, w: 3, color: '#ff8fab' }
    ],
    ropeRolls: [
      { id: 'r1', gx: 11, gy: 2, length: 4 },
      { id: 'r2', gx: 2, gy: 5, length: 4 },
      { id: 'r3', gx: 10, gy: 8, length: 4 }
    ]
  },

  {
    id: 4,
    chapter: 1,
    chapterTitle: CHAPTER_INFO[1].title,
    title: 'Çift Kilit',
    hint: 'İki farklı katta aynı anda çift kalp mühürlerine basarak orta geçitleri açın!',
    quote: 'İki kalp aynı anda attığında, aradaki bütün kilitler kendiliğinden çözülür.',
    cols: 13,
    rows: 18,
    grid: [
      '#############',
      '#...........#',
      '#...........#',
      '#H###########',
      '#H..........#',
      '#H..........#',
      '###########H#',
      '#..........H#',
      '#..........H#',
      '#H###########',
      '#H..........#',
      '#H..........#',
      '###########H#',
      '#..........H#',
      '#..........H#',
      '#..........H#',
      '#############',
      '#############'
    ],
    spawns: {
      boy: { gx: 11, gy: 2 },
      girl: { gx: 2, gy: 15 }
    },
    meetingZone: { gx: 6, gy: 8, w: 2, h: 1 },
    meetingGateId: 'gMeet',
    levers: [
      { id: 'l1', gx: 9, gy: 2, targets: ['gGirl'], color: '#8ecae6' },
      { id: 'l2', gx: 10, gy: 15, targets: ['gBoy'], color: '#ff8fab' }
    ],
    gates: [
      { id: 'gGirl', gx: 5, gy: 13, h: 3, color: '#8ecae6' },
      { id: 'gBoy', gx: 6, gy: 4, h: 2, color: '#ff8fab' },
      { id: 'gMid', gx: 4, gy: 7, h: 2, color: '#ffd166' },
      { id: 'gMeet', gx: 8, gy: 7, h: 2, color: '#ff6b9d' }
    ],
    dualHearts: [
      { id: 'dh1', a: { gx: 3, gy: 5 }, b: { gx: 9, gy: 11 }, targetGateId: 'gMid' },
      { id: 'dh2', a: { gx: 5, gy: 8 }, b: { gx: 9, gy: 8 }, targetGateId: 'gMeet' }
    ]
  },

  // =========================================================
  // BÖLÜM 5-8: DENGE VE AĞIRLIK (6 Katlı Saat Kulesi & Makaralar)
  // =========================================================
  {
    id: 5,
    chapter: 2,
    chapterTitle: CHAPTER_INFO[2].title,
    title: 'Tahterevalli',
    hint: 'Alttaki kapağı aç, üstten sandığı düşürüp makarayla 6 katlı kulenin ortasına dengele!',
    quote: 'Hayatın yükünü birlikte omuzladığımızda en ağır teraziler bile dengelenir.',
    cols: 13,
    rows: 21,
    grid: [
      '#############',
      '#...........#',
      '#...........#',
      '#####..######',
      '#...........#',
      '#...........#',
      '##...########',
      '#...........#',
      '#...........#',
      '##...########',
      '#...........#',
      '#...........#',
      '##...####..##',
      '#...........#',
      '#...........#',
      '#########..##',
      '#...........#',
      '#...........#',
      '#...........#',
      '#########..##',
      '#############'
    ],
    spawns: {
      girl: { gx: 11, gy: 2 },
      boy: { gx: 10, gy: 18 }
    },
    meetingZone: { gx: 6, gy: 11, w: 2, h: 1 },
    crates: [{ id: 'c1', gx: 8, gy: 2 }],
    trapdoors: [{ id: 't1', gx: 5, gy: 3, w: 2 }],
    pulleys: [
      {
        id: 'pul1',
        a: { gx: 2, minGy: 6, maxGy: 12, startGy: 6, w: 3 },
        b: { gx: 9, minGy: 12, maxGy: 19, startGy: 19, w: 2 }
      }
    ],
    levers: [
      { id: 'l1', gx: 7, gy: 18, targets: ['t1'], color: '#ffd166' },
      { id: 'l2', gx: 11, gy: 11, targets: ['gGirl'], color: '#8ecae6' }
    ],
    gates: [{ id: 'gGirl', gx: 5, gy: 10, h: 2, color: '#8ecae6' }]
  },

  {
    id: 6,
    chapter: 2,
    chapterTitle: CHAPTER_INFO[2].title,
    title: 'Yukarıdan Hediye',
    hint: 'Üç tuzak kapaktan sandığı sırayla aşağı katlara düşür; aşağıdaki düğme köprüyü açsın.',
    quote: 'Bazen yukarıdan gelen küçük bir destek, aşağıdaki en büyük engeli yıkar.',
    cols: 13,
    rows: 21,
    grid: [
      '#############',
      '#...........#',
      '#...........#',
      '######..###H#',
      '#..........H#',
      '#..........H#',
      '####..#####H#',
      '#..........H#',
      '#..........H#',
      '#H####..##H##',
      '#H........H.#',
      '#H........H.#',
      '#H####..#####',
      '#H..........#',
      '#H..........#',
      '######..###H#',
      '#..........H#',
      '#..........H#',
      '#..........H#',
      '#############',
      '#############'
    ],
    spawns: {
      girl: { gx: 1, gy: 2 },
      boy: { gx: 10, gy: 18 }
    },
    meetingZone: { gx: 4, gy: 11, w: 2, h: 1 },
    meetingGateId: 'gMeet',
    crates: [{ id: 'c1', gx: 4, gy: 2 }],
    trapdoors: [
      { id: 't1', gx: 6, gy: 3, w: 2 },
      { id: 't2', gx: 4, gy: 6, w: 2 },
      { id: 't3', gx: 6, gy: 9, w: 2 }
    ],
    bridges: [{ id: 'b2', gx: 6, gy: 15, w: 2, color: '#ffd166' }],
    plates: [
      { id: 'pCrate', gx: 4, gy: 18, targets: ['b2', 'gMeet'], color: '#ffd166' }
    ],
    levers: [
      { id: 'l1', gx: 8, gy: 18, targets: ['t1'], color: '#ffd166' },
      { id: 'l2', gx: 6, gy: 18, targets: ['t2'], color: '#ff8fab' },
      { id: 'l3', gx: 9, gy: 14, targets: ['t3'], color: '#8ecae6' }
    ],
    gates: [{ id: 'gMeet', gx: 3, gy: 10, h: 2, color: '#ffd166' }]
  },

  {
    id: 7,
    chapter: 2,
    chapterTitle: CHAPTER_INFO[2].title,
    title: 'Rüzgâr Pervanesi',
    hint: 'Üstten sandıkla ilk pervaneyi sabitle, sonra zamanlı düğmeyle ikinci pervaneden uçun!',
    quote: 'Rüzgâr seni ne kadar yükseğe taşırsa taşısın, kalbim hep senin hizanda.',
    cols: 14,
    rows: 21,
    grid: [
      '##############',
      '#............#',
      '#............#',
      '###########H##',
      '#..........H.#',
      '#..........H.#',
      '###########H##',
      '#..........H.#',
      '#..........H.#',
      '##.###########',
      '#............#',
      '#............#',
      '##########.###',
      '#............#',
      '#............#',
      '##########.###',
      '#............#',
      '#............#',
      '#............#',
      '##############',
      '##############'
    ],
    spawns: {
      boy: { gx: 2, gy: 2 },
      girl: { gx: 2, gy: 18 }
    },
    meetingZone: { gx: 6, gy: 8, w: 2, h: 1 },
    crates: [{ id: 'c1', gx: 4, gy: 2 }],
    plates: [
      { id: 'pFan1', gx: 7, gy: 2, targets: ['f1'], color: '#8ecae6' },
      { id: 'pFinal', gx: 5, gy: 8, targets: ['gBoy'], color: '#ff8fab' }
    ],
    timedSwitches: [
      { id: 'ts1', gx: 5, gy: 11, targets: ['f2'], duration: 7.5, color: '#ffd166' }
    ],
    fans: [
      { id: 'f1', gx: 10, gy: 18, height: 8 },
      { id: 'f2', gx: 2, gy: 11, height: 4 }
    ],
    gates: [{ id: 'gBoy', gx: 9, gy: 7, h: 2, color: '#ff8fab' }]
  },

  {
    id: 8,
    chapter: 2,
    chapterTitle: CHAPTER_INFO[2].title,
    title: 'Saat Kulesi',
    hint: 'Çarkların arasında tuzak, sandık, makara, pervane ve çift kalp mührünü birlikte çözün!',
    quote: 'Saatler durur gibi olsa da birbirimize kavuşacağımız an hep yaklaşır.',
    cols: 14,
    rows: 21,
    grid: [
      '##############',
      '#............#',
      '#............#',
      '#######..#####',
      '#............#',
      '#............#',
      '##...#########',
      '#............#',
      '#............#',
      '##...H######.#',
      '#....H.......#',
      '#....H.......#',
      '##...#####..##',
      '#............#',
      '#............#',
      '##########..##',
      '#............#',
      '#............#',
      '#............#',
      '##########..##',
      '##############'
    ],
    spawns: {
      boy: { gx: 3, gy: 2 },
      girl: { gx: 1, gy: 18 }
    },
    meetingZone: { gx: 7, gy: 8, w: 2, h: 1 },
    meetingGateId: 'gMeet',
    crates: [{ id: 'c1', gx: 5, gy: 2 }],
    trapdoors: [{ id: 't1', gx: 7, gy: 3, w: 2 }],
    pulleys: [
      {
        id: 'pulClock',
        a: { gx: 2, minGy: 6, maxGy: 12, startGy: 6, w: 3 },
        b: { gx: 10, minGy: 12, maxGy: 19, startGy: 19, w: 2 }
      }
    ],
    fans: [{ id: 'f1', gx: 12, gy: 11, height: 4 }],
    plates: [
      { id: 'pTrap', gx: 10, gy: 18, targets: ['t1'], color: '#ffd166' },
      { id: 'pFan', gx: 8, gy: 11, targets: ['f1'], color: '#8ecae6' }
    ],
    dualHearts: [
      { id: 'dh1', a: { gx: 10, gy: 8 }, b: { gx: 9, gy: 11 }, targetGateId: 'gMeet' }
    ],
    gates: [{ id: 'gMeet', gx: 6, gy: 7, h: 2, color: '#ff6b9d' }]
  },

  // =========================================================
  // BÖLÜM 9-12: FIRTINA VE IŞIK (7 Katlı Yağmurlu Sera & Gece)
  // =========================================================
  {
    id: 9,
    chapter: 3,
    chapterTitle: CHAPTER_INFO[3].title,
    title: 'Fırtına Kalkanı',
    hint: 'İki farklı katta kalkan vanalarını tutarak partnerinizi sert rüzgârdan koruyun!',
    quote: 'Dışarıda fırtına ne kadar sert eserse essin, senin yanında hep bahar var.',
    cols: 14,
    rows: 24,
    grid: [
      '##############',
      '#............#',
      '#............#',
      '###########H##',
      '#..........H.#',
      '#..........H.#',
      '#H############',
      '#H...........#',
      '#H...........#',
      '###########H##',
      '#..........H.#',
      '#..........H.#',
      '###########H##',
      '#..........H.#',
      '#..........H.#',
      '#H############',
      '#H...........#',
      '#H...........#',
      '###########H##',
      '#..........H.#',
      '#..........H.#',
      '#..........H.#',
      '######^^^#####',
      '##############'
    ],
    spawns: {
      girl: { gx: 1, gy: 2 },
      boy: { gx: 1, gy: 21 }
    },
    meetingZone: { gx: 6, gy: 11, w: 2, h: 1 },
    meetingGateId: 'gMeet',
    windHazards: [
      { id: 'wh1', gx: 4, gy: 1, w: 5, h: 2, dir: -1, shieldId: 'sv1' },
      { id: 'wh2', gx: 5, gy: 20, w: 4, h: 2, dir: -1, shieldId: 'sv2' }
    ],
    shieldValves: [
      { id: 'sv1', gx: 2, gy: 21 },
      { id: 'sv2', gx: 9, gy: 5 }
    ],
    levers: [
      { id: 'l1', gx: 10, gy: 2, targets: ['bBot'], color: '#8ecae6' },
      { id: 'l2', gx: 2, gy: 8, targets: ['gBoy'], color: '#ff8fab' },
      { id: 'l3', gx: 9, gy: 14, targets: ['gMeet'], color: '#8ecae6' }
    ],
    bridges: [{ id: 'bBot', gx: 6, gy: 22, w: 3, color: '#8ecae6' }],
    gates: [
      { id: 'gBoy', gx: 9, gy: 16, h: 2, color: '#ff8fab' },
      { id: 'gMeet', gx: 4, gy: 10, h: 2, color: '#8ecae6' }
    ]
  },

  {
    id: 10,
    chapter: 3,
    chapterTitle: CHAPTER_INFO[3].title,
    title: 'Karanlıkta Işık',
    hint: 'Üst kattaki projektörü kaydırarak karanlık katlardaki üç ışık köprüsünü sırayla yak!',
    quote: 'En karanlık gecede bile birbirimizin yolunu aydınlatan bir ışık oluruz.',
    cols: 14,
    rows: 24,
    grid: [
      '##############',
      '#............#',
      '#............#',
      '###########H##',
      '#..........H.#',
      '#..........H.#',
      '#H############',
      '#H...........#',
      '#H...........#',
      '########...H##',
      '#..........H.#',
      '#..........H.#',
      '###########H##',
      '#..........H.#',
      '#..........H.#',
      '#H######...###',
      '#H...........#',
      '#H...........#',
      '###########H##',
      '#..........H.#',
      '#..........H.#',
      '#..........H.#',
      '#####^^^######',
      '##############'
    ],
    spawns: {
      boy: { gx: 2, gy: 2 },
      girl: { gx: 1, gy: 21 }
    },
    meetingZone: { gx: 6, gy: 11, w: 2, h: 1 },
    darkZones: [{ gx: 1, gy: 4, w: 12, h: 18 }],
    spotlights: [{ id: 'sp1', gx: 3, gy: 2, minGx: 2, maxGx: 11, range: 21 }],
    lightBridges: [
      { id: 'lb1', gx: 5, gy: 22, w: 3 },
      { id: 'lb2', gx: 8, gy: 15, w: 3 },
      { id: 'lb3', gx: 8, gy: 9, w: 3 }
    ],
    levers: [
      { id: 'l1', gx: 3, gy: 17, targets: ['gBoy1'], color: '#ffd166' },
      { id: 'l2', gx: 12, gy: 14, targets: ['gBoy2'], color: '#ff8fab' }
    ],
    gates: [
      { id: 'gBoy1', gx: 4, gy: 4, h: 2, color: '#ffd166' },
      { id: 'gBoy2', gx: 10, gy: 7, h: 2, color: '#ff8fab' }
    ]
  },

  {
    id: 11,
    chapter: 3,
    chapterTitle: CHAPTER_INFO[3].title,
    title: 'Kırılgan Köprüler',
    hint: 'Cam köprüler kısa sürede kırılır! Durmadan koş ve kalkan ile zamanlı düğmeyi senkronize et.',
    quote: 'Zemin altımızdan kaysa bile senin elini tuttuğum sürece düşmem.',
    cols: 14,
    rows: 24,
    grid: [
      '##############',
      '#............#',
      '#............#',
      '#####...###H##',
      '#..........H.#',
      '#..........H.#',
      '#H############',
      '#H...........#',
      '#H...........#',
      '###########H##',
      '#..........H.#',
      '#..........H.#',
      '#H##...#######',
      '#H...........#',
      '#H...........#',
      '###########H##',
      '#..........H.#',
      '#..........H.#',
      '#H############',
      '#H...........#',
      '#H...........#',
      '#H...........#',
      '#####^^^######',
      '##############'
    ],
    spawns: {
      girl: { gx: 1, gy: 2 },
      boy: { gx: 1, gy: 21 }
    },
    meetingZone: { gx: 8, gy: 11, w: 2, h: 1 },
    meetingGateId: 'gMeet',
    fragiles: [
      { id: 'fr1', gx: 5, gy: 3, w: 3 },
      { id: 'fr2', gx: 4, gy: 12, w: 3 },
      { id: 'fr3', gx: 5, gy: 22, w: 3 }
    ],
    windHazards: [
      { id: 'wh1', gx: 4, gy: 4, w: 5, h: 2, dir: -1, shieldId: 'sv1' }
    ],
    shieldValves: [{ id: 'sv1', gx: 11, gy: 21 }],
    levers: [
      { id: 'l1', gx: 9, gy: 2, targets: ['gBoy'], color: '#8ecae6' }
    ],
    timedSwitches: [
      { id: 'ts1', gx: 2, gy: 8, targets: ['gMeet'], duration: 10.0, color: '#ffd166' }
    ],
    plates: [
      { id: 'pHold', gx: 8, gy: 11, targets: ['gMeet'], color: '#ffd166' }
    ],
    gates: [
      { id: 'gBoy', gx: 8, gy: 16, h: 2, color: '#8ecae6' },
      { id: 'gMeet', gx: 7, gy: 10, h: 2, color: '#ffd166' }
    ]
  },

  {
    id: 12,
    chapter: 3,
    chapterTitle: CHAPTER_INFO[3].title,
    title: 'Gece Fırtınası',
    hint: 'Işık, rüzgar kalkanı, kırılgan köprü ve pervaneyle 7 katlı gece fırtınasını birlikte aşın!',
    quote: 'Karanlıkta fırtınanın içinden geçtik; şafak sökerken kalbimiz aynı yerde attı.',
    cols: 14,
    rows: 24,
    grid: [
      '##############',
      '#............#',
      '#............#',
      '###########H##',
      '#..........H.#',
      '#..........H.#',
      '#H############',
      '#H...........#',
      '#H...........#',
      '###########H##',
      '#..........H.#',
      '#..........H.#',
      '###....#######',
      '#............#',
      '#............#',
      '###########H##',
      '#..........H.#',
      '#..........H.#',
      '###########H##',
      '#..........H.#',
      '#..........H.#',
      '#..........H.#',
      '####^^^#######',
      '##############'
    ],
    spawns: {
      boy: { gx: 2, gy: 2 },
      girl: { gx: 1, gy: 21 }
    },
    meetingZone: { gx: 8, gy: 11, w: 2, h: 1 },
    meetingGateId: 'gMeet',
    darkZones: [{ gx: 1, gy: 4, w: 12, h: 18 }],
    spotlights: [{ id: 'sp1', gx: 3, gy: 2, minGx: 2, maxGx: 10, range: 21 }],
    lightBridges: [{ id: 'lb1', gx: 4, gy: 22, w: 3 }],
    fragiles: [{ id: 'fr1', gx: 4, gy: 12, w: 3 }],
    windHazards: [
      { id: 'wh1', gx: 4, gy: 16, w: 4, h: 2, dir: -1, shieldId: 'sv1' }
    ],
    shieldValves: [{ id: 'sv1', gx: 10, gy: 8 }],
    fans: [{ id: 'f1', gx: 3, gy: 14, height: 4 }],
    plates: [{ id: 'pFan', gx: 8, gy: 8, targets: ['f1'], color: '#8ecae6' }],
    levers: [
      { id: 'l1', gx: 9, gy: 21, targets: ['gBoy'], color: '#ffd166' },
      { id: 'l2', gx: 10, gy: 17, targets: ['gMeet'], color: '#ff8fab' }
    ],
    gates: [
      { id: 'gBoy', gx: 4, gy: 4, h: 2, color: '#ffd166' },
      { id: 'gMeet', gx: 7, gy: 10, h: 2, color: '#ff8fab' }
    ]
  },

  // =========================================================
  // BÖLÜM 13-16: KALP ATIŞI VE AYNA (8 Katlı Yıldızlı Rüya Katları)
  // =========================================================
  {
    id: 13,
    chapter: 4,
    chapterTitle: CHAPTER_INFO[4].title,
    title: 'Kalp Atışı',
    hint: 'Herhangi biriniz zıplayınca pembe ve mavi bloklar yer değiştirir! 8 katta ritim tutun.',
    quote: 'İkimizin kalp atışı aynı ritme girdiğinde adımlarımız kendiliğinden uyuştu.',
    cols: 14,
    rows: 27,
    grid: [
      '##############',
      '#............#',
      '#............#',
      '###.....###H##',
      '#..........H.#',
      '#..........H.#',
      '#H############',
      '#H...........#',
      '#H...........#',
      '##H###########',
      '##H..........#',
      '##H..........#',
      '###########H##',
      '#..........H.#',
      '#..........H.#',
      '#H###....#####',
      '#H...........#',
      '#H...........#',
      '#H############',
      '#H...........#',
      '#H...........#',
      '###.....###H##',
      '#..........H.#',
      '#..........H.#',
      '#..........H.#',
      '###.....######',
      '##############'
    ],
    spawns: {
      girl: { gx: 1, gy: 2 },
      boy: { gx: 1, gy: 24 }
    },
    meetingZone: { gx: 10, gy: 14, w: 2, h: 1 },
    beatBlocks: [
      { id: 'bb1', gx: 3, gy: 25, w: 2, group: 'pink' },
      { id: 'bb2', gx: 5, gy: 25, w: 3, group: 'blue' },
      { id: 'bb3', gx: 3, gy: 21, w: 2, group: 'blue' },
      { id: 'bb4', gx: 5, gy: 21, w: 3, group: 'pink' },
      { id: 'bb5', gx: 5, gy: 15, w: 2, group: 'pink' },
      { id: 'bb6', gx: 7, gy: 15, w: 2, group: 'blue' },
      { id: 'bb7', gx: 3, gy: 3, w: 2, group: 'pink' },
      { id: 'bb8', gx: 5, gy: 3, w: 3, group: 'blue' }
    ],
    plates: [
      { id: 'pGirl', gx: 9, gy: 2, targets: ['gBoy'], color: '#ff8fab' },
      { id: 'pBoy', gx: 3, gy: 17, targets: ['gGirl'], color: '#8ecae6' }
    ],
    gates: [
      { id: 'gBoy', gx: 9, gy: 19, h: 2, color: '#ff8fab' },
      { id: 'gGirl', gx: 4, gy: 10, h: 2, color: '#8ecae6' }
    ]
  },

  {
    id: 14,
    chapter: 4,
    chapterTitle: CHAPTER_INFO[4].title,
    title: 'Yıldız Kapısı',
    hint: 'Sandığı yıldız portallarından ışınlayıp 8 katlı kulenin kapılarını açın.',
    quote: 'Yıldızlar arası mesafe bile bizi ayırmaya yetmedi.',
    cols: 14,
    rows: 27,
    grid: [
      '##############',
      '#............#',
      '#............#',
      '###########.##',
      '#............#',
      '#............#',
      '###########.##',
      '#............#',
      '#............#',
      '###########.##',
      '#............#',
      '#............#',
      '###########.##',
      '#............#',
      '#............#',
      '##############',
      '#............#',
      '#............#',
      '##############',
      '#............#',
      '#............#',
      '##############',
      '#............#',
      '#............#',
      '#............#',
      '##############',
      '##############'
    ],
    spawns: {
      boy: { gx: 6, gy: 2 },
      girl: { gx: 8, gy: 24 }
    },
    meetingZone: { gx: 6, gy: 14, w: 2, h: 1 },
    crates: [{ id: 'c1', gx: 4, gy: 2 }],
    portals: [
      { id: 'pt1', a: { gx: 1, gy: 2 }, b: { gx: 6, gy: 23 }, color: '#cdb4db' },
      { id: 'pt2', a: { gx: 12, gy: 24 }, b: { gx: 1, gy: 8 }, color: '#8ecae6' },
      { id: 'pt3', a: { gx: 10, gy: 8 }, b: { gx: 1, gy: 14 }, color: '#ff8fab' }
    ],
    plates: [
      { id: 'p1', gx: 2, gy: 24, targets: ['gPort'], color: '#cdb4db' },
      { id: 'p2', gx: 4, gy: 14, targets: ['gFinal'], color: '#ff8fab' }
    ],
    levers: [
      { id: 'l1', gx: 8, gy: 8, targets: ['gBoy'], color: '#8ecae6' }
    ],
    gates: [
      { id: 'gPort', gx: 10, gy: 22, h: 3, color: '#cdb4db' },
      { id: 'gBoy', gx: 9, gy: 1, h: 2, color: '#8ecae6' },
      { id: 'gFinal', gx: 9, gy: 13, h: 2, color: '#ff8fab' }
    ],
    ropeRolls: [{ id: 'rFinal', gx: 11, gy: 2, length: 13, initialUnrolled: true }]
  },

  {
    id: 15,
    chapter: 4,
    chapterTitle: CHAPTER_INFO[4].title,
    title: 'Ters Dünya',
    hint: 'Yerçekimi kristalleriyle tavan ve zemin arasında geçiş yapıp 8 katlı kulede buluşun!',
    quote: 'Dünya baş aşağı dönse bile benim yönüm hep senin olduğun tarafa bakar.',
    cols: 15,
    rows: 27,
    grid: [
      '###############',
      '#.............#',
      '#.............#',
      '############H##',
      '#...........H.#',
      '#...........H.#',
      '##########..H.#',
      '#...........H.#',
      '#...........H.#',
      '#H#############',
      '#H............#',
      '#H............#',
      '############H##',
      '#...........H.#',
      '#...........H.#',
      '#H#############',
      '#H............#',
      '#H............#',
      '############H##',
      '#...........H.#',
      '#...........H.#',
      '#H#############',
      '#H............#',
      '#H............#',
      '#H............#',
      '###^^^#########',
      '###############'
    ],
    spawns: {
      girl: { gx: 1, gy: 2 },
      boy: { gx: 13, gy: 24 }
    },
    meetingZone: { gx: 6, gy: 14, w: 3, h: 1 },
    gravityCrystals: [
      { id: 'gc1', gx: 3, gy: 2 },
      { id: 'gc2', gx: 9, gy: 1 },
      { id: 'gc3', gx: 10, gy: 20 },
      { id: 'gc4', gx: 11, gy: 19 }
    ],
    plates: [
      { id: 'pCeil1', gx: 6, gy: 1, targets: ['bBot'], color: '#ff8fab', ceiling: true },
      { id: 'pCeil2', gx: 6, gy: 19, targets: ['gMid'], color: '#8ecae6', ceiling: true }
    ],
    bridges: [{ id: 'bBot', gx: 3, gy: 25, w: 3, color: '#ff8fab' }],
    gates: [{ id: 'gMid', gx: 9, gy: 13, h: 2, color: '#8ecae6' }]
  },

  {
    id: 16,
    chapter: 4,
    chapterTitle: CHAPTER_INFO[4].title,
    title: 'Rüya Labirenti',
    hint: 'Portallar, ritim blokları ve ters yerçekimiyle 8 katlı rüya labirentinde buluşun.',
    quote: 'Her rüyanın sonunda gözlerimi açtığımda yine seni buldum.',
    cols: 15,
    rows: 27,
    grid: [
      '###############',
      '#.............#',
      '#.............#',
      '#######..######',
      '#.............#',
      '#.............#',
      '####.##########',
      '#.............#',
      '#.............#',
      '###########H###',
      '#..........H..#',
      '#..........H..#',
      '###H###########',
      '#..H..........#',
      '#..H..........#',
      '##H#......#####',
      '#.H...........#',
      '#.H...........#',
      '#H#############',
      '#H............#',
      '#H............#',
      '############H##',
      '#...........H.#',
      '#...........H.#',
      '#...........H.#',
      '###^^^^^^######',
      '###############'
    ],
    spawns: {
      boy: { gx: 1, gy: 2 },
      girl: { gx: 1, gy: 24 }
    },
    meetingZone: { gx: 11, gy: 14, w: 2, h: 1 },
    gravityCrystals: [
      { id: 'gc1', gx: 2, gy: 2 },
      { id: 'gc2', gx: 10, gy: 1 }
    ],
    portals: [{ id: 'pt1', a: { gx: 13, gy: 2 }, b: { gx: 1, gy: 14 }, color: '#cdb4db' }],
    beatBlocks: [
      { id: 'bb1', gx: 3, gy: 25, w: 3, group: 'pink' },
      { id: 'bb2', gx: 6, gy: 25, w: 3, group: 'blue' },
      { id: 'bb3', gx: 4, gy: 15, w: 3, group: 'blue' },
      { id: 'bb4', gx: 7, gy: 15, w: 3, group: 'pink' }
    ],
    plates: [
      { id: 'p1', gx: 6, gy: 1, targets: ['gFinal'], color: '#cdb4db', ceiling: true },
      { id: 'pHold', gx: 11, gy: 14, targets: ['gFinal'], color: '#cdb4db' }
    ],
    gates: [{ id: 'gFinal', gx: 10, gy: 13, h: 2, color: '#cdb4db' }]
  },

  // =========================================================
  // BÖLÜM 17-19: 9 KATLI ŞAFAK KULESİ
  // BÖLÜM 20: 10 KATLI BÜYÜK FİNAL
  // =========================================================
  {
    id: 17,
    chapter: 5,
    chapterTitle: CHAPTER_INFO[5].title,
    title: 'Senin Yankın',
    hint: 'Yankı taşında Etkileşime basıp 4 saniye düğmeyi tut; yankın yolu açarken 9 katı tırmanın!',
    quote: 'Yanında olmadığım anlarda bile sevgimin yankısı yolunu açar.',
    cols: 15,
    rows: 30,
    grid: [
      '###############',
      '#.............#',
      '#.............#',
      '###########H###',
      '#..........H..#',
      '#..........H..#',
      '#H#############',
      '#H............#',
      '#H............#',
      '###########H###',
      '#..........H..#',
      '#..........H..#',
      '############.##',
      '#.............#',
      '#.............#',
      '##H############',
      '#.H...........#',
      '#.H...........#',
      '###########H###',
      '#..........H..#',
      '#..........H..#',
      '#H#####...#####',
      '#H............#',
      '#H............#',
      '###########H###',
      '#..........H..#',
      '#..........H..#',
      '#..........H..#',
      '###^^^#########',
      '###############'
    ],
    spawns: {
      girl: { gx: 1, gy: 2 },
      boy: { gx: 1, gy: 27 }
    },
    meetingZone: { gx: 6, gy: 14, w: 3, h: 1 },
    echoPads: [{ id: 'ep1', gx: 4, gy: 2 }],
    plates: [
      { id: 'pEcho', gx: 2, gy: 2, targets: ['gTop', 'bBot', 'bMid'], color: '#80ed99' }
    ],
    levers: [
      { id: 'lMid', gx: 10, gy: 14, targets: ['gMid'], color: '#ff8fab' }
    ],
    bridges: [
      { id: 'bBot', gx: 3, gy: 28, w: 3, color: '#80ed99' },
      { id: 'bMid', gx: 7, gy: 21, w: 3, color: '#80ed99' }
    ],
    gates: [
      { id: 'gTop', gx: 8, gy: 1, h: 2, color: '#80ed99' },
      { id: 'gMid', gx: 5, gy: 13, h: 2, color: '#ff8fab' }
    ]
  },

  {
    id: 18,
    chapter: 5,
    chapterTitle: CHAPTER_INFO[5].title,
    title: 'Kalp Bağı',
    hint: '9 katlı kulede iki kat üst üste yan yana yürüyün; kalp bağınız uçurumdan korur!',
    quote: 'Aramızdaki bağ görünmezdi ama uçurumun tam ortasında beni havada tuttu.',
    cols: 15,
    rows: 30,
    grid: [
      '###############',
      '#.............#',
      '#.............#',
      '###########H###',
      '#..........H..#',
      '#..........H..#',
      '#H#############',
      '#H............#',
      '#H............#',
      '###########H###',
      '#..........H..#',
      '#..........H..#',
      '#############H#',
      '#............H#',
      '#............H#',
      '##H#.....###H##',
      '#.H.........H.#',
      '#.H.........H.#',
      '#H#############',
      '#H............#',
      '#H............#',
      '###########H###',
      '#..........H..#',
      '#..........H..#',
      '#H#############',
      '#H............#',
      '#H............#',
      '#H............#',
      '####^^^^^######',
      '###############'
    ],
    spawns: {
      boy: { gx: 1, gy: 2 },
      girl: { gx: 13, gy: 27 }
    },
    meetingZone: { gx: 10, gy: 14, w: 2, h: 1 },
    tetherZones: [{ gx: 3, gy: 10, w: 8, h: 6, maxDistTiles: 3.5 }],
    bridges: [{ id: 'bBot', gx: 4, gy: 28, w: 5, color: '#8ecae6' }],
    levers: [
      { id: 'l0', gx: 2, gy: 11, targets: ['bBot'], color: '#8ecae6' },
      { id: 'l1', gx: 11, gy: 14, targets: ['gTop'], color: '#ff6b9d' }
    ],
    gates: [{ id: 'gTop', gx: 12, gy: 10, h: 2, color: '#ff6b9d' }]
  },

  {
    id: 19,
    chapter: 5,
    chapterTitle: CHAPTER_INFO[5].title,
    title: 'Şafak Yürüyüşü',
    hint: 'Rüzgar, pervane, kırılgan cam, ritim blokları ve çift kalple 9 katlı şafak sınavını geçin!',
    quote: 'Şafağı bekleyen iki yıldız gibi aynı gökyüzünde birleştik.',
    cols: 15,
    rows: 30,
    grid: [
      '###############',
      '#.............#',
      '#.............#',
      '###########H###',
      '#..........H..#',
      '#..........H..#',
      '#H#############',
      '#H............#',
      '#H............#',
      '###########H###',
      '#..........H..#',
      '#..........H..#',
      '###.###########',
      '#.............#',
      '#.............#',
      '##..#######.###',
      '#.............#',
      '#.............#',
      '#H#####..######',
      '#H............#',
      '#H............#',
      '#H####....#.###',
      '#H............#',
      '#H............#',
      '###########.###',
      '#.............#',
      '#.............#',
      '#.............#',
      '###...#########',
      '###############'
    ],
    spawns: {
      girl: { gx: 1, gy: 2 },
      boy: { gx: 1, gy: 27 }
    },
    meetingZone: { gx: 6, gy: 14, w: 2, h: 1 },
    meetingGateId: 'gDawn',
    fragiles: [
      { id: 'fr1', gx: 7, gy: 18, w: 2 }
    ],
    windHazards: [
      { id: 'wh1', gx: 4, gy: 4, w: 4, h: 2, dir: -1, shieldId: 'sv1' }
    ],
    shieldValves: [{ id: 'sv1', gx: 12, gy: 27 }],
    fans: [{ id: 'f1', gx: 11, gy: 27, height: 8 }],
    plates: [{ id: 'pFan', gx: 9, gy: 2, targets: ['f1'], color: '#8ecae6' }],
    timedSwitches: [{ id: 'ts1', gx: 9, gy: 20, targets: ['bMid'], duration: 7.5, color: '#ffd166' }],
    bridges: [{ id: 'bMid', gx: 6, gy: 21, w: 4, color: '#ffd166' }],
    dualHearts: [{ id: 'dh1', a: { gx: 4, gy: 11 }, b: { gx: 10, gy: 17 }, targetGateId: 'gDawn' }],
    gates: [{ id: 'gDawn', gx: 5, gy: 13, h: 2, color: '#ff6b9d' }],
    beatBlocks: [
      { id: 'bb1', gx: 3, gy: 28, w: 3, group: 'pink' },
      { id: 'bb2', gx: 2, gy: 15, w: 2, group: 'blue' },
      { id: 'bb3', gx: 11, gy: 15, w: 1, group: 'pink' }
    ],
    ropeRolls: [
      { id: 'r1', gx: 3, gy: 11, length: 4, initialUnrolled: true },
      { id: 'r2', gx: 11, gy: 14, length: 4, initialUnrolled: true }
    ]
  },

  {
    id: 20,
    chapter: 5,
    chapterTitle: CHAPTER_INFO[5].title,
    title: 'Büyük Kavuşma',
    hint: '10 katlı dev final kulesi! Işık, sandık, tuzak, makara, çift kalp, pervane ve ritimle ortada kavuşun!',
    quote: 'Bütün zorlukları birlikte aştık; artık bu dünyanın ortasında birbirimizin evindeyiz.',
    cols: 16,
    rows: 33,
    grid: [
      '################',
      '#..............#',
      '#..............#',
      '#####..#########',
      '#..............#',
      '#..............#',
      '##...###########',
      '#..............#',
      '#..............#',
      '##...###########',
      '#..............#',
      '#..............#',
      '#....###########',
      '#..............#',
      '#..............#',
      '#.##############',
      '#..............#',
      '#..............#',
      '#.###..##..###.#',
      '#..............#',
      '#..............#',
      '##############.#',
      '#..............#',
      '#..............#',
      '############..##',
      '#..............#',
      '#..............#',
      '############..##',
      '#..............#',
      '#..............#',
      '#..............#',
      '#####^^^####..##',
      '################'
    ],
    spawns: {
      boy: { gx: 3, gy: 2 },
      girl: { gx: 1, gy: 30 }
    },
    meetingZone: { gx: 7, gy: 17, w: 2, h: 1 },
    meetingGateId: 'gGrand',
    darkZones: [{ gx: 1, gy: 25, w: 14, h: 7 }],
    spotlights: [{ id: 'sp1', gx: 2, gy: 2, minGx: 2, maxGx: 13, range: 31 }],
    lightBridges: [{ id: 'lb1', gx: 5, gy: 31, w: 3 }],
    crates: [{ id: 'c1', gx: 9, gy: 2 }],
    trapdoors: [{ id: 't1', gx: 5, gy: 3, w: 2 }],
    pulleys: [
      {
        id: 'pulGrand',
        a: { gx: 2, minGy: 6, maxGy: 12, startGy: 6, w: 3 },
        b: { gx: 12, minGy: 24, maxGy: 31, startGy: 31, w: 2 }
      }
    ],
    beatBlocks: [
      { id: 'bb1', gx: 5, gy: 18, w: 2, group: 'pink' },
      { id: 'bb2', gx: 9, gy: 18, w: 2, group: 'blue' }
    ],
    fans: [{ id: 'f1', gx: 14, gy: 23, height: 7 }],
    plates: [
      { id: 'pTrap', gx: 12, gy: 30, targets: ['t1'], color: '#ffd166' },
      { id: 'pFan', gx: 11, gy: 11, targets: ['f1'], color: '#8ecae6' }
    ],
    dualHearts: [
      { id: 'dhGrand', a: { gx: 7, gy: 11 }, b: { gx: 9, gy: 23 }, targetGateId: 'gGrand' }
    ],
    gates: [{ id: 'gGrand', gx: 4, gy: 16, h: 2, color: '#ff6b9d' }],
    ropeRolls: [{ id: 'r1', gx: 1, gy: 11, length: 7, initialUnrolled: true }]
  }
];

export function getLevelById(id: number): LevelDef {
  return LEVELS.find((l) => l.id === id) ?? LEVELS[0];
}
