import { sound } from './audio';
import {
  AkaneAction,
  getAkaneSprite,
  getEnemySprite,
  getNpcSprite,
  getPropSprite,
  getTileSprite,
} from './pixelArt';
import { createLevel, getNpcDialogue, isTileSolid, LevelData, TILE_SIZE } from './levels';
import {
  DashGhost,
  DialogueLine,
  EnemyEntity,
  EnemyProjectile,
  FireballProjectile,
  FloatingText,
  hasAllHeartPieces,
  InteractableProp,
  InventoryState,
  isMissionCollectible,
  ItemKind,
  normalizeHeartPieces,
  NpcEntity,
  PlayerState,
  Particle,
  REQUIRED_HEART_PIECES,
  TileType,
  WorldItem,
} from './types';

export const VIEWPORT_W = 480;
export const VIEWPORT_H = 270;

export interface GameSnapshot {
  levelId: number;
  hp: number;
  maxHp: number;
  inventory: InventoryState;
  score: number;
  isShielding: boolean;
  dashCooldownRatio: number;
  fireballCooldownRatio: number;
  fireballJustReady: boolean;
  dialogue: DialogueLine[] | null;
  dialogueIndex: number;
  nearbyHint: string | null;
  bossHp: { name: string; hp: number; maxHp: number; phase: 1 | 2 | 3; inRange: boolean } | null;
  heartPieceJustCollected: boolean;
  portalEntered: boolean;
  gameOver: boolean;
}

interface GroundDecoration {
  x: number;
  y: number;
  kind: string;
  sway: boolean;
  phase: number;
  glowColor?: string;
}

export class AdventureEngine {
  public level: LevelData;
  public player: PlayerState;
  public inventory: InventoryState;
  public projectiles: EnemyProjectile[] = [];
  public fireballs: FireballProjectile[] = [];
  public dashGhosts: DashGhost[] = [];
  public particles: Particle[] = [];
  public floatingTexts: FloatingText[] = [];
  public score = 0;

  public cameraX = 0;
  public cameraY = 0;
  public shakeTimer = 0;
  public worldTime = 0;

  public dialogueQueue: DialogueLine[] | null = null;
  public dialogueIndex = 0;
  public nearbyHint: string | null = null;

  public portalEntered = false;
  public gameOver = false;

  private keys = new Set<string>();
  private virtualMove: { dx: number; dy: number } = { dx: 0, dy: 0 };
  private onSnapshot: (snap: GameSnapshot) => void;
  private snapshotTick = 0;
  private ghostSpawnTimer = 0;
  private fireTrailTimer = 0;
  private decorations: GroundDecoration[] = [];
  private previouslyCollectedPieces: number[];

  constructor(
    levelId: number,
    onSnapshot: (snap: GameSnapshot) => void,
    previouslyCollectedPieces: number[] = []
  ) {
    this.onSnapshot = onSnapshot;
    this.previouslyCollectedPieces = normalizeHeartPieces(previouslyCollectedPieces);
    this.level = createLevel(levelId);
    this.player = {
      x: this.level.spawn.x,
      y: this.level.spawn.y,
      w: 12,
      h: 12,
      dir: 'down',
      hp: 6,
      maxHp: 6,
      speed: 78,
      animTimer: 0,
      walkFrame: 0,
      isMoving: false,
      attackTimer: 0,
      attackCooldown: 0,
      isShielding: false,
      shieldBlockFlash: 0,
      dashTimer: 0,
      dashCooldown: 0,
      dashMaxCooldown: 1.0,
      dashVx: 0,
      dashVy: 0,
      fireballCooldown: 0,
      fireballMaxCooldown: 2.2,
      fireballReadyFlash: 0,
      invulnTimer: 0,
      knockVx: 0,
      knockVy: 0,
    };
    this.inventory = {
      questTokens: 0,
      requiredTokens: 3,
      questTokenLabel: this.level.questTokenLabel,
      missionItems: this.level.items
        .filter((it) => isMissionCollectible(it.kind))
        .map((it) => ({ kind: it.kind, name: it.name, collected: it.collected })),
      hasBridgeKey: false,
      omamoriCount: 0,
      onigiriCount: 0,
      lanternsLit: 0,
      totalLanterns: this.level.props.filter((p) => p.kind === 'lantern').length,
      defeatedGuardian: false,
      collectedHeartPiece: false,
      portalOpen: false,
    };

    this.decorations = this.buildGroundDecorations();

    for (let i = 0; i < 28; i++) {
      this.spawnAmbientParticle(true);
    }

    this.centerCameraImmediate();
    this.openDialogue(this.level.introDialogue);
  }

  private tileHash(tx: number, ty: number): number {
    let h = (Math.imul(tx, 374761393) + Math.imul(ty, 668265263) + Math.imul(this.level.levelId, 1442695041)) | 0;
    h = Math.imul(h ^ (h >>> 13), 1274126177);
    return ((h ^ (h >>> 16)) >>> 0) / 4294967295;
  }

  private buildGroundDecorations(): GroundDecoration[] {
    const out: GroundDecoration[] = [];
    const occupied = new Set<string>();
    const mark = (tx: number, ty: number) => occupied.add(`${tx},${ty}`);

    mark(Math.floor(this.level.spawn.x / TILE_SIZE), Math.floor(this.level.spawn.y / TILE_SIZE));
    mark(this.level.altarCoords.x, this.level.altarCoords.y);
    mark(this.level.portalCoords.x, this.level.portalCoords.y);
    for (const g of this.level.gateCoordinates) mark(g.x, g.y);
    for (const it of this.level.items) {
      mark(Math.floor(it.x / TILE_SIZE), Math.floor(it.y / TILE_SIZE));
    }
    for (const npc of this.level.npcs) {
      mark(Math.floor(npc.x / TILE_SIZE), Math.floor(npc.y / TILE_SIZE));
    }
    for (const pr of this.level.props) {
      mark(pr.tileX, pr.tileY);
    }

    const { width, height, tiles, levelId } = this.level;
    const isTreeTile = (t: TileType | undefined) =>
      t === TileType.TREE_CEDAR ||
      t === TileType.TREE_SAKURA ||
      t === TileType.BIG_TREE ||
      t === TileType.TREE_MAGIC;

    const hasNeighbor = (tx: number, ty: number, pred: (t: TileType) => boolean) => {
      for (let dy = -1; dy <= 1; dy++) {
        for (let dx = -1; dx <= 1; dx++) {
          if (dx === 0 && dy === 0) continue;
          const nt = tiles[ty + dy]?.[tx + dx];
          if (nt !== undefined && pred(nt)) return true;
        }
      }
      return false;
    };

    for (let ty = 1; ty < height - 1; ty++) {
      for (let tx = 1; tx < width - 1; tx++) {
        if (occupied.has(`${tx},${ty}`)) continue;
        const tile = tiles[ty][tx];
        if (isTileSolid(tile) || tile === TileType.ALTAR) continue;

        const r = this.tileHash(tx, ty);
        const r2 = this.tileHash(tx + 97, ty + 31);
        const px = tx * TILE_SIZE + Math.round((r2 - 0.5) * 4) + 2;
        const py = ty * TILE_SIZE + Math.round((r - 0.5) * 4) + 3;
        const nearWater = hasNeighbor(tx, ty, (t) => t === TileType.WATER);
        const nearTree = hasNeighbor(tx, ty, isTreeTile);
        const nearSakura = hasNeighbor(tx, ty, (t) => t === TileType.TREE_SAKURA);
        const nearInvasion = hasNeighbor(
          tx,
          ty,
          (t) =>
            t === TileType.DARK_CORRUPTION ||
            t === TileType.BROKEN_FENCE ||
            t === TileType.DAMAGED_FLOOR ||
            t === TileType.RUIN_WALL
        );

        // Invasion storytelling decals around corrupted spots, breached fences, ruins & raided porches
        if (tile === TileType.DARK_CORRUPTION) {
          if (r < 0.42) {
            out.push({
              x: px,
              y: py,
              kind: r2 < 0.55 ? 'deco_dark_vines' : 'deco_claw_marks',
              sway: false,
              phase: r * 6,
            });
          }
          continue;
        }

        if (tile === TileType.DAMAGED_FLOOR) {
          if (r < 0.45) {
            out.push({
              x: px,
              y: py,
              kind: r2 < 0.55 ? 'deco_claw_marks' : 'deco_broken_crate',
              sway: false,
              phase: r * 6,
            });
          }
          continue;
        }

        if (tile === TileType.WOOD_FLOOR) continue;

        if (nearInvasion && r < 0.30) {
          const invKind =
            r2 < 0.32
              ? 'deco_tracks'
              : r2 < 0.62
              ? 'deco_claw_marks'
              : r2 < 0.84
              ? 'deco_broken_crate'
              : 'deco_campfire_out';
          out.push({
            x: px,
            y: py,
            kind: invKind,
            sway: false,
            phase: r * 6,
          });
          continue;
        }

        if (tile === TileType.DIRT_PATH || tile === TileType.STONE_PATH || tile === TileType.MAGIC_PATH) {
          if (levelId === 1 && nearSakura && r < 0.24) {
            out.push({ x: px, y: py, kind: 'deco_sakura_petals', sway: false, phase: r * 6 });
          } else if (r < 0.085) {
            out.push({ x: px, y: py, kind: 'deco_pebbles', sway: false, phase: r * 6 });
          }
          continue;
        }

        if (tile === TileType.GRASS || tile === TileType.MAGIC_GRASS) {
          if (nearWater && (levelId === 3 || levelId === 1) && r < 0.44) {
            out.push({
              x: px,
              y: py,
              kind: r2 < 0.72 ? 'deco_reeds' : 'deco_pebbles',
              sway: r2 < 0.72,
              phase: r * 6.28,
            });
            continue;
          }

          if (nearTree) {
            if (levelId === 1 && r < 0.34) {
              const kind = nearSakura
                ? r2 < 0.55
                  ? 'deco_sakura_petals'
                  : 'deco_tall_grass'
                : r2 < 0.45
                ? 'deco_roots'
                : 'deco_fern';
              out.push({
                x: px,
                y: py,
                kind,
                sway: kind === 'deco_tall_grass' || kind === 'deco_fern',
                phase: r * 6.28,
              });
              continue;
            }
            if (levelId === 2 && r < 0.45) {
              const kind =
                r2 < 0.28
                  ? 'deco_mushroom_red'
                  : r2 < 0.52
                  ? 'deco_mushroom_amber'
                  : r2 < 0.72
                  ? 'deco_log'
                  : r2 < 0.88
                  ? 'deco_roots'
                  : 'deco_fern';
              out.push({
                x: px,
                y: py,
                kind,
                sway: kind === 'deco_fern',
                phase: r * 6.28,
              });
              continue;
            }
            if (levelId === 4 && r < 0.42) {
              const kind = r2 < 0.52 ? 'deco_glow_shroom' : 'deco_star_bloom';
              out.push({
                x: px,
                y: py,
                kind,
                sway: kind === 'deco_star_bloom',
                phase: r * 6.28,
                glowColor: r2 < 0.52 ? 'rgba(86, 240, 214, 0.34)' : 'rgba(255, 112, 200, 0.34)',
              });
              continue;
            }
          }

          // Open meadow organic scattering
          if (levelId === 4) {
            if (r < 0.19) {
              const isBloom = r2 < 0.6;
              out.push({
                x: px,
                y: py,
                kind: isBloom ? 'deco_star_bloom' : 'deco_glow_shroom',
                sway: isBloom,
                phase: r * 6.28,
                glowColor: isBloom ? 'rgba(255, 224, 115, 0.30)' : 'rgba(86, 240, 214, 0.32)',
              });
            }
          } else if (r < 0.22) {
            const kind =
              r2 < 0.38
                ? 'deco_tall_grass'
                : r2 < 0.68
                ? 'deco_clover'
                : r2 < 0.86
                ? 'deco_fern'
                : 'deco_pebbles';
            out.push({
              x: px,
              y: py,
              kind,
              sway: kind === 'deco_tall_grass' || kind === 'deco_fern',
              phase: r * 6.28,
            });
          }
        }
      }
    }

    return out;
  }

  public setKey(code: string, pressed: boolean): void {
    if (pressed) {
      this.keys.add(code);
    } else {
      this.keys.delete(code);
    }
  }

  public clearKeys(): void {
    this.keys.clear();
    this.virtualMove = { dx: 0, dy: 0 };
    this.player.isShielding = false;
  }

  public setVirtualDirection(dx: number, dy: number): void {
    this.virtualMove = { dx, dy };
  }

  public setShielding(active: boolean): void {
    if (this.portalEntered || this.gameOver || this.dialogueQueue) {
      this.player.isShielding = false;
      return;
    }
    if (this.player.dashTimer > 0) {
      this.player.isShielding = false;
      return;
    }
    if (this.player.isShielding !== active) {
      this.player.isShielding = active;
      this.emitSnapshot();
    }
  }

  public triggerDash(): void {
    if (this.portalEntered || this.gameOver || this.dialogueQueue) return;
    if (this.player.dashCooldown > 0 || this.player.dashTimer > 0) return;

    let dx = this.virtualMove.dx;
    let dy = this.virtualMove.dy;
    if (this.keys.has('ArrowLeft') || this.keys.has('KeyA')) dx -= 1;
    if (this.keys.has('ArrowRight') || this.keys.has('KeyD')) dx += 1;
    if (this.keys.has('ArrowUp') || this.keys.has('KeyW')) dy -= 1;
    if (this.keys.has('ArrowDown') || this.keys.has('KeyS')) dy += 1;

    if (dx === 0 && dy === 0) {
      if (this.player.dir === 'left') dx = -1;
      else if (this.player.dir === 'right') dx = 1;
      else if (this.player.dir === 'up') dy = -1;
      else dy = 1;
    }

    const len = Math.hypot(dx, dy) || 1;
    dx /= len;
    dy /= len;

    if (Math.abs(dx) > Math.abs(dy)) {
      this.player.dir = dx < 0 ? 'left' : 'right';
    } else if (dy !== 0) {
      this.player.dir = dy < 0 ? 'up' : 'down';
    }

    this.player.isShielding = false;
    this.player.attackTimer = 0;
    this.player.dashTimer = 0.18;
    this.player.dashCooldown = this.player.dashMaxCooldown;
    this.player.dashVx = dx * 235;
    this.player.dashVy = dy * 235;
    this.ghostSpawnTimer = 0;

    sound.playDash();
    this.spawnBurst(this.player.x + 6, this.player.y + 8, '#ffe3ec', 6, 'spark');
    this.emitSnapshot();
  }

  public triggerFireball(): void {
    if (this.portalEntered || this.gameOver || this.dialogueQueue) return;
    if (this.player.fireballCooldown > 0 || this.player.dashTimer > 0) return;

    this.player.isShielding = false;
    this.player.fireballCooldown = this.player.fireballMaxCooldown;

    let vx = 0;
    let vy = 0;
    const speed = 180;
    if (this.player.dir === 'right') vx = speed;
    else if (this.player.dir === 'left') vx = -speed;
    else if (this.player.dir === 'up') vy = -speed;
    else vy = speed;

    this.fireballs.push({
      x: this.player.x + this.player.w / 2 + (vx !== 0 ? Math.sign(vx) * 6 : 0),
      y: this.player.y + this.player.h / 2 + (vy !== 0 ? Math.sign(vy) * 6 : 0),
      vx,
      vy,
      damage: 2,
      life: 1.5,
    });

    sound.playFireball();
    this.spawnBurst(this.player.x + 6, this.player.y + 6, '#ff9f1c', 5, 'fire');
    this.emitSnapshot();
  }

  public triggerAttack(): void {
    if (this.portalEntered || this.gameOver) return;
    if (this.dialogueQueue) {
      this.advanceDialogue();
      return;
    }
    if (
      this.player.attackCooldown > 0 ||
      this.player.attackTimer > 0 ||
      this.player.dashTimer > 0
    ) {
      return;
    }

    this.player.isShielding = false;
    this.player.attackTimer = 0.2;
    this.player.attackCooldown = 0.32;
    sound.playSlash();

    const reach = 17;
    let ax = this.player.x;
    let ay = this.player.y;
    let aw = 18;
    let ah = 18;

    if (this.player.dir === 'up') {
      ax = this.player.x - 4;
      ay = this.player.y - reach;
      aw = 20;
      ah = 19;
    } else if (this.player.dir === 'down') {
      ax = this.player.x - 4;
      ay = this.player.y + this.player.h - 2;
      aw = 20;
      ah = 19;
    } else if (this.player.dir === 'left') {
      ax = this.player.x - reach;
      ay = this.player.y - 4;
      aw = 19;
      ah = 20;
    } else {
      ax = this.player.x + this.player.w - 2;
      ay = this.player.y - 4;
      aw = 19;
      ah = 20;
    }

    // 1. Slashable bushes
    const tx0 = Math.max(0, Math.floor(ax / TILE_SIZE));
    const tx1 = Math.min(this.level.width - 1, Math.floor((ax + aw) / TILE_SIZE));
    const ty0 = Math.max(0, Math.floor(ay / TILE_SIZE));
    const ty1 = Math.min(this.level.height - 1, Math.floor((ay + ah) / TILE_SIZE));
    for (let ty = ty0; ty <= ty1; ty++) {
      for (let tx = tx0; tx <= tx1; tx++) {
        if (this.level.tiles[ty][tx] === TileType.BUSH) {
          this.level.tiles[ty][tx] = TileType.GRASS;
          this.spawnBurst(tx * TILE_SIZE + 8, ty * TILE_SIZE + 8, '#7eb05d', 8, 'hit');
          if (Math.random() < 0.35) {
            this.level.items.push({
              id: `bush_drop_${tx}_${ty}_${Date.now()}`,
              kind: 'onigiri',
              name: 'Onigiri',
              x: tx * TILE_SIZE,
              y: ty * TILE_SIZE,
              bobOffset: Math.random() * 3,
              collected: false,
            });
          }
        }
      }
    }

    // 2. Crates & Barrels
    for (const prop of this.level.props) {
      if ((prop.kind === 'crate' || prop.kind === 'barrel') && !prop.activated) {
        if (this.rectsOverlap(ax, ay, aw, ah, prop.x, prop.y, 14, 14)) {
          this.breakCrate(prop);
        }
      }
    }

    // 3. Enemies
    for (let i = this.level.enemies.length - 1; i >= 0; i--) {
      const enemy = this.level.enemies[i];
      if (this.rectsOverlap(ax, ay, aw, ah, enemy.x, enemy.y, enemy.w, enemy.h)) {
        this.damageEnemy(enemy, i, 1, this.player.x + this.player.w / 2, this.player.y + this.player.h / 2);
      }
    }
  }

  private breakCrate(prop: InteractableProp): void {
    prop.activated = true;
    sound.playHitEnemy();
    this.spawnBurst(prop.x + 8, prop.y + 8, '#c79c6e', 10, 'hit');
    const dropOmamori = prop.kind === 'crate';
    this.level.items.push({
      id: `crate_drop_${prop.id}`,
      kind: dropOmamori ? 'omamori' : 'onigiri',
      name: dropOmamori ? 'Amuleto Omamori' : 'Onigiri',
      x: prop.x,
      y: prop.y,
      bobOffset: 0,
      collected: false,
    });
  }

  private damageEnemy(
    enemy: EnemyEntity,
    index: number,
    amount: number,
    sourceX: number,
    sourceY: number
  ): void {
    enemy.hp -= amount;
    enemy.hitFlash = 0.2;
    sound.playHitEnemy();
    this.shakeTimer = enemy.isBoss ? 0.12 : 0.07;

    const dx = enemy.x + enemy.w / 2 - sourceX;
    const dy = enemy.y + enemy.h / 2 - sourceY;
    const dist = Math.hypot(dx, dy) || 1;
    const kb = enemy.isBoss ? 60 : 120;
    enemy.knockVx = (dx / dist) * kb;
    enemy.knockVy = (dy / dist) * kb;

    this.spawnBurst(enemy.x + enemy.w / 2, enemy.y + enemy.h / 2, '#ffd166', 8, 'hit');
    this.spawnBurst(enemy.x + enemy.w / 2, enemy.y + enemy.h / 2, '#ff6b8b', 5, 'spark');
    this.addFloatingText(enemy.x + enemy.w / 2, enemy.y - 4, `-${amount}`, '#ffe082');

    // Level 4 Final Boss 3-phase transitions (Phase 1 >17, Phase 2 <=17, Phase 3 <=8)
    if (enemy.bossLevel === 4 && enemy.hp > 0) {
      if (enemy.phase === 1 && enemy.hp <= 17) {
        enemy.phase = 2;
        enemy.speed = 54;
        sound.playBossPhase();
        this.shakeTimer = 0.2;
        this.spawnBurst(enemy.x + enemy.w / 2, enemy.y + enemy.h / 2, '#c77dff', 18, 'spark');
        this.addFloatingText(enemy.x + enemy.w / 2, enemy.y - 12, '¡Fase 2: Poder Arcano!', '#e0aaff');
      } else if (enemy.phase === 2 && enemy.hp <= 8) {
        enemy.phase = 3;
        enemy.speed = 62;
        sound.playBossPhase();
        this.shakeTimer = 0.25;
        this.spawnBurst(enemy.x + enemy.w / 2, enemy.y + enemy.h / 2, '#ff4d6d', 22, 'spark');
        this.addFloatingText(enemy.x + enemy.w / 2, enemy.y - 12, '¡Fase 3: Furia Final!', '#ff859d');
      }
    }

    if (enemy.hp <= 0) {
      this.score += enemy.isBoss ? 350 * (enemy.bossLevel || 1) : 60;
      this.spawnBurst(enemy.x + enemy.w / 2, enemy.y + enemy.h / 2, '#d48cff', 16, 'smoke');
      this.spawnBurst(enemy.x + enemy.w / 2, enemy.y + enemy.h / 2, '#ffe082', 10, 'spark');

      if (enemy.isBoss) {
        this.projectiles = [];
        this.inventory.defeatedGuardian = true;
        this.addFloatingText(enemy.x + enemy.w / 2, enemy.y - 12, '¡Santuario Purificado!', '#ffd7e3');
        this.level.items.push({
          id: `heart_piece_${this.level.levelId}`,
          kind: 'heart_piece',
          name: `Pieza del Corazón (${this.level.levelId}/4)`,
          x: this.level.altarCoords.x * TILE_SIZE,
          y: this.level.altarCoords.y * TILE_SIZE,
          bobOffset: 0,
          collected: false,
        });
      } else if (enemy.dropItem) {
        this.level.items.push({
          id: `drop_${enemy.id}_${Date.now()}`,
          kind: enemy.dropItem,
          name:
            enemy.dropItem === 'onigiri'
              ? 'Onigiri'
              : enemy.dropItem === 'matcha'
              ? 'Té Matcha'
              : 'Amuleto Omamori',
          x: enemy.x,
          y: enemy.y,
          bobOffset: 0,
          collected: false,
        });
      }
      this.level.enemies.splice(index, 1);
      this.emitSnapshot();
    }
  }

  public triggerInteract(): void {
    if (this.portalEntered || this.gameOver) return;

    if (this.dialogueQueue) {
      this.advanceDialogue();
      return;
    }

    const px = this.player.x + this.player.w / 2;
    const py = this.player.y + this.player.h / 2;

    // 1. Check Portal Door first if open
    const portal = this.level.props.find((p) => p.kind === 'level_door');
    if (portal && Math.hypot(px - (portal.x + 8), py - (portal.y + 8)) < 30) {
      this.enterPortal();
      return;
    }

    // 2. NPCs
    for (const npc of this.level.npcs) {
      if (Math.hypot(px - (npc.x + 8), py - (npc.y + 8)) < 28) {
        this.interactWithNpc(npc);
        return;
      }
    }

    // 3. Props
    for (const prop of this.level.props) {
      if ((prop.kind === 'crate' || prop.kind === 'barrel') && prop.activated) continue;
      if (prop.kind === 'level_door') continue;
      if (Math.hypot(px - (prop.x + 8), py - (prop.y + 8)) < 30) {
        this.interactWithProp(prop);
        return;
      }
    }
  }

  private enterPortal(): void {
    this.portalEntered = true;
    this.clearKeys();
    sound.playPortalEnter();
    this.emitSnapshot();
  }

  private interactWithNpc(npc: NpcEntity): void {
    const gateProp = this.level.props.find((p) => p.kind === 'gate');
    const gateOpened = gateProp ? gateProp.activated : false;

    const result = getNpcDialogue(this.level.levelId, npc.id, {
      questTokens: this.inventory.questTokens,
      hasBridgeKey: this.inventory.hasBridgeKey,
      gateOpened,
      defeatedGuardian: this.inventory.defeatedGuardian,
    });

    if (result.rewardKey && !this.inventory.hasBridgeKey) {
      this.inventory.hasBridgeKey = true;
      this.score += 100;
      sound.playPickup();
      this.addFloatingText(this.player.x + 6, this.player.y - 6, '¡Llave Obtenida!', '#f5ce5b');
    }

    if (result.healPlayer && this.player.hp < this.player.maxHp) {
      this.player.hp = this.player.maxHp;
      sound.playHeal();
      this.spawnBurst(this.player.x + 6, this.player.y + 6, '#84d98c', 10, 'heal');
      this.addFloatingText(this.player.x + 6, this.player.y - 12, 'Salud Completa', '#9cf0a4');
    }

    this.openDialogue(result.lines);
  }

  private interactWithProp(prop: InteractableProp): void {
    if (prop.kind === 'lantern') {
      if (!prop.activated) {
        prop.activated = true;
        this.inventory.lanternsLit += 1;
        this.score += 40;
        sound.playLantern();
        this.spawnBurst(prop.x + 8, prop.y + 4, '#ffd166', 10, 'spark');
        this.addFloatingText(prop.x + 8, prop.y - 6, 'Farol Encendido', '#ffd166');
        this.emitSnapshot();
      } else {
        this.openDialogue([
          {
            speaker: 'Farol de Piedra',
            portrait: 'sign',
            text: 'La llama cálida del farol ilumina suavemente el sendero.',
          },
        ]);
      }
      return;
    }

    if ((prop.kind === 'sign' || prop.kind === 'barricade') && prop.message) {
      this.openDialogue(
        prop.message.map((text) => ({
          speaker: prop.label,
          portrait: 'sign',
          text,
        }))
      );
      return;
    }

    if (prop.kind === 'gate') {
      if (prop.activated) return;
      if (this.inventory.hasBridgeKey) {
        prop.activated = true;
        for (const coord of this.level.gateCoordinates) {
          this.level.tiles[coord.y][coord.x] =
            this.level.levelId === 4
              ? TileType.MAGIC_PATH
              : this.level.levelId === 3
              ? TileType.WOOD_BRIDGE
              : TileType.DIRT_PATH;
        }
        sound.playPickup();
        this.spawnBurst(prop.x + 8, prop.y + 8, '#f5ce5b', 14, 'spark');
        this.addFloatingText(prop.x + 8, prop.y - 8, '¡Portón Abierto!', '#f5ce5b');
        this.openDialogue([
          {
            speaker: 'Berry',
            portrait: 'berry',
            text: 'La llave encajó perfectamente. ¡El camino hacia el santuario está abierto!',
          },
        ]);
      } else {
        this.openDialogue([
          {
            speaker: 'Portón Cerrado',
            portrait: 'sign',
            text: `El portón está cerrado con llave. Reúne los 3 objetos de misión (${this.level.questTokenLabel}) y habla con el guía del lugar.`,
          },
        ]);
      }
      return;
    }

    if (prop.kind === 'altar') {
      if (!this.inventory.defeatedGuardian) {
        this.openDialogue([
          {
            speaker: 'Altar Sagrado',
            portrait: 'spirit',
            text: 'El altar está sellado por la sombra. Derrota al guardián del nivel para purificarlo.',
          },
        ]);
      } else if (!this.inventory.collectedHeartPiece) {
        this.openDialogue([
          {
            speaker: 'Altar Sagrado',
            portrait: 'spirit',
            text: 'La luz ha regresado al altar. ¡Recoge la Pieza del Corazón que brilla sobre la piedra!',
          },
        ]);
      } else {
        this.openDialogue([
          {
            speaker: 'Altar Sagrado',
            portrait: 'spirit',
            text: 'El portal mágico ha aparecido cerca del altar. Acércate a la puerta brillante y pulsa [F] para cruzar.',
          },
        ]);
      }
    }
  }

  public openDialogue(lines: DialogueLine[]): void {
    this.dialogueQueue = lines;
    this.dialogueIndex = 0;
    this.clearKeys();
    sound.playDialogueBlip();
    this.emitSnapshot();
  }

  public advanceDialogue(): void {
    if (!this.dialogueQueue) return;
    if (this.dialogueIndex < this.dialogueQueue.length - 1) {
      this.dialogueIndex += 1;
      sound.playDialogueBlip();
    } else {
      this.dialogueQueue = null;
      this.dialogueIndex = 0;
    }
    this.emitSnapshot();
  }

  public update(dt: number): void {
    const clampedDt = Math.min(dt, 0.05);
    this.worldTime += clampedDt;

    if (this.shakeTimer > 0) {
      this.shakeTimer = Math.max(0, this.shakeTimer - clampedDt);
    }

    this.updateParticles(clampedDt);
    this.updateFloatingTexts(clampedDt);
    this.updateDashGhosts(clampedDt);

    if (this.portalEntered || this.gameOver) return;

    if (!this.dialogueQueue) {
      this.updatePlayer(clampedDt);
      this.updateFireballs(clampedDt);
      this.updateEnemies(clampedDt);
      this.updateProjectiles(clampedDt);
      this.updateItems();
      this.updateNearbyHint();
    }

    const targetX = this.player.x + this.player.w / 2 - VIEWPORT_W / 2;
    const targetY = this.player.y + this.player.h / 2 - VIEWPORT_H / 2;
    const maxCamX = this.level.width * TILE_SIZE - VIEWPORT_W;
    const maxCamY = this.level.height * TILE_SIZE - VIEWPORT_H;
    const clampedTargetX = Math.max(0, Math.min(maxCamX, targetX));
    const clampedTargetY = Math.max(0, Math.min(maxCamY, targetY));
    this.cameraX += (clampedTargetX - this.cameraX) * Math.min(1, clampedDt * 10);
    this.cameraY += (clampedTargetY - this.cameraY) * Math.min(1, clampedDt * 10);

    this.snapshotTick += clampedDt;
    if (this.snapshotTick > 0.08) {
      this.snapshotTick = 0;
      this.emitSnapshot();
    }
  }

  private centerCameraImmediate(): void {
    const targetX = this.player.x + this.player.w / 2 - VIEWPORT_W / 2;
    const targetY = this.player.y + this.player.h / 2 - VIEWPORT_H / 2;
    const maxCamX = this.level.width * TILE_SIZE - VIEWPORT_W;
    const maxCamY = this.level.height * TILE_SIZE - VIEWPORT_H;
    this.cameraX = Math.max(0, Math.min(maxCamX, targetX));
    this.cameraY = Math.max(0, Math.min(maxCamY, targetY));
  }

  private updateDashGhosts(dt: number): void {
    for (let i = this.dashGhosts.length - 1; i >= 0; i--) {
      this.dashGhosts[i].alpha -= dt * 4.5;
      if (this.dashGhosts[i].alpha <= 0) {
        this.dashGhosts.splice(i, 1);
      }
    }
  }

  private updatePlayer(dt: number): void {
    const p = this.player;
    if (p.attackTimer > 0) p.attackTimer = Math.max(0, p.attackTimer - dt);
    if (p.attackCooldown > 0) p.attackCooldown = Math.max(0, p.attackCooldown - dt);
    if (p.dashCooldown > 0) p.dashCooldown = Math.max(0, p.dashCooldown - dt);
    if (p.invulnTimer > 0) p.invulnTimer = Math.max(0, p.invulnTimer - dt);
    if (p.shieldBlockFlash > 0) p.shieldBlockFlash = Math.max(0, p.shieldBlockFlash - dt);
    if (p.fireballReadyFlash > 0) p.fireballReadyFlash = Math.max(0, p.fireballReadyFlash - dt);

    if (p.fireballCooldown > 0) {
      p.fireballCooldown = Math.max(0, p.fireballCooldown - dt);
      if (p.fireballCooldown === 0) {
        p.fireballReadyFlash = 0.65;
        this.spawnBurst(p.x + p.w / 2, p.y + 4, '#ff9f1c', 7, 'fire');
        this.addFloatingText(p.x + p.w / 2, p.y - 8, '¡Fuego [R] Listo!', '#ffb703');
        this.emitSnapshot();
      }
    }

    if (p.dashTimer > 0) {
      p.dashTimer = Math.max(0, p.dashTimer - dt);
      this.ghostSpawnTimer -= dt;
      if (this.ghostSpawnTimer <= 0) {
        this.ghostSpawnTimer = 0.045;
        this.dashGhosts.push({
          x: p.x,
          y: p.y,
          dir: p.dir,
          alpha: 0.65,
        });
      }
      this.moveWithCollision(p, p.dashVx * dt, p.dashVy * dt);
      return;
    }

    let dx = this.virtualMove.dx;
    let dy = this.virtualMove.dy;
    if (this.keys.has('ArrowLeft') || this.keys.has('KeyA')) dx -= 1;
    if (this.keys.has('ArrowRight') || this.keys.has('KeyD')) dx += 1;
    if (this.keys.has('ArrowUp') || this.keys.has('KeyW')) dy -= 1;
    if (this.keys.has('ArrowDown') || this.keys.has('KeyS')) dy += 1;

    if (dx !== 0 || dy !== 0) {
      const len = Math.hypot(dx, dy);
      dx /= len;
      dy /= len;

      if (Math.abs(dx) > Math.abs(dy)) {
        p.dir = dx < 0 ? 'left' : 'right';
      } else {
        p.dir = dy < 0 ? 'up' : 'down';
      }

      p.isMoving = true;
      p.animTimer += dt;
      if (p.animTimer >= 0.16) {
        p.animTimer = 0;
        p.walkFrame = (p.walkFrame + 1) % 2;
      }
    } else {
      p.isMoving = false;
      p.walkFrame = 0;
    }

    let moveSpeed = p.speed;
    if (p.attackTimer > 0) moveSpeed *= 0.35;
    else if (p.isShielding) moveSpeed *= 0.45;

    const vx = dx * moveSpeed + p.knockVx;
    const vy = dy * moveSpeed + p.knockVy;

    p.knockVx *= Math.pow(0.04, dt);
    p.knockVy *= Math.pow(0.04, dt);

    this.moveWithCollision(p, vx * dt, vy * dt);
  }

  private updateFireballs(dt: number): void {
    this.fireTrailTimer -= dt;
    const spawnTrail = this.fireTrailTimer <= 0;
    if (spawnTrail) this.fireTrailTimer = 0.035;

    for (let i = this.fireballs.length - 1; i >= 0; i--) {
      const fb = this.fireballs[i];
      fb.life -= dt;
      fb.x += fb.vx * dt;
      fb.y += fb.vy * dt;

      if (spawnTrail) {
        this.particles.push({
          x: fb.x + (Math.random() - 0.5) * 4,
          y: fb.y + (Math.random() - 0.5) * 4,
          vx: (Math.random() - 0.5) * 14,
          vy: -12 - Math.random() * 12,
          size: 2,
          color: Math.random() < 0.5 ? '#ff9f1c' : '#ff4d6d',
          alpha: 1,
          life: 0,
          maxLife: 0.25,
          kind: 'fire',
        });
      }

      // Check enemy hit
      let hitSomething = false;
      for (let ei = this.level.enemies.length - 1; ei >= 0; ei--) {
        const enemy = this.level.enemies[ei];
        if (
          this.rectsOverlap(
            fb.x - 5,
            fb.y - 5,
            10,
            10,
            enemy.x,
            enemy.y,
            enemy.w,
            enemy.h
          )
        ) {
          this.triggerFireExplosion(fb.x, fb.y);
          this.damageEnemy(enemy, ei, fb.damage, fb.x, fb.y);
          hitSomething = true;
          break;
        }
      }

      if (hitSomething) {
        this.fireballs.splice(i, 1);
        continue;
      }

      // Check crate & barrel hit
      for (const prop of this.level.props) {
        if ((prop.kind === 'crate' || prop.kind === 'barrel') && !prop.activated) {
          if (this.rectsOverlap(fb.x - 4, fb.y - 4, 8, 8, prop.x, prop.y, 14, 14)) {
            this.triggerFireExplosion(fb.x, fb.y);
            this.breakCrate(prop);
            hitSomething = true;
            break;
          }
        }
      }

      if (hitSomething) {
        this.fireballs.splice(i, 1);
        continue;
      }

      // Check solid walls/trees/bushes (note: fireball flies cleanly over WATER and LILY_PAD!)
      const tx = Math.floor(fb.x / TILE_SIZE);
      const ty = Math.floor(fb.y / TILE_SIZE);
      if (tx < 0 || ty < 0 || tx >= this.level.width || ty >= this.level.height || fb.life <= 0) {
        this.triggerFireExplosion(fb.x, fb.y);
        this.fireballs.splice(i, 1);
        continue;
      }

      const tile = this.level.tiles[ty][tx];
      if (tile === TileType.BUSH) {
        this.level.tiles[ty][tx] = TileType.GRASS;
        this.triggerFireExplosion(fb.x, fb.y);
        this.fireballs.splice(i, 1);
      } else if (isTileSolid(tile) && tile !== TileType.WATER && tile !== TileType.WATERFALL) {
        this.triggerFireExplosion(fb.x, fb.y);
        this.fireballs.splice(i, 1);
      }
    }
  }

  private triggerFireExplosion(x: number, y: number): void {
    sound.playFireExplosion();
    this.shakeTimer = Math.max(this.shakeTimer, 0.08);
    const colors = ['#fff3b0', '#ff9f1c', '#ff5400', '#e63946'];
    for (let i = 0; i < 16; i++) {
      const ang = (Math.PI * 2 * i) / 16 + Math.random() * 0.35;
      const spd = 24 + Math.random() * 52;
      this.particles.push({
        x,
        y,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd,
        size: i % 3 === 0 ? 3 : 2,
        color: colors[i % colors.length],
        alpha: 1,
        life: 0,
        maxLife: 0.32 + Math.random() * 0.2,
        kind: 'fire',
      });
    }
  }

  private moveWithCollision(
    entity: { x: number; y: number; w: number; h: number },
    mx: number,
    my: number
  ): void {
    entity.x += mx;
    if (this.collidesWithWorld(entity.x, entity.y, entity.w, entity.h)) {
      entity.x -= mx;
    }
    entity.y += my;
    if (this.collidesWithWorld(entity.x, entity.y, entity.w, entity.h)) {
      entity.y -= my;
    }
  }

  private collidesWithWorld(x: number, y: number, w: number, h: number): boolean {
    const pad = 1;
    const left = Math.floor((x + pad) / TILE_SIZE);
    const right = Math.floor((x + w - pad) / TILE_SIZE);
    const top = Math.floor((y + pad) / TILE_SIZE);
    const bottom = Math.floor((y + h - pad) / TILE_SIZE);

    if (left < 0 || top < 0 || right >= this.level.width || bottom >= this.level.height) {
      return true;
    }

    for (let ty = top; ty <= bottom; ty++) {
      for (let tx = left; tx <= right; tx++) {
        if (isTileSolid(this.level.tiles[ty][tx])) {
          return true;
        }
      }
    }

    for (const prop of this.level.props) {
      if ((prop.kind === 'crate' || prop.kind === 'barrel') && !prop.activated) {
        if (this.rectsOverlap(x, y, w, h, prop.x + 2, prop.y + 2, 10, 10)) {
          return true;
        }
      } else if (prop.kind === 'barricade') {
        if (this.rectsOverlap(x, y, w, h, prop.x + 1, prop.y + 2, 14, 10)) {
          return true;
        }
      }
    }

    return false;
  }

  private isBlockedByShield(sourceX: number, sourceY: number): boolean {
    if (!this.player.isShielding || this.player.dashTimer > 0) return false;

    const px = this.player.x + this.player.w / 2;
    const py = this.player.y + this.player.h / 2;
    const dx = sourceX - px;
    const dy = sourceY - py;
    const len = Math.hypot(dx, dy) || 1;
    const nx = dx / len;
    const ny = dy / len;

    let fx = 0;
    let fy = 0;
    if (this.player.dir === 'right') fx = 1;
    else if (this.player.dir === 'left') fx = -1;
    else if (this.player.dir === 'down') fy = 1;
    else fy = -1;

    const dot = nx * fx + ny * fy;
    return dot >= -0.18;
  }

  private updateEnemies(dt: number): void {
    const px = this.player.x + this.player.w / 2;
    const py = this.player.y + this.player.h / 2;

    for (const enemy of this.level.enemies) {
      if (enemy.hitFlash > 0) enemy.hitFlash = Math.max(0, enemy.hitFlash - dt);

      const ex = enemy.x + enemy.w / 2;
      const ey = enemy.y + enemy.h / 2;
      const distToPlayer = Math.hypot(px - ex, py - ey);

      let vx = enemy.knockVx;
      let vy = enemy.knockVy;
      enemy.knockVx *= Math.pow(0.03, dt);
      enemy.knockVy *= Math.pow(0.03, dt);

      const aggroRadius = enemy.isBoss ? 128 : 95;

      if (enemy.state === 'stunned') {
        enemy.stateTimer -= dt;
        if (enemy.stateTimer <= 0) {
          enemy.state = 'chase';
        }
      } else if (enemy.state === 'patrol') {
        enemy.patrolAngle += dt * 1.1;
        const targetX = enemy.homeX + Math.cos(enemy.patrolAngle) * 18;
        const targetY = enemy.homeY + Math.sin(enemy.patrolAngle * 0.8) * 14;
        const tdx = targetX - enemy.x;
        const tdy = targetY - enemy.y;
        const tlen = Math.hypot(tdx, tdy) || 1;
        vx += (tdx / tlen) * (enemy.speed * 0.5);
        vy += (tdy / tlen) * (enemy.speed * 0.5);

        if (distToPlayer < aggroRadius) {
          enemy.state = 'chase';
          enemy.stateTimer = 0.6;
        }
      } else if (enemy.state === 'chase') {
        const dx = (px - ex) / (distToPlayer || 1);
        const dy = (py - ey) / (distToPlayer || 1);
        vx += dx * enemy.speed;
        vy += dy * enemy.speed;

        // Ranged regular enemies (Kappa / Magic Fairy)
        if (!enemy.isBoss && enemy.canShoot) {
          enemy.shootTimer = (enemy.shootTimer ?? 2.0) - dt;
          if (enemy.shootTimer <= 0 && distToPlayer < 120) {
            enemy.shootTimer = enemy.kind === 'magic_fairy' ? 2.1 : 2.5;
            const ang = Math.atan2(py - ey, px - ex);
            const color = enemy.kind === 'magic_fairy' ? '#ff70c8' : '#56f0d6';
            this.spawnProjectile(ex, ey, ang, 82, 1, color, '#ffffff');
          }
        }

        if (enemy.isBoss) {
          enemy.stateTimer -= dt;
          if (enemy.stateTimer <= 0 && distToPlayer < 125) {
            const bLevel = enemy.bossLevel ?? 1;
            enemy.attackPatternIndex += 1;

            if (bLevel === 1) {
              enemy.state = 'windup';
              enemy.stateTimer = 0.72;
            } else if (bLevel === 2) {
              if (enemy.attackPatternIndex % 2 === 0 && distToPlayer > 42) {
                enemy.state = 'cast';
                enemy.stateTimer = 0.45;
              } else {
                enemy.state = 'windup';
                enemy.stateTimer = 0.55;
              }
            } else if (bLevel === 3) {
              if (enemy.attackPatternIndex % 2 === 0) {
                enemy.state = 'cast';
                enemy.stateTimer = 0.4;
              } else {
                enemy.state = 'windup';
                enemy.stateTimer = 0.42;
              }
            } else {
              // Level 4 Final Boss (3 Phases)
              if (enemy.phase === 3) {
                if (enemy.attackPatternIndex % 2 === 0) {
                  enemy.state = 'cast';
                  enemy.stateTimer = 0.34;
                } else {
                  enemy.state = 'windup';
                  enemy.stateTimer = 0.3;
                }
              } else if (enemy.phase === 2) {
                if (enemy.attackPatternIndex % 2 === 0) {
                  enemy.state = 'cast';
                  enemy.stateTimer = 0.38;
                } else {
                  enemy.state = 'windup';
                  enemy.stateTimer = 0.36;
                }
              } else {
                if (enemy.attackPatternIndex % 2 === 0) {
                  enemy.state = 'cast';
                  enemy.stateTimer = 0.42;
                } else {
                  enemy.state = 'windup';
                  enemy.stateTimer = 0.44;
                }
              }
            }
          } else if (distToPlayer > aggroRadius * 1.8) {
            enemy.state = 'patrol';
          }
        } else if (distToPlayer > aggroRadius * 1.65) {
          enemy.state = 'patrol';
        }
      } else if (enemy.state === 'windup') {
        enemy.stateTimer -= dt;
        if (enemy.stateTimer <= 0) {
          enemy.state = 'lunge';
          enemy.stateTimer = 0.32;
          const dx = (px - ex) / (distToPlayer || 1);
          const dy = (py - ey) / (distToPlayer || 1);
          const lungePower =
            enemy.bossLevel === 1
              ? 105
              : enemy.bossLevel === 2
              ? 130
              : enemy.bossLevel === 3
              ? 150
              : enemy.phase === 3
              ? 180
              : enemy.phase === 2
              ? 162
              : 145;
          enemy.knockVx = dx * lungePower;
          enemy.knockVy = dy * lungePower;
        }
      } else if (enemy.state === 'cast') {
        enemy.stateTimer -= dt;
        if (enemy.stateTimer <= 0) {
          this.fireBossProjectiles(enemy, ex, ey, px, py);
          enemy.state = 'recover';
          enemy.stateTimer = enemy.phase === 3 ? 0.4 : enemy.phase === 2 ? 0.52 : 0.65;
        }
      } else if (enemy.state === 'lunge') {
        enemy.stateTimer -= dt;
        if (enemy.stateTimer <= 0) {
          if (enemy.bossLevel === 4 && enemy.phase === 3 && enemy.attackPatternIndex % 2 === 1) {
            enemy.attackPatternIndex += 1;
            enemy.state = 'windup';
            enemy.stateTimer = 0.24;
          } else {
            enemy.state = 'recover';
            enemy.stateTimer =
              enemy.bossLevel === 1 ? 0.85 : enemy.bossLevel === 2 ? 0.65 : 0.5;
          }
        }
      } else if (enemy.state === 'recover') {
        enemy.stateTimer -= dt;
        if (enemy.stateTimer <= 0) {
          enemy.state = 'chase';
          enemy.stateTimer =
            enemy.bossLevel === 1 ? 1.1 : enemy.phase === 3 ? 0.45 : enemy.phase === 2 ? 0.6 : 0.8;
        }
      }

      this.moveWithCollision(enemy, vx * dt, vy * dt);

      if (
        this.player.dashTimer <= 0 &&
        this.player.invulnTimer <= 0 &&
        this.rectsOverlap(
          this.player.x + 2,
          this.player.y + 2,
          this.player.w - 4,
          this.player.h - 4,
          enemy.x + 2,
          enemy.y + 2,
          enemy.w - 4,
          enemy.h - 4
        )
      ) {
        if (this.isBlockedByShield(ex, ey)) {
          this.handleShieldBlock(ex, ey, enemy);
        } else {
          this.hurtPlayer(enemy.damage, ex, ey);
        }
      }
    }
  }

  private fireBossProjectiles(
    enemy: EnemyEntity,
    ex: number,
    ey: number,
    px: number,
    py: number
  ): void {
    const baseAngle = Math.atan2(py - ey, px - ex);
    const bLevel = enemy.bossLevel ?? 2;

    if (bLevel === 2) {
      this.spawnProjectile(ex, ey, baseAngle, 95, 1, '#70e09d', '#ffffff');
    } else if (bLevel === 3 || (bLevel === 4 && enemy.phase === 1)) {
      const spread = [-0.32, 0, 0.32];
      const spd = bLevel === 4 ? 112 : 105;
      const color = bLevel === 4 ? '#c77dff' : '#56f0d6';
      for (const offset of spread) {
        this.spawnProjectile(ex, ey, baseAngle + offset, spd, 1, color, '#fff2f5');
      }
    } else if (bLevel === 4 && enemy.phase === 2) {
      for (let i = 0; i < 4; i++) {
        const ang = baseAngle + (Math.PI * 2 * i) / 4;
        this.spawnProjectile(ex, ey, ang, 114, 1, '#c77dff', '#ffe073');
      }
    } else if (bLevel === 4 && enemy.phase === 3) {
      for (let i = 0; i < 8; i++) {
        const ang = baseAngle + (Math.PI * 2 * i) / 8;
        this.spawnProjectile(ex, ey, ang, 120, 1, '#ff5277', '#56f0d6');
      }
    }
  }

  private spawnProjectile(
    x: number,
    y: number,
    angle: number,
    speed: number,
    damage: number,
    color: string,
    coreColor: string
  ): void {
    this.projectiles.push({
      x,
      y,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed,
      radius: 4,
      damage,
      color,
      coreColor,
      life: 2.8,
    });
  }

  private updateProjectiles(dt: number): void {
    const px = this.player.x + this.player.w / 2;
    const py = this.player.y + this.player.h / 2;

    for (let i = this.projectiles.length - 1; i >= 0; i--) {
      const proj = this.projectiles[i];
      proj.life -= dt;
      proj.x += proj.vx * dt;
      proj.y += proj.vy * dt;

      const tx = Math.floor(proj.x / TILE_SIZE);
      const ty = Math.floor(proj.y / TILE_SIZE);
      if (
        proj.life <= 0 ||
        tx < 0 ||
        ty < 0 ||
        tx >= this.level.width ||
        ty >= this.level.height ||
        (isTileSolid(this.level.tiles[ty][tx]) &&
          this.level.tiles[ty][tx] !== TileType.WATER &&
          this.level.tiles[ty][tx] !== TileType.WATERFALL)
      ) {
        this.spawnBurst(proj.x, proj.y, proj.color, 4, 'spark');
        this.projectiles.splice(i, 1);
        continue;
      }

      if (this.player.dashTimer <= 0 && Math.hypot(proj.x - px, proj.y - py) < proj.radius + 6) {
        if (this.isBlockedByShield(proj.x, proj.y)) {
          this.handleShieldBlock(proj.x, proj.y);
          this.projectiles.splice(i, 1);
        } else if (this.player.invulnTimer <= 0) {
          this.hurtPlayer(proj.damage, proj.x, proj.y);
          this.projectiles.splice(i, 1);
        }
      }
    }
  }

  private handleShieldBlock(sourceX: number, sourceY: number, attacker?: EnemyEntity): void {
    sound.playShieldBlock();
    this.player.shieldBlockFlash = 0.22;
    this.player.invulnTimer = 0.22;
    this.shakeTimer = 0.06;

    const px = this.player.x + this.player.w / 2;
    const py = this.player.y + this.player.h / 2;
    this.spawnBurst((px + sourceX) / 2, (py + sourceY) / 2, '#f5ce5b', 8, 'spark');
    this.addFloatingText(px, this.player.y - 6, '¡Bloqueado!', '#f5ce5b');

    if (attacker) {
      const dx = attacker.x + attacker.w / 2 - px;
      const dy = attacker.y + attacker.h / 2 - py;
      const dist = Math.hypot(dx, dy) || 1;
      attacker.knockVx = (dx / dist) * (attacker.isBoss ? 85 : 135);
      attacker.knockVy = (dy / dist) * (attacker.isBoss ? 85 : 135);
      attacker.state = 'stunned';
      attacker.stateTimer = 0.45;
    }
  }

  private hurtPlayer(damage: number, sourceX: number, sourceY: number): void {
    this.player.hp = Math.max(0, this.player.hp - damage);
    this.player.invulnTimer = 1.0;
    this.shakeTimer = 0.16;
    sound.playPlayerHurt();

    const px = this.player.x + this.player.w / 2;
    const py = this.player.y + this.player.h / 2;
    const dx = px - sourceX;
    const dy = py - sourceY;
    const len = Math.hypot(dx, dy) || 1;
    this.player.knockVx = (dx / len) * 140;
    this.player.knockVy = (dy / len) * 140;

    this.spawnBurst(px, py, '#e63946', 8, 'hit');
    this.addFloatingText(px, this.player.y - 4, `-${damage}`, '#ff6b7a');

    if (this.player.hp <= 0) {
      this.gameOver = true;
    }
    this.emitSnapshot();
  }

  private updateItems(): void {
    for (const item of this.level.items) {
      if (item.collected) continue;
      if (
        this.rectsOverlap(
          this.player.x,
          this.player.y,
          this.player.w,
          this.player.h,
          item.x + 2,
          item.y + 2,
          12,
          12
        )
      ) {
        this.collectItem(item);
      }
    }
  }

  private collectItem(item: WorldItem): void {
    item.collected = true;
    const cx = item.x + 8;
    const cy = item.y + 8;

    if (isMissionCollectible(item.kind)) {
      this.inventory.questTokens += 1;
      this.inventory.missionItems = this.level.items
        .filter((it) => isMissionCollectible(it.kind))
        .map((it) => ({ kind: it.kind, name: it.name, collected: it.collected }));
      this.score += 70;
      sound.playPickup();

      const burstColor =
        this.level.levelId === 2
          ? '#84d98c'
          : this.level.levelId === 3
          ? '#56f0d6'
          : this.level.levelId === 4
          ? '#ffe073'
          : '#f7b2c4';

      this.spawnBurst(cx, cy, burstColor, 12, 'spark');
      this.spawnBurst(cx, cy, '#ffffff', 6, 'magic');
      this.addFloatingText(
        cx,
        cy - 6,
        `${item.name} (${this.inventory.questTokens}/${this.inventory.requiredTokens})`,
        burstColor
      );
      if (this.inventory.questTokens >= this.inventory.requiredTokens) {
        this.addFloatingText(cx, cy - 16, '¡Objetos reunidos!', '#f5ce5b');
      }
      this.emitSnapshot();
      return;
    }

    const handlers: Partial<Record<ItemKind, () => void>> = {
      onigiri: () => {
        this.player.hp = Math.min(this.player.maxHp, this.player.hp + 2);
        this.inventory.onigiriCount += 1;
        this.score += 20;
        sound.playHeal();
        this.spawnBurst(cx, cy, '#9cf0a4', 8, 'heal');
        this.addFloatingText(cx, cy - 6, '+2 Salud', '#9cf0a4');
      },
      matcha: () => {
        this.player.hp = Math.min(this.player.maxHp, this.player.hp + 3);
        this.score += 30;
        sound.playHeal();
        this.spawnBurst(cx, cy, '#9cf0a4', 10, 'heal');
        this.addFloatingText(cx, cy - 6, '+3 Salud', '#9cf0a4');
      },
      bridge_key: () => {
        this.inventory.hasBridgeKey = true;
        this.score += 100;
        sound.playPickup();
        this.spawnBurst(cx, cy, '#f5ce5b', 12, 'spark');
        this.addFloatingText(cx, cy - 6, 'Llave Obtenida', '#f5ce5b');
      },
      omamori: () => {
        this.inventory.omamoriCount += 1;
        this.score += 75;
        sound.playPickup();
        this.spawnBurst(cx, cy, '#ff859d', 8, 'spark');
        this.addFloatingText(cx, cy - 6, 'Amuleto +75', '#ffd7e3');
      },
      heart_piece: () => {
        this.inventory.collectedHeartPiece = true;
        this.inventory.portalOpen = true;
        this.score += 500;
        sound.playHeartPieceFanfare();
        this.spawnBurst(cx, cy, '#ff4d6d', 24, 'spark');
        this.spawnBurst(cx, cy, '#ffe073', 14, 'magic');
        this.addFloatingText(cx, cy - 10, `¡Pieza ${this.level.levelId}/4!`, '#ffd7e3');

        // Spawn the Level Transition Door / Portal right at portalCoords!
        const updatedPieces = normalizeHeartPieces([
          ...this.previouslyCollectedPieces,
          this.level.levelId,
        ]);
        const allFourCollected = hasAllHeartPieces(updatedPieces);
        const missingCount = REQUIRED_HEART_PIECES.length - updatedPieces.length;

        const px = this.level.portalCoords.x * TILE_SIZE;
        const py = this.level.portalCoords.y * TILE_SIZE;
        this.level.props.push({
          id: `portal_level_${this.level.levelId}`,
          kind: 'level_door',
          tileX: this.level.portalCoords.x,
          tileY: this.level.portalCoords.y,
          x: px,
          y: py,
          activated: true,
          label: allFourCollected
            ? 'Puerta del Corazón Completo'
            : this.level.levelId < 4
            ? `Puerta al Nivel ${this.level.levelId + 1}`
            : `Puerta del Santuario (${updatedPieces.length}/4 piezas)`,
        });
        this.spawnBurst(px + 8, py + 8, '#56f0d6', 18, 'spark');

        this.openDialogue([
          {
            speaker: 'Sugi',
            portrait: 'sugi',
            text: allFourCollected
              ? '¡Increíble, Berry! Ya reuniste las 4 piezas del corazón y la estrella se unió a él... Cruza la Puerta Dorada [F] para descubrir mi secreto.'
              : this.level.levelId < 4
              ? `¡Excelente, Berry! Has recuperado la Pieza ${this.level.levelId} (${updatedPieces.length}/4 reunidas). ¡La estrella mágica brilla más fuerte! Entra por el portal [F] hacia el Nivel ${this.level.levelId + 1}.`
              : `¡Has conseguido la Pieza 4, Berry! Pero aún ${
                  missingCount === 1 ? 'te falta 1 pieza' : `te faltan ${missingCount} piezas`
                } de niveles anteriores (${updatedPieces.length}/4). El secreto final seguirá bloqueado hasta reunir las 4 piezas.`,
          },
        ]);
      },
    };

    handlers[item.kind]?.();
    this.emitSnapshot();
  }

  private updateNearbyHint(): void {
    const px = this.player.x + this.player.w / 2;
    const py = this.player.y + this.player.h / 2;

    const portal = this.level.props.find((p) => p.kind === 'level_door');
    if (portal && Math.hypot(px - (portal.x + 8), py - (portal.y + 8)) < 30) {
      this.nearbyHint = `[F] Entrar: ${portal.label}`;
      return;
    }

    for (const npc of this.level.npcs) {
      if (Math.hypot(px - (npc.x + 8), py - (npc.y + 8)) < 28) {
        this.nearbyHint = `[F] Hablar con ${npc.name}`;
        return;
      }
    }

    for (const prop of this.level.props) {
      if ((prop.kind === 'crate' || prop.kind === 'barrel') && prop.activated) continue;
      if (prop.kind === 'gate' && prop.activated) continue;
      if (prop.kind === 'level_door') continue;
      if (Math.hypot(px - (prop.x + 8), py - (prop.y + 8)) < 30) {
        if (prop.kind === 'crate') {
          this.nearbyHint = '[Clic Izq.] Romper caja';
        } else if (prop.kind === 'barrel') {
          this.nearbyHint = '[Clic Izq.] Romper barril';
        } else if (prop.kind === 'barricade' && prop.message) {
          this.nearbyHint = `[F] Revisar ${prop.label}`;
        } else if (prop.kind === 'lantern' && prop.activated) {
          this.nearbyHint = '[F] Observar farol';
        } else if (prop.kind !== 'barricade') {
          this.nearbyHint = `[F] ${prop.label}`;
        }
        return;
      }
    }

    this.nearbyHint = null;
  }

  private spawnAmbientParticle(randomY = false): void {
    const levelId = this.level.levelId;
    const kind = this.level.ambientParticle;

    // Level 2: Lush mysterious forest — fireflies, falling leaves & light woodland drizzle
    if (levelId === 2) {
      const roll = Math.random();
      if (roll < 0.26) {
        this.particles.push({
          x: this.cameraX + Math.random() * (VIEWPORT_W + 40),
          y: randomY ? this.cameraY + Math.random() * VIEWPORT_H : this.cameraY - 6,
          vx: -14 - Math.random() * 10,
          vy: 135 + Math.random() * 45,
          size: 1,
          color: 'rgba(182, 224, 232, 0.55)',
          alpha: 0.55,
          life: 0,
          maxLife: 2.3,
          kind: 'rain',
        });
        return;
      }
      if (roll < 0.58) {
        this.particles.push({
          x: this.cameraX + Math.random() * (VIEWPORT_W + 40),
          y: randomY ? this.cameraY + Math.random() * VIEWPORT_H : this.cameraY - 6,
          vx: -12 - Math.random() * 10,
          vy: 12 + Math.random() * 12,
          size: 2,
          color: Math.random() < 0.5 ? '#84b55d' : '#d9a44e',
          alpha: 0.85,
          life: 0,
          maxLife: 11 + Math.random() * 5,
          kind: 'leaf',
        });
        return;
      }
    }

    if (kind === 'firefly') {
      this.particles.push({
        x: this.cameraX + Math.random() * VIEWPORT_W,
        y: randomY ? this.cameraY + Math.random() * VIEWPORT_H : this.cameraY + VIEWPORT_H + 4,
        vx: (Math.random() - 0.5) * 14,
        vy: -7 - Math.random() * 9,
        size: 2,
        color:
          levelId === 3
            ? Math.random() < 0.5
              ? '#90f1ef'
              : '#ffe073'
            : Math.random() < 0.5
            ? '#ffe066'
            : '#a9f578',
        alpha: 0.9,
        life: 0,
        maxLife: 8 + Math.random() * 6,
        kind: 'firefly',
      });
      return;
    }

    if (kind === 'magic') {
      const palette = ['#56f0d6', '#ff70c8', '#ffe073', '#c77dff'];
      this.particles.push({
        x: this.cameraX + Math.random() * VIEWPORT_W,
        y: randomY ? this.cameraY + Math.random() * VIEWPORT_H : this.cameraY + VIEWPORT_H + 4,
        vx: (Math.random() - 0.5) * 14,
        vy: -9 - Math.random() * 10,
        size: Math.random() < 0.65 ? 2 : 3,
        color: palette[Math.floor(Math.random() * palette.length)],
        alpha: 0.92,
        life: 0,
        maxLife: 8 + Math.random() * 5,
        kind: 'magic',
      });
      return;
    }

    this.particles.push({
      x: this.cameraX + Math.random() * (VIEWPORT_W + 60) - 20,
      y: randomY ? this.cameraY + Math.random() * VIEWPORT_H : this.cameraY - 6,
      vx: -11 - Math.random() * 14,
      vy: 13 + Math.random() * 13,
      size: Math.random() < 0.5 ? 2 : 3,
      color: Math.random() < 0.5 ? '#f7b2c4' : '#ffe3ec',
      alpha: 0.85,
      life: 0,
      maxLife: 12 + Math.random() * 6,
      kind: 'petal',
    });
  }

  private spawnBurst(
    x: number,
    y: number,
    color: string,
    count: number,
    kind: Particle['kind']
  ): void {
    for (let i = 0; i < count; i++) {
      const ang = (Math.PI * 2 * i) / count + Math.random() * 0.5;
      const spd = 20 + Math.random() * 45;
      this.particles.push({
        x,
        y,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd,
        size: 2,
        color,
        alpha: 1,
        life: 0,
        maxLife: 0.35 + Math.random() * 0.25,
        kind,
      });
    }
  }

  private addFloatingText(x: number, y: number, text: string, color: string): void {
    this.floatingTexts.push({
      x,
      y,
      text,
      color,
      life: 0,
      maxLife: 1.05,
    });
  }

  private updateParticles(dt: number): void {
    let ambientCount = 0;
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const pt = this.particles[i];
      pt.life += dt;
      pt.x += pt.vx * dt;
      pt.y += pt.vy * dt;
      if (
        pt.kind === 'petal' ||
        pt.kind === 'firefly' ||
        pt.kind === 'magic' ||
        pt.kind === 'leaf' ||
        pt.kind === 'rain'
      ) {
        if (pt.kind !== 'rain') {
          pt.x += Math.sin(this.worldTime * 2 + i) * 7 * dt;
        }
        ambientCount++;
        if (
          pt.y > this.cameraY + VIEWPORT_H + 14 ||
          pt.y < this.cameraY - 14 ||
          pt.life >= pt.maxLife
        ) {
          this.particles.splice(i, 1);
        }
      } else if (pt.life >= pt.maxLife) {
        this.particles.splice(i, 1);
      }
    }
    const targetAmbient = this.level.levelId === 4 ? 32 : 28;
    while (ambientCount < targetAmbient) {
      this.spawnAmbientParticle(false);
      ambientCount++;
    }
  }

  private updateFloatingTexts(dt: number): void {
    for (let i = this.floatingTexts.length - 1; i >= 0; i--) {
      const ft = this.floatingTexts[i];
      ft.life += dt;
      ft.y -= 14 * dt;
      if (ft.life >= ft.maxLife) {
        this.floatingTexts.splice(i, 1);
      }
    }
  }

  private rectsOverlap(
    x1: number,
    y1: number,
    w1: number,
    h1: number,
    x2: number,
    y2: number,
    w2: number,
    h2: number
  ): boolean {
    return x1 < x2 + w2 && x1 + w1 > x2 && y1 < y2 + h2 && y1 + h1 > y2;
  }

  public emitSnapshot(): void {
    const boss = this.level.enemies.find((e) => e.isBoss);
    const bossInRange = boss
      ? Math.hypot(
          this.player.x + this.player.w / 2 - (boss.x + boss.w / 2),
          this.player.y + this.player.h / 2 - (boss.y + boss.h / 2)
        ) < 165
      : false;
    this.onSnapshot({
      levelId: this.level.levelId,
      hp: this.player.hp,
      maxHp: this.player.maxHp,
      inventory: { ...this.inventory },
      score: this.score,
      isShielding: this.player.isShielding,
      dashCooldownRatio:
        this.player.dashCooldown > 0
          ? this.player.dashCooldown / this.player.dashMaxCooldown
          : 0,
      fireballCooldownRatio:
        this.player.fireballCooldown > 0
          ? this.player.fireballCooldown / this.player.fireballMaxCooldown
          : 0,
      fireballJustReady: this.player.fireballReadyFlash > 0,
      dialogue: this.dialogueQueue,
      dialogueIndex: this.dialogueIndex,
      nearbyHint: this.nearbyHint,
      bossHp: boss
        ? { name: boss.name, hp: boss.hp, maxHp: boss.maxHp, phase: boss.phase, inRange: bossInRange }
        : null,
      heartPieceJustCollected: this.inventory.collectedHeartPiece,
      portalEntered: this.portalEntered,
      gameOver: this.gameOver,
    });
  }

  public render(ctx: CanvasRenderingContext2D): void {
    ctx.imageSmoothingEnabled = false;

    const shakeX = this.shakeTimer > 0 ? Math.round((Math.random() - 0.5) * 4) : 0;
    const shakeY = this.shakeTimer > 0 ? Math.round((Math.random() - 0.5) * 4) : 0;
    const camX = Math.round(this.cameraX) + shakeX;
    const camY = Math.round(this.cameraY) + shakeY;

    ctx.fillStyle = '#243022';
    ctx.fillRect(0, 0, VIEWPORT_W, VIEWPORT_H);

    // 1. Tilemap with organic spatial variants & wind/water animation
    const waterFrame = Math.floor(this.worldTime * 2.2) % 2;
    const startCol = Math.max(0, Math.floor(camX / TILE_SIZE));
    const endCol = Math.min(this.level.width - 1, Math.ceil((camX + VIEWPORT_W) / TILE_SIZE));
    const startRow = Math.max(0, Math.floor(camY / TILE_SIZE));
    const endRow = Math.min(this.level.height - 1, Math.ceil((camY + VIEWPORT_H) / TILE_SIZE));

    for (let ty = startRow; ty <= endRow; ty++) {
      for (let tx = startCol; tx <= endCol; tx++) {
        const tile = this.level.tiles[ty][tx];
        const variant = (tx * 73856093) ^ (ty * 19349663) ^ (this.level.levelId * 83492791);
        const sprite = getTileSprite(tile, waterFrame, variant);
        const drawX = tx * TILE_SIZE - camX;
        const drawY = ty * TILE_SIZE - camY;
        ctx.drawImage(sprite, drawX, drawY);

        // Animated water reflections, lily pad ripples & waterfall foam mist
        if (tile === TileType.WATER && ((tx + ty) % 3 === 0)) {
          const shimmer = 0.14 + 0.12 * Math.sin(this.worldTime * 3 + tx + ty);
          ctx.fillStyle = `rgba(210, 245, 255, ${shimmer.toFixed(2)})`;
          const rx = drawX + 3 + Math.round(Math.sin(this.worldTime * 1.8 + tx) * 2);
          ctx.fillRect(rx, drawY + 7, 5, 1);
        } else if (tile === TileType.LILY_PAD) {
          const pulse = (this.worldTime * 0.7 + tx * 0.3) % 1;
          ctx.strokeStyle = `rgba(200, 242, 255, ${(0.36 * (1 - pulse)).toFixed(2)})`;
          ctx.lineWidth = 1;
          ctx.beginPath();
          ctx.arc(drawX + 8, drawY + 8, 4 + pulse * 5, 0, Math.PI * 2);
          ctx.stroke();
        } else if (tile === TileType.WATERFALL) {
          const foam = 0.35 + 0.25 * Math.sin(this.worldTime * 7 + tx);
          ctx.fillStyle = `rgba(235, 250, 255, ${foam.toFixed(2)})`;
          ctx.fillRect(drawX + 2, drawY + 13, 12, 3);
        }

        // Eerie dark pulse on corrupted invasion patches
        if (tile === TileType.DARK_CORRUPTION) {
          const darkAlpha = 0.14 + 0.08 * Math.sin(this.worldTime * 2.5 + tx + ty);
          ctx.fillStyle = `rgba(38, 12, 56, ${darkAlpha.toFixed(2)})`;
          ctx.fillRect(drawX, drawY, TILE_SIZE, TILE_SIZE);
        }

        // Level 4 pulsing bioluminescent tile glow
        if (
          this.level.levelId === 4 &&
          (tile === TileType.GLOW_FLOWER ||
            tile === TileType.MAGIC_CRYSTAL ||
            tile === TileType.MAGIC_RUNE)
        ) {
          const pulse = 13 + Math.sin(this.worldTime * 3.5 + tx + ty) * 2.5;
          const glow = ctx.createRadialGradient(drawX + 8, drawY + 8, 1, drawX + 8, drawY + 8, pulse);
          glow.addColorStop(
            0,
            tile === TileType.MAGIC_RUNE
              ? 'rgba(255, 224, 115, 0.25)'
              : tile === TileType.MAGIC_CRYSTAL
              ? 'rgba(86, 240, 214, 0.28)'
              : 'rgba(255, 112, 200, 0.22)'
          );
          glow.addColorStop(1, 'rgba(0, 0, 0, 0)');
          ctx.fillStyle = glow;
          ctx.fillRect(drawX - 10, drawY - 10, 36, 36);
        }
      }
    }

    // 1b. Natural 2.5D drop shadows cast onto walkable ground
    ctx.fillStyle = 'rgba(10, 14, 12, 0.18)';
    for (let ty = startRow; ty <= endRow; ty++) {
      for (let tx = startCol; tx <= endCol; tx++) {
        const tile = this.level.tiles[ty][tx];
        if (
          tile === TileType.TREE_CEDAR ||
          tile === TileType.TREE_SAKURA ||
          tile === TileType.BIG_TREE ||
          tile === TileType.TREE_MAGIC ||
          tile === TileType.HOUSE_WALL ||
          tile === TileType.CABIN_WALL ||
          tile === TileType.MAGIC_WALL ||
          tile === TileType.RUIN_WALL ||
          tile === TileType.TORII ||
          tile === TileType.ROCK ||
          tile === TileType.MAGIC_CRYSTAL
        ) {
          const below = this.level.tiles[ty + 1]?.[tx];
          if (below !== undefined && !isTileSolid(below)) {
            ctx.fillRect(tx * TILE_SIZE - camX + 2, (ty + 1) * TILE_SIZE - camY, 13, 3);
          }
        }
      }
    }

    // 1c. Non-blocking ground & nature decorations with subtle wind sway
    for (const dec of this.decorations) {
      if (
        dec.x < camX - 24 ||
        dec.x > camX + VIEWPORT_W + 24 ||
        dec.y < camY - 24 ||
        dec.y > camY + VIEWPORT_H + 24
      ) {
        continue;
      }
      const swayX = dec.sway ? Math.round(Math.sin(this.worldTime * 2.3 + dec.phase)) : 0;
      const dx = Math.round(dec.x - camX + swayX);
      const dy = Math.round(dec.y - camY);

      if (dec.glowColor) {
        const r = 10 + Math.sin(this.worldTime * 3 + dec.phase) * 2;
        const glow = ctx.createRadialGradient(dx + 6, dy + 4, 1, dx + 6, dy + 4, r);
        glow.addColorStop(0, dec.glowColor);
        glow.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = glow;
        ctx.fillRect(dx - 8, dy - 8, 28, 28);
      }

      ctx.drawImage(getPropSprite(dec.kind), dx, dy);
    }

    // 2. Props & Portal Door
    const portalFrame = Math.floor(this.worldTime * 4) % 2;
    for (const prop of this.level.props) {
      if (prop.kind === 'gate' || prop.kind === 'altar') continue;
      if ((prop.kind === 'crate' || prop.kind === 'barrel') && prop.activated) continue;

      const sx = Math.round(prop.x - camX);
      const sy = Math.round(prop.y - camY);
      if (prop.kind === 'level_door') {
        const glowR = 26 + Math.sin(this.worldTime * 6) * 3;
        const grad = ctx.createRadialGradient(sx + 8, sy + 8, 2, sx + 8, sy + 8, glowR);
        grad.addColorStop(0, 'rgba(86, 240, 214, 0.55)');
        grad.addColorStop(1, 'rgba(86, 240, 214, 0)');
        ctx.fillStyle = grad;
        ctx.fillRect(sx - 20, sy - 20, 56, 56);
        ctx.drawImage(getPropSprite(`level_door_${portalFrame}`), sx, sy);
        this.drawPromptBubble(ctx, sx + 8, sy - 3, 'F');
      } else if (prop.kind === 'lantern') {
        if (prop.activated) {
          const glowRadius = 28 + Math.sin(this.worldTime * 5) * 2.5;
          const grad = ctx.createRadialGradient(sx + 8, sy + 6, 2, sx + 8, sy + 6, glowRadius);
          grad.addColorStop(0, 'rgba(255, 209, 102, 0.40)');
          grad.addColorStop(1, 'rgba(255, 209, 102, 0)');
          ctx.fillStyle = grad;
          ctx.fillRect(sx - 24, sy - 24, 64, 64);
        }
        ctx.drawImage(getPropSprite(prop.activated ? 'lantern_on' : 'lantern_off'), sx + 2, sy + 2);
      } else if (prop.kind === 'sign') {
        ctx.drawImage(getPropSprite('sign'), sx + 2, sy + 4);
      } else if (prop.kind === 'crate') {
        ctx.drawImage(getPropSprite('crate'), sx + 2, sy + 2);
      } else if (prop.kind === 'barrel') {
        ctx.drawImage(getPropSprite('barrel'), sx + 2, sy + 3);
      } else if (prop.kind === 'barricade') {
        ctx.drawImage(getPropSprite('barricade'), sx, sy + 3);
      }
    }

    // 3. Collectible items
    for (const item of this.level.items) {
      if (item.collected) continue;
      const bob = Math.round(Math.sin(this.worldTime * 4 + item.bobOffset) * 1.5);
      const sx = Math.round(item.x - camX);
      const sy = Math.round(item.y - camY + bob);

      if (item.kind === 'heart_piece') {
        const grad = ctx.createRadialGradient(sx + 8, sy + 6, 2, sx + 8, sy + 6, 20);
        grad.addColorStop(0, 'rgba(255, 90, 120, 0.5)');
        grad.addColorStop(1, 'rgba(255, 90, 120, 0)');
        ctx.fillStyle = grad;
        ctx.fillRect(sx - 14, sy - 14, 44, 44);
      } else if (isMissionCollectible(item.kind)) {
        const pulse = 10 + Math.sin(this.worldTime * 5 + item.bobOffset) * 2;
        const grad = ctx.createRadialGradient(sx + 8, sy + 5, 1, sx + 8, sy + 5, pulse);
        grad.addColorStop(
          0,
          this.level.levelId === 3
            ? 'rgba(86, 240, 214, 0.42)'
            : this.level.levelId === 4
            ? 'rgba(255, 224, 115, 0.45)'
            : 'rgba(247, 178, 196, 0.42)'
        );
        grad.addColorStop(1, 'rgba(255, 255, 255, 0)');
        ctx.fillStyle = grad;
        ctx.fillRect(sx - 8, sy - 8, 32, 32);
      }
      ctx.drawImage(getPropSprite(item.kind), sx, sy);
    }

    // 4. NPCs + [F] prompt bubble
    const px = this.player.x + this.player.w / 2;
    const py = this.player.y + this.player.h / 2;
    for (const npc of this.level.npcs) {
      const sx = Math.round(npc.x - camX);
      const sy = Math.round(npc.y - camY);
      ctx.fillStyle = 'rgba(0,0,0,0.24)';
      ctx.fillRect(sx + 3, sy + 13, 10, 3);
      ctx.drawImage(getNpcSprite(npc.id), sx, sy);

      if (Math.hypot(px - (npc.x + 8), py - (npc.y + 8)) < 28) {
        this.drawPromptBubble(ctx, sx + 8, sy - 4, 'F');
      }
    }

    // 5. Enemies + Visible Health Bars
    const enemyFrame = Math.floor(this.worldTime * 4) % 2;
    for (const enemy of this.level.enemies) {
      const sx = Math.round(enemy.x - camX);
      const sy = Math.round(enemy.y - camY);
      ctx.fillStyle = 'rgba(0,0,0,0.28)';
      ctx.fillRect(sx + 2, sy + enemy.h - 2, enemy.w - 4, 3);

      if (enemy.state === 'windup' || enemy.state === 'cast') {
        ctx.fillStyle =
          enemy.state === 'cast' ? 'rgba(130, 190, 255, 0.35)' : 'rgba(230, 57, 70, 0.45)';
        ctx.fillRect(sx - 2, sy - 2, enemy.w + 4, enemy.h + 4);
      }

      if (enemy.phase >= 2) {
        ctx.fillStyle =
          enemy.phase === 3 ? 'rgba(230, 57, 70, 0.3)' : 'rgba(199, 125, 255, 0.28)';
        ctx.fillRect(sx - 3, sy - 3, enemy.w + 6, enemy.h + 6);
      }

      if (enemy.hitFlash <= 0 || Math.floor(this.worldTime * 30) % 2 === 0) {
        ctx.drawImage(getEnemySprite(enemy.kind, enemyFrame), sx - 1, sy - 2);
      }

      const barW = enemy.isBoss ? 24 : 16;
      const barX = sx + Math.round((enemy.w - barW) / 2);
      const barY = sy - 6;
      ctx.fillStyle = '#1b1412';
      ctx.fillRect(barX, barY, barW, 4);
      const fillW = Math.max(1, Math.round(((barW - 2) * enemy.hp) / enemy.maxHp));
      ctx.fillStyle = enemy.isBoss ? '#ff4d6d' : '#e63946';
      ctx.fillRect(barX + 1, barY + 1, fillW, 2);
    }

    // 6. Enemy Projectiles
    for (const proj of this.projectiles) {
      const sx = Math.round(proj.x - camX);
      const sy = Math.round(proj.y - camY);
      ctx.fillStyle = proj.color;
      ctx.fillRect(sx - 3, sy - 3, 6, 6);
      ctx.fillStyle = proj.coreColor;
      ctx.fillRect(sx - 1, sy - 1, 2, 2);
    }

    // 7. Player Fireballs (R)
    for (const fb of this.fireballs) {
      const sx = Math.round(fb.x - camX);
      const sy = Math.round(fb.y - camY);
      const glow = ctx.createRadialGradient(sx, sy, 1, sx, sy, 12);
      glow.addColorStop(0, 'rgba(255, 165, 30, 0.55)');
      glow.addColorStop(1, 'rgba(255, 165, 30, 0)');
      ctx.fillStyle = glow;
      ctx.fillRect(sx - 12, sy - 12, 24, 24);
      ctx.drawImage(getPropSprite('fireball'), sx - 4, sy - 3);
    }

    // 8. Dash Afterimage Ghosts
    for (const ghost of this.dashGhosts) {
      ctx.save();
      ctx.globalAlpha = Math.max(0, ghost.alpha * 0.65);
      ctx.drawImage(
        getAkaneSprite(ghost.dir, 'dash'),
        Math.round(ghost.x - camX - 3),
        Math.round(ghost.y - camY - 4)
      );
      ctx.restore();
    }

    // 9. Protagonist Berry (expressive animations: walk, attack, guard, dash, hurt)
    if (this.player.invulnTimer <= 0 || Math.floor(this.worldTime * 18) % 2 === 0) {
      const sx = Math.round(this.player.x - camX - 3);
      const sy = Math.round(this.player.y - camY - 4);
      ctx.fillStyle = 'rgba(0,0,0,0.28)';
      ctx.fillRect(sx + 5, sy + 14, 8, 3);

      let action: AkaneAction = this.player.walkFrame === 0 ? 'walk0' : 'walk1';
      if (this.player.invulnTimer > 0.68) action = 'hurt';
      else if (this.player.dashTimer > 0) action = 'dash';
      else if (this.player.attackTimer > 0) action = 'attack';
      else if (this.player.isShielding) action = 'guard';

      ctx.drawImage(getAkaneSprite(this.player.dir, action), sx, sy);

      if (this.player.isShielding) {
        this.drawShieldBarrier(ctx, camX, camY);
      }

      if (this.player.fireballReadyFlash > 0) {
        ctx.strokeStyle = 'rgba(255, 183, 3, 0.85)';
        ctx.lineWidth = 1;
        ctx.strokeRect(sx + 1, sy, 16, 16);
      }
    }

    // 10. Sword Slash Arc
    if (this.player.attackTimer > 0) {
      this.drawSlashArc(ctx, camX, camY);
    }

    // 11. Particles (petals, leaves, drizzle, fireflies, magic spores)
    for (const pt of this.particles) {
      const sx = Math.round(pt.x - camX);
      const sy = Math.round(pt.y - camY);
      if (pt.kind === 'firefly' || pt.kind === 'magic') {
        const pulse = 0.45 + 0.55 * Math.abs(Math.sin(this.worldTime * 4 + pt.life * 2));
        ctx.globalAlpha = pt.alpha * pulse;
      } else if (pt.kind === 'petal' || pt.kind === 'leaf' || pt.kind === 'rain') {
        ctx.globalAlpha = pt.alpha;
      } else {
        ctx.globalAlpha = Math.max(0, 1 - pt.life / pt.maxLife);
      }

      ctx.fillStyle = pt.color;
      if (pt.kind === 'rain') {
        ctx.fillRect(sx, sy, 1, 4);
      } else {
        ctx.fillRect(sx, sy, pt.size, pt.size);
      }
    }
    ctx.globalAlpha = 1;

    // 12. Floating Texts
    ctx.font = 'bold 8px monospace';
    ctx.textAlign = 'center';
    for (const ft of this.floatingTexts) {
      const sx = Math.round(ft.x - camX);
      const sy = Math.round(ft.y - camY);
      ctx.globalAlpha = Math.max(0, 1 - ft.life / ft.maxLife);
      ctx.fillStyle = '#1a1210';
      ctx.fillText(ft.text, sx + 1, sy + 1);
      ctx.fillStyle = ft.color;
      ctx.fillText(ft.text, sx, sy);
    }
    ctx.globalAlpha = 1;

    // 13. Tailored Atmosphere, Mist & Lighting per World
    this.renderAtmosphere(ctx);
  }

  private renderAtmosphere(ctx: CanvasRenderingContext2D): void {
    const levelId = this.level.levelId;

    // Subtle drifting mist layer for Bosque (Level 2), Lago (Level 3) & Bosque Mágico (Level 4)
    if (levelId >= 2) {
      ctx.save();
      const mistColor =
        levelId === 4
          ? 'rgba(175, 145, 255, 0.065)'
          : levelId === 3
          ? 'rgba(180, 232, 250, 0.075)'
          : 'rgba(215, 238, 210, 0.065)';
      ctx.fillStyle = mistColor;
      for (let i = 0; i < 3; i++) {
        const offsetX = ((this.worldTime * (8 + i * 3) + i * 160) % (VIEWPORT_W + 180)) - 180;
        const bandY = 45 + i * 78 + Math.sin(this.worldTime * 0.7 + i) * 6;
        ctx.fillRect(Math.round(offsetX), Math.round(bandY), 190, 26);
      }
      ctx.restore();
    }

    // Soft slanted sunbeams (Level 1 & Level 2) or aurora light beams (Level 4)
    if (levelId === 1 || levelId === 2 || levelId === 4) {
      ctx.save();
      ctx.fillStyle =
        levelId === 4
          ? 'rgba(115, 235, 225, 0.045)'
          : levelId === 2
          ? 'rgba(220, 245, 180, 0.05)'
          : 'rgba(255, 228, 175, 0.065)';
      for (let i = 0; i < 3; i++) {
        const bx = 55 + i * 155 + Math.sin(this.worldTime * 0.4 + i) * 8;
        ctx.beginPath();
        ctx.moveTo(bx, 0);
        ctx.lineTo(bx + 42, 0);
        ctx.lineTo(bx - 30, VIEWPORT_H);
        ctx.lineTo(bx - 72, VIEWPORT_H);
        ctx.closePath();
        ctx.fill();
      }
      ctx.restore();
    }

    // Radial lighting vignette matching time-of-day per level
    const tint =
      levelId === 2
        ? 'rgba(14, 34, 20, 0.22)'
        : levelId === 3
        ? 'rgba(12, 32, 52, 0.21)'
        : levelId === 4
        ? 'rgba(16, 10, 38, 0.30)'
        : 'rgba(24, 14, 16, 0.14)';

    const sunGrad = ctx.createRadialGradient(
      VIEWPORT_W * 0.2,
      VIEWPORT_H * 0.14,
      24,
      VIEWPORT_W * 0.5,
      VIEWPORT_H * 0.5,
      VIEWPORT_W * 0.76
    );
    sunGrad.addColorStop(
      0,
      levelId === 4
        ? 'rgba(145, 235, 235, 0.08)'
        : levelId === 3
        ? 'rgba(255, 214, 170, 0.09)'
        : 'rgba(255, 228, 182, 0.10)'
    );
    sunGrad.addColorStop(1, tint);
    ctx.fillStyle = sunGrad;
    ctx.fillRect(0, 0, VIEWPORT_W, VIEWPORT_H);
  }

  private drawShieldBarrier(ctx: CanvasRenderingContext2D, camX: number, camY: number): void {
    const cx = Math.round(this.player.x + this.player.w / 2 - camX);
    const cy = Math.round(this.player.y + this.player.h / 2 - camY);
    const flash = this.player.shieldBlockFlash > 0;

    ctx.save();
    ctx.strokeStyle = flash ? '#ffffff' : 'rgba(245, 206, 91, 0.85)';
    ctx.lineWidth = flash ? 2 : 1.5;

    let startAngle = -Math.PI / 3;
    let endAngle = Math.PI / 3;
    if (this.player.dir === 'down') {
      startAngle = Math.PI / 6;
      endAngle = (5 * Math.PI) / 6;
    } else if (this.player.dir === 'left') {
      startAngle = (2 * Math.PI) / 3;
      endAngle = (4 * Math.PI) / 3;
    } else if (this.player.dir === 'up') {
      startAngle = (-5 * Math.PI) / 6;
      endAngle = -Math.PI / 6;
    }

    ctx.beginPath();
    ctx.arc(cx, cy, 11, startAngle, endAngle);
    ctx.stroke();
    ctx.restore();
  }

  private drawPromptBubble(
    ctx: CanvasRenderingContext2D,
    x: number,
    y: number,
    letter: string
  ): void {
    const bob = Math.round(Math.sin(this.worldTime * 5) * 1);
    ctx.fillStyle = '#261e1b';
    ctx.fillRect(x - 5, y - 10 + bob, 11, 10);
    ctx.strokeStyle = '#f5ce5b';
    ctx.lineWidth = 1;
    ctx.strokeRect(x - 4.5, y - 9.5 + bob, 10, 9);
    ctx.fillStyle = '#fff5db';
    ctx.font = 'bold 7px monospace';
    ctx.textAlign = 'center';
    ctx.fillText(letter, x + 0.5, y - 2 + bob);
  }

  private drawSlashArc(ctx: CanvasRenderingContext2D, camX: number, camY: number): void {
    const cx = Math.round(this.player.x + this.player.w / 2 - camX);
    const cy = Math.round(this.player.y + this.player.h / 2 - camY);
    const progress = 1 - this.player.attackTimer / 0.2;

    ctx.save();
    ctx.strokeStyle = '#fff3d6';
    ctx.lineWidth = 2;

    let startAngle = 0;
    if (this.player.dir === 'right') startAngle = -Math.PI / 2;
    if (this.player.dir === 'down') startAngle = 0;
    if (this.player.dir === 'left') startAngle = Math.PI / 2;
    if (this.player.dir === 'up') startAngle = Math.PI;

    const sweep = startAngle + progress * Math.PI;
    ctx.beginPath();
    ctx.arc(cx, cy, 14, startAngle, sweep);
    ctx.stroke();

    ctx.strokeStyle = '#ff9bb3';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.arc(cx, cy, 16, startAngle + 0.2, sweep);
    ctx.stroke();
    ctx.restore();
  }
}
