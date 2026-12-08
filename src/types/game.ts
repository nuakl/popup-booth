export type Language = 'id' | 'en';

export type WorldTheme = 'tropical' | 'snow' | 'sunset';

export type GameDifficulty = 1 | 2 | 3; // 1 = Easy, 2 = Normal, 3 = Hard

export type GamePlayState =
  | 'WELCOME'
  | 'PLAYING'
  | 'PAUSED'
  | 'LEVEL_COMPLETE'
  | 'GAME_OVER'
  | 'VICTORY';

export interface GameSwitches {
  dayNight: boolean; // true = night, false = day
  rain: boolean;
  tropicalStorm: boolean;
  fog: boolean;
  waterfall: boolean;
  movingPlatforms: boolean;
  doubleJump: boolean;
  infiniteHealth: boolean;
  enemySpawn: boolean;
  collectibles: boolean;
  speedBoost: boolean;
  underwaterMode: boolean;
  characterGlow: boolean;
  particles: boolean;
  backgroundAnimation: boolean;
  music: boolean;
  sfx: boolean;
}

export interface PlayerHookContext {
  x: number;
  y: number;
  vx: number;
  vy: number;
  onGround: boolean;
  jumpsRemaining: number;
  score: number;
  health: number;
}

export interface WorldHookContext {
  time: number;
  level: number;
  gravity: number;
  theme: WorldTheme;
}

export interface GameConfig {
  // Core tunable variables (also exposed directly in CodeMirror JS)
  playerSpeed: number;
  jumpForce: number;
  gravity: number;
  enemyCount: number;
  worldTheme: WorldTheme;
  characterColor: string;
  collectibleSpawnRate: number;
  gameDifficulty: GameDifficulty;
  canFly: boolean;
  sharksInOcean: boolean;
  allPlatformsMoving: boolean;
  switches: GameSwitches;
  // Optional compiled visitor hooks
  onUpdate?: (player: PlayerHookContext, world: WorldHookContext) => void;
  onJump?: (player: PlayerHookContext) => void;
}

export interface GameRuntimeStats {
  score: number;
  coins: number;
  fruits: number;
  health: number;
  maxHealth: number;
  level: number;
  totalLevels: number;
  gameState: GamePlayState;
  checkpointReached: boolean;
  progressPercent: number;
}

export interface CodeVersionSnapshot {
  id: string;
  timestamp: string;
  label: string;
  author: 'default' | 'visitor' | 'ai' | 'customizer';
  code: string;
  changedLines: number[];
}

export type MentorMood = 'idle' | 'thinking' | 'responding' | 'teaching' | 'error';

export type MentorActionMode =
  | 'chat'
  | 'explain'
  | 'show_how'
  | 'why_changed'
  | 'teach_concept'
  | 'challenge';

export interface TutorialBubble {
  id: string;
  line: number;
  title: string;
  message: string;
  actionHint: string;
}

export interface MentorProposal {
  explanation: string;
  variablesExplained: string[];
  logicExplained: string;
  gameplayImpact: string;
  proposedCode: string | null;
  highlightedLines: number[];
  tutorials: TutorialBubble[];
  challengePrompt?: string;
}

export interface MentorMessage {
  id: string;
  role: 'user' | 'assistant';
  text: string;
  timestamp: string;
  proposal?: MentorProposal;
  applied?: boolean;
  isDemoFallback?: boolean;
  fallbackReason?: string;
}

export interface BetaSessionRecord {
  sessionId: string;
  startedAt: string;
  language: Language;
  interactionSeconds: number;
  customizationsCount: number;
  aiRequestsCount: number;
  successfulCodeApplies: number;
  usedAdvancedMode: boolean;
  tutorialsCompleted: number;
  highestLevelReached: number;
  highestScore: number;
}

export interface BetaFeedbackRatings {
  easeOfUse: number;
  gameFun: number;
  aiHelpfulness: number;
  codingUnderstanding: number;
  isttsInterest: number;
  consentToShareNotes: boolean;
  notes: string;
}

export interface BetaSummaryData {
  totalSessions: number;
  totalCustomizations: number;
  totalAiRequests: number;
  totalSuccessfulCodeApplies: number;
  advancedModeUsers: number;
  totalTutorialsCompleted: number;
  averageInteractionSeconds: number;
  averageRatings: {
    easeOfUse: number;
    gameFun: number;
    aiHelpfulness: number;
    codingUnderstanding: number;
    isttsInterest: number;
  };
  feedbackCount: number;
}
