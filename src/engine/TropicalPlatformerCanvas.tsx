import React, { useEffect, useRef, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  Flag,
  Heart,
  Pause,
  Play,
  RotateCcw,
  Sparkles,
  Trophy,
  Wind,
} from 'lucide-react';
import { LEVELS, type LevelDefinition } from './levels';
import { soundEngine } from './soundEngine';
import type { GameConfig, GamePlayState, GameRuntimeStats, Language } from '../types/game';
import { UI_COPY } from '../i18n/translations';

interface TropicalPlatformerCanvasProps {
  config: GameConfig;
  language: Language;
  externalPlaySignal: number;
  resetRunSignal: number;
  onStatsChange: (stats: GameRuntimeStats) => void;
  onLevelComplete?: (level: number, score: number) => void;
  onOpenFeedback?: () => void;
}

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
  size: number;
  color: string;
}

interface ActivePlatform {
  id: string;
  baseX: number;
  baseY: number;
  x: number;
  y: number;
  prevX: number;
  prevY: number;
  width: number;
  height: number;
  kind: 'sand' | 'grass' | 'bridge' | 'stone' | 'island';
  moving: boolean;
  moveAxis: 'x' | 'y';
  moveRange: number;
  moveSpeed: number;
  phase: number;
}

interface ActiveCollectible {
  id: string;
  x: number;
  y: number;
  kind: 'mango' | 'pineapple' | 'coconut' | 'coin';
  collected: boolean;
  bobOffset: number;
}

interface ActiveEnemy {
  id: string;
  x: number;
  y: number;
  vx: number;
  kind: 'crab' | 'bee' | 'monster';
  patrolMinX: number;
  patrolMaxX: number;
  baseY: number;
  alive: boolean;
  phase: number;
}

interface SharkEntity {
  x: number;
  y: number;
  vx: number;
  minX: number;
  maxX: number;
}

const LOGICAL_WIDTH = 920;
const LOGICAL_HEIGHT = 490;
const PLAYER_W = 34;
const PLAYER_H = 44;

export const TropicalPlatformerCanvas: React.FC<TropicalPlatformerCanvasProps> = ({
  config,
  language,
  externalPlaySignal,
  resetRunSignal,
  onStatsChange,
  onLevelComplete,
  onOpenFeedback,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const configRef = useRef<GameConfig>(config);
  configRef.current = config;

  const copy = UI_COPY[language];

  const [uiStats, setUiStats] = useState<GameRuntimeStats>({
    score: 0,
    coins: 0,
    fruits: 0,
    health: 3,
    maxHealth: 3,
    level: 1,
    totalLevels: LEVELS.length,
    gameState: 'PLAYING',
    checkpointReached: false,
    progressPercent: 0,
  });

  const keysRef = useRef<{ left: boolean; right: boolean; jump: boolean; jumpJustPressed: boolean; shift: boolean }>({
    left: false,
    right: false,
    jump: false,
    jumpJustPressed: false,
    shift: false,
  });

  const stateRef = useRef<{
    levelIdx: number;
    gameState: GamePlayState;
    score: number;
    coins: number;
    fruits: number;
    health: number;
    maxHealth: number;
    checkpointReached: boolean;
    activeCheckpointIdx: number;
    player: {
      x: number;
      y: number;
      vx: number;
      vy: number;
      facing: 1 | -1;
      onGround: boolean;
      jumpsUsed: number;
      invulnTimer: number;
      runAnim: number;
      squash: number;
    };
    cameraX: number;
    time: number;
    lightningAlpha: number;
    platforms: ActivePlatform[];
    collectibles: ActiveCollectible[];
    enemies: ActiveEnemy[];
    sharks: SharkEntity[];
    particles: Particle[];
    clouds: { x: number; y: number; scale: number; speed: number }[];
    birds: { x: number; y: number; speed: number; flap: number }[];
    raindrops: { x: number; y: number; len: number; speed: number }[];
    snowflakes: { x: number; y: number; r: number; speed: number; drift: number }[];
  } | null>(null);

  const buildLevelEntities = (level: LevelDefinition, cfg: GameConfig) => {
    const platforms: ActivePlatform[] = level.platforms.map((p, idx) => ({
      id: p.id,
      baseX: p.x,
      baseY: p.y,
      x: p.x,
      y: p.y,
      prevX: p.x,
      prevY: p.y,
      width: p.width,
      height: p.height,
      kind: p.kind,
      moving: Boolean(p.moving) || (cfg.allPlatformsMoving && p.height < 40),
      moveAxis: p.moveAxis ?? (idx % 2 === 0 ? 'y' : 'x'),
      moveRange: p.moveRange ?? 42,
      moveSpeed: p.moveSpeed ?? 1.4,
      phase: idx * 0.9,
    }));

    // Scale collectibles by collectibleSpawnRate
    const baseCollectibles = level.collectibles;
    const targetCollectibleCount = Math.max(
      2,
      Math.round(baseCollectibles.length * cfg.collectibleSpawnRate)
    );
    const collectibles: ActiveCollectible[] = [];
    for (let i = 0; i < targetCollectibleCount; i++) {
      const src = baseCollectibles[i % baseCollectibles.length];
      const extraShift = i >= baseCollectibles.length ? 36 * Math.floor(i / baseCollectibles.length) : 0;
      collectibles.push({
        id: `${src.id}_${i}`,
        x: Math.min(level.worldWidth - 120, src.x + extraShift),
        y: src.y - (extraShift > 0 ? 18 : 0),
        kind: src.kind,
        collected: false,
        bobOffset: i * 0.7,
      });
    }

    // Scale enemies evenly across the entire 3x level
    const enemies: ActiveEnemy[] = [];
    if (cfg.enemyCount > 0 && level.enemies.length > 0) {
      for (let i = 0; i < cfg.enemyCount; i++) {
        const srcIdx =
          cfg.enemyCount <= level.enemies.length
            ? Math.floor((i * level.enemies.length) / cfg.enemyCount)
            : i % level.enemies.length;
        const src = level.enemies[srcIdx];
        const offset = i >= level.enemies.length ? ((i % 3) - 1) * 45 : 0;
        enemies.push({
          id: `${src.id}_${i}`,
          x: Math.max(src.patrolMinX, Math.min(src.patrolMaxX, src.x + offset)),
          y: src.y,
          vx: (i % 2 === 0 ? 1 : -1) * (1.1 + cfg.gameDifficulty * 0.45),
          kind: src.kind,
          patrolMinX: src.patrolMinX,
          patrolMaxX: src.patrolMaxX,
          baseY: src.baseY,
          alive: true,
          phase: i * 1.1,
        });
      }
    }

    const sharkCount = 6;
    const segmentW = Math.floor(level.worldWidth / sharkCount);
    const sharks: SharkEntity[] = Array.from({ length: sharkCount }, (_, i) => {
      const minX = i * segmentW + 160;
      const maxX = Math.min(level.worldWidth - 160, (i + 1) * segmentW - 120);
      return {
        x: Math.floor((minX + maxX) / 2),
        y: level.waterY + 14 + (i % 2) * 5,
        vx: (i % 2 === 0 ? 1 : -1) * (1.35 + (i % 3) * 0.2),
        minX,
        maxX,
      };
    });

    return { platforms, collectibles, enemies, sharks };
  };

  const initGameLevel = (levelIdx: number, keepScore = false) => {
    const level = LEVELS[levelIdx] || LEVELS[0];
    const cfg = configRef.current;
    const prevScore = keepScore && stateRef.current ? stateRef.current.score : 0;
    const prevCoins = keepScore && stateRef.current ? stateRef.current.coins : 0;
    const prevFruits = keepScore && stateRef.current ? stateRef.current.fruits : 0;
    const entities = buildLevelEntities(level, cfg);

    stateRef.current = {
      levelIdx,
      gameState: 'PLAYING',
      score: prevScore,
      coins: prevCoins,
      fruits: prevFruits,
      health: 3,
      maxHealth: 3,
      checkpointReached: false,
      activeCheckpointIdx: -1,
      player: {
        x: level.spawnX,
        y: level.spawnY,
        vx: 0,
        vy: 0,
        facing: 1,
        onGround: false,
        jumpsUsed: 0,
        invulnTimer: 0,
        runAnim: 0,
        squash: 1,
      },
      cameraX: 0,
      time: 0,
      lightningAlpha: 0,
      ...entities,
      particles: [],
      clouds: Array.from({ length: 24 }, (_, i) => ({
        x: i * 380 + 40,
        y: 45 + (i % 3) * 32,
        scale: 0.75 + (i % 3) * 0.22,
        speed: 0.25 + (i % 4) * 0.08,
      })),
      birds: Array.from({ length: 14 }, (_, i) => ({
        x: i * 620 + 120,
        y: 75 + (i % 3) * 28,
        speed: 0.9 + (i % 2) * 0.35,
        flap: i * 1.2,
      })),
      raindrops: Array.from({ length: 90 }, () => ({
        x: Math.random() * LOGICAL_WIDTH,
        y: Math.random() * LOGICAL_HEIGHT,
        len: 10 + Math.random() * 12,
        speed: 6 + Math.random() * 5,
      })),
      snowflakes: Array.from({ length: 70 }, () => ({
        x: Math.random() * LOGICAL_WIDTH,
        y: Math.random() * LOGICAL_HEIGHT,
        r: 1.8 + Math.random() * 2.8,
        speed: 0.9 + Math.random() * 1.5,
        drift: Math.random() * Math.PI * 2,
      })),
    };

    const nextStats: GameRuntimeStats = {
      score: prevScore,
      coins: prevCoins,
      fruits: prevFruits,
      health: 3,
      maxHealth: 3,
      level: levelIdx + 1,
      totalLevels: LEVELS.length,
      gameState: 'PLAYING',
      checkpointReached: false,
      progressPercent: 0,
    };
    setUiStats(nextStats);
    onStatsChange(nextStats);
  };

  // Initialize once on mount
  useEffect(() => {
    initGameLevel(0, false);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Respond to external reset signal (e.g. Booth Reset Session)
  useEffect(() => {
    if (resetRunSignal > 0) {
      initGameLevel(0, false);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [resetRunSignal]);

  // Respond to external play signal (from Welcome screen)
  useEffect(() => {
    if (externalPlaySignal > 0 && stateRef.current) {
      stateRef.current.gameState = 'PLAYING';
    }
  }, [externalPlaySignal]);

  // Dynamically sync enemyCount, collectibleSpawnRate, allPlatformsMoving, and music when config changes live!
  useEffect(() => {
    soundEngine.setMusicEnabled(config.switches.music);
    const st = stateRef.current;
    if (!st) return;
    const level = LEVELS[st.levelIdx] || LEVELS[0];
    const updated = buildLevelEntities(level, config);

    // Preserve already collected items & alive status where matching IDs exist
    const collectedIds = new Set(st.collectibles.filter((c) => c.collected).map((c) => c.id));
    st.collectibles = updated.collectibles.map((c) => ({
      ...c,
      collected: collectedIds.has(c.id),
    }));

    st.enemies = updated.enemies;
    st.platforms = st.platforms.map((p, idx) => ({
      ...p,
      moving:
        Boolean(level.platforms[idx]?.moving) ||
        (config.allPlatformsMoving && p.height < 40),
    }));
  }, [
    config.enemyCount,
    config.collectibleSpawnRate,
    config.gameDifficulty,
    config.allPlatformsMoving,
    config.switches.music,
  ]);

  // Cleanup music on unmount
  useEffect(() => {
    return () => {
      soundEngine.setMusicEnabled(false);
    };
  }, []);

  // Keyboard Listeners
  useEffect(() => {
    const isTypingTarget = (target: EventTarget | null) => {
      if (!(target instanceof HTMLElement)) return false;
      const tag = target.tagName.toLowerCase();
      return (
        tag === 'input' ||
        tag === 'textarea' ||
        target.isContentEditable ||
        Boolean(target.closest('.cm-editor'))
      );
    };

    const onKeyDown = (e: KeyboardEvent) => {
      if (isTypingTarget(e.target)) return;
      if (e.code === 'ArrowLeft' || e.code === 'KeyA') {
        keysRef.current.left = true;
      } else if (e.code === 'ArrowRight' || e.code === 'KeyD') {
        keysRef.current.right = true;
      } else if (e.code === 'Space' || e.code === 'ArrowUp' || e.code === 'KeyW') {
        e.preventDefault();
        if (!keysRef.current.jump) {
          keysRef.current.jumpJustPressed = true;
        }
        keysRef.current.jump = true;
      } else if (e.code === 'ShiftLeft' || e.code === 'ShiftRight') {
        keysRef.current.shift = true;
      }
    };

    const onKeyUp = (e: KeyboardEvent) => {
      if (e.code === 'ArrowLeft' || e.code === 'KeyA') {
        keysRef.current.left = false;
      } else if (e.code === 'ArrowRight' || e.code === 'KeyD') {
        keysRef.current.right = false;
      } else if (e.code === 'Space' || e.code === 'ArrowUp' || e.code === 'KeyW') {
        keysRef.current.jump = false;
      } else if (e.code === 'ShiftLeft' || e.code === 'ShiftRight') {
        keysRef.current.shift = false;
      }
    };

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
    };
  }, []);

  // Main 60fps Game Loop + Renderer
  useEffect(() => {
    let rafId = 0;
    let lastStatsSync = 0;

    const spawnParticles = (
      x: number,
      y: number,
      color: string,
      count: number,
      speedScale = 1
    ) => {
      const st = stateRef.current;
      if (!st || !configRef.current.switches.particles) return;
      for (let i = 0; i < count; i++) {
        const angle = Math.random() * Math.PI * 2;
        const mag = (1 + Math.random() * 2.8) * speedScale;
        st.particles.push({
          x,
          y,
          vx: Math.cos(angle) * mag,
          vy: Math.sin(angle) * mag - 1,
          life: 24 + Math.random() * 18,
          maxLife: 42,
          size: 2.5 + Math.random() * 3.5,
          color,
        });
      }
    };

    const stepPhysics = (dtFactor: number) => {
      const st = stateRef.current;
      if (!st || st.gameState !== 'PLAYING') return;
      const cfg = configRef.current;
      const level = LEVELS[st.levelIdx] || LEVELS[0];
      const p = st.player;

      st.time += 0.016 * dtFactor;

      // Update moving platforms
      for (const plat of st.platforms) {
        plat.prevX = plat.x;
        plat.prevY = plat.y;
        if (plat.moving && cfg.switches.movingPlatforms) {
          const offset = Math.sin(st.time * plat.moveSpeed + plat.phase) * plat.moveRange;
          if (plat.moveAxis === 'x') {
            plat.x = plat.baseX + offset;
          } else {
            plat.y = plat.baseY + offset;
          }
        } else {
          plat.x = plat.baseX;
          plat.y = plat.baseY;
        }
      }

      // Horizontal Movement
      const speedMult =
        (cfg.switches.speedBoost ? 1.45 : 1) *
        (keysRef.current.shift ? 1.25 : 1) *
        (cfg.switches.underwaterMode ? 0.78 : 1);
      const targetSpeed = cfg.playerSpeed * speedMult;

      if (keysRef.current.left && !keysRef.current.right) {
        p.vx = -targetSpeed;
        p.facing = -1;
        p.runAnim += 0.25 * dtFactor;
      } else if (keysRef.current.right && !keysRef.current.left) {
        p.vx = targetSpeed;
        p.facing = 1;
        p.runAnim += 0.25 * dtFactor;
      } else {
        p.vx *= 0.72;
        if (Math.abs(p.vx) < 0.15) p.vx = 0;
      }

      // Tropical storm mild wind
      if (cfg.switches.tropicalStorm && !p.onGround) {
        p.vx -= 0.18 * dtFactor;
      }

      // Speed boost trail
      if (cfg.switches.speedBoost && Math.abs(p.vx) > 3 && Math.random() < 0.35) {
        spawnParticles(p.x + PLAYER_W / 2, p.y + PLAYER_H - 6, '#F59E0B', 1, 0.5);
      }

      // Jump / Double Jump / Fly
      const maxJumps = cfg.switches.doubleJump ? 2 : 1;
      if (cfg.canFly && keysRef.current.jump) {
        p.vy = Math.max(p.vy - 1.15 * dtFactor, -Math.min(11, cfg.jumpForce * 0.75));
        p.onGround = false;
        if (Math.random() < 0.3) {
          spawnParticles(p.x + PLAYER_W / 2, p.y + PLAYER_H, '#38BDF8', 1, 0.6);
        }
      } else if (keysRef.current.jumpJustPressed) {
        if (p.onGround || p.jumpsUsed < maxJumps || cfg.switches.underwaterMode) {
          const isDouble = !p.onGround && p.jumpsUsed > 0;
          p.vy = -(cfg.jumpForce * (cfg.switches.underwaterMode ? 0.72 : 1));
          p.onGround = false;
          p.jumpsUsed += 1;
          p.squash = 1.24;

          if (isDouble) {
            soundEngine.playDoubleJump(cfg.switches.sfx);
            spawnParticles(p.x + PLAYER_W / 2, p.y + PLAYER_H, '#A7F3D0', 7, 1.0);
          } else {
            soundEngine.playJump(cfg.switches.sfx);
            spawnParticles(p.x + PLAYER_W / 2, p.y + PLAYER_H, '#FDE68A', 5, 0.7);
          }

          if (cfg.onJump) {
            try {
              cfg.onJump({
                x: p.x,
                y: p.y,
                vx: p.vx,
                vy: p.vy,
                onGround: p.onGround,
                jumpsRemaining: maxJumps - p.jumpsUsed,
                score: st.score,
                health: st.health,
              });
            } catch {
              // Ignore runtime hook errors safely
            }
          }
        }
      }
      keysRef.current.jumpJustPressed = false;

      // Gravity
      const effectiveGravity = cfg.switches.underwaterMode ? cfg.gravity * 0.38 : cfg.gravity;
      p.vy += effectiveGravity * dtFactor;
      if (p.vy > (cfg.switches.underwaterMode ? 5.5 : 14)) {
        p.vy = cfg.switches.underwaterMode ? 5.5 : 14;
      }

      // Run optional visitor onUpdate hook safely
      if (cfg.onUpdate) {
        try {
          const hookPlayer = {
            x: p.x,
            y: p.y,
            vx: p.vx,
            vy: p.vy,
            onGround: p.onGround,
            jumpsRemaining: maxJumps - p.jumpsUsed,
            score: st.score,
            health: st.health,
          };
          cfg.onUpdate(hookPlayer, {
            time: st.time,
            level: st.levelIdx + 1,
            gravity: effectiveGravity,
            theme: cfg.worldTheme,
          });
          if (Number.isFinite(hookPlayer.vx)) p.vx = Math.max(-18, Math.min(18, hookPlayer.vx));
          if (Number.isFinite(hookPlayer.vy)) p.vy = Math.max(-22, Math.min(18, hookPlayer.vy));
        } catch {
          // Ignore visitor hook runtime error smoothly
        }
      }

      // Move X & clamp bounds
      p.x += p.vx * dtFactor;
      if (p.x < 0) p.x = 0;
      if (p.x > level.worldWidth - PLAYER_W) p.x = level.worldWidth - PLAYER_W;

      // Move Y & platform collisions
      const prevBottom = p.y + PLAYER_H;
      p.y += p.vy * dtFactor;
      p.onGround = false;

      for (const plat of st.platforms) {
        const horizOverlap = p.x + PLAYER_W - 6 > plat.x && p.x + 6 < plat.x + plat.width;
        if (
          horizOverlap &&
          p.vy >= 0 &&
          prevBottom <= plat.y + 12 &&
          p.y + PLAYER_H >= plat.y
        ) {
          p.y = plat.y - PLAYER_H;
          p.vy = 0;
          p.onGround = true;
          p.jumpsUsed = 0;
          // Ride moving platform
          p.x += plat.x - plat.prevX;
          break;
        }
      }

      // Recover squash smoothly
      p.squash += (1 - p.squash) * 0.18;
      if (p.invulnTimer > 0) p.invulnTimer -= 1 * dtFactor;

      // Water / Fall Hazard
      const activeCp =
        st.activeCheckpointIdx >= 0 && level.checkpoints[st.activeCheckpointIdx]
          ? level.checkpoints[st.activeCheckpointIdx]
          : null;

      if (p.y > LOGICAL_HEIGHT + 20) {
        if (cfg.switches.infiniteHealth) {
          p.x = activeCp ? activeCp.x : level.spawnX;
          p.y = activeCp ? activeCp.y - 44 : level.spawnY;
          p.vy = 0;
        } else {
          st.health -= 1;
          soundEngine.playHurt(cfg.switches.sfx);
          if (st.health <= 0) {
            st.health = 0;
            st.gameState = 'GAME_OVER';
            soundEngine.playGameOver(cfg.switches.sfx);
          } else {
            p.x = activeCp ? activeCp.x : level.spawnX;
            p.y = activeCp ? activeCp.y - 44 : level.spawnY;
            p.vy = 0;
            p.invulnTimer = 65;
          }
        }
      }

      // Multi-Checkpoint triggers
      for (let cpIdx = 0; cpIdx < level.checkpoints.length; cpIdx++) {
        const cp = level.checkpoints[cpIdx];
        if (
          cpIdx > st.activeCheckpointIdx &&
          Math.abs(p.x + PLAYER_W / 2 - cp.x) < 44 &&
          Math.abs(p.y + PLAYER_H - cp.y) < 95
        ) {
          st.activeCheckpointIdx = cpIdx;
          st.checkpointReached = true;
          st.score += 100;
          soundEngine.playCheckpoint(cfg.switches.sfx);
          spawnParticles(cp.x, cp.y - 30, '#10B981', 18, 1.3);
        }
      }

      // Collectibles
      if (cfg.switches.collectibles) {
        for (const col of st.collectibles) {
          if (col.collected) continue;
          const dx = p.x + PLAYER_W / 2 - col.x;
          const dy = p.y + PLAYER_H / 2 - col.y;
          if (dx * dx + dy * dy < 30 * 30) {
            col.collected = true;
            if (col.kind === 'coin') {
              st.coins += 1;
              st.score += 25;
              spawnParticles(col.x, col.y, '#F59E0B', 10, 1.1);
            } else {
              st.fruits += 1;
              st.score += 40;
              spawnParticles(col.x, col.y, '#F97316', 12, 1.1);
            }
            soundEngine.playCollect(cfg.switches.sfx);
          }
        }
      }

      // Enemies
      if (cfg.switches.enemySpawn) {
        for (const en of st.enemies) {
          if (!en.alive) continue;
          en.x += en.vx * dtFactor;
          if (en.x < en.patrolMinX) {
            en.x = en.patrolMinX;
            en.vx = Math.abs(en.vx);
          } else if (en.x > en.patrolMaxX) {
            en.x = en.patrolMaxX;
            en.vx = -Math.abs(en.vx);
          }
          if (en.kind === 'bee') {
            en.y = en.baseY + Math.sin(st.time * 4 + en.phase) * 14;
          }

          // Player-enemy collision
          const overlap =
            p.x + PLAYER_W - 6 > en.x - 14 &&
            p.x + 6 < en.x + 14 &&
            p.y + PLAYER_H - 4 > en.y - 14 &&
            p.y + 6 < en.y + 14;

          if (overlap) {
            const stomping = p.vy > 1 && p.y + PLAYER_H - p.vy * 2 <= en.y + 2;
            if (stomping) {
              en.alive = false;
              p.vy = -cfg.jumpForce * 0.72;
              st.score += 60;
              soundEngine.playCollect(cfg.switches.sfx);
              spawnParticles(en.x, en.y, '#FB7185', 14, 1.2);
            } else if (p.invulnTimer <= 0 && !cfg.switches.infiniteHealth) {
              st.health -= 1;
              p.invulnTimer = 75;
              p.vy = -7;
              p.vx = p.x < en.x ? -6 : 6;
              soundEngine.playHurt(cfg.switches.sfx);
              spawnParticles(p.x + PLAYER_W / 2, p.y + PLAYER_H / 2, '#EF4444', 12, 1.1);
              if (st.health <= 0) {
                st.health = 0;
                st.gameState = 'GAME_OVER';
                soundEngine.playGameOver(cfg.switches.sfx);
              }
            }
          }
        }
      }

      // Sharks in ocean
      if (cfg.sharksInOcean) {
        for (const s of st.sharks) {
          s.x += s.vx * dtFactor;
          if (s.x < s.minX) {
            s.x = s.minX;
            s.vx = Math.abs(s.vx);
          } else if (s.x > s.maxX) {
            s.x = s.maxX;
            s.vx = -Math.abs(s.vx);
          }
        }
      }

      // Goal Portal / Lighthouse reached
      if (
        Math.abs(p.x + PLAYER_W / 2 - level.goalX) < 42 &&
        Math.abs(p.y + PLAYER_H - level.goalY) < 110
      ) {
        st.score += 200;
        soundEngine.playLevelWin(cfg.switches.sfx);
        spawnParticles(level.goalX, level.goalY - 30, '#F59E0B', 28, 1.5);
        if (st.levelIdx < LEVELS.length - 1) {
          st.gameState = 'LEVEL_COMPLETE';
        } else {
          st.gameState = 'VICTORY';
        }
        if (onLevelComplete) {
          onLevelComplete(st.levelIdx + 1, st.score);
        }
      }

      // Background animations (clouds, birds, particles, weather)
      if (cfg.switches.backgroundAnimation) {
        for (const c of st.clouds) {
          c.x -= c.speed * dtFactor;
          if (c.x < -160) c.x = level.worldWidth + 120;
        }
        for (const b of st.birds) {
          b.x += b.speed * dtFactor;
          b.flap += 0.16 * dtFactor;
          if (b.x > level.worldWidth + 120) b.x = -80;
        }
      }

      if (cfg.switches.rain || cfg.switches.tropicalStorm) {
        const windX = cfg.switches.tropicalStorm ? -3.4 : -1.2;
        for (const r of st.raindrops) {
          r.x += windX * dtFactor;
          r.y += r.speed * (cfg.switches.tropicalStorm ? 1.3 : 1) * dtFactor;
          if (r.y > LOGICAL_HEIGHT) {
            r.y = -15;
            r.x = Math.random() * (LOGICAL_WIDTH + 120);
          }
          if (r.x < -40) r.x = LOGICAL_WIDTH + 20;
        }
        if (cfg.switches.tropicalStorm && Math.random() < 0.008) {
          st.lightningAlpha = 0.45;
        }
      }
      if (st.lightningAlpha > 0) {
        st.lightningAlpha = Math.max(0, st.lightningAlpha - 0.025 * dtFactor);
      }

      if (cfg.worldTheme === 'snow') {
        for (const sf of st.snowflakes) {
          sf.y += sf.speed * dtFactor;
          sf.x += Math.sin(st.time * 1.5 + sf.drift) * 0.6 * dtFactor;
          if (sf.y > LOGICAL_HEIGHT) {
            sf.y = -8;
            sf.x = Math.random() * LOGICAL_WIDTH;
          }
        }
      }

      // Update particles
      for (let i = st.particles.length - 1; i >= 0; i--) {
        const pt = st.particles[i];
        pt.x += pt.vx * dtFactor;
        pt.y += pt.vy * dtFactor;
        pt.vy += 0.08 * dtFactor;
        pt.life -= 1 * dtFactor;
        if (pt.life <= 0) {
          st.particles.splice(i, 1);
        }
      }

      // Smooth Camera Follow
      const targetCamX = Math.max(
        0,
        Math.min(level.worldWidth - LOGICAL_WIDTH, p.x - LOGICAL_WIDTH * 0.36)
      );
      st.cameraX += (targetCamX - st.cameraX) * 0.14;
    };

    const drawScene = () => {
      const canvas = canvasRef.current;
      const st = stateRef.current;
      if (!canvas || !st) return;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      if (canvas.width !== LOGICAL_WIDTH * dpr || canvas.height !== LOGICAL_HEIGHT * dpr) {
        canvas.width = LOGICAL_WIDTH * dpr;
        canvas.height = LOGICAL_HEIGHT * dpr;
      }

      ctx.save();
      ctx.scale(dpr, dpr);

      const cfg = configRef.current;
      const level = LEVELS[st.levelIdx] || LEVELS[0];
      const isNight = cfg.switches.dayNight;
      const isSnow = cfg.worldTheme === 'snow';
      const isSunset = cfg.worldTheme === 'sunset';
      const camX = st.cameraX;

      // 1. Sky Gradient
      const skyGrad = ctx.createLinearGradient(0, 0, 0, LOGICAL_HEIGHT);
      if (isNight) {
        skyGrad.addColorStop(0, '#0F1E3A');
        skyGrad.addColorStop(0.65, '#1D3557');
        skyGrad.addColorStop(1, '#2B5876');
      } else if (isSnow) {
        skyGrad.addColorStop(0, '#BCE3FA');
        skyGrad.addColorStop(0.65, '#E4F4FE');
        skyGrad.addColorStop(1, '#F8FCFF');
      } else if (isSunset) {
        skyGrad.addColorStop(0, '#FB7185');
        skyGrad.addColorStop(0.55, '#FDBA74');
        skyGrad.addColorStop(1, '#FEF08A');
      } else if (cfg.switches.tropicalStorm) {
        skyGrad.addColorStop(0, '#475569');
        skyGrad.addColorStop(0.6, '#64748B');
        skyGrad.addColorStop(1, '#94A3B8');
      } else {
        skyGrad.addColorStop(0, '#38BDF8');
        skyGrad.addColorStop(0.6, '#99F6E4');
        skyGrad.addColorStop(1, '#FEF9C3');
      }
      ctx.fillStyle = skyGrad;
      ctx.fillRect(0, 0, LOGICAL_WIDTH, LOGICAL_HEIGHT);

      // Stars at night or Sun during day
      if (isNight) {
        ctx.fillStyle = 'rgba(255, 253, 230, 0.85)';
        for (let i = 0; i < 36; i++) {
          const sx = ((i * 97) % LOGICAL_WIDTH);
          const sy = ((i * 53) % 210) + 18;
          ctx.beginPath();
          ctx.arc(sx, sy, (i % 3) + 0.8, 0, Math.PI * 2);
          ctx.fill();
        }
        // Moon
        ctx.fillStyle = '#FEF3C7';
        ctx.beginPath();
        ctx.arc(790, 80, 32, 0, Math.PI * 2);
        ctx.fill();
      } else if (!cfg.switches.tropicalStorm) {
        ctx.fillStyle = isSnow ? '#FFFBEB' : '#FDE047';
        ctx.beginPath();
        ctx.arc(780, 82, 36, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = 'rgba(253, 224, 71, 0.25)';
        ctx.beginPath();
        ctx.arc(780, 82, 52, 0, Math.PI * 2);
        ctx.fill();
      }

      // 2. Parallax Distant Islands & Volcano Hills
      const hillCount = Math.ceil((level.worldWidth * 0.25 + LOGICAL_WIDTH) / 340) + 2;
      for (let i = 0; i < hillCount; i++) {
        const mx = i * 360 - camX * 0.22;
        ctx.fillStyle = isSnow
          ? '#93C5FD'
          : isNight
          ? '#1E3A5F'
          : '#5EEAD4';
        ctx.beginPath();
        ctx.moveTo(mx - 60, level.waterY);
        ctx.quadraticCurveTo(mx + 120, 210 + (i % 2) * 30, mx + 310, level.waterY);
        ctx.closePath();
        ctx.fill();

        if (isSnow) {
          ctx.fillStyle = '#FFFFFF';
          ctx.beginPath();
          ctx.moveTo(mx + 62, 275 + (i % 2) * 14);
          ctx.quadraticCurveTo(mx + 120, 212 + (i % 2) * 30, mx + 178, 275 + (i % 2) * 14);
          ctx.closePath();
          ctx.fill();
        }
      }

      // 3. Drifting Fluffy Clouds
      for (const c of st.clouds) {
        const cx = c.x - camX * 0.45;
        if (cx < -160 || cx > LOGICAL_WIDTH + 160) continue;
        ctx.fillStyle = cfg.switches.tropicalStorm
          ? 'rgba(71, 85, 105, 0.8)'
          : isNight
          ? 'rgba(226, 232, 240, 0.22)'
          : 'rgba(255, 255, 255, 0.9)';
        ctx.beginPath();
        ctx.arc(cx, c.y, 22 * c.scale, 0, Math.PI * 2);
        ctx.arc(cx + 22 * c.scale, c.y - 8 * c.scale, 26 * c.scale, 0, Math.PI * 2);
        ctx.arc(cx + 46 * c.scale, c.y, 20 * c.scale, 0, Math.PI * 2);
        ctx.fill();
      }

      // 4. Flying Birds
      ctx.strokeStyle = isNight ? '#E2E8F0' : '#134E4A';
      ctx.lineWidth = 2;
      for (const b of st.birds) {
        const bx = b.x - camX * 0.6;
        if (bx < -40 || bx > LOGICAL_WIDTH + 40) continue;
        const wingY = Math.sin(b.flap) * 5;
        ctx.beginPath();
        ctx.moveTo(bx - 8, b.y + wingY);
        ctx.quadraticCurveTo(bx - 3, b.y - 4, bx, b.y);
        ctx.quadraticCurveTo(bx + 3, b.y - 4, bx + 8, b.y + wingY);
        ctx.stroke();
      }

      // 5. World-space Scenery & Ocean
      ctx.save();
      ctx.translate(-camX, 0);

      // Ocean Lagoon Backdrop
      const oceanGrad = ctx.createLinearGradient(0, level.waterY, 0, LOGICAL_HEIGHT);
      if (isSnow) {
        oceanGrad.addColorStop(0, '#38BDF8');
        oceanGrad.addColorStop(1, '#0369A1');
      } else {
        oceanGrad.addColorStop(0, '#2DD4BF');
        oceanGrad.addColorStop(1, '#0284C7');
      }
      ctx.fillStyle = oceanGrad;
      ctx.fillRect(camX, level.waterY, LOGICAL_WIDTH, LOGICAL_HEIGHT - level.waterY);

      // Animated Ocean Wave Foam
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.65)';
      ctx.lineWidth = 3;
      ctx.beginPath();
      for (let wx = Math.floor(camX / 24) * 24; wx < camX + LOGICAL_WIDTH + 24; wx += 24) {
        const waveOffset = cfg.switches.backgroundAnimation
          ? Math.sin(wx * 0.04 + st.time * 3.2) * 3.5
          : 0;
        if (wx === Math.floor(camX / 24) * 24) {
          ctx.moveTo(wx, level.waterY + waveOffset);
        } else {
          ctx.lineTo(wx, level.waterY + waveOffset);
        }
      }
      ctx.stroke();

      // Sharks in ocean if enabled
      if (cfg.sharksInOcean) {
        for (const shark of st.sharks) {
          const dir = shark.vx >= 0 ? 1 : -1;
          ctx.save();
          ctx.translate(shark.x, shark.y + Math.sin(st.time * 3 + shark.x * 0.02) * 3);
          ctx.scale(dir, 1);
          // Fin above water
          ctx.fillStyle = '#475569';
          ctx.beginPath();
          ctx.moveTo(-10, -2);
          ctx.lineTo(2, -22);
          ctx.lineTo(14, -2);
          ctx.closePath();
          ctx.fill();
          // Body in water
          ctx.fillStyle = '#334155';
          ctx.beginPath();
          ctx.ellipse(0, 6, 26, 10, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = '#FFFFFF';
          ctx.beginPath();
          ctx.arc(14, 3, 2.2, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        }
      }

      // Scenery Props (Palm Trees, Bushes, Waterfalls, Caves)
      for (const prop of level.scenery) {
        if (prop.x < camX - 180 || prop.x > camX + LOGICAL_WIDTH + 180) continue;

        if (prop.kind === 'waterfall' && cfg.switches.waterfall) {
          const w = prop.width ?? 90;
          const h = prop.height ?? 170;
          const wfX = prop.x;
          const wfY = prop.y - h + 20;
          // Cliff behind waterfall
          ctx.fillStyle = isSnow ? '#94A3B8' : '#78716C';
          ctx.fillRect(wfX - 16, wfY - 12, w + 32, h);
          // Cascading water
          const wfGrad = ctx.createLinearGradient(wfX, wfY, wfX, wfY + h);
          wfGrad.addColorStop(0, '#67E8F9');
          wfGrad.addColorStop(1, '#0EA5E9');
          ctx.fillStyle = wfGrad;
          ctx.fillRect(wfX, wfY, w, h);
          // Moving foam streaks
          ctx.fillStyle = 'rgba(255,255,255,0.55)';
          for (let s = 0; s < 5; s++) {
            const sy = wfY + (((st.time * 130 + s * 38) % (h - 16)));
            ctx.fillRect(wfX + 10 + s * 16, sy, 6, 16);
          }
          // Splash foam at base
          ctx.fillStyle = 'rgba(255,255,255,0.85)';
          ctx.beginPath();
          ctx.ellipse(wfX + w / 2, wfY + h, w * 0.6, 10, 0, 0, Math.PI * 2);
          ctx.fill();
        } else if (prop.kind === 'cave') {
          const cw = prop.width ?? 110;
          const ch = prop.height ?? 100;
          ctx.fillStyle = '#57534E';
          ctx.beginPath();
          ctx.arc(prop.x + cw / 2, prop.y, cw / 2, Math.PI, 0);
          ctx.fill();
          ctx.fillStyle = '#1C1917';
          ctx.beginPath();
          ctx.arc(prop.x + cw / 2, prop.y, cw * 0.34, Math.PI, 0);
          ctx.fill();
        } else if (prop.kind === 'palm') {
          const sway = cfg.switches.backgroundAnimation
            ? Math.sin(st.time * (cfg.switches.tropicalStorm ? 5 : 2) + prop.x * 0.02) *
              (cfg.switches.tropicalStorm ? 10 : 4)
            : 0;
          // Trunk
          ctx.strokeStyle = '#92400E';
          ctx.lineWidth = 12;
          ctx.lineCap = 'round';
          ctx.beginPath();
          ctx.moveTo(prop.x, prop.y);
          ctx.quadraticCurveTo(prop.x + 10 + sway * 0.5, prop.y - 60, prop.x + 14 + sway, prop.y - 115);
          ctx.stroke();

          // Fronds
          const topX = prop.x + 14 + sway;
          const topY = prop.y - 115;
          const leafColor = isSnow ? '#A5F3FC' : '#16A34A';
          const angles = [-2.5, -1.9, -0.9, -0.3, 0.35];
          for (const a of angles) {
            ctx.fillStyle = leafColor;
            ctx.beginPath();
            ctx.ellipse(
              topX + Math.cos(a) * 28,
              topY + Math.sin(a) * 16 + 6,
              30,
              9,
              a,
              0,
              Math.PI * 2
            );
            ctx.fill();
          }
          // Coconuts
          ctx.fillStyle = '#78350F';
          ctx.beginPath();
          ctx.arc(topX - 5, topY + 7, 5, 0, Math.PI * 2);
          ctx.arc(topX + 6, topY + 8, 5, 0, Math.PI * 2);
          ctx.fill();
        } else if (prop.kind === 'bush') {
          ctx.fillStyle = isSnow ? '#E0F2FE' : '#15803D';
          ctx.beginPath();
          ctx.arc(prop.x, prop.y - 10, 18, 0, Math.PI * 2);
          ctx.arc(prop.x + 18, prop.y - 14, 22, 0, Math.PI * 2);
          ctx.arc(prop.x + 36, prop.y - 10, 17, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      // Platforms
      for (const plat of st.platforms) {
        if (plat.x + plat.width < camX - 40 || plat.x > camX + LOGICAL_WIDTH + 40) continue;

        if (plat.kind === 'bridge') {
          ctx.fillStyle = '#92400E';
          ctx.fillRect(plat.x, plat.y, plat.width, 16);
          ctx.fillStyle = '#B45309';
          for (let px = plat.x + 4; px < plat.x + plat.width - 8; px += 20) {
            ctx.fillRect(px, plat.y + 2, 16, 12);
          }
          // Bridge rope posts
          ctx.fillStyle = '#78350F';
          ctx.fillRect(plat.x + 4, plat.y - 18, 6, 20);
          ctx.fillRect(plat.x + plat.width - 10, plat.y - 18, 6, 20);
          ctx.strokeStyle = '#D97706';
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.moveTo(plat.x + 7, plat.y - 14);
          ctx.quadraticCurveTo(plat.x + plat.width / 2, plat.y - 6, plat.x + plat.width - 7, plat.y - 14);
          ctx.stroke();
        } else if (plat.kind === 'stone') {
          ctx.fillStyle = isSnow ? '#CBD5E1' : '#64748B';
          ctx.beginPath();
          ctx.roundRect(plat.x, plat.y, plat.width, plat.height, 8);
          ctx.fill();
          ctx.fillStyle = isSnow ? '#FFFFFF' : '#94A3B8';
          ctx.fillRect(plat.x + 4, plat.y, plat.width - 8, 6);
        } else if (plat.kind === 'island') {
          ctx.fillStyle = '#A16207';
          ctx.beginPath();
          ctx.roundRect(plat.x, plat.y + 6, plat.width, plat.height - 4, 8);
          ctx.fill();
          ctx.fillStyle = isSnow ? '#F8FAFC' : '#22C55E';
          ctx.beginPath();
          ctx.roundRect(plat.x - 2, plat.y, plat.width + 4, 11, 6);
          ctx.fill();
        } else {
          // Sand or Grass big terrain block
          ctx.fillStyle = plat.kind === 'sand' ? '#FDE68A' : '#A16207';
          ctx.beginPath();
          ctx.roundRect(plat.x, plat.y, plat.width, plat.height, 10);
          ctx.fill();

          ctx.fillStyle = isSnow
            ? '#FFFFFF'
            : plat.kind === 'sand'
            ? '#FEF08A'
            : '#22C55E';
          ctx.beginPath();
          ctx.roundRect(plat.x, plat.y, plat.width, 16, [10, 10, 4, 4]);
          ctx.fill();
        }
      }

      // Checkpoint Flags
      level.checkpoints.forEach((cp, cpIdx) => {
        if (cp.x < camX - 60 || cp.x > camX + LOGICAL_WIDTH + 60) return;
        const reached = cpIdx <= st.activeCheckpointIdx;
        ctx.fillStyle = '#78350F';
        ctx.fillRect(cp.x - 3, cp.y - 56, 6, 56);
        ctx.fillStyle = reached ? '#10B981' : '#F97316';
        ctx.beginPath();
        ctx.moveTo(cp.x + 3, cp.y - 54);
        ctx.lineTo(cp.x + 36, cp.y - 42);
        ctx.lineTo(cp.x + 3, cp.y - 30);
        ctx.closePath();
        ctx.fill();
      });

      // Goal Lighthouse / iSTTS Treasure Gate
      ctx.fillStyle = '#FFFDF7';
      ctx.fillRect(level.goalX - 18, level.goalY - 84, 36, 84);
      ctx.fillStyle = '#F97316';
      ctx.fillRect(level.goalX - 18, level.goalY - 62, 36, 16);
      ctx.fillRect(level.goalX - 18, level.goalY - 28, 36, 16);
      ctx.fillStyle = '#0D9488';
      ctx.beginPath();
      ctx.moveTo(level.goalX - 24, level.goalY - 84);
      ctx.lineTo(level.goalX, level.goalY - 112);
      ctx.lineTo(level.goalX + 24, level.goalY - 84);
      ctx.closePath();
      ctx.fill();
      // Glowing beacon
      ctx.fillStyle = '#FDE047';
      ctx.beginPath();
      ctx.arc(level.goalX, level.goalY - 76, 8 + Math.sin(st.time * 5) * 2, 0, Math.PI * 2);
      ctx.fill();

      // Collectibles (Coins, Mangoes, Pineapples, Coconuts)
      if (cfg.switches.collectibles) {
        for (const col of st.collectibles) {
          if (col.collected) continue;
          if (col.x < camX - 40 || col.x > camX + LOGICAL_WIDTH + 40) continue;
          const cy = col.y + Math.sin(st.time * 3.5 + col.bobOffset) * 5;

          if (col.kind === 'coin') {
            ctx.fillStyle = '#F59E0B';
            ctx.beginPath();
            ctx.arc(col.x, cy, 12, 0, Math.PI * 2);
            ctx.fill();
            ctx.fillStyle = '#FEF08A';
            ctx.beginPath();
            ctx.arc(col.x - 2, cy - 2, 7, 0, Math.PI * 2);
            ctx.fill();
          } else if (col.kind === 'mango') {
            ctx.fillStyle = '#FB923C';
            ctx.beginPath();
            ctx.ellipse(col.x, cy, 10, 13, 0.3, 0, Math.PI * 2);
            ctx.fill();
            ctx.fillStyle = '#16A34A';
            ctx.fillRect(col.x - 1, cy - 15, 4, 6);
          } else if (col.kind === 'pineapple') {
            ctx.fillStyle = '#EAB308';
            ctx.beginPath();
            ctx.ellipse(col.x, cy + 2, 10, 13, 0, 0, Math.PI * 2);
            ctx.fill();
            ctx.fillStyle = '#15803D';
            ctx.beginPath();
            ctx.moveTo(col.x - 6, cy - 10);
            ctx.lineTo(col.x, cy - 20);
            ctx.lineTo(col.x + 6, cy - 10);
            ctx.fill();
          } else {
            // Coconut
            ctx.fillStyle = '#78350F';
            ctx.beginPath();
            ctx.arc(col.x, cy, 11, 0, Math.PI * 2);
            ctx.fill();
            ctx.fillStyle = '#10B981';
            ctx.fillRect(col.x + 2, cy - 15, 3, 10);
          }
        }
      }

      // Enemies (Crabs, Bees, Forest Monsters)
      if (cfg.switches.enemySpawn) {
        for (const en of st.enemies) {
          if (!en.alive) continue;
          if (en.x < camX - 50 || en.x > camX + LOGICAL_WIDTH + 50) continue;

          if (en.kind === 'crab') {
            ctx.fillStyle = '#EF4444';
            ctx.beginPath();
            ctx.ellipse(en.x, en.y + 4, 15, 10, 0, 0, Math.PI * 2);
            ctx.fill();
            // Claws
            const snap = Math.sin(st.time * 8 + en.phase) * 3;
            ctx.beginPath();
            ctx.arc(en.x - 14, en.y - 5 + snap, 5, 0, Math.PI * 2);
            ctx.arc(en.x + 14, en.y - 5 - snap, 5, 0, Math.PI * 2);
            ctx.fill();
            // Eyes
            ctx.fillStyle = '#FFFFFF';
            ctx.beginPath();
            ctx.arc(en.x - 5, en.y - 4, 3, 0, Math.PI * 2);
            ctx.arc(en.x + 5, en.y - 4, 3, 0, Math.PI * 2);
            ctx.fill();
            ctx.fillStyle = '#0F172A';
            ctx.beginPath();
            ctx.arc(en.x - 5, en.y - 4, 1.4, 0, Math.PI * 2);
            ctx.arc(en.x + 5, en.y - 4, 1.4, 0, Math.PI * 2);
            ctx.fill();
          } else if (en.kind === 'bee') {
            // Wings
            ctx.fillStyle = 'rgba(255,255,255,0.85)';
            const flap = Math.sin(st.time * 24 + en.phase) * 4;
            ctx.beginPath();
            ctx.ellipse(en.x - 4, en.y - 10 + flap, 7, 4, -0.4, 0, Math.PI * 2);
            ctx.ellipse(en.x + 4, en.y - 10 - flap, 7, 4, 0.4, 0, Math.PI * 2);
            ctx.fill();
            // Striped body
            ctx.fillStyle = '#FACC15';
            ctx.beginPath();
            ctx.ellipse(en.x, en.y, 13, 9, 0, 0, Math.PI * 2);
            ctx.fill();
            ctx.fillStyle = '#1E293B';
            ctx.fillRect(en.x - 4, en.y - 8, 4, 16);
            ctx.fillRect(en.x + 3, en.y - 7, 3, 14);
          } else {
            // Forest monster
            ctx.fillStyle = '#7C3AED';
            ctx.beginPath();
            ctx.roundRect(en.x - 14, en.y - 14, 28, 28, 10);
            ctx.fill();
            // Leaf horn
            ctx.fillStyle = '#22C55E';
            ctx.beginPath();
            ctx.arc(en.x, en.y - 17, 6, 0, Math.PI * 2);
            ctx.fill();
            // Eyes
            ctx.fillStyle = '#FFFFFF';
            ctx.beginPath();
            ctx.arc(en.x - 5, en.y - 2, 4, 0, Math.PI * 2);
            ctx.arc(en.x + 5, en.y - 2, 4, 0, Math.PI * 2);
            ctx.fill();
            ctx.fillStyle = '#0F172A';
            ctx.beginPath();
            ctx.arc(en.x - 5, en.y - 2, 2, 0, Math.PI * 2);
            ctx.arc(en.x + 5, en.y - 2, 2, 0, Math.PI * 2);
            ctx.fill();
          }
        }
      }

      // Particles
      for (const pt of st.particles) {
        ctx.globalAlpha = Math.max(0, pt.life / pt.maxLife);
        ctx.fillStyle = pt.color;
        ctx.beginPath();
        ctx.arc(pt.x, pt.y, pt.size, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;

      // Playable Hero Mascot (Cute Island Explorer)
      const p = st.player;
      if (p.invulnTimer <= 0 || Math.floor(p.invulnTimer / 5) % 2 === 0) {
        ctx.save();
        ctx.translate(p.x + PLAYER_W / 2, p.y + PLAYER_H);
        ctx.scale(p.facing * (2 - p.squash), p.squash);

        // Optional Character Glow / Infinite Health Shield Aura
        if (cfg.switches.characterGlow || cfg.switches.infiniteHealth) {
          const glowGrad = ctx.createRadialGradient(0, -22, 6, 0, -22, 34);
          glowGrad.addColorStop(0, cfg.switches.infiniteHealth ? 'rgba(16, 185, 129, 0.45)' : 'rgba(250, 204, 21, 0.48)');
          glowGrad.addColorStop(1, 'rgba(250, 204, 21, 0)');
          ctx.fillStyle = glowGrad;
          ctx.beginPath();
          ctx.arc(0, -22, 34, 0, Math.PI * 2);
          ctx.fill();
        }

        // Explorer Wings when canFly is enabled
        if (cfg.canFly) {
          const wingAngle = Math.sin(st.time * 14) * 0.35;
          ctx.save();
          ctx.translate(-6, -24);
          ctx.rotate(wingAngle);
          ctx.fillStyle = '#38BDF8';
          ctx.beginPath();
          ctx.ellipse(-10, 0, 12, 6, -0.3, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        }

        // Legs animated
        const legSwing = Math.abs(p.vx) > 0.4 && p.onGround ? Math.sin(p.runAnim) * 5 : 0;
        ctx.fillStyle = '#78350F';
        ctx.beginPath();
        ctx.roundRect(-9 + legSwing, -10, 7, 10, 3);
        ctx.roundRect(2 - legSwing, -10, 7, 10, 3);
        ctx.fill();

        // Vest / Torso (customizable characterColor)
        ctx.fillStyle = cfg.characterColor || '#F97316';
        ctx.beginPath();
        ctx.roundRect(-12, -28, 24, 20, 7);
        ctx.fill();

        // Scarf
        ctx.fillStyle = '#0D9488';
        ctx.fillRect(-10, -28, 20, 5);

        // Head
        ctx.fillStyle = '#FDBA74';
        ctx.beginPath();
        ctx.arc(0, -35, 11, 0, Math.PI * 2);
        ctx.fill();

        // Cute Eyes
        ctx.fillStyle = '#1E293B';
        ctx.beginPath();
        ctx.arc(4, -36, 2.2, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#FFFFFF';
        ctx.beginPath();
        ctx.arc(4.8, -36.8, 0.8, 0, Math.PI * 2);
        ctx.fill();

        // Straw Explorer Hat
        ctx.fillStyle = '#FDE047';
        ctx.beginPath();
        ctx.ellipse(0, -43, 16, 4.5, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#FACC15';
        ctx.beginPath();
        ctx.roundRect(-10, -51, 20, 9, [6, 6, 0, 0]);
        ctx.fill();
        ctx.fillStyle = '#F97316';
        ctx.fillRect(-10, -45, 20, 2.5);

        ctx.restore();
      }

      ctx.restore(); // End world-space transform

      // 6. Screen-space Weather & Atmosphere Overlays
      if (cfg.switches.underwaterMode) {
        ctx.fillStyle = 'rgba(14, 165, 233, 0.25)';
        ctx.fillRect(0, 0, LOGICAL_WIDTH, LOGICAL_HEIGHT);
        ctx.fillStyle = 'rgba(255, 255, 255, 0.4)';
        for (let b = 0; b < 12; b++) {
          const bx = (b * 83 + Math.sin(st.time + b) * 14) % LOGICAL_WIDTH;
          const by = LOGICAL_HEIGHT - (((st.time * 45 + b * 45) % LOGICAL_HEIGHT));
          ctx.beginPath();
          ctx.arc(bx, by, 3 + (b % 3), 0, Math.PI * 2);
          ctx.fill();
        }
      }

      if (cfg.switches.rain || cfg.switches.tropicalStorm) {
        ctx.strokeStyle = cfg.switches.tropicalStorm
          ? 'rgba(226, 232, 240, 0.65)'
          : 'rgba(186, 230, 253, 0.65)';
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        for (const r of st.raindrops) {
          ctx.moveTo(r.x, r.y);
          ctx.lineTo(r.x - (cfg.switches.tropicalStorm ? 5 : 2), r.y + r.len);
        }
        ctx.stroke();
      }

      if (cfg.worldTheme === 'snow') {
        ctx.fillStyle = 'rgba(255, 255, 255, 0.9)';
        for (const sf of st.snowflakes) {
          ctx.beginPath();
          ctx.arc(sf.x, sf.y, sf.r, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      if (cfg.switches.fog) {
        const fogGrad = ctx.createLinearGradient(0, 120, 0, LOGICAL_HEIGHT);
        fogGrad.addColorStop(0, 'rgba(241, 245, 249, 0.05)');
        fogGrad.addColorStop(0.5, 'rgba(241, 245, 249, 0.34)');
        fogGrad.addColorStop(1, 'rgba(241, 245, 249, 0.52)');
        ctx.fillStyle = fogGrad;
        ctx.fillRect(0, 0, LOGICAL_WIDTH, LOGICAL_HEIGHT);
      }

      if (st.lightningAlpha > 0) {
        ctx.fillStyle = `rgba(255, 255, 255, ${st.lightningAlpha})`;
        ctx.fillRect(0, 0, LOGICAL_WIDTH, LOGICAL_HEIGHT);
      }

      ctx.restore();
    };

    let lastTime = performance.now();
    const loop = (now: number) => {
      const elapsed = Math.min(34, now - lastTime);
      lastTime = now;
      const dtFactor = elapsed / 16.666;

      stepPhysics(dtFactor);
      drawScene();

      if (now - lastStatsSync > 120 && stateRef.current) {
        lastStatsSync = now;
        const st = stateRef.current;
        const level = LEVELS[st.levelIdx] || LEVELS[0];
        const progress = Math.min(
          100,
          Math.max(0, Math.round((st.player.x / level.goalX) * 100))
        );
        const snapshot: GameRuntimeStats = {
          score: st.score,
          coins: st.coins,
          fruits: st.fruits,
          health: st.health,
          maxHealth: st.maxHealth,
          level: st.levelIdx + 1,
          totalLevels: LEVELS.length,
          gameState: st.gameState,
          checkpointReached: st.checkpointReached,
          progressPercent: progress,
        };
        setUiStats(snapshot);
        onStatsChange(snapshot);
      }

      rafId = requestAnimationFrame(loop);
    };

    rafId = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(rafId);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const togglePause = () => {
    if (!stateRef.current) return;
    if (stateRef.current.gameState === 'PLAYING') {
      stateRef.current.gameState = 'PAUSED';
    } else if (stateRef.current.gameState === 'PAUSED') {
      stateRef.current.gameState = 'PLAYING';
    }
  };

  const handleRestartLevel = () => {
    const idx = stateRef.current ? stateRef.current.levelIdx : 0;
    initGameLevel(idx, false);
  };

  const handleNextLevel = () => {
    const nextIdx = stateRef.current ? Math.min(LEVELS.length - 1, stateRef.current.levelIdx + 1) : 0;
    initGameLevel(nextIdx, true);
  };

  const currentLevel = LEVELS[uiStats.level - 1] || LEVELS[0];

  const triggerTouchJump = (pressed: boolean) => {
    if (pressed && !keysRef.current.jump) {
      keysRef.current.jumpJustPressed = true;
    }
    keysRef.current.jump = pressed;
  };

  return (
    <div className="relative flex flex-col bg-white border border-[#132A2E]/12 rounded-2xl overflow-hidden shadow-sm">
      {/* Unobtrusive Top Game HUD */}
      <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-2.5 bg-[#F4FAF8] border-b border-[#132A2E]/10">
        <div className="flex items-center gap-4 text-sm font-semibold">
          <div className="flex items-center gap-1.5 text-[#132A2E]" title={copy.hpLabel}>
            <Heart
              className={`w-4 h-4 ${
                config.switches.infiniteHealth ? 'text-emerald-600 fill-emerald-500' : 'text-rose-500 fill-rose-500'
              }`}
            />
            <span className="font-mono tabular-nums">
              {config.switches.infiniteHealth ? 'HP ∞' : `HP ${uiStats.health}/${uiStats.maxHealth}`}
            </span>
          </div>

          <span className="text-[#132A2E]/25" aria-hidden="true">·</span>

          <div className="flex items-center gap-1.5 text-[#0F766E]">
            <Trophy className="w-4 h-4 text-amber-500" />
            <span className="font-mono tabular-nums">
              {copy.scoreLabel}: {uiStats.score}
            </span>
          </div>

          <span className="text-[#132A2E]/25 hidden sm:inline" aria-hidden="true">·</span>

          <span className="hidden sm:inline text-xs font-medium text-[#132A2E]/75">
            {language === 'id' ? currentLevel.nameId : currentLevel.nameEn}
          </span>
        </div>

        <div className="flex items-center gap-2">
          {uiStats.checkpointReached && (
            <span className="inline-flex items-center gap-1 text-xs font-medium text-emerald-700 mr-2">
              <Flag className="w-3.5 h-3.5" />
              {copy.checkpointLabel}
            </span>
          )}
          {config.canFly && (
            <span className="inline-flex items-center gap-1 text-xs font-medium text-sky-700 mr-2">
              <Wind className="w-3.5 h-3.5" />
              Fly ON
            </span>
          )}
          <button
            type="button"
            onClick={togglePause}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-white border border-[#132A2E]/15 text-[#132A2E] hover:bg-[#E6F4F1] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            {uiStats.gameState === 'PAUSED' ? (
              <>
                <Play className="w-3.5 h-3.5" />
                {copy.resumeGame}
              </>
            ) : (
              <>
                <Pause className="w-3.5 h-3.5" />
                {copy.pauseGame}
              </>
            )}
          </button>
          <button
            type="button"
            onClick={handleRestartLevel}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-white border border-[#132A2E]/15 text-[#132A2E] hover:bg-[#E6F4F1] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            {copy.restartLevel}
          </button>
        </div>
      </div>

      {/* Progress Hairline Bar */}
      <div className="w-full h-1.5 bg-[#E6F4F1]">
        <div
          className="h-full bg-gradient-to-r from-[#0D9488] to-[#F59E0B] transition-all duration-150"
          style={{ width: `${uiStats.progressPercent}%` }}
        />
      </div>

      {/* Main Canvas Stage */}
      <div className="relative w-full aspect-[920/490] bg-[#38BDF8] select-none">
        <canvas
          ref={canvasRef}
          className="w-full h-full block touch-none"
        />

        {/* On-Screen Touch / Mouse Controls for Booth Screens & Tablets */}
        <div className="absolute inset-x-3 bottom-3 flex items-center justify-between pointer-events-none">
          <div className="flex items-center gap-2 pointer-events-auto">
            <button
              type="button"
              aria-label="Move Left"
              onPointerDown={() => (keysRef.current.left = true)}
              onPointerUp={() => (keysRef.current.left = false)}
              onPointerLeave={() => (keysRef.current.left = false)}
              className="w-12 h-12 rounded-xl bg-white/85 backdrop-blur-sm border border-[#132A2E]/15 text-[#132A2E] shadow-sm flex items-center justify-center active:scale-95 transition-transform cursor-pointer"
            >
              <ArrowLeft className="w-5 h-5" />
            </button>
            <button
              type="button"
              aria-label="Move Right"
              onPointerDown={() => (keysRef.current.right = true)}
              onPointerUp={() => (keysRef.current.right = false)}
              onPointerLeave={() => (keysRef.current.right = false)}
              className="w-12 h-12 rounded-xl bg-white/85 backdrop-blur-sm border border-[#132A2E]/15 text-[#132A2E] shadow-sm flex items-center justify-center active:scale-95 transition-transform cursor-pointer"
            >
              <ArrowRight className="w-5 h-5" />
            </button>
          </div>

          <button
            type="button"
            aria-label="Jump or Fly"
            onPointerDown={() => triggerTouchJump(true)}
            onPointerUp={() => triggerTouchJump(false)}
            onPointerLeave={() => triggerTouchJump(false)}
            className="pointer-events-auto px-5 h-12 rounded-xl bg-[#F97316]/95 text-white font-semibold text-sm shadow-sm flex items-center gap-1.5 active:scale-95 transition-transform cursor-pointer"
          >
            <ArrowUp className="w-5 h-5" />
            <span>{config.canFly ? 'Fly / Jump' : 'Jump'}</span>
          </button>
        </div>

        {/* Game Over / Level Complete / Victory / Pause Overlays */}
        {uiStats.gameState !== 'PLAYING' && (
          <div className="absolute inset-0 bg-[#132A2E]/55 backdrop-blur-[2px] flex items-center justify-center p-4">
            <div className="bg-[#FFFDF7] border border-[#132A2E]/15 rounded-2xl p-6 max-w-md w-full text-center shadow-lg">
              {uiStats.gameState === 'PAUSED' && (
                <>
                  <h3 className="text-xl font-bold text-[#132A2E] mb-2">{copy.pauseGame}</h3>
                  <p className="text-sm text-[#132A2E]/70 mb-5">
                    {language === 'id'
                      ? 'Ubah kustomisasi atau kode JavaScript kapan saja, lalu lanjutkan petualangan!'
                      : 'Adjust customization switches or JavaScript anytime, then resume your adventure!'}
                  </p>
                  <button
                    type="button"
                    onClick={togglePause}
                    className="px-6 py-2.5 rounded-xl bg-[#0D9488] text-white font-semibold text-sm hover:bg-[#0F766E] transition-colors cursor-pointer"
                  >
                    {copy.resumeGame}
                  </button>
                </>
              )}

              {uiStats.gameState === 'GAME_OVER' && (
                <>
                  <h3 className="text-2xl font-bold text-[#132A2E] mb-2">{copy.gameOverTitle}</h3>
                  <p className="text-sm text-[#132A2E]/75 mb-4 font-mono tabular-nums">
                    {copy.scoreLabel}: {uiStats.score} · {copy.levelLabel} {uiStats.level}/{uiStats.totalLevels}
                  </p>
                  <button
                    type="button"
                    onClick={handleRestartLevel}
                    className="px-6 py-2.5 rounded-xl bg-[#F97316] text-white font-semibold text-sm hover:bg-[#EA580C] transition-colors cursor-pointer"
                  >
                    {copy.playAgain}
                  </button>
                </>
              )}

              {uiStats.gameState === 'LEVEL_COMPLETE' && (
                <>
                  <div className="inline-flex items-center justify-center w-12 h-12 rounded-full bg-emerald-100 text-emerald-700 mb-3">
                    <Sparkles className="w-6 h-6" />
                  </div>
                  <h3 className="text-2xl font-bold text-[#132A2E] mb-2">{copy.levelCompleteTitle}</h3>
                  <p className="text-sm text-[#132A2E]/75 mb-5 font-mono tabular-nums">
                    {copy.scoreLabel}: {uiStats.score}
                  </p>
                  <div className="flex items-center justify-center gap-3">
                    <button
                      type="button"
                      onClick={handleNextLevel}
                      className="px-5 py-2.5 rounded-xl bg-[#059669] text-white font-semibold text-sm hover:bg-[#047857] transition-colors cursor-pointer"
                    >
                      {copy.nextLevel}
                    </button>
                    <button
                      type="button"
                      onClick={handleRestartLevel}
                      className="px-4 py-2.5 rounded-xl bg-[#E6F4F1] text-[#132A2E] font-semibold text-sm hover:bg-[#D1EBE5] transition-colors cursor-pointer"
                    >
                      {copy.playAgain}
                    </button>
                  </div>
                </>
              )}

              {uiStats.gameState === 'VICTORY' && (
                <>
                  <div className="inline-flex items-center justify-center w-12 h-12 rounded-full bg-amber-100 text-amber-600 mb-3">
                    <Trophy className="w-6 h-6" />
                  </div>
                  <h3 className="text-2xl font-bold text-[#132A2E] mb-2">{copy.victoryTitle}</h3>
                  <p className="text-sm text-[#132A2E]/80 mb-3 leading-relaxed">
                    {copy.closingMessage}
                  </p>
                  <p className="text-sm font-mono tabular-nums text-[#0F766E] font-semibold mb-5">
                    Final {copy.scoreLabel}: {uiStats.score}
                  </p>
                  <div className="flex flex-wrap items-center justify-center gap-3">
                    <button
                      type="button"
                      onClick={() => initGameLevel(0, false)}
                      className="px-5 py-2.5 rounded-xl bg-[#0D9488] text-white font-semibold text-sm hover:bg-[#0F766E] transition-colors cursor-pointer"
                    >
                      {copy.playAgain}
                    </button>
                    {onOpenFeedback && (
                      <button
                        type="button"
                        onClick={onOpenFeedback}
                        className="px-5 py-2.5 rounded-xl bg-[#F97316] text-white font-semibold text-sm hover:bg-[#EA580C] transition-colors cursor-pointer"
                      >
                        {copy.submitFeedback}
                      </button>
                    )}
                  </div>
                </>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
