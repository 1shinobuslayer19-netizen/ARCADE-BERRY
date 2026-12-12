export type ScreenState =
  | 'TITLE'
  | 'INTRO'
  | 'CHAPTER_MAP'
  | 'PLAYING'
  | 'LEVEL_COMPLETE'
  | 'GAME_OVER';

export type Direction = 'down' | 'up' | 'left' | 'right';

export enum TileType {
  GRASS = 0,
  GRASS_FLOWER = 1,
  DIRT_PATH = 2,
  STONE_PATH = 3,
  WATER = 4,
  WOOD_BRIDGE = 5,
  WOOD_FLOOR = 6,
  TREE_CEDAR = 7,
  TREE_SAKURA = 8,
  BAMBOO = 9,
  HOUSE_WALL = 10,
  HOUSE_ROOF = 11,
  HOUSE_DOOR = 12,
  TORII = 13,
  ROCK = 14,
  BUSH = 15,
  STEPPING_STONE = 16,
  ALTAR = 17,
  GATE_LOCKED = 18,
  FENCE = 19,
  WATERFALL = 20,
  LILY_PAD = 21,
  MAGIC_GRASS = 22,
  MAGIC_PATH = 23,
  TREE_MAGIC = 24,
  GLOW_FLOWER = 25,
  MAGIC_CRYSTAL = 26,
  MAGIC_RUNE = 27,
  BIG_TREE = 28,
  CABIN_WALL = 29,
  CABIN_ROOF = 30,
  MAGIC_WALL = 31,
  MAGIC_ROOF = 32,
  RUIN_WALL = 33,
  BROKEN_FENCE = 34,
  DARK_CORRUPTION = 35,
  DAMAGED_FLOOR = 36,
}

export type ItemKind =
  | 'onigiri'
  | 'matcha'
  | 'sakura_blossom'
  | 'flor_santuario'
  | 'ofrenda_sagrada'
  | 'reliquia_antigua'
  | 'baya_silvestre'
  | 'seta_magica'
  | 'cristal_bosque'
  | 'perla_lago'
  | 'concha_nacar'
  | 'piedra_luminosa'
  | 'fragmento_estrella'
  | 'amuleto_lunar'
  | 'flor_estelar'
  | 'bridge_key'
  | 'omamori'
  | 'heart_piece';

export function isMissionCollectible(kind: ItemKind): boolean {
  return (
    kind === 'sakura_blossom' ||
    kind === 'flor_santuario' ||
    kind === 'ofrenda_sagrada' ||
    kind === 'reliquia_antigua' ||
    kind === 'baya_silvestre' ||
    kind === 'seta_magica' ||
    kind === 'cristal_bosque' ||
    kind === 'perla_lago' ||
    kind === 'concha_nacar' ||
    kind === 'piedra_luminosa' ||
    kind === 'fragmento_estrella' ||
    kind === 'amuleto_lunar' ||
    kind === 'flor_estelar'
  );
}

export type EnemyKind =
  | 'shadow_wisp'
  | 'dark_tanuki'
  | 'mushroom_imp'
  | 'water_kappa'
  | 'magic_fairy'
  | 'forest_guardian'
  | 'woodland_elder'
  | 'lake_kitsune_boss'
  | 'magic_sovereign';

export type PortraitId =
  | 'berry'
  | 'akane'
  | 'sugi'
  | 'fumiko'
  | 'kenji'
  | 'kitsune'
  | 'haruto'
  | 'mei'
  | 'ren'
  | 'sign'
  | 'spirit';

export interface DialogueLine {
  speaker: string;
  portrait: PortraitId;
  text: string;
}

export interface DashGhost {
  x: number;
  y: number;
  dir: Direction;
  alpha: number;
}

export interface PlayerState {
  x: number;
  y: number;
  w: number;
  h: number;
  dir: Direction;
  hp: number;
  maxHp: number;
  speed: number;
  animTimer: number;
  walkFrame: number;
  isMoving: boolean;
  attackTimer: number;
  attackCooldown: number;
  isShielding: boolean;
  shieldBlockFlash: number;
  dashTimer: number;
  dashCooldown: number;
  dashMaxCooldown: number;
  dashVx: number;
  dashVy: number;
  fireballCooldown: number;
  fireballMaxCooldown: number;
  fireballReadyFlash: number;
  invulnTimer: number;
  knockVx: number;
  knockVy: number;
}

export interface MissionItemProgress {
  kind: ItemKind;
  name: string;
  collected: boolean;
}

export interface InventoryState {
  questTokens: number;
  requiredTokens: number;
  questTokenLabel: string;
  missionItems: MissionItemProgress[];
  hasBridgeKey: boolean;
  omamoriCount: number;
  onigiriCount: number;
  lanternsLit: number;
  totalLanterns: number;
  defeatedGuardian: boolean;
  collectedHeartPiece: boolean;
  portalOpen: boolean;
}

export interface EnemyEntity {
  id: string;
  kind: EnemyKind;
  name: string;
  x: number;
  y: number;
  w: number;
  h: number;
  homeX: number;
  homeY: number;
  hp: number;
  maxHp: number;
  speed: number;
  damage: number;
  dir: Direction;
  state: 'patrol' | 'chase' | 'windup' | 'lunge' | 'cast' | 'recover' | 'stunned';
  stateTimer: number;
  attackPatternIndex: number;
  phase: 1 | 2 | 3;
  patrolAngle: number;
  hitFlash: number;
  knockVx: number;
  knockVy: number;
  canShoot?: boolean;
  shootTimer?: number;
  isBoss?: boolean;
  bossLevel?: 1 | 2 | 3 | 4;
  dropItem?: ItemKind;
}

export interface EnemyProjectile {
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  damage: number;
  color: string;
  coreColor: string;
  life: number;
}

export interface FireballProjectile {
  x: number;
  y: number;
  vx: number;
  vy: number;
  damage: number;
  life: number;
}

export interface WorldItem {
  id: string;
  kind: ItemKind;
  name: string;
  x: number;
  y: number;
  bobOffset: number;
  collected: boolean;
}

export interface NpcEntity {
  id: 'fumiko' | 'kenji' | 'kitsune' | 'haruto' | 'mei' | 'ren' | 'sugi';
  name: string;
  role: string;
  x: number;
  y: number;
  w: number;
  h: number;
  dir: Direction;
}

export interface InteractableProp {
  id: string;
  kind: 'lantern' | 'sign' | 'crate' | 'barrel' | 'barricade' | 'gate' | 'altar' | 'level_door';
  tileX: number;
  tileY: number;
  x: number;
  y: number;
  activated: boolean;
  label: string;
  message?: string[];
}

export interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  color: string;
  alpha: number;
  life: number;
  maxLife: number;
  kind: 'petal' | 'spark' | 'hit' | 'heal' | 'smoke' | 'firefly' | 'magic' | 'fire' | 'leaf' | 'rain';
}

export interface FloatingText {
  x: number;
  y: number;
  text: string;
  color: string;
  life: number;
  maxLife: number;
}

export interface LevelMeta {
  id: number;
  title: string;
  subtitle: string;
  themeLabel: string;
  heartPieceName: string;
  bossName: string;
  difficultyLabel: string;
  missionSummary: string;
  missionCollectibles: { kind: ItemKind; name: string }[];
  description: string;
  playable: boolean;
  accentColor: string;
}

export interface SaveProgress {
  heartPieces: number[];
  bestScore: number;
  omamoriTotal: number;
  completedIntro: boolean;
  acceptedProposal?: boolean;
}

export const REQUIRED_HEART_PIECES = [1, 2, 3, 4] as const;

export function normalizeHeartPieces(raw: unknown): number[] {
  if (!Array.isArray(raw)) return [];
  const validSet = new Set<number>();
  for (const val of raw) {
    const n = Number(val);
    if (Number.isInteger(n) && n >= 1 && n <= 4) {
      validSet.add(n);
    }
  }
  return REQUIRED_HEART_PIECES.filter((id) => validSet.has(id));
}

export function hasAllHeartPieces(pieces: number[]): boolean {
  const normalized = normalizeHeartPieces(pieces);
  return REQUIRED_HEART_PIECES.every((id) => normalized.includes(id));
}

export function isLevelUnlocked(levelId: number, pieces: number[]): boolean {
  if (!Number.isInteger(levelId) || levelId < 1 || levelId > 4) return false;
  if (levelId === 1) return true;
  const normalized = normalizeHeartPieces(pieces);
  for (let prev = 1; prev < levelId; prev++) {
    if (!normalized.includes(prev)) return false;
  }
  return true;
}
