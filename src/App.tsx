import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  BarChart3,
  Bot,
  Code2,
  Maximize2,
  Minimize2,
  RefreshCw,
  Sliders,
} from 'lucide-react';
import { WelcomeScreen } from './components/WelcomeScreen';
import { IsttsLogo } from './components/IsttsLogo';
import { TropicalPlatformerCanvas } from './engine/TropicalPlatformerCanvas';
import { CustomizationPanel } from './components/CustomizationPanel';
import { CodeEditorStudio } from './components/CodeEditorStudio';
import { AIMentorPanel } from './components/AIMentorPanel';
import { BetaFeedbackModal } from './components/BetaFeedbackModal';
import {
  DEFAULT_GAME_CONFIG,
  computeDiffAndChangedLines,
  generateCodeFromConfig,
  parseAndValidateGameCode,
} from './engine/gameScriptCodec';
import { soundEngine } from './engine/soundEngine';
import { askAiMentor } from './services/aiMentorService';
import { voiceService } from './services/voiceService';
import { syncBetaSession } from './services/betaService';
import { UI_COPY } from './i18n/translations';
import type {
  BetaSessionRecord,
  CodeVersionSnapshot,
  GameConfig,
  GameRuntimeStats,
  Language,
  MentorActionMode,
  MentorMessage,
  MentorMood,
  MentorProposal,
  TutorialBubble,
} from './types/game';

function createSessionId(): string {
  return `sess_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`;
}

export default function App() {
  const [language, setLanguage] = useState<Language>('id');
  const [showWelcome, setShowWelcome] = useState(true);
  const [activeSideTab, setActiveSideTab] = useState<'customize' | 'mentor'>('customize');
  const [showAdvancedMode, setShowAdvancedMode] = useState(false);
  const [showBetaModal, setShowBetaModal] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);

  // Game Config & Live Code State
  const [config, setConfig] = useState<GameConfig>(DEFAULT_GAME_CONFIG);
  const [hasPendingCustomizations, setHasPendingCustomizations] = useState(false);
  const defaultCode = useMemo(() => generateCodeFromConfig(DEFAULT_GAME_CONFIG, 'id'), []);
  const [code, setCode] = useState<string>(defaultCode);
  const [appliedCode, setAppliedCode] = useState<string>(defaultCode);
  const [versionHistory, setVersionHistory] = useState<CodeVersionSnapshot[]>([
    {
      id: 'init',
      timestamp: new Date().toISOString(),
      label: 'Default Tropical Config',
      author: 'default',
      code: defaultCode,
      changedLines: [],
    },
  ]);

  const [highlightedLines, setHighlightedLines] = useState<number[]>([]);
  const [modifiedLines, setModifiedLines] = useState<number[]>([]);
  const [syntaxError, setSyntaxError] = useState<{ message: string; line?: number } | null>(null);
  const [tutorials, setTutorials] = useState<TutorialBubble[]>([]);

  // Signals to Game Canvas
  const [playSignal, setPlaySignal] = useState(0);
  const [resetRunSignal, setResetRunSignal] = useState(0);
  const [runtimeStats, setRuntimeStats] = useState<GameRuntimeStats>({
    score: 0,
    coins: 0,
    fruits: 0,
    health: 3,
    maxHealth: 3,
    level: 1,
    totalLevels: 3,
    gameState: 'PLAYING',
    checkpointReached: false,
    progressPercent: 0,
  });

  // AI Mentor & Voice State
  const [mentorMood, setMentorMood] = useState<MentorMood>('idle');
  const [isAiLoading, setIsAiLoading] = useState(false);
  const [voiceEnabled, setVoiceEnabled] = useState(true);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [isListening, setIsListening] = useState(false);
  const stopListeningRef = useRef<(() => void) | null>(null);

  const makeGreetingMessage = useCallback(
    (lang: Language): MentorMessage => ({
      id: 'greeting',
      role: 'assistant',
      timestamp: new Date().toISOString(),
      text:
        lang === 'id'
          ? 'Halo! Aku Eagle Bot, AI Coding Mentor dari Informatika iSTTS. Coba minta aku mengubah game ini—misalnya "Buat karakter saya bisa terbang" atau "Ubah pantai ini menjadi pulau bersalju"!'
          : 'Hello! I am Eagle Bot, your AI Coding Mentor from iSTTS Informatics. Ask me to modify the game—like "Make my character fly" or "Turn this beach into a snow island"!',
    }),
    []
  );

  const [messages, setMessages] = useState<MentorMessage[]>(() => [makeGreetingMessage('id')]);

  // Beta Testing Session Telemetry
  const [betaSession, setBetaSession] = useState<BetaSessionRecord>(() => ({
    sessionId: createSessionId(),
    startedAt: new Date().toISOString(),
    language: 'id',
    interactionSeconds: 0,
    customizationsCount: 0,
    aiRequestsCount: 0,
    successfulCodeApplies: 0,
    usedAdvancedMode: false,
    tutorialsCompleted: 0,
    highestLevelReached: 1,
    highestScore: 0,
  }));

  const copy = UI_COPY[language];

  // Track active booth interaction time every 5 seconds & sync to backend
  useEffect(() => {
    if (showWelcome) return;
    const timer = window.setInterval(() => {
      setBetaSession((prev) => {
        const next = {
          ...prev,
          interactionSeconds: prev.interactionSeconds + 5,
        };
        syncBetaSession(next);
        return next;
      });
    }, 5000);
    return () => clearInterval(timer);
  }, [showWelcome]);

  // Sync highest score / level to session
  useEffect(() => {
    setBetaSession((prev) => {
      if (
        runtimeStats.level > prev.highestLevelReached ||
        runtimeStats.score > prev.highestScore
      ) {
        return {
          ...prev,
          highestLevelReached: Math.max(prev.highestLevelReached, runtimeStats.level),
          highestScore: Math.max(prev.highestScore, runtimeStats.score),
        };
      }
      return prev;
    });
  }, [runtimeStats.level, runtimeStats.score]);

  // Keep fullscreen state synced with browser Esc key
  useEffect(() => {
    const onFsChange = () => {
      setIsFullscreen(Boolean(document.fullscreenElement));
    };
    document.addEventListener('fullscreenchange', onFsChange);
    return () => document.removeEventListener('fullscreenchange', onFsChange);
  }, []);

  const toggleFullscreen = async () => {
    try {
      if (!document.fullscreenElement) {
        await document.documentElement.requestFullscreen();
      } else {
        await document.exitFullscreen();
      }
    } catch {
      // Ignore if blocked by iframe policy
    }
  };

  const pushVersionSnapshot = useCallback(
    (newCode: string, author: CodeVersionSnapshot['author'], label: string) => {
      const { changedLineNumbers } = computeDiffAndChangedLines(appliedCode, newCode);
      setModifiedLines(changedLineNumbers);
      setAppliedCode(newCode);
      setVersionHistory((prev) => [
        ...prev.slice(-14),
        {
          id: `v_${Date.now()}`,
          timestamp: new Date().toISOString(),
          label,
          author,
          code: newCode,
          changedLines: changedLineNumbers,
        },
      ]);
    },
    [appliedCode]
  );

  // Handle customization switch/slider updates
  const handleUpdateConfig = useCallback(
    (updater: (prev: GameConfig) => GameConfig) => {
      setConfig((prev) => {
        const next = updater(prev);
        soundEngine.playUiClick(next.switches.sfx);
        const generated = generateCodeFromConfig(next, language);
        setCode(generated);
        const { changedLineNumbers } = computeDiffAndChangedLines(appliedCode, generated);
        setModifiedLines(changedLineNumbers);
        setSyntaxError(null);
        return next;
      });
      setHasPendingCustomizations(true);
      setBetaSession((prev) => ({
        ...prev,
        customizationsCount: prev.customizationsCount + 1,
      }));
    },
    [appliedCode, language]
  );

  const handleApplyCustomization = () => {
    pushVersionSnapshot(code, 'customizer', 'Customization Panel Update');
    setHasPendingCustomizations(false);
    soundEngine.playCheckpoint(config.switches.sfx);
  };

  const handleResetDefault = () => {
    const resetCode = generateCodeFromConfig(DEFAULT_GAME_CONFIG, language);
    setConfig(DEFAULT_GAME_CONFIG);
    setCode(resetCode);
    setSyntaxError(null);
    setHighlightedLines([]);
    setTutorials([]);
    pushVersionSnapshot(resetCode, 'default', 'Reset to Default');
    setHasPendingCustomizations(false);
  };

  // Handle manual CodeMirror edits
  const handleCodeChange = useCallback(
    (newCode: string) => {
      setCode(newCode);
      const validation = parseAndValidateGameCode(newCode, config);
      if (!validation.valid) {
        setSyntaxError({
          message: validation.error || 'Syntax error',
          line: validation.errorLine,
        });
      } else {
        setSyntaxError(null);
      }
      const { changedLineNumbers } = computeDiffAndChangedLines(appliedCode, newCode);
      setModifiedLines(changedLineNumbers);
    },
    [appliedCode, config]
  );

  const handleApplyCode = () => {
    const validation = parseAndValidateGameCode(code, config);
    if (!validation.valid || !validation.config) {
      setSyntaxError({
        message: validation.error || 'Invalid code',
        line: validation.errorLine,
      });
      setMentorMood('error');
      return;
    }

    setSyntaxError(null);
    setConfig(validation.config);
    pushVersionSnapshot(code, 'visitor', 'Manual JavaScript Edit');
    soundEngine.playCheckpoint(validation.config.switches.sfx);
    setBetaSession((prev) => ({
      ...prev,
      successfulCodeApplies: prev.successfulCodeApplies + 1,
    }));
  };

  const handleRestorePrevious = () => {
    if (versionHistory.length <= 1) return;
    const prevSnapshot = versionHistory[versionHistory.length - 2];
    const validation = parseAndValidateGameCode(prevSnapshot.code, config);
    if (validation.valid && validation.config) {
      setConfig(validation.config);
      setCode(prevSnapshot.code);
      setAppliedCode(prevSnapshot.code);
      setVersionHistory((prev) => prev.slice(0, -1));
      setHighlightedLines([]);
      setModifiedLines([]);
      setSyntaxError(null);
      soundEngine.playUiClick(validation.config.switches.sfx);
    }
  };

  const speakText = useCallback(
    (text: string) => {
      if (!voiceEnabled) return;
      voiceService.speak(text, language, {
        onStart: () => setIsSpeaking(true),
        onEnd: () => setIsSpeaking(false),
      });
    },
    [language, voiceEnabled]
  );

  const handleToggleVoice = () => {
    const next = !voiceEnabled;
    setVoiceEnabled(next);
    voiceService.setEnabled(next);
    if (!next) setIsSpeaking(false);
  };

  const handlePlayPauseVoice = (explicitText?: string) => {
    if (explicitText) {
      voiceService.setEnabled(true);
      setVoiceEnabled(true);
      voiceService.speak(explicitText, language, {
        onStart: () => setIsSpeaking(true),
        onEnd: () => setIsSpeaking(false),
      });
      return;
    }
    const status = voiceService.pauseOrResume();
    if (status === 'paused') {
      setIsSpeaking(false);
    } else if (status === 'resumed') {
      setIsSpeaking(true);
    } else {
      const lastAssistant = [...messages].reverse().find((m) => m.role === 'assistant');
      if (lastAssistant) {
        speakText(lastAssistant.text);
      }
    }
  };

  const handleToggleMic = () => {
    if (isListening) {
      stopListeningRef.current?.();
      setIsListening(false);
      return;
    }
    setIsListening(true);
    stopListeningRef.current = voiceService.listenOnce(
      language,
      (transcript) => {
        setIsListening(false);
        handleSendAiPrompt(transcript, 'chat');
      },
      () => {
        setIsListening(false);
      },
      () => {
        setIsListening(false);
      }
    );
  };

  const handleSendAiPrompt = async (promptText: string, mode: MentorActionMode) => {
    const userMsg: MentorMessage = {
      id: `u_${Date.now()}`,
      role: 'user',
      text: promptText,
      timestamp: new Date().toISOString(),
    };

    setMessages((prev) => [...prev, userMsg]);
    setIsAiLoading(true);
    setMentorMood('thinking');
    setBetaSession((prev) => ({
      ...prev,
      aiRequestsCount: prev.aiRequestsCount + 1,
    }));

    const { proposal, isDemoFallback, fallbackReason } = await askAiMentor({
      prompt: promptText,
      currentCode: code,
      previousCode:
        versionHistory.length > 1
          ? versionHistory[versionHistory.length - 2].code
          : defaultCode,
      language,
      mode,
    });

    const assistantMsg: MentorMessage = {
      id: `a_${Date.now()}`,
      role: 'assistant',
      text: proposal.explanation,
      timestamp: new Date().toISOString(),
      proposal,
      applied: false,
      isDemoFallback,
      fallbackReason,
    };

    setMessages((prev) => [...prev, assistantMsg]);
    setIsAiLoading(false);
    setMentorMood(proposal.tutorials.length > 0 ? 'teaching' : 'responding');

    if (proposal.highlightedLines.length > 0) {
      setHighlightedLines(proposal.highlightedLines);
    }
    if (proposal.tutorials.length > 0) {
      setTutorials(proposal.tutorials);
    }

    speakText(proposal.explanation);
  };

  const handleApplyAiProposal = (messageId: string, proposal: MentorProposal) => {
    if (!proposal.proposedCode) return;
    const validation = parseAndValidateGameCode(proposal.proposedCode, config);
    if (!validation.valid || !validation.config) {
      setSyntaxError({
        message: validation.error || 'Proposed code validation failed',
        line: validation.errorLine,
      });
      setMentorMood('error');
      return;
    }

    setSyntaxError(null);
    setConfig(validation.config);
    setCode(proposal.proposedCode);
    pushVersionSnapshot(proposal.proposedCode, 'ai', 'AI Mentor Suggestion');
    setHighlightedLines(proposal.highlightedLines);
    setTutorials(proposal.tutorials);
    setShowAdvancedMode(true);

    setMessages((prev) =>
      prev.map((m) => (m.id === messageId ? { ...m, applied: true } : m))
    );
    setBetaSession((prev) => ({
      ...prev,
      successfulCodeApplies: prev.successfulCodeApplies + 1,
      usedAdvancedMode: true,
    }));

    soundEngine.playCheckpoint(validation.config.switches.sfx);
    if (proposal.tutorials[0]) {
      speakText(proposal.tutorials[0].message);
    }
  };

  const handleOpenAdvancedMode = () => {
    setShowAdvancedMode(true);
    setBetaSession((prev) => ({ ...prev, usedAdvancedMode: true }));
  };

  const handleResetBoothSession = () => {
    voiceService.stop();
    soundEngine.setMusicEnabled(false);
    const freshCode = generateCodeFromConfig(DEFAULT_GAME_CONFIG, language);
    setConfig(DEFAULT_GAME_CONFIG);
    setCode(freshCode);
    setAppliedCode(freshCode);
    setVersionHistory([
      {
        id: 'init',
        timestamp: new Date().toISOString(),
        label: 'Default Tropical Config',
        author: 'default',
        code: freshCode,
        changedLines: [],
      },
    ]);
    setHighlightedLines([]);
    setModifiedLines([]);
    setSyntaxError(null);
    setTutorials([]);
    setMessages([makeGreetingMessage(language)]);
    setMentorMood('idle');
    setResetRunSignal((n) => n + 1);
    setBetaSession({
      sessionId: createSessionId(),
      startedAt: new Date().toISOString(),
      language,
      interactionSeconds: 0,
      customizationsCount: 0,
      aiRequestsCount: 0,
      successfulCodeApplies: 0,
      usedAdvancedMode: false,
      tutorialsCompleted: 0,
      highestLevelReached: 1,
      highestScore: 0,
    });
    setShowWelcome(true);
  };

  const handleLanguageChange = (nextLang: Language) => {
    setLanguage(nextLang);
    setBetaSession((prev) => ({ ...prev, language: nextLang }));
    if (messages.length === 1 && messages[0].id === 'greeting') {
      setMessages([makeGreetingMessage(nextLang)]);
    }
  };

  if (showWelcome) {
    return (
      <WelcomeScreen
        language={language}
        onLanguageChange={handleLanguageChange}
        onStartGame={() => {
          setShowWelcome(false);
          setPlaySignal((s) => s + 1);
        }}
        onOpenStudio={() => {
          setShowWelcome(false);
          setShowAdvancedMode(true);
          setActiveSideTab('mentor');
          setBetaSession((prev) => ({ ...prev, usedAdvancedMode: true }));
        }}
      />
    );
  }

  return (
    <div className="min-h-screen bg-[#FFFDF7] text-[#132A2E] flex flex-col">
      {/* Strict 3-Zone Top Bar */}
      <header className="sticky top-0 z-30 bg-[#FFFDF7]/95 backdrop-blur-sm border-b border-[#132A2E]/10">
        <div className="max-w-[1440px] mx-auto px-4 sm:px-6 py-3 flex items-center justify-between gap-8">
          {/* Zone 1: Brand Mark */}
          <button
            type="button"
            onClick={() => setShowWelcome(true)}
            className="flex items-center gap-2.5 whitespace-nowrap shrink-0 cursor-pointer text-left"
          >
            <IsttsLogo className="w-8 h-8" />
            <span className="font-display text-base sm:text-lg font-bold tracking-tight text-[#132A2E]">
              {copy.brandTitle}
            </span>
          </button>

          {/* Zone 2: Clean Single-Line Navigation Links */}
          <nav className="hidden md:flex items-center gap-6 text-sm font-semibold text-[#132A2E]/75">
            <button
              type="button"
              onClick={() => {
                setActiveSideTab('customize');
                window.scrollTo({ top: 0, behavior: 'smooth' });
              }}
              className="hover:text-[#0F766E] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              {copy.navPlay}
            </button>
            <button
              type="button"
              onClick={() => setActiveSideTab('customize')}
              className={`hover:text-[#0F766E] transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                activeSideTab === 'customize' ? 'text-[#0F766E] underline underline-offset-4' : ''
              }`}
            >
              {copy.navCustomize}
            </button>
            <button
              type="button"
              onClick={handleOpenAdvancedMode}
              className={`hover:text-[#0F766E] transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                showAdvancedMode ? 'text-[#0F766E] underline underline-offset-4' : ''
              }`}
            >
              {copy.navAdvanced}
            </button>
            <button
              type="button"
              onClick={() => setShowBetaModal(true)}
              className="hover:text-[#0F766E] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              {copy.navBeta}
            </button>
          </nav>

          {/* Zone 3: Primary Booth Action */}
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => handleLanguageChange(language === 'id' ? 'en' : 'id')}
              className="px-2.5 py-2 rounded-lg bg-[#F4FAF8] border border-[#132A2E]/12 text-xs font-bold text-[#132A2E] hover:bg-[#E6F4F1] whitespace-nowrap shrink-0 cursor-pointer"
            >
              {language === 'id' ? 'ID' : 'EN'}
            </button>

            <button
              type="button"
              onClick={toggleFullscreen}
              title={isFullscreen ? copy.exitFullscreen : copy.fullscreen}
              className="p-2 rounded-lg bg-[#F4FAF8] border border-[#132A2E]/12 text-[#132A2E] hover:bg-[#E6F4F1] shrink-0 cursor-pointer"
            >
              {isFullscreen ? (
                <Minimize2 className="w-4 h-4" />
              ) : (
                <Maximize2 className="w-4 h-4" />
              )}
            </button>

            <button
              type="button"
              onClick={handleResetBoothSession}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#0F766E] hover:bg-[#0D9488] text-white text-xs font-bold transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              <span>{copy.resetSession}</span>
            </button>
          </div>
        </div>
      </header>

      {/* Main Playground Workspace */}
      <main className="flex-1 max-w-[1440px] w-full mx-auto px-4 sm:px-6 py-5 space-y-5">
        {/* Top Split: Large Game Stage + Side Studio (Customization / AI Mentor) */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          {/* Left: Main 2D Tropical Platformer Stage */}
          <div className="lg:col-span-8 space-y-3">
            <TropicalPlatformerCanvas
              config={config}
              language={language}
              externalPlaySignal={playSignal}
              resetRunSignal={resetRunSignal}
              onStatsChange={setRuntimeStats}
              onOpenFeedback={() => setShowBetaModal(true)}
            />

            {/* Quick Workspace Mode Bar Below Game */}
            <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 rounded-2xl bg-white border border-[#132A2E]/12">
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    if (showAdvancedMode) {
                      setShowAdvancedMode(false);
                    } else {
                      handleOpenAdvancedMode();
                    }
                  }}
                  className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    showAdvancedMode
                      ? 'bg-[#0F766E] text-white'
                      : 'bg-[#E6F4F1] text-[#0F766E] hover:bg-[#D1EBE5]'
                  }`}
                >
                  <Code2 className="w-4 h-4" />
                  <span>
                    {showAdvancedMode
                      ? language === 'id'
                        ? 'Tutup Advanced Mode'
                        : 'Hide Advanced Mode'
                      : language === 'id'
                      ? 'Buka Advanced Mode (CodeMirror JS)'
                      : 'Open Advanced Mode (CodeMirror JS)'}
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() => setActiveSideTab('mentor')}
                  className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    activeSideTab === 'mentor'
                      ? 'bg-[#F97316] text-white'
                      : 'bg-amber-50 text-amber-900 border border-amber-200 hover:bg-amber-100'
                  }`}
                >
                  <Bot className="w-4 h-4" />
                  <span>
                    {language === 'id' ? 'Tanya Eagle Bot AI Mentor' : 'Ask Eagle Bot AI Mentor'}
                  </span>
                </button>
              </div>

              <button
                type="button"
                onClick={() => setShowBetaModal(true)}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#F4FAF8] hover:bg-[#E6F4F1] border border-[#132A2E]/12 text-xs font-semibold text-[#132A2E] whitespace-nowrap shrink-0 cursor-pointer"
              >
                <BarChart3 className="w-4 h-4 text-[#0D9488]" />
                <span>{copy.navBeta}</span>
              </button>
            </div>
          </div>

          {/* Right: Tabbed Customization & AI Mentor Panel */}
          <div className="lg:col-span-4 space-y-3">
            <div className="grid grid-cols-2 gap-1 p-1 bg-[#E6F4F1] rounded-xl">
              <button
                type="button"
                onClick={() => setActiveSideTab('customize')}
                className={`flex items-center justify-center gap-1.5 py-2 px-3 rounded-lg text-xs font-bold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  activeSideTab === 'customize'
                    ? 'bg-white text-[#132A2E] shadow-sm'
                    : 'text-[#132A2E]/70 hover:text-[#132A2E]'
                }`}
              >
                <Sliders className="w-3.5 h-3.5" />
                <span>{copy.navCustomize}</span>
              </button>

              <button
                type="button"
                onClick={() => setActiveSideTab('mentor')}
                className={`flex items-center justify-center gap-1.5 py-2 px-3 rounded-lg text-xs font-bold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  activeSideTab === 'mentor'
                    ? 'bg-white text-[#132A2E] shadow-sm'
                    : 'text-[#132A2E]/70 hover:text-[#132A2E]'
                }`}
              >
                <Bot className="w-3.5 h-3.5" />
                <span>AI Mentor</span>
              </button>
            </div>

            {activeSideTab === 'customize' ? (
              <CustomizationPanel
                config={config}
                language={language}
                hasPendingChanges={hasPendingCustomizations}
                onUpdateConfig={handleUpdateConfig}
                onApplyChanges={handleApplyCustomization}
                onResetDefault={handleResetDefault}
              />
            ) : (
              <AIMentorPanel
                language={language}
                mood={mentorMood}
                messages={messages}
                voiceEnabled={voiceEnabled}
                isSpeaking={isSpeaking}
                isListening={isListening}
                sttSupported={voiceService.isSttSupported()}
                canRestorePrevious={versionHistory.length > 1}
                isLoading={isAiLoading}
                onSendPrompt={handleSendAiPrompt}
                onApplyProposal={handleApplyAiProposal}
                onRestorePrevious={handleRestorePrevious}
                onToggleVoice={handleToggleVoice}
                onPlayPauseVoice={handlePlayPauseVoice}
                onToggleMic={handleToggleMic}
              />
            )}
          </div>
        </div>

        {/* Advanced Mode Studio: CodeMirror 6 + AI Mentor Side-by-Side */}
        {showAdvancedMode && (
          <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-start pt-1">
            <div className="xl:col-span-7">
              <CodeEditorStudio
                code={code}
                baselineCode={appliedCode}
                highlightedLines={highlightedLines}
                modifiedLines={modifiedLines}
                syntaxError={syntaxError}
                tutorials={tutorials}
                canRestorePrevious={versionHistory.length > 1}
                language={language}
                onCodeChange={handleCodeChange}
                onApplyCode={handleApplyCode}
                onResetCode={handleResetDefault}
                onRestorePrevious={handleRestorePrevious}
                onDismissTutorials={() => setTutorials([])}
                onCompleteTutorial={() =>
                  setBetaSession((prev) => ({
                    ...prev,
                    tutorialsCompleted: prev.tutorialsCompleted + 1,
                  }))
                }
                onReadTutorial={speakText}
              />
            </div>

            <div className="xl:col-span-5">
              <AIMentorPanel
                language={language}
                mood={mentorMood}
                messages={messages}
                voiceEnabled={voiceEnabled}
                isSpeaking={isSpeaking}
                isListening={isListening}
                sttSupported={voiceService.isSttSupported()}
                canRestorePrevious={versionHistory.length > 1}
                isLoading={isAiLoading}
                onSendPrompt={handleSendAiPrompt}
                onApplyProposal={handleApplyAiProposal}
                onRestorePrevious={handleRestorePrevious}
                onToggleVoice={handleToggleVoice}
                onPlayPauseVoice={handlePlayPauseVoice}
                onToggleMic={handleToggleMic}
              />
            </div>
          </div>
        )}
      </main>

      {/* Quiet Footer */}
      <footer className="max-w-[1440px] w-full mx-auto px-4 sm:px-6 py-4 border-t border-[#132A2E]/10 flex flex-wrap items-center justify-between gap-4 text-xs text-[#132A2E]/65">
        <span>
          Informatika iSTTS Surabaya · “{copy.tagline}”
        </span>
        <button
          type="button"
          onClick={() => setShowBetaModal(true)}
          className="font-semibold text-[#0F766E] hover:underline cursor-pointer"
        >
          {copy.closingMessage}
        </button>
      </footer>

      <BetaFeedbackModal
        isOpen={showBetaModal}
        language={language}
        currentSession={betaSession}
        onClose={() => setShowBetaModal(false)}
      />
    </div>
  );
}
