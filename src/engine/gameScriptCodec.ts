import type {
  GameConfig,
  GameDifficulty,
  Language,
  PlayerHookContext,
  WorldHookContext,
  WorldTheme,
} from '../types/game';

export const DEFAULT_GAME_CONFIG: GameConfig = {
  playerSpeed: 5.2,
  jumpForce: 12.5,
  gravity: 0.55,
  enemyCount: 5,
  worldTheme: 'tropical',
  characterColor: '#F97316',
  collectibleSpawnRate: 1.0,
  gameDifficulty: 2,
  canFly: false,
  sharksInOcean: false,
  allPlatformsMoving: false,
  switches: {
    dayNight: false,
    rain: false,
    tropicalStorm: false,
    fog: false,
    waterfall: true,
    movingPlatforms: true,
    doubleJump: true,
    infiniteHealth: false,
    enemySpawn: true,
    collectibles: true,
    speedBoost: false,
    underwaterMode: false,
    characterGlow: false,
    particles: true,
    backgroundAnimation: true,
    music: false,
    sfx: true,
  },
};

export function generateCodeFromConfig(config: GameConfig, lang: Language = 'id'): string {
  const commentIntro =
    lang === 'id'
      ? '// Kode JavaScript Asli — Pengendali Game Tropical CodeQuest iSTTS\n// Ubah nilai variabel di bawah lalu tekan "Apply & Jalankan Kode"!'
      : '// Live JavaScript Source — iSTTS Tropical CodeQuest Engine\n// Edit any variable or function below and click "Apply & Run Code"!';

  return `${commentIntro}
const gameConfig = {
  // Gerakan & Fisika Karakter
  playerSpeed: ${Number(config.playerSpeed.toFixed(2))},       // Kecepatan lari (2.0 - 12.0)
  jumpForce: ${Number(config.jumpForce.toFixed(2))},        // Tinggi lompatan (6.0 - 22.0)
  gravity: ${Number(config.gravity.toFixed(2))},          // Gravitasi dunia (0.20 - 1.20)
  canFly: ${config.canFly},           // Aktifkan mode terbang bebas (true / false)

  // Dunia, Tema & Karakter
  worldTheme: "${config.worldTheme}", // Pilihan: "tropical" | "snow" | "sunset"
  characterColor: "${config.characterColor}", // Warna rompi/syal petualang (Hex)
  sharksInOcean: ${config.sharksInOcean},    // Tambahkan hiu di laut tropis (true / false)
  allPlatformsMoving: ${config.allPlatformsMoving}, // Buat semua platform melayang bergerak

  // Musuh, Item & Tantangan
  enemyCount: ${Math.round(config.enemyCount)},            // Jumlah musuh kepiting/lebah/monster (0 - 12)
  collectibleSpawnRate: ${Number(config.collectibleSpawnRate.toFixed(2))}, // Kepadatan buah & koin (0.2 - 2.0)
  gameDifficulty: ${config.gameDifficulty},        // Level kesulitan: 1 (Mudah), 2 (Normal), 3 (Sulit)

  // Sakelar Fitur Permainan (true = ON, false = OFF)
  switches: {
    dayNight: ${config.switches.dayNight},
    rain: ${config.switches.rain},
    tropicalStorm: ${config.switches.tropicalStorm},
    fog: ${config.switches.fog},
    waterfall: ${config.switches.waterfall},
    movingPlatforms: ${config.switches.movingPlatforms},
    doubleJump: ${config.switches.doubleJump},
    infiniteHealth: ${config.switches.infiniteHealth},
    enemySpawn: ${config.switches.enemySpawn},
    collectibles: ${config.switches.collectibles},
    speedBoost: ${config.switches.speedBoost},
    underwaterMode: ${config.switches.underwaterMode},
    characterGlow: ${config.switches.characterGlow},
    particles: ${config.switches.particles},
    backgroundAnimation: ${config.switches.backgroundAnimation},
    music: ${config.switches.music},
    sfx: ${config.switches.sfx}
  }
};

// Fungsi Hook yang dipanggil setiap frame (60x per detik)
function onUpdate(player, world) {
  // Contoh: jika canFly aktif atau ingin efek khusus, modifikasi di sini!
}

// Fungsi Hook yang dipanggil setiap kali karakter melompat
function onJump(player) {
  // Contoh: player.vy -= 1; // Tambah dorongan ekstra saat melompat
}
`;
}

export interface CodeValidationResult {
  valid: boolean;
  config?: GameConfig;
  error?: string;
  errorLine?: number;
}

function clamp(val: number, min: number, max: number, fallback: number): number {
  if (typeof val !== 'number' || Number.isNaN(val) || !Number.isFinite(val)) {
    return fallback;
  }
  return Math.min(max, Math.max(min, val));
}

function validateTheme(theme: unknown): WorldTheme {
  if (theme === 'tropical' || theme === 'snow' || theme === 'sunset') {
    return theme;
  }
  return 'tropical';
}

function validateDifficulty(diff: unknown): GameDifficulty {
  if (diff === 1 || diff === 2 || diff === 3) {
    return diff;
  }
  if (typeof diff === 'number') {
    const rounded = Math.round(diff);
    if (rounded <= 1) return 1;
    if (rounded >= 3) return 3;
    return 2;
  }
  return 2;
}

function validateHexColor(color: unknown, fallback: string): string {
  if (typeof color === 'string' && /^#[0-9a-fA-F]{3,8}$/.test(color.trim())) {
    return color.trim();
  }
  return fallback;
}

export function parseAndValidateGameCode(
  code: string,
  fallbackConfig: GameConfig = DEFAULT_GAME_CONFIG
): CodeValidationResult {
  try {
    // Reject obvious unsafe global escapes before compiling
    const forbiddenPattern = /\b(window|document|globalThis|fetch|XMLHttpRequest|localStorage|sessionStorage|eval|Function|import|require|process)\b/;
    if (forbiddenPattern.test(code)) {
      const lines = code.split('\n');
      const lineIdx = lines.findIndex((l) => forbiddenPattern.test(l));
      return {
        valid: false,
        error: 'Sandbox security: Browser/system globals are restricted inside the game script.',
        errorLine: lineIdx >= 0 ? lineIdx + 1 : 1,
      };
    }

    const wrappedSource = `
      "use strict";
      const window = undefined;
      const document = undefined;
      const globalThis = undefined;
      const fetch = undefined;
      const localStorage = undefined;
      const sessionStorage = undefined;
      ${code}
      return {
        gameConfig: typeof gameConfig !== 'undefined' ? gameConfig : null,
        onUpdate: typeof onUpdate === 'function' ? onUpdate : undefined,
        onJump: typeof onJump === 'function' ? onJump : undefined,
      };
    `;

    const factory = new Function(wrappedSource);
    const result = factory() as {
      gameConfig: Record<string, unknown> | null;
      onUpdate?: (player: PlayerHookContext, world: WorldHookContext) => void;
      onJump?: (player: PlayerHookContext) => void;
    };

    if (!result || !result.gameConfig || typeof result.gameConfig !== 'object') {
      return {
        valid: false,
        error: 'Object "gameConfig" harus didefinisikan di dalam kode.',
        errorLine: 1,
      };
    }

    const raw = result.gameConfig;
    const rawSwitches =
      raw.switches && typeof raw.switches === 'object'
        ? (raw.switches as Record<string, unknown>)
        : {};

    const bool = (key: keyof GameConfig['switches']) =>
      typeof rawSwitches[key] === 'boolean'
        ? (rawSwitches[key] as boolean)
        : fallbackConfig.switches[key];

    const safeConfig: GameConfig = {
      playerSpeed: clamp(Number(raw.playerSpeed), 2, 14, fallbackConfig.playerSpeed),
      jumpForce: clamp(Number(raw.jumpForce), 6, 24, fallbackConfig.jumpForce),
      gravity: clamp(Number(raw.gravity), 0.15, 1.5, fallbackConfig.gravity),
      enemyCount: Math.round(clamp(Number(raw.enemyCount), 0, 14, fallbackConfig.enemyCount)),
      worldTheme: validateTheme(raw.worldTheme),
      characterColor: validateHexColor(raw.characterColor, fallbackConfig.characterColor),
      collectibleSpawnRate: clamp(
        Number(raw.collectibleSpawnRate),
        0.2,
        2.5,
        fallbackConfig.collectibleSpawnRate
      ),
      gameDifficulty: validateDifficulty(raw.gameDifficulty),
      canFly: typeof raw.canFly === 'boolean' ? raw.canFly : fallbackConfig.canFly,
      sharksInOcean:
        typeof raw.sharksInOcean === 'boolean' ? raw.sharksInOcean : fallbackConfig.sharksInOcean,
      allPlatformsMoving:
        typeof raw.allPlatformsMoving === 'boolean'
          ? raw.allPlatformsMoving
          : fallbackConfig.allPlatformsMoving,
      switches: {
        dayNight: bool('dayNight'),
        rain: bool('rain'),
        tropicalStorm: bool('tropicalStorm'),
        fog: bool('fog'),
        waterfall: bool('waterfall'),
        movingPlatforms: bool('movingPlatforms'),
        doubleJump: bool('doubleJump'),
        infiniteHealth: bool('infiniteHealth'),
        enemySpawn: bool('enemySpawn'),
        collectibles: bool('collectibles'),
        speedBoost: bool('speedBoost'),
        underwaterMode: bool('underwaterMode'),
        characterGlow: bool('characterGlow'),
        particles: bool('particles'),
        backgroundAnimation: bool('backgroundAnimation'),
        music: bool('music'),
        sfx: bool('sfx'),
      },
      onUpdate: result.onUpdate,
      onJump: result.onJump,
    };

    return { valid: true, config: safeConfig };
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Syntax error in JavaScript code.';
    // Attempt to extract line number from stack or message if available
    let errorLine = 1;
    if (err instanceof Error && err.stack) {
      const match = err.stack.match(/<anonymous>:(\d+):/);
      if (match) {
        // Subtract wrapper header lines (~8 lines)
        errorLine = Math.max(1, parseInt(match[1], 10) - 8);
      }
    }
    return {
      valid: false,
      error: message,
      errorLine,
    };
  }
}

export interface DiffLine {
  lineNumber: number;
  type: 'unchanged' | 'added' | 'removed';
  text: string;
}

export function computeDiffAndChangedLines(
  oldCode: string,
  newCode: string
): { diffLines: DiffLine[]; changedLineNumbers: number[] } {
  const oldLines = oldCode.split('\n');
  const newLines = newCode.split('\n');
  const maxLen = Math.max(oldLines.length, newLines.length);
  const diffLines: DiffLine[] = [];
  const changedLineNumbers: number[] = [];

  for (let i = 0; i < maxLen; i++) {
    const o = oldLines[i];
    const n = newLines[i];
    if (o === n && n !== undefined) {
      diffLines.push({ lineNumber: i + 1, type: 'unchanged', text: n });
    } else {
      if (o !== undefined) {
        diffLines.push({ lineNumber: i + 1, type: 'removed', text: o });
      }
      if (n !== undefined) {
        diffLines.push({ lineNumber: i + 1, type: 'added', text: n });
        changedLineNumbers.push(i + 1);
      }
    }
  }

  return { diffLines, changedLineNumbers };
}
