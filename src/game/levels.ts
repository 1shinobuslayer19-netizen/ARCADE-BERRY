import {
  DialogueLine,
  EnemyEntity,
  InteractableProp,
  LevelMeta,
  NpcEntity,
  TileType,
  WorldItem,
} from './types';

export const TILE_SIZE = 16;
export const MAP_WIDTH = 64;
export const MAP_HEIGHT = 44;

export const CAMPAIGN_LEVELS: LevelMeta[] = [
  {
    id: 1,
    title: 'El Santuario',
    subtitle: 'Primer Latido',
    themeLabel: 'Santuario Antiguo',
    heartPieceName: 'Fragmento del Alba',
    bossName: 'Guardián del Bosque',
    difficultyLabel: 'Inicial · 5 enemigos',
    missionSummary:
      'Reúne la Flor del Santuario, la Ofrenda Sagrada y la Reliquia del Santuario para la Abuela Fumiko.',
    missionCollectibles: [
      { kind: 'flor_santuario', name: 'Flor del Santuario' },
      { kind: 'ofrenda_sagrada', name: 'Ofrenda Sagrada' },
      { kind: 'reliquia_antigua', name: 'Reliquia del Santuario' },
    ],
    description:
      'Un amplio poblado japonés y santuario antiguo rodeado de cerezos, casas tradicionales, bambú y primeras señales de invasión.',
    playable: true,
    accentColor: '#e85d75',
  },
  {
    id: 2,
    title: 'El Bosque',
    subtitle: 'Segundo Latido',
    themeLabel: 'Bosque Profundo',
    heartPieceName: 'Fragmento de la Brisa',
    bossName: 'Espectro del Bosque',
    difficultyLabel: 'Media · 7 enemigos',
    missionSummary:
      'Consigue la Baya del Bosque, la Seta Mágica y el Cristal del Bosque para el Monje Haruto.',
    missionCollectibles: [
      { kind: 'baya_silvestre', name: 'Baya del Bosque' },
      { kind: 'seta_magica', name: 'Seta Mágica' },
      { kind: 'cristal_bosque', name: 'Cristal del Bosque' },
    ],
    description:
      'Un bosque extenso con cabañas madereras, campamentos saqueados, ruinas musgosas y senderos profundos invadidos por Tanukis y Hongos.',
    playable: true,
    accentColor: '#6ca965',
  },
  {
    id: 3,
    title: 'El Lago',
    subtitle: 'Tercer Latido',
    themeLabel: 'Lago y Cascadas',
    heartPieceName: 'Fragmento del Crepúsculo',
    bossName: 'Kitsune del Lago',
    difficultyLabel: 'Desafiante · 9 enemigos',
    missionSummary:
      'Encuentra la Perla del Lago, la Concha de Nácar y la Piedra Luminosa para la Barquera Mei.',
    missionCollectibles: [
      { kind: 'perla_lago', name: 'Perla del Lago' },
      { kind: 'concha_nacar', name: 'Concha de Nácar' },
      { kind: 'piedra_luminosa', name: 'Piedra Luminosa' },
    ],
    description:
      'Un gran lago con cascadas, muelles, casas ribereñas, almacenes dañados y pasarelas conectando islas tomadas por Kappas.',
    playable: true,
    accentColor: '#4ea8cc',
  },
  {
    id: 4,
    title: 'El Bosque Mágico',
    subtitle: 'Corazón Completo',
    themeLabel: 'Bosque Encantado',
    heartPieceName: 'Fragmento de la Promesa',
    bossName: 'Soberano del Bosque Mágico',
    difficultyLabel: 'Final (3 Fases) · 11 enemigos',
    missionSummary:
      'Recoge el Fragmento de Estrella, el Orbe Lunar y la Flor Estelar para abrir el portón arcano.',
    missionCollectibles: [
      { kind: 'fragmento_estrella', name: 'Fragmento de Estrella' },
      { kind: 'amuleto_lunar', name: 'Orbe Lunar' },
      { kind: 'flor_estelar', name: 'Flor Estelar' },
    ],
    description:
      'Un vasto reino crepuscular de cabañas encantadas, ruinas lunares y corrupción mágica donde aguarda el jefe final y el secreto de Sugi.',
    playable: true,
    accentColor: '#c77dff',
  },
];

export function isTileSolid(tile: TileType): boolean {
  return (
    tile === TileType.WATER ||
    tile === TileType.WATERFALL ||
    tile === TileType.TREE_CEDAR ||
    tile === TileType.BIG_TREE ||
    tile === TileType.TREE_SAKURA ||
    tile === TileType.TREE_MAGIC ||
    tile === TileType.MAGIC_CRYSTAL ||
    tile === TileType.BAMBOO ||
    tile === TileType.HOUSE_WALL ||
    tile === TileType.HOUSE_ROOF ||
    tile === TileType.HOUSE_DOOR ||
    tile === TileType.CABIN_WALL ||
    tile === TileType.CABIN_ROOF ||
    tile === TileType.MAGIC_WALL ||
    tile === TileType.MAGIC_ROOF ||
    tile === TileType.RUIN_WALL ||
    tile === TileType.ROCK ||
    tile === TileType.BUSH ||
    tile === TileType.FENCE ||
    tile === TileType.GATE_LOCKED
  );
}

export interface LevelData {
  levelId: number;
  width: number;
  height: number;
  tiles: TileType[][];
  spawn: { x: number; y: number };
  npcs: NpcEntity[];
  items: WorldItem[];
  enemies: EnemyEntity[];
  props: InteractableProp[];
  ambientParticle: 'petal' | 'firefly' | 'magic';
  questTokenLabel: string;
  introDialogue: DialogueLine[];
  gateCoordinates: { x: number; y: number }[];
  altarCoords: { x: number; y: number };
  portalCoords: { x: number; y: number };
}

class WorldBuilder {
  public tiles: TileType[][];
  public width: number;
  public height: number;

  constructor(width: number, height: number, fillTile: TileType) {
    this.width = width;
    this.height = height;
    this.tiles = Array.from({ length: height }, () =>
      Array.from({ length: width }, () => fillTile)
    );
  }

  public set(x: number, y: number, tile: TileType): void {
    if (x >= 0 && y >= 0 && x < this.width && y < this.height) {
      this.tiles[y][x] = tile;
    }
  }

  public get(x: number, y: number): TileType {
    return this.tiles[y]?.[x] ?? TileType.GRASS;
  }

  public fillRect(x: number, y: number, w: number, h: number, tile: TileType): void {
    for (let ry = y; ry < y + h; ry++) {
      for (let rx = x; rx < x + w; rx++) {
        this.set(rx, ry, tile);
      }
    }
  }

  public drawPathH(x1: number, x2: number, y: number, tile: TileType, thickness = 1): void {
    const start = Math.min(x1, x2);
    const end = Math.max(x1, x2);
    for (let x = start; x <= end; x++) {
      for (let t = 0; t < thickness; t++) {
        this.set(x, y + t, tile);
      }
    }
  }

  public drawPathV(x: number, y1: number, y2: number, tile: TileType, thickness = 1): void {
    const start = Math.min(y1, y2);
    const end = Math.max(y1, y2);
    for (let y = start; y <= end; y++) {
      for (let t = 0; t < thickness; t++) {
        this.set(x + t, y, tile);
      }
    }
  }

  public border(primary: TileType, secondary?: TileType): void {
    for (let x = 0; x < this.width; x++) {
      this.set(x, 0, primary);
      this.set(x, this.height - 1, primary);
      if (secondary && x % 3 === 0) {
        this.set(x, 1, secondary);
        this.set(x, this.height - 2, secondary);
      }
    }
    for (let y = 0; y < this.height; y++) {
      this.set(0, y, primary);
      this.set(this.width - 1, y, primary);
      if (secondary && y % 4 === 0) {
        this.set(1, y, secondary);
        this.set(this.width - 2, y, secondary);
      }
    }
  }

  public stampHouse(
    x: number,
    y: number,
    w: number,
    style: 'japanese' | 'cabin' | 'magic',
    opts?: {
      tallRoof?: boolean;
      porch?: boolean;
      damaged?: boolean;
      doorOffset?: number;
      corruptFront?: boolean;
    }
  ): void {
    const roof =
      style === 'cabin'
        ? TileType.CABIN_ROOF
        : style === 'magic'
        ? TileType.MAGIC_ROOF
        : TileType.HOUSE_ROOF;
    const wall =
      style === 'cabin'
        ? TileType.CABIN_WALL
        : style === 'magic'
        ? TileType.MAGIC_WALL
        : TileType.HOUSE_WALL;
    const porchTile = opts?.damaged ? TileType.DAMAGED_FLOOR : TileType.WOOD_FLOOR;

    const roofRows = opts?.tallRoof ? 2 : 1;
    for (let ry = 0; ry < roofRows; ry++) {
      this.fillRect(x, y + ry, w, 1, roof);
    }
    const wallY = y + roofRows;
    this.fillRect(x, wallY, w, 1, wall);

    const doorX = x + (opts?.doorOffset ?? Math.floor(w / 2));
    this.set(doorX, wallY, TileType.HOUSE_DOOR);

    if (opts?.damaged) {
      // Monster raid damaged corner & scorched porch
      this.set(x + w - 1, wallY, TileType.RUIN_WALL);
      this.set(x + w - 1, y + roofRows - 1, TileType.RUIN_WALL);
    }

    if (opts?.porch !== false) {
      const porchY = wallY + 1;
      this.fillRect(x, porchY, w, 1, porchTile);
      if (opts?.damaged) {
        this.set(x + w - 1, porchY, TileType.DAMAGED_FLOOR);
        this.set(doorX, porchY, TileType.DAMAGED_FLOOR);
      }
    }

    if (opts?.corruptFront) {
      const cy = wallY + 2;
      this.set(x + w - 2, cy, TileType.DARK_CORRUPTION);
      this.set(x + w - 1, cy, TileType.DARK_CORRUPTION);
    }
  }

  public stampFenceBox(
    x: number,
    y: number,
    w: number,
    h: number,
    openings: { x: number; y: number; broken?: boolean }[]
  ): void {
    for (let rx = x; rx < x + w; rx++) {
      this.set(rx, y, TileType.FENCE);
      this.set(rx, y + h - 1, TileType.FENCE);
    }
    for (let ry = y; ry < y + h; ry++) {
      this.set(x, ry, TileType.FENCE);
      this.set(x + w - 1, ry, TileType.FENCE);
    }
    for (const op of openings) {
      this.set(op.x, op.y, op.broken ? TileType.BROKEN_FENCE : TileType.GRASS);
    }
  }

  public stampRuins(
    x: number,
    y: number,
    w: number,
    h: number,
    floorTile: TileType,
    corrupt = true
  ): void {
    this.fillRect(x, y, w, h, floorTile);
    for (let rx = x; rx < x + w; rx++) {
      if (rx % 2 === 0) this.set(rx, y, TileType.RUIN_WALL);
      if (rx % 3 === 0) this.set(rx, y + h - 1, TileType.RUIN_WALL);
    }
    for (let ry = y + 1; ry < y + h - 1; ry++) {
      if (ry % 2 === 1) this.set(x, ry, TileType.RUIN_WALL);
      if (ry % 2 === 0) this.set(x + w - 1, ry, TileType.RUIN_WALL);
    }
    if (corrupt) {
      this.set(x + 1, y + 1, TileType.DARK_CORRUPTION);
      this.set(x + w - 2, y + h - 2, TileType.DARK_CORRUPTION);
    }
  }

  public scatterFlowers(
    x: number,
    y: number,
    w: number,
    h: number,
    flowerTile: TileType,
    baseTile: TileType,
    mod = 5
  ): void {
    for (let ry = y; ry < y + h; ry++) {
      for (let rx = x; rx < x + w; rx++) {
        if (this.get(rx, ry) === baseTile && (rx * 7 + ry * 13) % mod === 0) {
          this.set(rx, ry, flowerTile);
        }
      }
    }
  }
}

export function createLevel(levelId: number): LevelData {
  if (levelId === 2) return createLevel2();
  if (levelId === 3) return createLevel3();
  if (levelId === 4) return createLevel4();
  return createLevel1();
}

// =========================================================================
// NIVEL 1: EL SANTUARIO (64x44)
// Expanded traditional Japanese village + sakura gardens + bamboo ruins + Grand Sanctuary courtyard
// =========================================================================
function createLevel1(): LevelData {
  const b = new WorldBuilder(MAP_WIDTH, MAP_HEIGHT, TileType.GRASS);
  b.border(TileType.TREE_CEDAR, TileType.TREE_SAKURA);

  // Decorative groves framing the districts (still leaving wide connected roads!)
  b.fillRect(2, 2, 2, 4, TileType.TREE_SAKURA);
  b.fillRect(2, 39, 3, 3, TileType.TREE_SAKURA);
  b.fillRect(28, 3, 6, 4, TileType.TREE_SAKURA);
  b.fillRect(1, 25, 4, 2, TileType.TREE_CEDAR);
  b.fillRect(27, 25, 2, 3, TileType.TREE_SAKURA);

  // District 1: South-West Sakura Village (Spawn x=7, y=36)
  b.drawPathH(6, 36, 35, TileType.DIRT_PATH, 2);
  b.drawPathV(11, 22, 36, TileType.DIRT_PATH, 2);
  b.drawPathV(26, 20, 36, TileType.DIRT_PATH, 2);

  // Berry's starting cottage & neighbor homes
  b.stampHouse(4, 30, 5, 'japanese', { tallRoof: true, porch: true });
  b.stampHouse(14, 29, 4, 'japanese', { porch: true });
  b.stampFenceBox(13, 28, 7, 7, [
    { x: 16, y: 34, broken: true },
    { x: 17, y: 34, broken: true },
    { x: 13, y: 32, broken: false },
  ]);
  b.set(16, 35, TileType.DARK_CORRUPTION);

  // Invaded Wooden Storehouse (South village edge)
  b.stampHouse(21, 37, 5, 'cabin', { porch: true, damaged: true, corruptFront: true });
  b.set(20, 39, TileType.DARK_CORRUPTION);

  // Village koi pond
  b.fillRect(4, 38, 6, 3, TileType.WATER);
  b.set(6, 39, TileType.STEPPING_STONE);
  b.set(7, 39, TileType.LILY_PAD);

  // District 2: Central Town Plaza (x=4..34, y=13..24)
  b.fillRect(10, 17, 17, 6, TileType.STONE_PATH);
  b.drawPathH(6, 36, 19, TileType.STONE_PATH, 2);
  b.stampHouse(11, 13, 6, 'japanese', { tallRoof: true, porch: true }); // Tea House Inn
  b.stampHouse(4, 17, 4, 'cabin', { porch: true }); // Craft Cottage
  // Eastern Invaded Traditional House with monster breach
  b.stampHouse(27, 14, 5, 'japanese', { porch: true, damaged: true, corruptFront: true });
  b.stampFenceBox(26, 13, 7, 7, [
    { x: 26, y: 17, broken: true },
    { x: 28, y: 19, broken: true },
    { x: 29, y: 19, broken: true },
  ]);
  b.set(29, 20, TileType.DARK_CORRUPTION);
  b.set(30, 20, TileType.DARK_CORRUPTION);

  // Small Sakura Garden for Flor del Santuario (West side)
  b.drawPathH(4, 10, 24, TileType.DIRT_PATH, 1);
  b.set(3, 23, TileType.TREE_SAKURA);
  b.set(8, 24, TileType.TREE_SAKURA);
  b.set(5, 22, TileType.BUSH);

  // District 3: Abuela Fumiko's Northern Sanctuary Pavilion (x=4..33, y=3..11)
  b.drawPathV(9, 8, 17, TileType.STONE_PATH, 2);
  b.drawPathH(9, 26, 9, TileType.STONE_PATH, 2);
  b.stampHouse(6, 3, 7, 'japanese', { tallRoof: true, porch: true, doorOffset: 3 });
  b.fillRect(16, 4, 4, 3, TileType.WATER);
  b.set(17, 5, TileType.LILY_PAD);
  b.set(22, 4, TileType.TREE_SAKURA);
  b.set(26, 5, TileType.TREE_SAKURA);
  b.set(22, 11, TileType.BUSH);

  // District 4: Bamboo Grove & Invaded Ruined Shrine (South-East x=30..61, y=26..41)
  b.drawPathH(35, 55, 31, TileType.DIRT_PATH, 2);
  b.drawPathH(34, 52, 38, TileType.DIRT_PATH, 1);
  b.drawPathV(45, 29, 39, TileType.DIRT_PATH, 2);

  // Stream dividing bamboo grove with two wooden bridges
  b.drawPathV(39, 26, 42, TileType.WATER, 2);
  b.fillRect(39, 31, 2, 2, TileType.WOOD_BRIDGE);
  b.fillRect(39, 38, 2, 1, TileType.WOOD_BRIDGE);

  // Bamboo thickets
  b.fillRect(32, 27, 4, 3, TileType.BAMBOO);
  b.fillRect(33, 38, 3, 3, TileType.BAMBOO);
  b.fillRect(43, 26, 4, 2, TileType.BAMBOO);
  b.fillRect(58, 26, 3, 6, TileType.BAMBOO);

  // Abandoned Ruined Store & Shrine in SE
  b.stampRuins(48, 28, 9, 8, TileType.STONE_PATH, true);
  b.set(48, 31, TileType.DIRT_PATH);
  b.set(48, 32, TileType.DIRT_PATH);
  b.set(56, 31, TileType.DIRT_PATH);
  b.stampHouse(51, 38, 4, 'cabin', { porch: true, damaged: true, corruptFront: true });
  b.set(49, 40, TileType.DARK_CORRUPTION);

  // District 5: Locked Sanctuary Gate & Grand Boss Courtyard (North-East x=36..61, y=3..24)
  // Seal North-East quadrant strictly behind x=37 (y=2..24) and y=24 (x=37..62)
  b.drawPathV(37, 2, 24, TileType.TREE_CEDAR, 1);
  b.drawPathH(37, 62, 24, TileType.TREE_CEDAR, 1);

  // Road up to the Sanctuary Gate at (37, 13..14)
  b.drawPathH(26, 45, 13, TileType.STONE_PATH, 2);
  b.set(37, 13, TileType.GATE_LOCKED);
  b.set(37, 14, TileType.GATE_LOCKED);
  b.set(41, 12, TileType.TREE_CEDAR);
  b.set(41, 13, TileType.TORII);
  b.set(41, 14, TileType.TORII);
  b.set(41, 15, TileType.TREE_CEDAR);

  // Spacious Grand Sanctuary Arena (x=45..59, y=6..21 -> 15x16 open!)
  b.fillRect(45, 6, 15, 16, TileType.GRASS);
  b.fillRect(47, 8, 11, 12, TileType.STONE_PATH);
  b.fillRect(49, 10, 7, 8, TileType.GRASS);
  b.set(46, 5, TileType.TREE_SAKURA);
  b.set(59, 5, TileType.TREE_SAKURA);
  b.set(46, 22, TileType.TREE_SAKURA);
  b.set(59, 22, TileType.TREE_SAKURA);
  b.set(57, 13, TileType.ALTAR);

  b.scatterFlowers(2, 2, 60, 40, TileType.GRASS_FLOWER, TileType.GRASS, 6);

  return {
    levelId: 1,
    width: MAP_WIDTH,
    height: MAP_HEIGHT,
    tiles: b.tiles,
    spawn: { x: 6 * TILE_SIZE, y: 36 * TILE_SIZE },
    ambientParticle: 'petal',
    questTokenLabel: 'Reliquias',
    gateCoordinates: [
      { x: 37, y: 13 },
      { x: 37, y: 14 },
    ],
    altarCoords: { x: 57, y: 13 },
    portalCoords: { x: 58, y: 9 },
    introDialogue: [
      {
        speaker: 'Sugi',
        portrait: 'sugi',
        text: '¡Ánimo, Berry! Las sombras están rondando el poblado y las cercas del Santuario. Reúne la Flor del Santuario, la Ofrenda Sagrada y la Reliquia del Santuario y llévaselas a la Abuela Fumiko [F].',
      },
    ],
    npcs: [
      {
        id: 'fumiko',
        name: 'Abuela Fumiko',
        role: 'Guardiana del Santuario',
        x: 9 * TILE_SIZE,
        y: 8 * TILE_SIZE,
        w: 14,
        h: 14,
        dir: 'down',
      },
      {
        id: 'kenji',
        name: 'Carpintero Kenji',
        role: 'Cuidador del Torii',
        x: 35 * TILE_SIZE,
        y: 12 * TILE_SIZE,
        w: 14,
        h: 14,
        dir: 'left',
      },
      {
        id: 'kitsune',
        name: 'Kitsune Blanco',
        role: 'Espíritu del Altar',
        x: 43 * TILE_SIZE,
        y: 11 * TILE_SIZE,
        w: 14,
        h: 14,
        dir: 'left',
      },
    ],
    items: [
      {
        id: 'l1_tok_1',
        kind: 'flor_santuario',
        name: 'Flor del Santuario',
        x: 5 * TILE_SIZE,
        y: 25 * TILE_SIZE,
        bobOffset: 0,
        collected: false,
      },
      {
        id: 'l1_tok_2',
        kind: 'ofrenda_sagrada',
        name: 'Ofrenda Sagrada',
        x: 24 * TILE_SIZE,
        y: 7 * TILE_SIZE,
        bobOffset: 1.3,
        collected: false,
      },
      {
        id: 'l1_tok_3',
        kind: 'reliquia_antigua',
        name: 'Reliquia del Santuario',
        x: 54 * TILE_SIZE,
        y: 31 * TILE_SIZE,
        bobOffset: 2.5,
        collected: false,
      },
      {
        id: 'l1_onigiri_1',
        kind: 'onigiri',
        name: 'Onigiri Casero',
        x: 17 * TILE_SIZE,
        y: 18 * TILE_SIZE,
        bobOffset: 0.7,
        collected: false,
      },
      {
        id: 'l1_matcha_1',
        kind: 'matcha',
        name: 'Té Matcha Tibio',
        x: 34 * TILE_SIZE,
        y: 35 * TILE_SIZE,
        bobOffset: 1.9,
        collected: false,
      },
      {
        id: 'l1_omamori_1',
        kind: 'omamori',
        name: 'Amuleto Omamori',
        x: 43 * TILE_SIZE,
        y: 39 * TILE_SIZE,
        bobOffset: 2.8,
        collected: false,
      },
    ],
    enemies: [
      {
        id: 'l1_wisp_1',
        kind: 'shadow_wisp',
        name: 'Mochi Sombra',
        x: 17 * TILE_SIZE,
        y: 36 * TILE_SIZE,
        w: 14,
        h: 13,
        homeX: 17 * TILE_SIZE,
        homeY: 36 * TILE_SIZE,
        hp: 3,
        maxHp: 3,
        speed: 22,
        damage: 1,
        dir: 'left',
        state: 'patrol',
        stateTimer: 0,
        attackPatternIndex: 0,
        phase: 1,
        patrolAngle: 0,
        hitFlash: 0,
        knockVx: 0,
        knockVy: 0,
        dropItem: 'onigiri',
      },
      {
        id: 'l1_wisp_2',
        kind: 'shadow_wisp',
        name: 'Mochi Invasor',
        x: 30 * TILE_SIZE,
        y: 21 * TILE_SIZE,
        w: 14,
        h: 13,
        homeX: 30 * TILE_SIZE,
        homeY: 21 * TILE_SIZE,
        hp: 3,
        maxHp: 3,
        speed: 23,
        damage: 1,
        dir: 'left',
        state: 'patrol',
        stateTimer: 0,
        attackPatternIndex: 0,
        phase: 1,
        patrolAngle: 0.9,
        hitFlash: 0,
        knockVx: 0,
        knockVy: 0,
      },
      {
        id: 'l1_wisp_3',
        kind: 'shadow_wisp',
        name: 'Mochi del Jardín',
        x: 21 * TILE_SIZE,
        y: 9 * TILE_SIZE,
        w: 14,
        h: 13,
        homeX: 21 * TILE_SIZE,
        homeY: 9 * TILE_SIZE,
        hp: 3,
        maxHp: 3,
        speed: 23,
        damage: 1,
        dir: 'down',
        state: 'patrol',
        stateTimer: 0,
        attackPatternIndex: 0,
        phase: 1,
        patrolAngle: 1.6,
        hitFlash: 0,
        knockVx: 0,
        knockVy: 0,
      },
      {
        id: 'l1_wisp_4',
        kind: 'shadow_wisp',
        name: 'Mochi del Bambú',
        x: 44 * TILE_SIZE,
        y: 33 * TILE_SIZE,
        w: 14,
        h: 13,
        homeX: 44 * TILE_SIZE,
        homeY: 33 * TILE_SIZE,
        hp: 3,
        maxHp: 3,
        speed: 24,
        damage: 1,
        dir: 'up',
        state: 'patrol',
        stateTimer: 0,
        attackPatternIndex: 0,
        phase: 1,
        patrolAngle: 2.2,
        hitFlash: 0,
        knockVx: 0,
        knockVy: 0,
        dropItem: 'omamori',
      },
      {
        id: 'l1_tanuki_1',
        kind: 'dark_tanuki',
        name: 'Tanuki Saqueador',
        x: 52 * TILE_SIZE,
        y: 32 * TILE_SIZE,
        w: 14,
        h: 13,
        homeX: 52 * TILE_SIZE,
        homeY: 32 * TILE_SIZE,
        hp: 4,
        maxHp: 4,
        speed: 26,
        damage: 1,
        dir: 'left',
        state: 'patrol',
        stateTimer: 0,
        attackPatternIndex: 0,
        phase: 1,
        patrolAngle: 0.4,
        hitFlash: 0,
        knockVx: 0,
        knockVy: 0,
        dropItem: 'onigiri',
      },
      {
        id: 'boss_1',
        kind: 'forest_guardian',
        name: 'Guardián del Bosque',
        x: 50 * TILE_SIZE,
        y: 13 * TILE_SIZE,
        w: 20,
        h: 18,
        homeX: 50 * TILE_SIZE,
        homeY: 13 * TILE_SIZE,
        hp: 8,
        maxHp: 8,
        speed: 26,
        damage: 1,
        dir: 'left',
        state: 'patrol',
        stateTimer: 0,
        attackPatternIndex: 0,
        phase: 1,
        patrolAngle: 0,
        hitFlash: 0,
        knockVx: 0,
        knockVy: 0,
        isBoss: true,
        bossLevel: 1,
        dropItem: 'heart_piece',
      },
    ],
    props: [
      {
        id: 'sign_l1',
        kind: 'sign',
        tileX: 10,
        tileY: 36,
        x: 10 * TILE_SIZE,
        y: 36 * TILE_SIZE,
        activated: false,
        label: 'Cartel del Poblado',
        message: [
          '«El Santuario Antiguo» — Las criaturas de sombra han irrumpido cerca de las casas del poblado y el almacén del bambú.',
          'Controles: [Clic Izq.] Espada · [E] Escudo · [Q] Dash · [R] Bola de Fuego · [F] Hablar/Usar.',
        ],
      },
      {
        id: 'barricade_l1_1',
        kind: 'barricade',
        tileX: 25,
        tileY: 22,
        x: 25 * TILE_SIZE,
        y: 22 * TILE_SIZE,
        activated: false,
        label: 'Barricada del Poblado',
        message: [
          'Los aldeanos levantaron esta barricada improvisada para frenar a los monstruos que atacaron la casa del este.',
        ],
      },
      {
        id: 'lantern_l1_1',
        kind: 'lantern',
        tileX: 9,
        tileY: 34,
        x: 9 * TILE_SIZE,
        y: 34 * TILE_SIZE,
        activated: false,
        label: 'Farol de la Aldea',
      },
      {
        id: 'lantern_l1_2',
        kind: 'lantern',
        tileX: 14,
        tileY: 17,
        x: 14 * TILE_SIZE,
        y: 17 * TILE_SIZE,
        activated: false,
        label: 'Farol de la Plaza',
      },
      {
        id: 'lantern_l1_3',
        kind: 'lantern',
        tileX: 14,
        tileY: 8,
        x: 14 * TILE_SIZE,
        y: 8 * TILE_SIZE,
        activated: false,
        label: 'Farol del Pabellón',
      },
      {
        id: 'lantern_l1_4',
        kind: 'lantern',
        tileX: 35,
        tileY: 15,
        x: 35 * TILE_SIZE,
        y: 15 * TILE_SIZE,
        activated: false,
        label: 'Farol del Torii',
      },
      {
        id: 'lantern_l1_5',
        kind: 'lantern',
        tileX: 47,
        tileY: 30,
        x: 47 * TILE_SIZE,
        y: 30 * TILE_SIZE,
        activated: false,
        label: 'Farol del Bambú',
      },
      {
        id: 'lantern_l1_6',
        kind: 'lantern',
        tileX: 54,
        tileY: 10,
        x: 54 * TILE_SIZE,
        y: 10 * TILE_SIZE,
        activated: false,
        label: 'Farol del Altar',
      },
      {
        id: 'crate_l1_1',
        kind: 'crate',
        tileX: 3,
        tileY: 20,
        x: 3 * TILE_SIZE,
        y: 20 * TILE_SIZE,
        activated: false,
        label: 'Caja del Artesano',
      },
      {
        id: 'barrel_l1_1',
        kind: 'barrel',
        tileX: 19,
        tileY: 38,
        x: 19 * TILE_SIZE,
        y: 38 * TILE_SIZE,
        activated: false,
        label: 'Barril del Almacén',
      },
      {
        id: 'barrel_l1_2',
        kind: 'barrel',
        tileX: 49,
        tileY: 39,
        x: 49 * TILE_SIZE,
        y: 39 * TILE_SIZE,
        activated: false,
        label: 'Barril Abandonado',
      },
      {
        id: 'gate_l1',
        kind: 'gate',
        tileX: 37,
        tileY: 13,
        x: 37 * TILE_SIZE,
        y: 13 * TILE_SIZE,
        activated: false,
        label: 'Puerta del Santuario',
      },
      {
        id: 'altar_l1',
        kind: 'altar',
        tileX: 57,
        tileY: 13,
        x: 57 * TILE_SIZE,
        y: 13 * TILE_SIZE,
        activated: false,
        label: 'Altar del Primer Latido',
      },
    ],
  };
}

// =========================================================================
// NIVEL 2: EL BOSQUE (64x44)
// Deep forest with woodcutter hamlet, raided cabins, mossy watchtower ruins & Northeast boss clearing
// =========================================================================
function createLevel2(): LevelData {
  const b = new WorldBuilder(MAP_WIDTH, MAP_HEIGHT, TileType.GRASS);
  b.border(TileType.BIG_TREE, TileType.TREE_CEDAR);

  // Forest canopy clusters (creating winding trails & cozy secret clearings)
  b.fillRect(2, 2, 2, 4, TileType.BIG_TREE);
  b.fillRect(15, 2, 3, 2, TileType.BIG_TREE);
  b.fillRect(29, 2, 4, 3, TileType.BIG_TREE);
  b.fillRect(2, 27, 2, 4, TileType.BIG_TREE);
  b.fillRect(19, 32, 4, 5, TileType.BIG_TREE);
  b.fillRect(28, 17, 4, 4, TileType.BIG_TREE);
  b.fillRect(42, 22, 5, 3, TileType.BIG_TREE);
  b.fillRect(59, 25, 3, 5, TileType.BIG_TREE);

  // District 1: South-West Ranger Outpost (Spawn x=6, y=37)
  b.drawPathH(5, 29, 37, TileType.DIRT_PATH, 2);
  b.drawPathV(10, 18, 38, TileType.DIRT_PATH, 2);
  b.stampHouse(5, 31, 5, 'cabin', { tallRoof: true, porch: true });
  b.stampHouse(13, 33, 4, 'cabin', { porch: true });
  b.stampFenceBox(12, 32, 6, 5, [
    { x: 14, y: 36, broken: false },
    { x: 15, y: 36, broken: false },
  ]);

  // District 2: Invaded Woodcutter Hamlet (West-Center x=3..28, y=13..26)
  b.drawPathH(6, 38, 21, TileType.DIRT_PATH, 2);
  b.drawPathV(25, 11, 29, TileType.DIRT_PATH, 2);
  b.stampHouse(5, 15, 4, 'cabin', { porch: true });
  b.stampHouse(13, 14, 5, 'cabin', { tallRoof: true, porch: true });
  b.stampHouse(20, 16, 4, 'cabin', { porch: true, damaged: true, corruptFront: true });
  b.stampFenceBox(19, 15, 6, 6, [
    { x: 20, y: 20, broken: true },
    { x: 21, y: 20, broken: true },
    { x: 24, y: 18, broken: true },
  ]);
  b.set(21, 21, TileType.DARK_CORRUPTION);
  b.set(17, 22, TileType.DARK_CORRUPTION);

  // District 3: Monje Haruto's Hermitage & Northern Woodland Trail (North-West x=4..38, y=3..12)
  b.drawPathV(8, 8, 20, TileType.DIRT_PATH, 2);
  b.drawPathH(8, 39, 10, TileType.DIRT_PATH, 2);
  b.stampHouse(5, 3, 5, 'japanese', { tallRoof: true, porch: true });
  b.fillRect(19, 5, 8, 4, TileType.GRASS);
  b.drawPathH(19, 28, 6, TileType.DIRT_PATH, 1);
  b.set(22, 4, TileType.BUSH);
  b.set(26, 4, TileType.BUSH);
  b.set(34, 6, TileType.DARK_CORRUPTION);

  // District 4: Raided Timber Camp & Ancient Mossy Watchtower Ruins (South-East x=26..60, y=22..41)
  b.drawPathH(26, 56, 30, TileType.DIRT_PATH, 2);
  b.drawPathH(29, 53, 38, TileType.DIRT_PATH, 1);
  b.drawPathV(41, 26, 39, TileType.DIRT_PATH, 2);

  // Abandoned Woodcutter Camp (Center-South)
  b.stampHouse(31, 27, 4, 'cabin', { porch: true, damaged: true, corruptFront: true });
  b.stampFenceBox(30, 26, 8, 7, [
    { x: 34, y: 32, broken: true },
    { x: 35, y: 32, broken: true },
    { x: 30, y: 29, broken: false },
  ]);
  b.set(33, 33, TileType.DARK_CORRUPTION);
  b.set(36, 34, TileType.DARK_CORRUPTION);

  // Mossy Stone Watchtower Ruins (Far South-East)
  b.stampRuins(48, 28, 10, 9, TileType.STONE_PATH, true);
  b.set(48, 31, TileType.DIRT_PATH);
  b.set(48, 32, TileType.DIRT_PATH);
  b.set(57, 32, TileType.DIRT_PATH);
  b.set(52, 34, TileType.DARK_CORRUPTION);
  b.set(53, 34, TileType.DARK_CORRUPTION);

  // District 5: Locked Woodland Gate & Northeast Boss Clearing (x=40..61, y=3..18)
  b.drawPathV(40, 2, 18, TileType.BIG_TREE, 1);
  b.drawPathH(40, 62, 18, TileType.BIG_TREE, 1);

  b.drawPathH(37, 47, 10, TileType.DIRT_PATH, 2);
  b.set(40, 10, TileType.GATE_LOCKED);
  b.set(40, 11, TileType.GATE_LOCKED);

  // Wide open NE Forest Arena (x=43..59, y=4..16 -> 17x13 open!)
  b.fillRect(43, 4, 17, 13, TileType.GRASS);
  b.fillRect(54, 5, 5, 5, TileType.STONE_PATH);
  b.set(56, 7, TileType.ALTAR);

  b.scatterFlowers(2, 2, 60, 40, TileType.GRASS_FLOWER, TileType.GRASS, 6);

  return {
    levelId: 2,
    width: MAP_WIDTH,
    height: MAP_HEIGHT,
    tiles: b.tiles,
    spawn: { x: 6 * TILE_SIZE, y: 37 * TILE_SIZE },
    ambientParticle: 'firefly',
    questTokenLabel: 'Tesoros',
    gateCoordinates: [
      { x: 40, y: 10 },
      { x: 40, y: 11 },
    ],
    altarCoords: { x: 56, y: 7 },
    portalCoords: { x: 58, y: 4 },
    introDialogue: [
      {
        speaker: 'Sugi',
        portrait: 'sugi',
        text: '¡Bienvenida a El Bosque, Berry! Los Tanukis y Hongos han invadido las cabañas y el campamento maderero. Busca una Baya del Bosque, una Seta Mágica y un Cristal del Bosque para el Monje Haruto [F].',
      },
    ],
    npcs: [
      {
        id: 'haruto',
        name: 'Monje Haruto',
        role: 'Guardián del Bosque',
        x: 7 * TILE_SIZE,
        y: 8 * TILE_SIZE,
        w: 14,
        h: 14,
        dir: 'down',
      },
      {
        id: 'kitsune',
        name: 'Kitsune Blanco',
        role: 'Guía del Claro',
        x: 42 * TILE_SIZE,
        y: 9 * TILE_SIZE,
        w: 14,
        h: 14,
        dir: 'left',
      },
    ],
    items: [
      {
        id: 'l2_tok_1',
        kind: 'baya_silvestre',
        name: 'Baya del Bosque',
        x: 24 * TILE_SIZE,
        y: 5 * TILE_SIZE,
        bobOffset: 0,
        collected: false,
      },
      {
        id: 'l2_tok_2',
        kind: 'seta_magica',
        name: 'Seta Mágica',
        x: 35 * TILE_SIZE,
        y: 34 * TILE_SIZE,
        bobOffset: 1.2,
        collected: false,
      },
      {
        id: 'l2_tok_3',
        kind: 'cristal_bosque',
        name: 'Cristal del Bosque',
        x: 55 * TILE_SIZE,
        y: 30 * TILE_SIZE,
        bobOffset: 2.3,
        collected: false,
      },
      {
        id: 'l2_onigiri_1',
        kind: 'onigiri',
        name: 'Onigiri del Bosque',
        x: 16 * TILE_SIZE,
        y: 35 * TILE_SIZE,
        bobOffset: 0.6,
        collected: false,
      },
      {
        id: 'l2_matcha_1',
        kind: 'matcha',
        name: 'Té Matcha de Hierbas',
        x: 34 * TILE_SIZE,
        y: 14 * TILE_SIZE,
        bobOffset: 1.7,
        collected: false,
      },
      {
        id: 'l2_omamori_1',
        kind: 'omamori',
        name: 'Amuleto del Roble',
        x: 52 * TILE_SIZE,
        y: 39 * TILE_SIZE,
        bobOffset: 2.8,
        collected: false,
      },
    ],
    enemies: [
      {
        id: 'l2_mush_1',
        kind: 'mushroom_imp',
        name: 'Hongo Espora',
        x: 11 * TILE_SIZE,
        y: 20 * TILE_SIZE,
        w: 14,
        h: 13,
        homeX: 11 * TILE_SIZE,
        homeY: 20 * TILE_SIZE,
        hp: 4,
        maxHp: 4,
        speed: 30,
        damage: 1,
        dir: 'left',
        state: 'patrol',
        stateTimer: 0,
        attackPatternIndex: 0,
        phase: 1,
        patrolAngle: 0,
        hitFlash: 0,
        knockVx: 0,
        knockVy: 0,
        dropItem: 'onigiri',
      },
      {
        id: 'l2_tanuki_1',
        kind: 'dark_tanuki',
        name: 'Tanuki de las Cabañas',
        x: 18 * TILE_SIZE,
        y: 22 * TILE_SIZE,
        w: 14,
        h: 13,
        homeX: 18 * TILE_SIZE,
        homeY: 22 * TILE_SIZE,
        hp: 5,
        maxHp: 5,
        speed: 33,
        damage: 1,
        dir: 'left',
        state: 'patrol',
        stateTimer: 0,
        attackPatternIndex: 0,
        phase: 1,
        patrolAngle: 0.7,
        hitFlash: 0,
        knockVx: 0,
        knockVy: 0,
        dropItem: 'omamori',
      },
      {
        id: 'l2_mush_2',
        kind: 'mushroom_imp',
        name: 'Hongo del Sendero',
        x: 21 * TILE_SIZE,
        y: 7 * TILE_SIZE,
        w: 14,
        h: 13,
        homeX: 21 * TILE_SIZE,
        homeY: 7 * TILE_SIZE,
        hp: 4,
        maxHp: 4,
        speed: 31,
        damage: 1,
        dir: 'down',
        state: 'patrol',
        stateTimer: 0,
        attackPatternIndex: 0,
        phase: 1,
        patrolAngle: 1.3,
        hitFlash: 0,
        knockVx: 0,
        knockVy: 0,
      },
      {
        id: 'l2_wisp_1',
        kind: 'shadow_wisp',
        name: 'Mochi del Claro',
        x: 33 * TILE_SIZE,
        y: 8 * TILE_SIZE,
        w: 14,
        h: 13,
        homeX: 33 * TILE_SIZE,
        homeY: 8 * TILE_SIZE,
        hp: 4,
        maxHp: 4,
        speed: 29,
        damage: 1,
        dir: 'down',
        state: 'patrol',
        stateTimer: 0,
        attackPatternIndex: 0,
        phase: 1,
        patrolAngle: 1.9,
        hitFlash: 0,
        knockVx: 0,
        knockVy: 0,
      },
      {
        id: 'l2_tanuki_2',
        kind: 'dark_tanuki',
        name: 'Tanuki del Campamento',
        x: 33 * TILE_SIZE,
        y: 35 * TILE_SIZE,
        w: 14,
        h: 13,
        homeX: 33 * TILE_SIZE,
        homeY: 35 * TILE_SIZE,
        hp: 5,
        maxHp: 5,
        speed: 34,
        damage: 1,
        dir: 'up',
        state: 'patrol',
        stateTimer: 0,
        attackPatternIndex: 0,
        phase: 1,
        patrolAngle: 0.4,
        hitFlash: 0,
        knockVx: 0,
        knockVy: 0,
        dropItem: 'onigiri',
      },
      {
        id: 'l2_mush_3',
        kind: 'mushroom_imp',
        name: 'Hongo de las Ruinas',
        x: 50 * TILE_SIZE,
        y: 31 * TILE_SIZE,
        w: 14,
        h: 13,
        homeX: 50 * TILE_SIZE,
        homeY: 31 * TILE_SIZE,
        hp: 4,
        maxHp: 4,
        speed: 32,
        damage: 1,
        dir: 'left',
        state: 'patrol',
        stateTimer: 0,
        attackPatternIndex: 0,
        phase: 1,
        patrolAngle: 2.1,
        hitFlash: 0,
        knockVx: 0,
        knockVy: 0,
      },
      {
        id: 'l2_tanuki_3',
        kind: 'dark_tanuki',
        name: 'Tanuki Guardián',
        x: 54 * TILE_SIZE,
        y: 34 * TILE_SIZE,
        w: 14,
        h: 13,
        homeX: 54 * TILE_SIZE,
        homeY: 34 * TILE_SIZE,
        hp: 5,
        maxHp: 5,
        speed: 34,
        damage: 1,
        dir: 'left',
        state: 'patrol',
        stateTimer: 0,
        attackPatternIndex: 0,
        phase: 1,
        patrolAngle: 1.5,
        hitFlash: 0,
        knockVx: 0,
        knockVy: 0,
      },
      {
        id: 'boss_2',
        kind: 'woodland_elder',
        name: 'Espectro del Bosque',
        x: 50 * TILE_SIZE,
        y: 10 * TILE_SIZE,
        w: 20,
        h: 18,
        homeX: 50 * TILE_SIZE,
        homeY: 10 * TILE_SIZE,
        hp: 12,
        maxHp: 12,
        speed: 36,
        damage: 1,
        dir: 'left',
        state: 'patrol',
        stateTimer: 0,
        attackPatternIndex: 0,
        phase: 1,
        patrolAngle: 0,
        hitFlash: 0,
        knockVx: 0,
        knockVy: 0,
        isBoss: true,
        bossLevel: 2,
        dropItem: 'heart_piece',
      },
    ],
    props: [
      {
        id: 'sign_l2',
        kind: 'sign',
        tileX: 9,
        tileY: 37,
        x: 9 * TILE_SIZE,
        y: 37 * TILE_SIZE,
        activated: false,
        label: 'Señal del Bosque',
        message: [
          '«El Bosque» — Las cabañas de los leñadores y las ruinas antiguas han sido tomadas por monstruos. Reúne la Baya, la Seta Mágica y el Cristal del Bosque para Haruto.',
        ],
      },
      {
        id: 'barricade_l2_1',
        kind: 'barricade',
        tileX: 24,
        tileY: 23,
        x: 24 * TILE_SIZE,
        y: 23 * TILE_SIZE,
        activated: false,
        label: 'Barricada del Campamento',
        message: [
          'Restos de madera astillada y huellas oscuras muestran que los Tanukis rompieron la cerca de las cabañas.',
        ],
      },
      {
        id: 'lantern_l2_1',
        kind: 'lantern',
        tileX: 11,
        tileY: 34,
        x: 11 * TILE_SIZE,
        y: 34 * TILE_SIZE,
        activated: false,
        label: 'Farol del Guardabosques',
      },
      {
        id: 'lantern_l2_2',
        kind: 'lantern',
        tileX: 12,
        tileY: 19,
        x: 12 * TILE_SIZE,
        y: 19 * TILE_SIZE,
        activated: false,
        label: 'Farol de la Aldea',
      },
      {
        id: 'lantern_l2_3',
        kind: 'lantern',
        tileX: 11,
        tileY: 8,
        x: 11 * TILE_SIZE,
        y: 8 * TILE_SIZE,
        activated: false,
        label: 'Farol de la Ermita',
      },
      {
        id: 'lantern_l2_4',
        kind: 'lantern',
        tileX: 38,
        tileY: 9,
        x: 38 * TILE_SIZE,
        y: 9 * TILE_SIZE,
        activated: false,
        label: 'Farol del Portón',
      },
      {
        id: 'lantern_l2_5',
        kind: 'lantern',
        tileX: 46,
        tileY: 30,
        x: 46 * TILE_SIZE,
        y: 30 * TILE_SIZE,
        activated: false,
        label: 'Farol de las Ruinas',
      },
      {
        id: 'lantern_l2_6',
        kind: 'lantern',
        tileX: 52,
        tileY: 6,
        x: 52 * TILE_SIZE,
        y: 6 * TILE_SIZE,
        activated: false,
        label: 'Farol del Claro',
      },
      {
        id: 'crate_l2_1',
        kind: 'crate',
        tileX: 4,
        tileY: 28,
        x: 4 * TILE_SIZE,
        y: 28 * TILE_SIZE,
        activated: false,
        label: 'Caja de Suministros',
      },
      {
        id: 'barrel_l2_1',
        kind: 'barrel',
        tileX: 29,
        tileY: 32,
        x: 29 * TILE_SIZE,
        y: 32 * TILE_SIZE,
        activated: false,
        label: 'Barril del Campamento',
      },
      {
        id: 'barrel_l2_2',
        kind: 'barrel',
        tileX: 55,
        tileY: 38,
        x: 55 * TILE_SIZE,
        y: 38 * TILE_SIZE,
        activated: false,
        label: 'Barril Antiguo',
      },
      {
        id: 'gate_l2',
        kind: 'gate',
        tileX: 40,
        tileY: 10,
        x: 40 * TILE_SIZE,
        y: 10 * TILE_SIZE,
        activated: false,
        label: 'Portón del Bosque',
      },
      {
        id: 'altar_l2',
        kind: 'altar',
        tileX: 56,
        tileY: 7,
        x: 56 * TILE_SIZE,
        y: 7 * TILE_SIZE,
        activated: false,
        label: 'Altar de la Brisa',
      },
    ],
  };
}

// =========================================================================
// NIVEL 3: EL LAGO (64x44)
// Waterfront village, boathouses, 3 waterfalls, connected islands, raided docks & Sanctuary Island
// =========================================================================
function createLevel3(): LevelData {
  const b = new WorldBuilder(MAP_WIDTH, MAP_HEIGHT, TileType.GRASS);
  b.border(TileType.TREE_CEDAR);

  // Vast Shimmering Lake occupying East & Center (x=18..61, y=2..41)
  b.fillRect(18, 2, 44, 40, TileType.WATER);

  // Northern Rocky Cliff & 3 Animated Waterfalls
  b.fillRect(18, 0, 44, 2, TileType.ROCK);
  b.fillRect(23, 0, 2, 2, TileType.WATERFALL);
  b.fillRect(33, 0, 2, 2, TileType.WATERFALL);
  b.fillRect(42, 0, 2, 2, TileType.WATERFALL);

  // Decorative lily pads around the lake
  const lilySpots: [number, number][] = [
    [20, 6],
    [26, 4],
    [30, 14],
    [39, 14],
    [21, 25],
    [42, 27],
    [45, 9],
    [49, 36],
    [55, 8],
  ];
  for (const [lx, ly] of lilySpots) b.set(lx, ly, TileType.LILY_PAD);

  // District 1: West Waterfront Town (x=2..17, y=2..41)
  b.drawPathV(8, 7, 36, TileType.STONE_PATH, 2);
  b.drawPathH(4, 17, 21, TileType.STONE_PATH, 2);
  b.drawPathH(4, 17, 9, TileType.DIRT_PATH, 2);
  b.drawPathH(4, 17, 34, TileType.DIRT_PATH, 2);

  // Mei's Ferryhouse (NW)
  b.stampHouse(4, 3, 5, 'japanese', { tallRoof: true, porch: true });

  // Lakeside Town Cottages (West-Center)
  b.stampHouse(3, 14, 4, 'cabin', { porch: true });
  b.stampHouse(11, 14, 5, 'japanese', { porch: true });

  // Southern Invaded Boathouse & Warehouse (x=4..16, y=29..39)
  b.stampHouse(5, 29, 5, 'cabin', { porch: true, damaged: true, corruptFront: true });
  b.stampFenceBox(4, 28, 8, 7, [
    { x: 9, y: 34, broken: true },
    { x: 10, y: 34, broken: true },
    { x: 11, y: 31, broken: true },
  ]);
  b.set(12, 33, TileType.DARK_CORRUPTION);
  b.set(13, 35, TileType.DARK_CORRUPTION);

  // Wooden Fishing Dock jutting south-east
  b.fillRect(15, 34, 4, 2, TileType.WOOD_BRIDGE);

  // District 2: Northern Waterfall & Lighthouse Boathouse Island (x=23..41, y=5..15)
  b.fillRect(23, 5, 18, 10, TileType.GRASS);
  b.drawPathH(17, 23, 9, TileType.WOOD_BRIDGE, 2); // West shore -> North Island bridge
  b.stampHouse(30, 6, 5, 'cabin', { tallRoof: true, porch: true }); // Lakeside Boathouse
  b.drawPathH(25, 39, 10, TileType.DIRT_PATH, 2);
  b.set(25, 13, TileType.BUSH);
  b.set(38, 12, TileType.DARK_CORRUPTION);

  // District 3: Southern Sunken Ruins Island (x=22..42, y=27..40)
  b.fillRect(22, 27, 20, 13, TileType.GRASS);
  b.drawPathH(17, 22, 34, TileType.WOOD_BRIDGE, 2); // West dock -> South Island bridge
  b.drawPathV(22, 15, 19, TileType.WOOD_BRIDGE, 1); // North Island -> Central Boardwalk west of gate
  b.drawPathH(24, 39, 34, TileType.DIRT_PATH, 2);
  b.stampRuins(28, 29, 10, 7, TileType.STONE_PATH, true);
  b.set(28, 32, TileType.DIRT_PATH);
  b.set(37, 32, TileType.DIRT_PATH);
  b.set(26, 36, TileType.DAMAGED_FLOOR);
  b.set(25, 36, TileType.DARK_CORRUPTION);

  // District 4: Central Boardwalk Bridge & Locked Lake Gate (x=18..46, y=18..23)
  b.drawPathH(17, 25, 20, TileType.WOOD_BRIDGE, 2);
  // Central Guardhouse Island (x=26..36, y=18..23)
  b.fillRect(26, 18, 11, 6, TileType.GRASS);
  b.drawPathH(26, 37, 20, TileType.STONE_PATH, 2);
  b.drawPathV(25, 18, 23, TileType.FENCE, 1);
  b.set(25, 20, TileType.GATE_LOCKED);
  b.set(25, 21, TileType.GATE_LOCKED);
  // Long East Boardwalk leading exclusively to East Sanctuary Island
  b.drawPathH(37, 46, 20, TileType.WOOD_BRIDGE, 2);

  // District 5: Grand East Sanctuary Island (x=46..61, y=11..30 -> 16x20 island!)
  b.fillRect(46, 11, 15, 19, TileType.GRASS);
  b.fillRect(48, 13, 12, 15, TileType.STONE_PATH);
  b.fillRect(50, 15, 8, 11, TileType.GRASS);
  b.set(47, 12, TileType.TREE_SAKURA);
  b.set(59, 12, TileType.TREE_SAKURA);
  b.set(47, 28, TileType.TREE_SAKURA);
  b.set(59, 28, TileType.TREE_SAKURA);
  b.set(58, 20, TileType.ALTAR);

  b.scatterFlowers(2, 2, 60, 40, TileType.GRASS_FLOWER, TileType.GRASS, 7);

  return {
    levelId: 3,
    width: MAP_WIDTH,
    height: MAP_HEIGHT,
    tiles: b.tiles,
    spawn: { x: 6 * TILE_SIZE, y: 22 * TILE_SIZE },
    ambientParticle: 'petal',
    questTokenLabel: 'Reliquias del Lago',
    gateCoordinates: [
      { x: 25, y: 20 },
      { x: 25, y: 21 },
    ],
    altarCoords: { x: 58, y: 20 },
    portalCoords: { x: 58, y: 15 },
    introDialogue: [
      {
        speaker: 'Sugi',
        portrait: 'sugi',
        text: 'Berry, los Kappas tomaron los muelles y las islas del Lago. Encuentra una Perla del Lago, una Concha de Nácar y una Piedra Luminosa, y llévaselos a la Barquera Mei [F].',
      },
    ],
    npcs: [
      {
        id: 'mei',
        name: 'Barquera Mei',
        role: 'Guía del Lago',
        x: 7 * TILE_SIZE,
        y: 8 * TILE_SIZE,
        w: 14,
        h: 14,
        dir: 'down',
      },
      {
        id: 'kitsune',
        name: 'Kitsune Blanco',
        role: 'Guía de la Isla',
        x: 47 * TILE_SIZE,
        y: 17 * TILE_SIZE,
        w: 14,
        h: 14,
        dir: 'left',
      },
    ],
    items: [
      {
        id: 'l3_tok_1',
        kind: 'perla_lago',
        name: 'Perla del Lago',
        x: 25 * TILE_SIZE,
        y: 7 * TILE_SIZE,
        bobOffset: 0,
        collected: false,
      },
      {
        id: 'l3_tok_2',
        kind: 'concha_nacar',
        name: 'Concha de Nácar',
        x: 38 * TILE_SIZE,
        y: 7 * TILE_SIZE,
        bobOffset: 1.2,
        collected: false,
      },
      {
        id: 'l3_tok_3',
        kind: 'piedra_luminosa',
        name: 'Piedra Luminosa',
        x: 39 * TILE_SIZE,
        y: 31 * TILE_SIZE,
        bobOffset: 2.3,
        collected: false,
      },
      {
        id: 'l3_onigiri_1',
        kind: 'onigiri',
        name: 'Onigiri del Muelle',
        x: 16 * TILE_SIZE,
        y: 35 * TILE_SIZE,
        bobOffset: 0.7,
        collected: false,
      },
      {
        id: 'l3_matcha_1',
        kind: 'matcha',
        name: 'Té Matcha del Lago',
        x: 33 * TILE_SIZE,
        y: 32 * TILE_SIZE,
        bobOffset: 1.8,
        collected: false,
      },
      {
        id: 'l3_omamori_1',
        kind: 'omamori',
        name: 'Amuleto de Agua',
        x: 38 * TILE_SIZE,
        y: 38 * TILE_SIZE,
        bobOffset: 2.7,
        collected: false,
      },
    ],
    enemies: [
      {
        id: 'l3_tanuki_1',
        kind: 'dark_tanuki',
        name: 'Tanuki del Muelle',
        x: 12 * TILE_SIZE,
        y: 36 * TILE_SIZE,
        w: 14,
        h: 13,
        homeX: 12 * TILE_SIZE,
        homeY: 36 * TILE_SIZE,
        hp: 5,
        maxHp: 5,
        speed: 35,
        damage: 1,
        dir: 'up',
        state: 'patrol',
        stateTimer: 0,
        attackPatternIndex: 0,
        phase: 1,
        patrolAngle: 0.4,
        hitFlash: 0,
        knockVx: 0,
        knockVy: 0,
        dropItem: 'onigiri',
      },
      {
        id: 'l3_kappa_1',
        kind: 'water_kappa',
        name: 'Kappa del Embarcadero',
        x: 15 * TILE_SIZE,
        y: 11 * TILE_SIZE,
        w: 14,
        h: 13,
        homeX: 15 * TILE_SIZE,
        homeY: 11 * TILE_SIZE,
        hp: 5,
        maxHp: 5,
        speed: 31,
        damage: 1,
        dir: 'down',
        state: 'patrol',
        stateTimer: 0,
        attackPatternIndex: 0,
        phase: 1,
        patrolAngle: 0,
        hitFlash: 0,
        knockVx: 0,
        knockVy: 0,
        canShoot: true,
        shootTimer: 2.2,
      },
      {
        id: 'l3_kappa_2',
        kind: 'water_kappa',
        name: 'Kappa de la Cascada',
        x: 27 * TILE_SIZE,
        y: 11 * TILE_SIZE,
        w: 14,
        h: 13,
        homeX: 27 * TILE_SIZE,
        homeY: 11 * TILE_SIZE,
        hp: 5,
        maxHp: 5,
        speed: 32,
        damage: 1,
        dir: 'left',
        state: 'patrol',
        stateTimer: 0,
        attackPatternIndex: 0,
        phase: 1,
        patrolAngle: 1.5,
        hitFlash: 0,
        knockVx: 0,
        knockVy: 0,
        canShoot: true,
        shootTimer: 2.0,
        dropItem: 'matcha',
      },
      {
        id: 'l3_mush_1',
        kind: 'mushroom_imp',
        name: 'Hongo del Embarcadero',
        x: 36 * TILE_SIZE,
        y: 11 * TILE_SIZE,
        w: 14,
        h: 13,
        homeX: 36 * TILE_SIZE,
        homeY: 11 * TILE_SIZE,
        hp: 5,
        maxHp: 5,
        speed: 34,
        damage: 1,
        dir: 'left',
        state: 'patrol',
        stateTimer: 0,
        attackPatternIndex: 0,
        phase: 1,
        patrolAngle: 0.9,
        hitFlash: 0,
        knockVx: 0,
        knockVy: 0,
      },
      {
        id: 'l3_kappa_3',
        kind: 'water_kappa',
        name: 'Kappa de las Ruinas',
        x: 25 * TILE_SIZE,
        y: 34 * TILE_SIZE,
        w: 14,
        h: 13,
        homeX: 25 * TILE_SIZE,
        homeY: 34 * TILE_SIZE,
        hp: 5,
        maxHp: 5,
        speed: 32,
        damage: 1,
        dir: 'right',
        state: 'patrol',
        stateTimer: 0,
        attackPatternIndex: 0,
        phase: 1,
        patrolAngle: 2.4,
        hitFlash: 0,
        knockVx: 0,
        knockVy: 0,
        canShoot: true,
        shootTimer: 1.9,
        dropItem: 'omamori',
      },
      {
        id: 'l3_mush_2',
        kind: 'mushroom_imp',
        name: 'Hongo Sumergido',
        x: 31 * TILE_SIZE,
        y: 32 * TILE_SIZE,
        w: 14,
        h: 13,
        homeX: 31 * TILE_SIZE,
        homeY: 32 * TILE_SIZE,
        hp: 5,
        maxHp: 5,
        speed: 34,
        damage: 1,
        dir: 'down',
        state: 'patrol',
        stateTimer: 0,
        attackPatternIndex: 0,
        phase: 1,
        patrolAngle: 1.2,
        hitFlash: 0,
        knockVx: 0,
        knockVy: 0,
      },
      {
        id: 'l3_tanuki_2',
        kind: 'dark_tanuki',
        name: 'Tanuki de la Piedra',
        x: 37 * TILE_SIZE,
        y: 36 * TILE_SIZE,
        w: 14,
        h: 13,
        homeX: 37 * TILE_SIZE,
        homeY: 36 * TILE_SIZE,
        hp: 6,
        maxHp: 6,
        speed: 36,
        damage: 1,
        dir: 'left',
        state: 'patrol',
        stateTimer: 0,
        attackPatternIndex: 0,
        phase: 1,
        patrolAngle: 0.7,
        hitFlash: 0,
        knockVx: 0,
        knockVy: 0,
        dropItem: 'onigiri',
      },
      {
        id: 'l3_kappa_4',
        kind: 'water_kappa',
        name: 'Kappa Centinela',
        x: 31 * TILE_SIZE,
        y: 20 * TILE_SIZE,
        w: 14,
        h: 13,
        homeX: 31 * TILE_SIZE,
        homeY: 20 * TILE_SIZE,
        hp: 5,
        maxHp: 5,
        speed: 33,
        damage: 1,
        dir: 'left',
        state: 'patrol',
        stateTimer: 0,
        attackPatternIndex: 0,
        phase: 1,
        patrolAngle: 1.8,
        hitFlash: 0,
        knockVx: 0,
        knockVy: 0,
        canShoot: true,
        shootTimer: 1.8,
      },
      {
        id: 'l3_tanuki_3',
        kind: 'dark_tanuki',
        name: 'Guardián de la Pasarela',
        x: 34 * TILE_SIZE,
        y: 21 * TILE_SIZE,
        w: 14,
        h: 13,
        homeX: 34 * TILE_SIZE,
        homeY: 21 * TILE_SIZE,
        hp: 6,
        maxHp: 6,
        speed: 36,
        damage: 1,
        dir: 'left',
        state: 'patrol',
        stateTimer: 0,
        attackPatternIndex: 0,
        phase: 1,
        patrolAngle: 2.7,
        hitFlash: 0,
        knockVx: 0,
        knockVy: 0,
      },
      {
        id: 'boss_3',
        kind: 'lake_kitsune_boss',
        name: 'Kitsune del Lago',
        x: 52 * TILE_SIZE,
        y: 20 * TILE_SIZE,
        w: 20,
        h: 18,
        homeX: 52 * TILE_SIZE,
        homeY: 20 * TILE_SIZE,
        hp: 17,
        maxHp: 17,
        speed: 44,
        damage: 2,
        dir: 'left',
        state: 'patrol',
        stateTimer: 0,
        attackPatternIndex: 0,
        phase: 1,
        patrolAngle: 0,
        hitFlash: 0,
        knockVx: 0,
        knockVy: 0,
        isBoss: true,
        bossLevel: 3,
        dropItem: 'heart_piece',
      },
    ],
    props: [
      {
        id: 'sign_l3',
        kind: 'sign',
        tileX: 11,
        tileY: 22,
        x: 11 * TILE_SIZE,
        y: 22 * TILE_SIZE,
        activated: false,
        label: 'Cartel del Lago',
        message: [
          '«El Lago» — Explora el pueblo ribereño, la isla de las cascadas al norte y las ruinas del sur para reunir la Perla del Lago, la Concha de Nácar y la Piedra Luminosa.',
        ],
      },
      {
        id: 'barricade_l3_1',
        kind: 'barricade',
        tileX: 14,
        tileY: 31,
        x: 14 * TILE_SIZE,
        y: 31 * TILE_SIZE,
        activated: false,
        label: 'Barricada del Muelle',
        message: [
          'Las tablas del almacén están astilladas y húmedas; los Kappas subieron por el muelle desde el agua.',
        ],
      },
      {
        id: 'lantern_l3_1',
        kind: 'lantern',
        tileX: 10,
        tileY: 20,
        x: 10 * TILE_SIZE,
        y: 20 * TILE_SIZE,
        activated: false,
        label: 'Farol del Muelle',
      },
      {
        id: 'lantern_l3_2',
        kind: 'lantern',
        tileX: 11,
        tileY: 8,
        x: 11 * TILE_SIZE,
        y: 8 * TILE_SIZE,
        activated: false,
        label: 'Farol de la Barquera',
      },
      {
        id: 'lantern_l3_3',
        kind: 'lantern',
        tileX: 29,
        tileY: 9,
        x: 29 * TILE_SIZE,
        y: 9 * TILE_SIZE,
        activated: false,
        label: 'Farol de la Cascada',
      },
      {
        id: 'lantern_l3_4',
        kind: 'lantern',
        tileX: 27,
        tileY: 28,
        x: 27 * TILE_SIZE,
        y: 28 * TILE_SIZE,
        activated: false,
        label: 'Farol de las Ruinas',
      },
      {
        id: 'lantern_l3_5',
        kind: 'lantern',
        tileX: 17,
        tileY: 19,
        x: 17 * TILE_SIZE,
        y: 19 * TILE_SIZE,
        activated: false,
        label: 'Farol de la Pasarela',
      },
      {
        id: 'lantern_l3_6',
        kind: 'lantern',
        tileX: 54,
        tileY: 14,
        x: 54 * TILE_SIZE,
        y: 14 * TILE_SIZE,
        activated: false,
        label: 'Farol de la Isla',
      },
      {
        id: 'crate_l3_1',
        kind: 'crate',
        tileX: 4,
        tileY: 19,
        x: 4 * TILE_SIZE,
        y: 19 * TILE_SIZE,
        activated: false,
        label: 'Caja de Pescador',
      },
      {
        id: 'barrel_l3_1',
        kind: 'barrel',
        tileX: 4,
        tileY: 36,
        x: 4 * TILE_SIZE,
        y: 36 * TILE_SIZE,
        activated: false,
        label: 'Barril del Almacén',
      },
      {
        id: 'barrel_l3_2',
        kind: 'barrel',
        tileX: 35,
        tileY: 8,
        x: 35 * TILE_SIZE,
        y: 8 * TILE_SIZE,
        activated: false,
        label: 'Barril del Embarcadero',
      },
      {
        id: 'gate_l3',
        kind: 'gate',
        tileX: 25,
        tileY: 20,
        x: 25 * TILE_SIZE,
        y: 20 * TILE_SIZE,
        activated: false,
        label: 'Portón de la Pasarela',
      },
      {
        id: 'altar_l3',
        kind: 'altar',
        tileX: 58,
        tileY: 20,
        x: 58 * TILE_SIZE,
        y: 20 * TILE_SIZE,
        activated: false,
        label: 'Altar del Crepúsculo',
      },
    ],
  };
}

// =========================================================================
// NIVEL 4: EL BOSQUE MÁGICO (64x44)
// Enchanted twilight village, crystal shrines, corrupted ruins, Kitsune central plaza & Grand North Grove
// =========================================================================
function createLevel4(): LevelData {
  const b = new WorldBuilder(MAP_WIDTH, MAP_HEIGHT, TileType.MAGIC_GRASS);
  b.border(TileType.TREE_MAGIC, TileType.MAGIC_CRYSTAL);

  // Decorative enchanted forest groves & crystals
  b.fillRect(2, 16, 2, 4, TileType.TREE_MAGIC);
  b.fillRect(60, 16, 2, 4, TileType.TREE_MAGIC);
  b.fillRect(2, 36, 4, 4, TileType.TREE_MAGIC);
  b.fillRect(58, 36, 4, 4, TileType.TREE_MAGIC);
  b.set(14, 34, TileType.MAGIC_CRYSTAL);
  b.set(49, 34, TileType.MAGIC_CRYSTAL);
  b.set(22, 26, TileType.MAGIC_CRYSTAL);
  b.set(41, 26, TileType.MAGIC_CRYSTAL);

  // District 1: South Enchanted Village (Spawn x=31, y=38)
  b.fillRect(27, 34, 9, 7, TileType.MAGIC_PATH);
  b.drawPathH(16, 48, 37, TileType.MAGIC_PATH, 2);
  b.drawPathV(31, 14, 39, TileType.MAGIC_PATH, 2);

  b.stampHouse(21, 32, 5, 'magic', { tallRoof: true, porch: true });
  b.stampHouse(38, 32, 5, 'magic', { tallRoof: true, porch: true, damaged: true, corruptFront: true });
  b.set(43, 36, TileType.DARK_CORRUPTION);
  b.set(44, 36, TileType.DARK_CORRUPTION);
  b.set(19, 36, TileType.DARK_CORRUPTION);

  // District 2: West Crystal Grove, Alchemist Cabin & Invaded Fairy Cottage (x=3..24, y=15..34)
  b.drawPathH(6, 31, 28, TileType.MAGIC_PATH, 2);
  b.drawPathV(10, 17, 36, TileType.MAGIC_PATH, 2);
  b.drawPathH(6, 23, 21, TileType.MAGIC_PATH, 2);

  b.stampHouse(5, 25, 4, 'cabin', { porch: true }); // Secluded Alchemist Cabin
  b.stampHouse(14, 17, 4, 'magic', { porch: true, damaged: true, corruptFront: true }); // Invaded Fairy Cottage
  b.stampFenceBox(13, 16, 6, 6, [
    { x: 15, y: 21, broken: true },
    { x: 16, y: 21, broken: true },
    { x: 13, y: 19, broken: false },
  ]);
  b.stampRuins(4, 15, 7, 5, TileType.MAGIC_PATH, true);
  b.set(6, 17, TileType.MAGIC_RUNE);
  b.set(10, 18, TileType.MAGIC_PATH);
  b.set(4, 17, TileType.MAGIC_PATH);

  // District 3: East Lunar Ruins & Enchanted Cottage (x=39..61, y=15..34)
  b.drawPathH(32, 57, 28, TileType.MAGIC_PATH, 2);
  b.drawPathV(53, 17, 36, TileType.MAGIC_PATH, 2);
  b.drawPathH(40, 57, 21, TileType.MAGIC_PATH, 2);

  b.stampHouse(52, 24, 5, 'magic', { porch: true, damaged: true, corruptFront: true });
  b.stampFenceBox(51, 23, 7, 6, [
    { x: 51, y: 26, broken: true },
    { x: 54, y: 28, broken: true },
  ]);
  b.stampRuins(49, 15, 10, 6, TileType.MAGIC_PATH, true);
  b.set(49, 18, TileType.MAGIC_PATH);
  b.set(53, 18, TileType.MAGIC_RUNE);
  b.set(57, 17, TileType.DARK_CORRUPTION);

  // District 4: Central Kitsune Hub & North-West Relic Shrine (x=18..45, y=15..27)
  b.fillRect(27, 20, 9, 6, TileType.MAGIC_PATH);
  b.set(31, 23, TileType.MAGIC_RUNE);
  b.drawPathH(20, 42, 17, TileType.MAGIC_PATH, 2);
  b.set(20, 16, TileType.MAGIC_RUNE);
  b.set(42, 16, TileType.MAGIC_RUNE);

  // Arcane Seal across row 14: ONLY Gate G at (31..32, 14) lets Berry into North Grove!
  for (let x = 1; x < MAP_WIDTH - 1; x++) {
    b.set(x, 14, x % 5 === 0 ? TileType.MAGIC_CRYSTAL : TileType.TREE_MAGIC);
  }
  b.set(31, 14, TileType.GATE_LOCKED);
  b.set(32, 14, TileType.GATE_LOCKED);

  // District 5: Grand Northern Sacred Grove of the Promise (x=18..46, y=2..13)
  b.fillRect(18, 2, 28, 12, TileType.MAGIC_GRASS);
  b.fillRect(24, 4, 15, 9, TileType.MAGIC_PATH);
  b.fillRect(26, 5, 11, 7, TileType.MAGIC_GRASS);
  // Twin corner shrines framing the far edges (leaving x=23..40 wide open for Final Boss!)
  b.stampHouse(18, 2, 3, 'magic', { porch: false });
  b.stampHouse(43, 2, 3, 'magic', { porch: false });
  b.set(31, 7, TileType.MAGIC_RUNE);
  b.set(31, 4, TileType.ALTAR);
  b.set(31, 13, TileType.MAGIC_PATH);
  b.set(32, 13, TileType.MAGIC_PATH);

  b.scatterFlowers(2, 2, 60, 40, TileType.GLOW_FLOWER, TileType.MAGIC_GRASS, 6);

  return {
    levelId: 4,
    width: MAP_WIDTH,
    height: MAP_HEIGHT,
    tiles: b.tiles,
    spawn: { x: 31 * TILE_SIZE, y: 38 * TILE_SIZE },
    ambientParticle: 'magic',
    questTokenLabel: 'Fragmentos Estelares',
    gateCoordinates: [
      { x: 31, y: 14 },
      { x: 32, y: 14 },
    ],
    altarCoords: { x: 31, y: 4 },
    portalCoords: { x: 34, y: 3 },
    introDialogue: [
      {
        speaker: 'Sugi',
        portrait: 'sugi',
        text: '¡Última etapa, Berry! La oscuridad se extiende por las cabañas mágicas y ruinas lunares. Reúne un Fragmento de Estrella, un Orbe Lunar y una Flor Estelar para Kitsune Blanco. ¡Te espero al norte tras el portón!',
      },
    ],
    npcs: [
      {
        id: 'kitsune',
        name: 'Kitsune Blanco',
        role: 'Guía Arcano',
        x: 31 * TILE_SIZE,
        y: 22 * TILE_SIZE,
        w: 14,
        h: 14,
        dir: 'down',
      },
      {
        id: 'sugi',
        name: 'Sugi',
        role: 'Creador de la Aventura',
        x: 36 * TILE_SIZE,
        y: 4 * TILE_SIZE,
        w: 14,
        h: 14,
        dir: 'left',
      },
    ],
    items: [
      {
        id: 'l4_tok_1',
        kind: 'fragmento_estrella',
        name: 'Fragmento de Estrella',
        x: 6 * TILE_SIZE,
        y: 17 * TILE_SIZE,
        bobOffset: 0,
        collected: false,
      },
      {
        id: 'l4_tok_2',
        kind: 'amuleto_lunar',
        name: 'Orbe Lunar',
        x: 56 * TILE_SIZE,
        y: 18 * TILE_SIZE,
        bobOffset: 1.2,
        collected: false,
      },
      {
        id: 'l4_tok_3',
        kind: 'flor_estelar',
        name: 'Flor Estelar',
        x: 20 * TILE_SIZE,
        y: 16 * TILE_SIZE,
        bobOffset: 2.3,
        collected: false,
      },
      {
        id: 'l4_matcha_1',
        kind: 'matcha',
        name: 'Elixir Matcha Mágico',
        x: 16 * TILE_SIZE,
        y: 36 * TILE_SIZE,
        bobOffset: 0.4,
        collected: false,
      },
      {
        id: 'l4_matcha_2',
        kind: 'matcha',
        name: 'Elixir Matcha Lunar',
        x: 43 * TILE_SIZE,
        y: 16 * TILE_SIZE,
        bobOffset: 1.7,
        collected: false,
      },
      {
        id: 'l4_onigiri_1',
        kind: 'onigiri',
        name: 'Onigiri Estelar',
        x: 46 * TILE_SIZE,
        y: 36 * TILE_SIZE,
        bobOffset: 0.9,
        collected: false,
      },
      {
        id: 'l4_omamori_1',
        kind: 'omamori',
        name: 'Amuleto de Luz',
        x: 57 * TILE_SIZE,
        y: 32 * TILE_SIZE,
        bobOffset: 2.6,
        collected: false,
      },
    ],
    enemies: [
      {
        id: 'l4_fairy_1',
        kind: 'magic_fairy',
        name: 'Hada Arcana',
        x: 20 * TILE_SIZE,
        y: 37 * TILE_SIZE,
        w: 14,
        h: 13,
        homeX: 20 * TILE_SIZE,
        homeY: 37 * TILE_SIZE,
        hp: 6,
        maxHp: 6,
        speed: 36,
        damage: 1,
        dir: 'right',
        state: 'patrol',
        stateTimer: 0,
        attackPatternIndex: 0,
        phase: 1,
        patrolAngle: 0,
        hitFlash: 0,
        knockVx: 0,
        knockVy: 0,
        canShoot: true,
        shootTimer: 2.0,
        dropItem: 'onigiri',
      },
      {
        id: 'l4_fairy_2',
        kind: 'magic_fairy',
        name: 'Hada Corrupta',
        x: 44 * TILE_SIZE,
        y: 37 * TILE_SIZE,
        w: 14,
        h: 13,
        homeX: 44 * TILE_SIZE,
        homeY: 37 * TILE_SIZE,
        hp: 6,
        maxHp: 6,
        speed: 36,
        damage: 1,
        dir: 'left',
        state: 'patrol',
        stateTimer: 0,
        attackPatternIndex: 0,
        phase: 1,
        patrolAngle: 1.4,
        hitFlash: 0,
        knockVx: 0,
        knockVy: 0,
        canShoot: true,
        shootTimer: 2.1,
        dropItem: 'matcha',
      },
      {
        id: 'l4_mush_1',
        kind: 'mushroom_imp',
        name: 'Hongo Bioluminiscente',
        x: 13 * TILE_SIZE,
        y: 28 * TILE_SIZE,
        w: 14,
        h: 13,
        homeX: 13 * TILE_SIZE,
        homeY: 28 * TILE_SIZE,
        hp: 6,
        maxHp: 6,
        speed: 37,
        damage: 1,
        dir: 'down',
        state: 'patrol',
        stateTimer: 0,
        attackPatternIndex: 0,
        phase: 1,
        patrolAngle: 0.9,
        hitFlash: 0,
        knockVx: 0,
        knockVy: 0,
      },
      {
        id: 'l4_kappa_1',
        kind: 'water_kappa',
        name: 'Kappa Cristalino',
        x: 19 * TILE_SIZE,
        y: 21 * TILE_SIZE,
        w: 14,
        h: 13,
        homeX: 19 * TILE_SIZE,
        homeY: 21 * TILE_SIZE,
        hp: 6,
        maxHp: 6,
        speed: 35,
        damage: 1,
        dir: 'down',
        state: 'patrol',
        stateTimer: 0,
        attackPatternIndex: 0,
        phase: 1,
        patrolAngle: 2.0,
        hitFlash: 0,
        knockVx: 0,
        knockVy: 0,
        canShoot: true,
        shootTimer: 1.9,
        dropItem: 'omamori',
      },
      {
        id: 'l4_fairy_3',
        kind: 'magic_fairy',
        name: 'Hada de las Ruinas',
        x: 8 * TILE_SIZE,
        y: 17 * TILE_SIZE,
        w: 14,
        h: 13,
        homeX: 8 * TILE_SIZE,
        homeY: 17 * TILE_SIZE,
        hp: 6,
        maxHp: 6,
        speed: 38,
        damage: 1,
        dir: 'right',
        state: 'patrol',
        stateTimer: 0,
        attackPatternIndex: 0,
        phase: 1,
        patrolAngle: 1.7,
        hitFlash: 0,
        knockVx: 0,
        knockVy: 0,
        canShoot: true,
        shootTimer: 1.8,
      },
      {
        id: 'l4_tanuki_1',
        kind: 'dark_tanuki',
        name: 'Tanuki Crepuscular',
        x: 46 * TILE_SIZE,
        y: 28 * TILE_SIZE,
        w: 14,
        h: 13,
        homeX: 46 * TILE_SIZE,
        homeY: 28 * TILE_SIZE,
        hp: 7,
        maxHp: 7,
        speed: 39,
        damage: 1,
        dir: 'left',
        state: 'patrol',
        stateTimer: 0,
        attackPatternIndex: 0,
        phase: 1,
        patrolAngle: 0.5,
        hitFlash: 0,
        knockVx: 0,
        knockVy: 0,
      },
      {
        id: 'l4_fairy_4',
        kind: 'magic_fairy',
        name: 'Hada Lunar',
        x: 54 * TILE_SIZE,
        y: 21 * TILE_SIZE,
        w: 14,
        h: 13,
        homeX: 54 * TILE_SIZE,
        homeY: 21 * TILE_SIZE,
        hp: 6,
        maxHp: 6,
        speed: 38,
        damage: 1,
        dir: 'left',
        state: 'patrol',
        stateTimer: 0,
        attackPatternIndex: 0,
        phase: 1,
        patrolAngle: 0.3,
        hitFlash: 0,
        knockVx: 0,
        knockVy: 0,
        canShoot: true,
        shootTimer: 1.8,
        dropItem: 'matcha',
      },
      {
        id: 'l4_tanuki_2',
        kind: 'dark_tanuki',
        name: 'Centinela Encantado',
        x: 52 * TILE_SIZE,
        y: 18 * TILE_SIZE,
        w: 14,
        h: 13,
        homeX: 52 * TILE_SIZE,
        homeY: 18 * TILE_SIZE,
        hp: 7,
        maxHp: 7,
        speed: 39,
        damage: 1,
        dir: 'left',
        state: 'patrol',
        stateTimer: 0,
        attackPatternIndex: 0,
        phase: 1,
        patrolAngle: 2.3,
        hitFlash: 0,
        knockVx: 0,
        knockVy: 0,
        dropItem: 'onigiri',
      },
      {
        id: 'l4_mush_2',
        kind: 'mushroom_imp',
        name: 'Hongo Estelar',
        x: 24 * TILE_SIZE,
        y: 17 * TILE_SIZE,
        w: 14,
        h: 13,
        homeX: 24 * TILE_SIZE,
        homeY: 17 * TILE_SIZE,
        hp: 6,
        maxHp: 6,
        speed: 38,
        damage: 1,
        dir: 'down',
        state: 'patrol',
        stateTimer: 0,
        attackPatternIndex: 0,
        phase: 1,
        patrolAngle: 1.1,
        hitFlash: 0,
        knockVx: 0,
        knockVy: 0,
      },
      {
        id: 'l4_fairy_5',
        kind: 'magic_fairy',
        name: 'Hada del Portón',
        x: 39 * TILE_SIZE,
        y: 17 * TILE_SIZE,
        w: 14,
        h: 13,
        homeX: 39 * TILE_SIZE,
        homeY: 17 * TILE_SIZE,
        hp: 6,
        maxHp: 6,
        speed: 38,
        damage: 1,
        dir: 'left',
        state: 'patrol',
        stateTimer: 0,
        attackPatternIndex: 0,
        phase: 1,
        patrolAngle: 2.8,
        hitFlash: 0,
        knockVx: 0,
        knockVy: 0,
        canShoot: true,
        shootTimer: 1.9,
      },
      {
        id: 'l4_kappa_2',
        kind: 'water_kappa',
        name: 'Kappa del Velo',
        x: 31 * TILE_SIZE,
        y: 17 * TILE_SIZE,
        w: 14,
        h: 13,
        homeX: 31 * TILE_SIZE,
        homeY: 17 * TILE_SIZE,
        hp: 7,
        maxHp: 7,
        speed: 36,
        damage: 1,
        dir: 'down',
        state: 'patrol',
        stateTimer: 0,
        attackPatternIndex: 0,
        phase: 1,
        patrolAngle: 0.6,
        hitFlash: 0,
        knockVx: 0,
        knockVy: 0,
        canShoot: true,
        shootTimer: 2.0,
      },
      {
        id: 'boss_4',
        kind: 'magic_sovereign',
        name: 'Soberano del Bosque Mágico',
        x: 31 * TILE_SIZE,
        y: 8 * TILE_SIZE,
        w: 22,
        h: 18,
        homeX: 31 * TILE_SIZE,
        homeY: 8 * TILE_SIZE,
        hp: 26,
        maxHp: 26,
        speed: 46,
        damage: 2,
        dir: 'down',
        state: 'patrol',
        stateTimer: 0,
        attackPatternIndex: 0,
        phase: 1,
        patrolAngle: 0,
        hitFlash: 0,
        knockVx: 0,
        knockVy: 0,
        isBoss: true,
        bossLevel: 4,
        dropItem: 'heart_piece',
      },
    ],
    props: [
      {
        id: 'sign_l4',
        kind: 'sign',
        tileX: 34,
        tileY: 38,
        x: 34 * TILE_SIZE,
        y: 38 * TILE_SIZE,
        activated: false,
        label: 'Estela Mágica',
        message: [
          '«El Bosque Mágico» — La corrupción invade las cabañas mágicas y las ruinas lunares. Reúne el Fragmento de Estrella, el Orbe Lunar y la Flor Estelar para Kitsune Blanco.',
          'Consejo: Tu Bola de Fuego [R] inflige gran daño a las criaturas mágicas y al jefe final de tres fases.',
        ],
      },
      {
        id: 'barricade_l4_1',
        kind: 'barricade',
        tileX: 46,
        tileY: 23,
        x: 46 * TILE_SIZE,
        y: 23 * TILE_SIZE,
        activated: false,
        label: 'Barricada Arcana',
        message: [
          'Cristales rotos y grietas oscuras rodean la cabaña lunar; alguien intentó contener el avance de las hadas corruptas.',
        ],
      },
      {
        id: 'lantern_l4_1',
        kind: 'lantern',
        tileX: 28,
        tileY: 36,
        x: 28 * TILE_SIZE,
        y: 36 * TILE_SIZE,
        activated: false,
        label: 'Farol Estelar',
      },
      {
        id: 'lantern_l4_2',
        kind: 'lantern',
        tileX: 28,
        tileY: 21,
        x: 28 * TILE_SIZE,
        y: 21 * TILE_SIZE,
        activated: false,
        label: 'Farol de la Plaza',
      },
      {
        id: 'lantern_l4_3',
        kind: 'lantern',
        tileX: 11,
        tileY: 22,
        x: 11 * TILE_SIZE,
        y: 22 * TILE_SIZE,
        activated: false,
        label: 'Farol de Cristal',
      },
      {
        id: 'lantern_l4_4',
        kind: 'lantern',
        tileX: 48,
        tileY: 21,
        x: 48 * TILE_SIZE,
        y: 21 * TILE_SIZE,
        activated: false,
        label: 'Farol Lunar',
      },
      {
        id: 'lantern_l4_5',
        kind: 'lantern',
        tileX: 29,
        tileY: 15,
        x: 29 * TILE_SIZE,
        y: 15 * TILE_SIZE,
        activated: false,
        label: 'Farol del Portón',
      },
      {
        id: 'lantern_l4_6',
        kind: 'lantern',
        tileX: 27,
        tileY: 4,
        x: 27 * TILE_SIZE,
        y: 4 * TILE_SIZE,
        activated: false,
        label: 'Farol del Altar',
      },
      {
        id: 'crate_l4_1',
        kind: 'crate',
        tileX: 26,
        tileY: 33,
        x: 26 * TILE_SIZE,
        y: 33 * TILE_SIZE,
        activated: false,
        label: 'Cofre Encantado',
      },
      {
        id: 'barrel_l4_1',
        kind: 'barrel',
        tileX: 7,
        tileY: 31,
        x: 7 * TILE_SIZE,
        y: 31 * TILE_SIZE,
        activated: false,
        label: 'Barril Alquímico',
      },
      {
        id: 'barrel_l4_2',
        kind: 'barrel',
        tileX: 55,
        tileY: 30,
        x: 55 * TILE_SIZE,
        y: 30 * TILE_SIZE,
        activated: false,
        label: 'Barril Lunar',
      },
      {
        id: 'gate_l4',
        kind: 'gate',
        tileX: 31,
        tileY: 14,
        x: 31 * TILE_SIZE,
        y: 14 * TILE_SIZE,
        activated: false,
        label: 'Portón Arcano',
      },
      {
        id: 'altar_l4',
        kind: 'altar',
        tileX: 31,
        tileY: 4,
        x: 31 * TILE_SIZE,
        y: 4 * TILE_SIZE,
        activated: false,
        label: 'Altar de la Promesa',
      },
    ],
  };
}

export function getNpcDialogue(
  levelId: number,
  npcId: 'fumiko' | 'kenji' | 'kitsune' | 'haruto' | 'mei' | 'ren' | 'sugi',
  state: {
    questTokens: number;
    hasBridgeKey: boolean;
    gateOpened: boolean;
    defeatedGuardian: boolean;
  }
): { lines: DialogueLine[]; rewardKey?: boolean; healPlayer?: boolean } {
  if (npcId === 'fumiko') {
    if (!state.hasBridgeKey) {
      if (state.questTokens >= 3) {
        return {
          rewardKey: true,
          healPlayer: true,
          lines: [
            {
              speaker: 'Abuela Fumiko',
              portrait: 'fumiko',
              text: '¡Qué alegría, Berry! Has reunido la Flor del Santuario, la Ofrenda Sagrada y la Reliquia. Toma este té tibio y la Llave de la Puerta Sagrada.',
            },
            {
              speaker: 'Abuela Fumiko',
              portrait: 'fumiko',
              text: 'Cruza los Torii del este y derrota al Guardián del Bosque. Tu Bola de Fuego [R] y tu escudo [E] te protegerán.',
            },
          ],
        };
      }
      return {
        lines: [
          {
            speaker: 'Abuela Fumiko',
            portrait: 'fumiko',
            text: `Bienvenida al Santuario, Berry. Busca la Flor del Santuario, la Ofrenda Sagrada y la Reliquia del Santuario (llevas ${state.questTokens}/3) y te daré la llave de la puerta.`,
          },
        ],
      };
    }

    return {
      healPlayer: true,
      lines: [
        {
          speaker: 'Abuela Fumiko',
          portrait: 'fumiko',
          text: state.defeatedGuardian
            ? '¡Has purificado el santuario, Berry! Toma la Pieza del Corazón y cruza el portal mágico hacia El Bosque.'
            : 'Descansa un momento y bebe este té. El portón del este ya puede abrirse con tu llave.',
        },
      ],
    };
  }

  if (npcId === 'kenji') {
    if (!state.gateOpened) {
      return {
        lines: [
          {
            speaker: 'Carpintero Kenji',
            portrait: 'kenji',
            text: state.hasBridgeKey
              ? '¡Traes la llave, Berry! Acércate a la puerta del santuario y pulsa [F] para abrir el camino.'
              : 'La puerta del santuario está cerrada por la invasión. Lleva la flor, la ofrenda y la reliquia a la Abuela Fumiko al noroeste.',
          },
        ],
      };
    }
    return {
      lines: [
        {
          speaker: 'Carpintero Kenji',
          portrait: 'kenji',
          text: '¡El Guardián del Bosque es ideal para practicar! Defiende su embestida con [E], esquiva con [Q] y lánzale fuego con [R].',
        },
      ],
    };
  }

  if (npcId === 'haruto') {
    if (!state.hasBridgeKey) {
      if (state.questTokens >= 3) {
        return {
          rewardKey: true,
          healPlayer: true,
          lines: [
            {
              speaker: 'Monje Haruto',
              portrait: 'haruto',
              text: 'La Baya del Bosque, la Seta Mágica y el Cristal brillan en tus manos, Berry. Toma la Llave del Claro y recupera toda tu energía.',
            },
            {
              speaker: 'Monje Haruto',
              portrait: 'haruto',
              text: 'El Espectro del Bosque lanza esporas oscuras desde lejos. Bloquéalas con [E] o devuélvele una Bola de Fuego [R].',
            },
          ],
        };
      }
      return {
        lines: [
          {
            speaker: 'Monje Haruto',
            portrait: 'haruto',
            text: `Saludos, Berry. Reúne la Baya del Bosque, la Seta Mágica y el Cristal del Bosque (llevas ${state.questTokens}/3) para abrir el portón del claro.`,
          },
        ],
      };
    }
    return {
      healPlayer: true,
      lines: [
        {
          speaker: 'Monje Haruto',
          portrait: 'haruto',
          text: 'El claro del noreste alberga al segundo jefe. Descansa y sigue con firmeza.',
        },
      ],
    };
  }

  if (npcId === 'mei') {
    if (!state.hasBridgeKey) {
      if (state.questTokens >= 3) {
        return {
          rewardKey: true,
          healPlayer: true,
          lines: [
            {
              speaker: 'Barquera Mei',
              portrait: 'mei',
              text: '¡La Perla del Lago, la Concha de Nácar y la Piedra Luminosa! Toma la Llave de la Pasarela y un té tibio para el cruce del lago, Berry.',
            },
            {
              speaker: 'Barquera Mei',
              portrait: 'mei',
              text: 'En la isla te aguarda el Kitsune del Lago. Esquiva sus abanicos de tres orbes con [Q].',
            },
          ],
        };
      }
      return {
        lines: [
          {
            speaker: 'Barquera Mei',
            portrait: 'mei',
            text: `Los Kappas invadieron los muelles, Berry. Encuentra la Perla del Lago, la Concha de Nácar y la Piedra Luminosa (llevas ${state.questTokens}/3) y te daré la llave de la pasarela.`,
          },
        ],
      };
    }
    return {
      healPlayer: true,
      lines: [
        {
          speaker: 'Barquera Mei',
          portrait: 'mei',
          text: '¡La pasarela te espera! Ten cuidado con los Kappas que lanzan burbujas de agua.',
        },
      ],
    };
  }

  if (npcId === 'sugi' || npcId === 'ren') {
    if (!state.defeatedGuardian) {
      return {
        lines: [
          {
            speaker: 'Sugi',
            portrait: 'sugi',
            text: '¡Berry, llegaste hasta aquí! El Soberano del Bosque Mágico tiene tres fases cada vez más intensas. ¡Confío plenamente en ti!',
          },
        ],
      };
    }
    return {
      lines: [
        {
          speaker: 'Sugi',
          portrait: 'sugi',
          text: '¡Lo lograste, Berry! Toma la cuarta Pieza del Corazón del altar y cruza el portal dorado... tengo una sorpresa muy especial para ti.',
        },
      ],
    };
  }

  // Kitsune
  if (levelId === 4 && !state.hasBridgeKey) {
    if (state.questTokens >= 3) {
      return {
        rewardKey: true,
        healPlayer: true,
        lines: [
          {
            speaker: 'Kitsune Blanco',
            portrait: 'kitsune',
            text: 'El Fragmento de Estrella, el Orbe Lunar y la Flor Estelar resplandecen con tu bondad, Berry. Toma la Llave del Portón Arcano y mi bendición.',
          },
          {
            speaker: 'Kitsune Blanco',
            portrait: 'kitsune',
            text: 'Sugi está al norte, tras el portón. Prepárate para las tres fases del Soberano del Bosque Mágico.',
          },
        ],
      };
    }
    return {
      lines: [
        {
          speaker: 'Kitsune Blanco',
          portrait: 'kitsune',
          text: `Este es el Bosque Mágico, Berry. Reúne el Fragmento de Estrella, el Orbe Lunar y la Flor Estelar (llevas ${state.questTokens}/3) para abrir el portón norte.`,
        },
      ],
    };
  }

  if (levelId === 4 && state.hasBridgeKey) {
    return {
      healPlayer: true,
      lines: [
        {
          speaker: 'Kitsune Blanco',
          portrait: 'kitsune',
          text: 'El portón del norte aguarda. Usa tu escudo [E], dash [Q] y bola de fuego [R] en la batalla final.',
        },
      ],
    };
  }

  if (!state.defeatedGuardian) {
    return {
      lines: [
        {
          speaker: 'Kitsune Blanco',
          portrait: 'kitsune',
          text: 'Derrota al guardián de este nivel para liberar la Pieza del Corazón y abrir el portal al siguiente escenario.',
        },
      ],
    };
  }

  return {
    lines: [
      {
        speaker: 'Kitsune Blanco',
        portrait: 'kitsune',
        text: 'El santuario vuelve a brillar. Recoge la Pieza del Corazón y entra en el portal mágico para continuar.',
      },
    ],
  };
}
