// ============================================================
// SANGRE Y LANA — Configuración Global del Juego
// ============================================================

window.GAME_CONFIG = {
  // 8 Niveles de Garras: daño inicia en 1 y se multiplica x3 cada nivel
  CLAWS: [
    {
      level: 1,
      name: "Uñas de Neófito",
      damage: 1,
      cost: 0,
      desc: "Uñas oscuras y afiladas manchadas con las primeras gotas de sangre.",
      length: 0.14,
      thickness: 0.018,
      curve: 0.22,
      barbs: 0,
      color: 0x2a181c,
      tipColor: 0x8b0014,
      glow: 0x000000
    },
    {
      level: 2,
      name: "Garras de Acechador",
      damage: 3,
      cost: 60,
      desc: "Garras curvas y quebradas que desgarran la lana y la piel con facilidad.",
      length: 0.21,
      thickness: 0.022,
      curve: 0.34,
      barbs: 1,
      color: 0x351418,
      tipColor: 0xa80018,
      glow: 0x220005
    },
    {
      level: 3,
      name: "Zarpas de Carnicero",
      damage: 9,
      cost: 420,
      desc: "Hueso dentado sobresaliendo de los dedos, empapado en sangre fresca.",
      length: 0.29,
      thickness: 0.027,
      curve: 0.45,
      barbs: 2,
      color: 0x421216,
      tipColor: 0xc2001c,
      glow: 0x3a000a
    },
    {
      level: 4,
      name: "Guadañas Carmesí",
      damage: 27,
      cost: 18000,
      desc: "Garras grotescas con espolones óseos y venas palpitantes de sangre.",
      length: 0.38,
      thickness: 0.032,
      curve: 0.56,
      barbs: 3,
      color: 0x2e0b10,
      tipColor: 0xd90424,
      glow: 0x55000f
    },
    {
      level: 5,
      name: "Garras de Nosferatu",
      damage: 81,
      cost: 260000,
      desc: "Talones retorcidos con púas secundarias que gotean sangre espesa sin cesar.",
      length: 0.48,
      thickness: 0.038,
      curve: 0.68,
      barbs: 4,
      color: 0x22080d,
      tipColor: 0xee0a28,
      glow: 0x770016
    },
    {
      level: 6,
      name: "Desgarradoras de Obsidiana",
      damage: 243,
      cost: 2200000,
      desc: "Hojas de hueso maldito y obsidiana con fisuras incandescentes de sangre.",
      length: 0.59,
      thickness: 0.044,
      curve: 0.78,
      barbs: 5,
      color: 0x16070c,
      tipColor: 0xff1133,
      glow: 0x99001d
    },
    {
      level: 7,
      name: "Fauces del Abismo",
      damage: 729,
      cost: 12000000,
      desc: "Monstruosas garras demoníacas envueltas en tendones oscuros y runas vivas.",
      length: 0.72,
      thickness: 0.052,
      curve: 0.88,
      barbs: 6,
      color: 0x12040a,
      tipColor: 0xff2244,
      glow: 0xcc0026
    },
    {
      level: 8,
      name: "Garras del Señor Primigenio",
      damage: 2187,
      cost: 46000000,
      desc: "Abominación suprema: tres filos curvos por dedo, magma sangriento y aura profana.",
      length: 0.88,
      thickness: 0.060,
      curve: 0.98,
      barbs: 8,
      color: 0x0b0206,
      tipColor: 0xff3355,
      glow: 0xff0a33
    }
  ],

  // 20 Niveles de Evolución del Vampiro
  VAMPIRE_RANKS: [
    "Neófito Sediento",          // 1
    "Hijo de la Penumbra",       // 2
    "Rastreador Nocturno",       // 3
    "Cazador de Corrales",       // 4
    "Bebedor de Carmesí",        // 5
    "Acechador de Niebla",       // 6
    "Desollador Gótico",         // 7
    "Barón de la Sangre",        // 8
    "Conde de las Sombras",      // 9
    "Maestro de la Manada",      // 10
    "Verdugo Lunar",             // 11
    "Marqués del Terror",        // 12
    "Duque de la Oscuridad",     // 13
    "Señor de las Bestias",      // 14
    "Archivampiro Maldito",      // 15
    "Príncipe Carmesí",          // 16
    "Soberano del Eclipse",      // 17
    "Emperador de la Noche",     // 18
    "Deidad de la Sangre",       // 19
    "Señor Supremo Primigenio"   // 20
  ],

  getVampireXpRequired(level) {
    if (level >= 20) return Infinity;
    return Math.floor(120 * Math.pow(this.XP_GROWTH, level - 1));
  },
  XP_GROWTH: 1.95,

  getVampireStats(level) {
    return {
      level,
      rank: this.VAMPIRE_RANKS[Math.min(level - 1, 19)],
      dmgMult: 1 + (level - 1) * 0.12,        // hasta 3.28x al Lv 20
      attackSpeed: 4.5 + (level - 1) * 0.25,  // zarpazos por segundo
      moveSpeed: 9.5 + (level - 1) * 0.28,
      critChance: Math.min(0.05 + (level - 1) * 0.02, 0.45),
      critMult: 2.0 + (level - 1) * 0.1
    };
  },

  // Etapa a partir de la cual se puede comprar cada garra (índice = nivel - 1)
  CLAW_STAGE: [1, 1, 2, 3, 4, 5, 6, 7],

  // ----------------------------------------------------------
  // RAZAS. white/red/black conservan los valores originales.
  // tier = nivel de herramienta mínimo para poder trabajar su fibra
  // ----------------------------------------------------------
  BREED_ORDER: ["white", "merino", "red", "horned", "black", "lunar"],
  SHEEP_TYPES: {
    white: {
      id: "white", name: "Oveja Blanca", short: "Blanca", yarn: "Hilo crudo", cloth: "Paño crudo",
      maxHp: 35, woolColor: 0xefe9dd, css: "#efe6d2", woolYield: 20, woolValue: 3,
      wolfXp: 65, wolfGold: 45, scale: 1.0, emissive: 0x000000,
      quality: 45, tier: 1, stage: 1, behavior: "docile",
      trait: "Dócil. Pasta tranquila y vuelve pronto a la calma."
    },
    merino: {
      id: "merino", name: "Merina Cenicienta", short: "Merina", yarn: "Hilo ceniza", cloth: "Franela ceniza",
      maxHp: 110, woolColor: 0x9fa6b8, css: "#a9b2c9", woolYield: 18, woolValue: 8,
      wolfXp: 95, wolfGold: 70, scale: 0.92, emissive: 0x000000,
      quality: 66, tier: 2, stage: 2, behavior: "skittish",
      trait: "Asustadiza. Huye en cuanto te acercas; su fibra es la más fina."
    },
    red: {
      id: "red", name: "Oveja Roja Sangrienta", short: "Roja", yarn: "Hilo carmesí", cloth: "Terciopelo sangre",
      maxHp: 180, woolColor: 0xb01024, css: "#e0304a", woolYield: 35, woolValue: 14,
      wolfXp: 240, wolfGold: 220, scale: 1.15, emissive: 0x33040a,
      quality: 54, tier: 2, stage: 1, behavior: "frenzy",
      trait: "Frenética. Herida corre más, pero alimenta muy bien a la manada."
    },
    horned: {
      id: "horned", name: "Carnera de Cuernos", short: "Carnera", yarn: "Estambre recio", cloth: "Sarga recia",
      maxHp: 5200, woolColor: 0x8a6238, css: "#c08a4e", woolYield: 62, woolValue: 11,
      wolfXp: 380, wolfGold: 300, scale: 1.28, emissive: 0x000000,
      quality: 42, tier: 3, stage: 4, behavior: "charger",
      trait: "Embiste. Devuelve el golpe con un topetazo; da muchísima lana."
    },
    black: {
      id: "black", name: "Oveja Negra Abisal", short: "Negra", yarn: "Hilo abisal", cloth: "Brocado abisal",
      maxHp: 8000, woolColor: 0x1a1424, css: "#8b5fd0", woolYield: 55, woolValue: 55,
      wolfXp: 850, wolfGold: 950, scale: 1.32, emissive: 0x26083a,
      quality: 60, tier: 3, stage: 1, behavior: "blink",
      trait: "Se desvanece en la niebla dos veces antes de rendir el vellón."
    },
    lunar: {
      id: "lunar", name: "Oveja Lunar", short: "Lunar", yarn: "Seda lunar", cloth: "Seda del eclipse",
      maxHp: 14000, woolColor: 0xcfe4ff, css: "#cfe4ff", woolYield: 40, woolValue: 150,
      wolfXp: 1800, wolfGold: 1800, scale: 1.1, emissive: 0x3a5f9a,
      quality: 82, tier: 5, stage: 6, behavior: "float",
      trait: "Levita. Aparece sobre todo en las noches de luna carmesí."
    }
  },

  CORRAL_CAPACITY: 20,
  RESPAWN_UPGRADES: [
    { seconds: 300, cost: 0 }, { seconds: 240, cost: 300 }, { seconds: 190, cost: 1500 },
    { seconds: 150, cost: 8000 }, { seconds: 115, cost: 45000 }, { seconds: 85, cost: 240000 },
    { seconds: 60, cost: 1200000 }, { seconds: 40, cost: 6000000 }, { seconds: 25, cost: 24000000 }
  ],

  BASE_RED_CHANCE: 0.05, RED_CHANCE_STEP: 0.03, RED_CHANCE_MAX_LVL: 10,
  getRedChanceCost(lvl) { return Math.floor(400 * Math.pow(2.9, lvl)); },
  BASE_BLACK_CHANCE: 0.01, BLACK_CHANCE_STEP: 0.02, BLACK_CHANCE_MAX_LVL: 10,
  getBlackChanceCost(lvl) { return Math.floor(1500 * Math.pow(3.0, lvl)); },
  MERINO_CHANCE: 0.14, HORNED_CHANCE: 0.10, LUNAR_CHANCE: 0.012, LUNAR_CHANCE_MOON: 0.30,

  SPEED_MAX_LVL: 10,
  getSpeedCost(lvl) { return Math.floor(350 * Math.pow(3.0, lvl)); },

  // Linaje: vellones más densos (más resistencia y mucha más lana)
  LINEAGE_MAX: 8, LINEAGE_HP: 2.6, LINEAGE_WOOL: 1.8,
  LINEAGE_NAMES: ["Rebaño común", "Vellón prieto", "Sangre antigua", "Estirpe del páramo", "Casta de cripta",
    "Linaje velado", "Progenie nocturna", "Dinastía carmesí", "Rebaño del Primigenio"],
  getLineageCost(lvl) { return Math.floor(1800 * Math.pow(5.5, lvl)); },
  PASTURE_MAX: 8,
  getPastureCost(lvl) { return Math.floor(500 * Math.pow(5.2, lvl)); },
  TROUGH_MAX: 5, TROUGH_SECONDS: 900,       // un comedero lleno dura 15 min (+5 min por nivel)
  getTroughCost(lvl) { return Math.floor(600 * Math.pow(7, lvl)); },

  INITIAL_WOLVES: 3, MAX_WOLVES: 15, MAX_WOLF_LEVEL: 15,
  getBuyWolfCost(count) { return Math.floor(350 * Math.pow(2.45, count - 3)); },
  getUpgradeWolfLevelCost(lvl) { return Math.floor(500 * Math.pow(2.35, lvl - 1)); },

  // ----------------------------------------------------------
  // CADENA DE LA LANA
  // ----------------------------------------------------------
  PRODUCTS: ["raw", "roving", "yarn", "dyed", "cloth"],
  PRODUCT_INFO: {
    raw:    { name: "Lana",          mult: 1.0 },
    roving: { name: "Mecha",         mult: 1.7 },
    yarn:   { name: "Hilo",          mult: 3.0 },
    dyed:   { name: "Hilo teñido",   mult: 4.6 },
    cloth:  { name: "Paño",          mult: 7.5 }
  },

  MATERIALS: {
    wood:     { name: "Madera",     css: "#b98a57", claw: 1, hp: 45,     yield: 5, color: 0x5a3b26, where: "Rompe los troncos apilados, a los lados del mercado" },
    bone:     { name: "Hueso",      css: "#e6dcc4", claw: 0, where: "Lo deja la manada al darle ovejas" },
    iron:     { name: "Hierro",     css: "#9aa3ad", claw: 3, hp: 900,    yield: 4, color: 0x6d5f5a, where: "Vetas al sur, tras el mercado" },
    silver:   { name: "Plata",      css: "#dfe8f2", claw: 5, hp: 16000,  yield: 4, color: 0xc4d2e0, where: "Vetas al norte del taller y al suroeste" },
    obsidian: { name: "Obsidiana",  css: "#a377e0", claw: 7, hp: 260000, yield: 3, color: 0x2a1740, where: "Vetas en la esquina noroeste" },
    lanolin:  { name: "Lanolina",   css: "#f0cf6a", claw: 0, where: "Se separa sola al cardar" }
  },
  NODE_RESPAWN: 100,
  NODES: [
    { mat: "wood", x: -20, z: 24 }, { mat: "wood", x: -13, z: 30 }, { mat: "wood", x: 16, z: 29 }, { mat: "wood", x: -37, z: -12 },
    { mat: "iron", x: 24, z: 23 }, { mat: "iron", x: 34, z: 27 }, { mat: "iron", x: -25, z: 32 },
    { mat: "silver", x: 30, z: -24 }, { mat: "silver", x: 37, z: -30 }, { mat: "silver", x: -36, z: 25 },
    { mat: "obsidian", x: -29, z: -26 }, { mat: "obsidian", x: -37, z: -31 }
  ],

  // ----------------------------------------------------------
  // ÁRBOL DE HERRAMIENTAS: 6 ramas × 6 herramientas × 5 refuerzos
  // ----------------------------------------------------------
  TIER_GOLD: [80, 4500, 80000, 2200000, 9000000, 32000000],
  TIER_MATS: [
    { wood: 5 }, { wood: 12, bone: 8 }, { wood: 20, bone: 16, iron: 10 },
    { iron: 24, bone: 30, silver: 8 }, { iron: 30, bone: 45, silver: 22 }, { silver: 30, bone: 60, obsidian: 14 }
  ],
  TIER_RATE: 0.36, TIER_RATE_GROWTH: 3.0, REFINE_RATE: 0.10, REFINE_MAX: 5,
  TIER_WASTE: [0.30, 0.23, 0.17, 0.12, 0.07, 0.03],
  TIER_QGAIN: [1, 2, 3, 4, 5, 7],
  TIER_QCAP: [62, 70, 78, 86, 94, 100],
  TIER_LIFE: [1300, 1700, 2200, 2800, 3500, 4500], // segundos de trabajo hasta gastarse
  STATIONS: [
    {
      id: "card", name: "Cardado", from: "raw", to: "roving", costMult: 0.8, stage: [1, 2, 3, 5, 6, 7],
      role: "Peina la lana en bruto y la convierte en mecha. También separa la lanolina.",
      pos: { x: 24.2, z: -7 }, color: 0xb98a57,
      tiers: [
        ["Cardas de mano", "Dos paletas de púas y mucha paciencia."],
        ["Peine de hueso", "Costillas talladas: abre el nudo sin romper la fibra."],
        ["Cardadora de tambor", "Un cilindro de púas movido a manivela."],
        ["Cardadora de colmillos", "Colmillos de la manada engastados en hierro."],
        ["Carda de vapor", "Tres tambores de plata que no paran nunca."],
        ["Carda abisal", "Púas de obsidiana: separa la fibra de su sombra."]
      ]
    },
    {
      id: "spin", name: "Hilado", from: "roving", to: "yarn", costMult: 1.0, stage: [1, 2, 3, 5, 6, 7],
      role: "Tuerce la mecha y la vuelve hilo. Es el corazón del taller.",
      pos: { x: 31.8, z: -7 }, color: 0xc28b52,
      tiers: [
        ["Huso de madera", "Un palo, un peso y un giro de muñeca."],
        ["Huso de hueso con volante", "Gira más tiempo y el hilo sale parejo."],
        ["Rueca de pedal", "El pie marca el ritmo y las manos quedan libres."],
        ["Rueca doble", "Dos bobinas y dos cabos a la vez."],
        ["Hiladora de ocho husos", "Ocho husos de plata movidos por una rueda."],
        ["Rueca de las Parcas", "Hila lo que todavía no ha sido cortado."]
      ]
    },
    {
      id: "dye", name: "Tinte", from: "yarn", to: "dyed", costMult: 1.25, stage: [2, 2, 3, 5, 6, 7],
      role: "Fija el color en el hilo y multiplica lo que pagan por él.",
      pos: { x: 24.2, z: 0.4 }, color: 0xa60e26,
      tiers: [
        ["Olla de barro", "Raíces, cochinilla y fuego lento."],
        ["Caldero de cobre", "Reparte el calor: menos madejas perdidas."],
        ["Tina carmesí", "Esencia hirviente para un rojo que no destiñe."],
        ["Tina de tres baños", "Mordiente, color y fijado sin sacar la madeja."],
        ["Alambique de tintes", "Destila el color puro, gota a gota."],
        ["Pozo del eclipse", "Un negro tan hondo que devuelve la mirada."]
      ]
    },
    {
      id: "loom", name: "Telar", from: "dyed", to: "cloth", costMult: 1.7, stage: [2, 2, 3, 5, 6, 7],
      role: "Cruza trama y urdimbre: el paño es el producto más valioso.",
      pos: { x: 31.8, z: 0.4 }, color: 0x7c3e4c,
      tiers: [
        ["Bastidor de ramas", "Cuatro palos y un peine de urdir."],
        ["Telar de cintura", "Tensas la urdimbre con el propio cuerpo."],
        ["Telar gótico", "Cuatro lizos y dibujos sombríos."],
        ["Telar de lanzadera", "La lanzadera vuela sola de orilla a orilla."],
        ["Telar de tapices reales", "Tarjetas perforadas que dictan el dibujo."],
        ["Telar maldito", "Teje de noche, solo, y nunca se equivoca."]
      ]
    },
    {
      id: "tailor", name: "Sastrería", costMult: 1.2, stage: [2, 3, 4, 5, 6, 7],
      role: "Da forma a los encargos: más pedidos a la vez, mejor paga y más plazo.",
      pos: { x: 24.2, z: 7.8 }, color: 0x4b1d52,
      tiers: [
        ["Costurero", "Aguja, dedal y un cuaderno de medidas."],
        ["Mesa de corte", "Espacio para trabajar dos encargos."],
        ["Mesa de sastrería vampírica", "Patrones de corte aristocrático."],
        ["Taller de capas", "Forros, hombreras y botones de plata."],
        ["Atelier de la noche", "La nobleza hace fila en la puerta."],
        ["Casa de costura eterna", "Una firma que sobrevive a sus clientes."]
      ]
    },
    {
      id: "forge", name: "Forja", costMult: 1.4, stage: [2, 3, 4, 5, 6, 8],
      role: "Fabrica las piezas de las demás ramas. Cada nivel permite el siguiente en todo el taller y reduce el desgaste.",
      pos: { x: 31.8, z: 7.8 }, color: 0x9214ff,
      tiers: [
        ["Banco de carpintero", "Sierra, gubia y cola de hueso."],
        ["Fragua de campo", "Fuelle pequeño, clavos y herrajes."],
        ["Forja de hierro", "Engranajes y ejes a medida."],
        ["Forja de plata", "Metal noble para piezas de precisión."],
        ["Forja textil maldita", "Fuego arcano para piezas imposibles."],
        ["Corazón de obsidiana", "Late. Nada de lo que forja se rompe del todo."]
      ]
    }
  ],

  // Talentos: nodos especiales que cuelgan de cada rama
  PERKS: [
    { id: "claw_card",  station: "card", tier: 2, gold: 9000,    mats: { bone: 10 },             name: "Zarpa cardadora", desc: "Los críticos arrancan un 50% más de lana." },
    { id: "lanolin",    station: "card", tier: 4, gold: 3000000,  mats: { silver: 6 },            name: "Trampa de lanolina", desc: "El doble de lanolina y reparaciones un 30% más baratas." },
    { id: "momentum",   station: "spin", tier: 2, gold: 12000,    mats: { wood: 14 },             name: "Volante cargado", desc: "Tus zarpazos impulsan las máquinas el doble de tiempo." },
    { id: "double_ply", station: "spin", tier: 4, gold: 4500000,  mats: { silver: 10 },           name: "Doble cabo", desc: "El hilado rinde un 15% más de hilo." },
    { id: "blood_dye",  station: "dye",  tier: 2, gold: 16000,    mats: { bone: 16 },             name: "Mordiente de sangre", desc: "Alimentar a los lobos impulsa el tinte durante 25 s." },
    { id: "deep_color", station: "dye",  tier: 4, gold: 6000000,  mats: { silver: 10 },           name: "Color profundo", desc: "+8 de calidad a todo lo que sale del tinte." },
    { id: "shuttle",    station: "loom", tier: 3, gold: 240000,   mats: { iron: 14, bone: 20 },   name: "Lanzadera de hueso", desc: "El telar trabaja un 30% más rápido." },
    { id: "heraldry",   station: "loom", tier: 5, gold: 24000000, mats: { silver: 20 },           name: "Patrón heráldico", desc: "El paño se vende un 20% más caro." },
    { id: "label",      station: "tailor", tier: 2, gold: 40000,  mats: { iron: 6 },              name: "Etiqueta de la casa", desc: "Ganas el doble de reputación con cada encargo." },
    { id: "patron",     station: "tailor", tier: 4, gold: 5000000, mats: { silver: 8 },           name: "Mecenas nocturno", desc: "Los encargos traen el doble de materiales." },
    { id: "pack_call",  station: "forge", tier: 3, gold: 900000,  mats: { iron: 20, bone: 30 },   name: "Llamada de la manada", desc: "Los lobos recogen solos las ovejas esquiladas (75% de recompensa)." },
    { id: "gargoyle",   station: "forge", tier: 4, gold: 7000000, mats: { silver: 14 },           name: "Gárgola engrasadora", desc: "Repara sola cualquier máquina que baje del 40%, si puedes pagarlo." }
  ],

  // ----------------------------------------------------------
  // EVENTOS
  // ----------------------------------------------------------
  EVENT_GAP: [480, 780],
  EVENTS: {
    moon:     { name: "Luna carmesí", stage: 2, time: 100, good: true,  desc: "Críticos +20% y ovejas raras más frecuentes." },
    stampede: { name: "Estampida", stage: 2, time: 60, good: true,      desc: "El rebaño corre, pero cada vellón rinde un 60% más." },
    merchant: { name: "Mercader errante", stage: 2, time: 150, good: true, desc: "Paga el doble por un producto concreto." },
    moths:    { name: "Plaga de polillas", stage: 2, time: 75, foes: 8, desc: "Destrúyelas en el taller o devorarán el 12% de tu almacén." },
    raid:     { name: "Lobos salvajes", stage: 3, time: 80, foes: 4,   desc: "Atacan el corral. Ahuyéntalos o matarán ovejas y espantarán al rebaño." },
    vampires: { name: "Vampiros del Alba", stage: 2, time: 95, foes: 3, desc: "Roba-ovejas atacan al alba e infectan el rebaño. ¡Lobos saciados te ayudan!" },
    frost:    { name: "Helada", stage: 3, time: 120, desc: "Las máquinas van un 50% más lentas si no las impulsas con tus garras." }
  },

  // ----------------------------------------------------------
  // PUEBLO DE BUȘTENI (cada 7 días), AGUJA DE ORO, FILTRO MÁGICO Y VACAS
  // ----------------------------------------------------------
  DAY_SECONDS: 90, // 1 día nocturno = 90 s (Día 7 = Semana 1 completa → abre el Pueblo)
  BLOOD_TREE: [
    { tier: 1, id: "golden_needle", name: "Aguja de Oro", gold: 80, mats: { wood: 2 }, desc: "Prioridad Semana 1. Extrae 200 cm³ de sangre con un punto de oro en el Pueblo." },
    { tier: 2, id: "glass_alembic", name: "Alambique de Vidrio", gold: 450, mats: { wood: 4, bone: 4 }, desc: "Destila sangre animal y prepara el camino para el Filtro Mágico." },
    { tier: 3, id: "magic_filter",  name: "Filtro Mágico", gold: 1800, mats: { iron: 6, bone: 6 }, desc: "Filtra sangre de vacas de forma pura y permite mantener y alimentar vacas." },
    { tier: 4, id: "cow_barn",      name: "Establo de Vacas", gold: 9500, mats: { wood: 14, iron: 10 }, desc: "Amplía el establo hasta 6 vacas y duplica la sangre filtrada diaria." },
    { tier: 5, id: "redemption_cup",name: "Cáliz de Redención", gold: 45000, mats: { silver: 6, bone: 18 }, desc: "La sangre filtrada otorga +20% daño y purifica tu moral." }
  ],
  MAIDEN_BLOOD_CC: 200,
  MAIDEN_BLOOD_COST: 120,
  COW_MAX: 6,
  getCowCost(n) { return Math.round(600 * Math.pow(2.1, n)); },
  COW_FEED_COST: 45,

  CLIENTS: ["Condesa Ylva", "Barón Orlok", "Madre Salvia", "El Sepulturero", "Hermanas Corvo", "Capitán Ruán", "Dama Ceniza",
    "Marqués de Hiel", "La Viuda Tarn", "Obispo Mudo", "Doctor Vesper", "Príncipe Azog"],

  // ----------------------------------------------------------
  // ETAPAS: 8 capítulos. Los contadores empiezan de cero en cada uno.
  // ----------------------------------------------------------
  STAGES: [
    { name: "La primera sed", text: "Un corral ajeno, tres lobos flacos y un taller vacío. Aprende el oficio con las uñas.",
      goals: [["shear", 20], ["feed", 18], ["claw", 2], ["tool", "spin", 1], ["make", "yarn", 120]] },
    { name: "El oficio", text: "El pueblo pregunta quién hila de noche. Monta la cadena completa y atiende tus primeros encargos.",
      goals: [["shear", 120], ["orders", 9], ["tool", "loom", 1], ["tool", "spin", 2], ["claw", 3], ["make", "cloth", 260]] },
    { name: "Taller de hierro", text: "La madera ya no aguanta el ritmo. Domina el hierro y cuida lo que construyes.",
      goals: [["shearType", "red", 27], ["tool", "spin", 3], ["orders", 9], ["events", 4], ["repair", 8], ["make", "cloth", 3200]] },
    { name: "Cuernos y colmillos", text: "Llegan las carneras. Una manada fuerte y un rebaño bien cuidado valen más que cien garras.",
      goals: [["shearType", "horned", 23], ["feed", 180], ["wolves", 10], ["fine", 8, 60], ["perks", 5], ["tool", "forge", 3]] },
    { name: "Plata nocturna", text: "La nobleza paga en plata y exige perfección.",
      goals: [["shear", 290], ["tool", "loom", 4], ["fine", 16, 70], ["events", 14], ["vamp", 15], ["make", "cloth", 32000]] },
    { name: "Noche de seda", text: "Algo que no es de este mundo pasta entre las tuyas.",
      goals: [["shearType", "lunar", 7], ["tool", "spin", 5], ["fine", 14, 78], ["events", 9], ["lineage", 6], ["make", "cloth", 90000]] },
    { name: "Corte de obsidiana", text: "Los señores de la noche quieren su atavío. Tu taller es ya una leyenda.",
      goals: [["claw", 8], ["shearType", "black", 105], ["tool", "loom", 6], ["fine", 16, 84], ["perks", 11], ["vamp", 18]] },
    { name: "El Manto del Primigenio", text: "Una sola prenda, tejida con todas las lanas del valle. Cuando esté lista, nada volverá a tener sed.",
      goals: [["vamp", 20], ["wolves", 15], ["tool", "forge", 6], ["fine", 16, 88], ["mantle"]] }
  ],
  MANTLE: { white: 100000, merino: 50000, red: 100000, horned: 70000, black: 100000, lunar: 16000 },
  MANTLE_QUALITY: 80,

  TROUGH: { x: 8.5, z: -5.2 },

  // Coordenadas de Zonas en el Mapa 3D
  ZONES: {
    corral:  { name: "Corral de Ovejas",   x: 0,   z: -16, radius: 18 },
    wolves:  { name: "Guarida de Lobos",   x: -28, z: 4,   radius: 11 },
    textile: { name: "Zona Textil",        x: 28,  z: 0,   radius: 13 },
    market:  { name: "Mercado de Sangre",  x: 0,   z: 22,  radius: 9  }
  }
};
