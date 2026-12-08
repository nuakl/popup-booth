import React, { useState } from 'react';
import {
  BookOpen,
  Check,
  HelpCircle,
  History,
  Lightbulb,
  Mic,
  MicOff,
  Pause,
  Play,
  Send,
  Sparkles,
  Trophy,
  Volume2,
  VolumeX,
  Wrench,
} from 'lucide-react';
import type {
  Language,
  MentorActionMode,
  MentorMessage,
  MentorMood,
  MentorProposal,
} from '../types/game';
import { UI_COPY } from '../i18n/translations';

interface AIMentorPanelProps {
  language: Language;
  mood: MentorMood;
  messages: MentorMessage[];
  voiceEnabled: boolean;
  isSpeaking: boolean;
  isListening: boolean;
  sttSupported: boolean;
  canRestorePrevious: boolean;
  isLoading: boolean;
  onSendPrompt: (prompt: string, mode: MentorActionMode) => void;
  onApplyProposal: (messageId: string, proposal: MentorProposal) => void;
  onRestorePrevious: () => void;
  onToggleVoice: () => void;
  onPlayPauseVoice: (text?: string) => void;
  onToggleMic: () => void;
}

const SUGGESTED_PROMPTS_ID = [
  'Buat karakter saya bisa terbang',
  'Ubah pantai ini menjadi pulau bersalju',
  'Tambahkan hiu di laut',
  'Buat semua platform bergerak',
  'Hilangkan semua musuh',
  'Buat karakter melompat lebih tinggi',
];

const SUGGESTED_PROMPTS_EN = [
  'Make my character fly',
  'Turn this beach into a snow island',
  'Add sharks in the ocean',
  'Make all platforms move',
  'Remove all enemies',
  'Make the character jump higher',
];

export const AIMentorPanel: React.FC<AIMentorPanelProps> = ({
  language,
  mood,
  messages,
  voiceEnabled,
  isSpeaking,
  isListening,
  sttSupported,
  canRestorePrevious,
  isLoading,
  onSendPrompt,
  onApplyProposal,
  onRestorePrevious,
  onToggleVoice,
  onPlayPauseVoice,
  onToggleMic,
}) => {
  const copy = UI_COPY[language];
  const [input, setInput] = useState('');

  const moodLabel: Record<MentorMood, string> = {
    idle: language === 'id' ? 'Siap Membantu' : 'Ready to Help',
    thinking: language === 'id' ? 'Sedang Berpikir...' : 'Thinking...',
    responding: language === 'id' ? 'Menjawab' : 'Responding',
    teaching: language === 'id' ? 'Mengajar Konsep' : 'Teaching Mode',
    error: language === 'id' ? 'Periksa Kode' : 'Check Code',
  };

  const moodRing: Record<MentorMood, string> = {
    idle: 'ring-[#0D9488]/30',
    thinking: 'ring-amber-400 animate-pulse',
    responding: 'ring-sky-400',
    teaching: 'ring-emerald-500',
    error: 'ring-rose-500',
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!input.trim() || isLoading) return;
    onSendPrompt(input.trim(), 'chat');
    setInput('');
  };

  const prompts = language === 'id' ? SUGGESTED_PROMPTS_ID : SUGGESTED_PROMPTS_EN;

  return (
    <section className="bg-white border border-[#132A2E]/12 rounded-2xl overflow-hidden shadow-sm flex flex-col">
      {/* Robot Eagle Mentor Header */}
      <div className="px-4 py-3 bg-[#F4FAF8] border-b border-[#132A2E]/10 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div
            className={`w-14 h-14 rounded-xl overflow-hidden ring-2 transition-all bg-white p-0.5 shrink-0 ${moodRing[mood]} ${
              mood === 'thinking'
                ? 'scale-105'
                : mood === 'teaching' || mood === 'responding'
                ? '-translate-y-0.5'
                : ''
            }`}
          >
            <img
              src={`${import.meta.env.BASE_URL}assets/aistudio/image_ed8e264f.png`}
              alt="Maskot Robot Eagle AI Coding Mentor iSTTS"
              className="w-full h-full object-contain"
            />
          </div>
          <div>
            <h3 className="font-display text-base font-bold text-[#132A2E]">
              {copy.aiMentorTitle}
            </h3>
            <div className="text-xs text-[#132A2E]/70 flex items-center gap-2">
              <span>{copy.aiMentorRole}</span>
              <span aria-hidden="true">·</span>
              <span className="font-semibold text-[#0F766E]">{moodLabel[mood]}</span>
            </div>
          </div>
        </div>

        {/* Voiceover Controls */}
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => onPlayPauseVoice()}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white border border-[#132A2E]/15 text-xs font-semibold text-[#132A2E] hover:bg-[#E6F4F1] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            {isSpeaking ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
            <span>{isSpeaking ? copy.pauseVoice : copy.playVoice}</span>
          </button>

          <button
            type="button"
            onClick={onToggleVoice}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              voiceEnabled
                ? 'bg-[#0D9488] border-[#0D9488] text-white'
                : 'bg-white border-[#132A2E]/15 text-[#132A2E]/70'
            }`}
          >
            {voiceEnabled ? <Volume2 className="w-3.5 h-3.5" /> : <VolumeX className="w-3.5 h-3.5" />}
            <span>{voiceEnabled ? copy.voiceOn : copy.voiceOff}</span>
          </button>
        </div>
      </div>

      {/* Educational Quick Action Toolbar */}
      <div className="px-4 py-2.5 bg-[#FFFDF7] border-b border-[#132A2E]/8 flex flex-wrap items-center gap-1.5">
        <button
          type="button"
          onClick={() => onSendPrompt('Explain This Code', 'explain')}
          disabled={isLoading}
          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-[#E6F4F1] hover:bg-[#D1EBE5] text-[#0F766E] text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-50"
        >
          <BookOpen className="w-3.5 h-3.5" />
          <span>Explain This Code</span>
        </button>

        <button
          type="button"
          onClick={() => onSendPrompt('Show Me How', 'show_how')}
          disabled={isLoading}
          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-[#E6F4F1] hover:bg-[#D1EBE5] text-[#0F766E] text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-50"
        >
          <Wrench className="w-3.5 h-3.5" />
          <span>Show Me How</span>
        </button>

        <button
          type="button"
          onClick={() => onSendPrompt('Why Did This Change', 'why_changed')}
          disabled={isLoading}
          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-[#E6F4F1] hover:bg-[#D1EBE5] text-[#0F766E] text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-50"
        >
          <HelpCircle className="w-3.5 h-3.5" />
          <span>Why Did This Change</span>
        </button>

        <button
          type="button"
          onClick={() => onSendPrompt('Teach Me the Concept', 'teach_concept')}
          disabled={isLoading}
          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-[#E6F4F1] hover:bg-[#D1EBE5] text-[#0F766E] text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-50"
        >
          <Lightbulb className="w-3.5 h-3.5" />
          <span>Teach Me the Concept</span>
        </button>

        <button
          type="button"
          onClick={() => onSendPrompt('Give Me a Coding Challenge', 'challenge')}
          disabled={isLoading}
          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-amber-50 hover:bg-amber-100 border border-amber-200 text-amber-800 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-50"
        >
          <Trophy className="w-3.5 h-3.5" />
          <span>Give Me a Coding Challenge</span>
        </button>

        {canRestorePrevious && (
          <button
            type="button"
            onClick={onRestorePrevious}
            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-white hover:bg-[#F4FAF8] border border-[#132A2E]/15 text-[#132A2E] text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <History className="w-3.5 h-3.5" />
            <span>Restore Previous Version</span>
          </button>
        )}
      </div>

      {/* Chat History */}
      <div className="p-4 space-y-3 max-h-[340px] overflow-y-auto bg-[#FFFDF7]">
        {messages.map((msg) => (
          <div
            key={msg.id}
            className={`flex flex-col ${
              msg.role === 'user' ? 'items-end' : 'items-start'
            }`}
          >
            <div
              className={`max-w-[90%] rounded-2xl px-4 py-3 text-sm leading-relaxed ${
                msg.role === 'user'
                  ? 'bg-[#0D9488] text-white'
                  : 'bg-white border border-[#132A2E]/12 text-[#132A2E]'
              }`}
            >
              <p className="whitespace-pre-wrap">{msg.text}</p>

              {/* Educational Breakdown & Code Proposal Card */}
              {msg.proposal && (
                <div className="mt-3 pt-3 border-t border-[#132A2E]/10 space-y-2 text-xs">
                  {msg.isDemoFallback && (
                    <div className="text-amber-800 bg-amber-50 border border-amber-200 rounded-lg px-2.5 py-1.5 font-medium">
                      <div>{copy.demoModeActive}</div>
                      {msg.fallbackReason && (
                        <div className="text-[11px] font-normal text-amber-700 mt-0.5">
                          {msg.fallbackReason}
                        </div>
                      )}
                    </div>
                  )}

                  {msg.proposal.variablesExplained.length > 0 && (
                    <div>
                      <span className="font-bold text-[#0F766E]">
                        {language === 'id' ? 'Variabel & Fungsi: ' : 'Variables & Functions: '}
                      </span>
                      <span>{msg.proposal.variablesExplained.join(' · ')}</span>
                    </div>
                  )}

                  {msg.proposal.logicExplained && (
                    <div>
                      <span className="font-bold text-[#0F766E]">
                        {language === 'id' ? 'Logika Program: ' : 'Code Logic: '}
                      </span>
                      <span>{msg.proposal.logicExplained}</span>
                    </div>
                  )}

                  {msg.proposal.gameplayImpact && (
                    <div>
                      <span className="font-bold text-[#F97316]">
                        {language === 'id' ? 'Dampak di Game: ' : 'Gameplay Impact: '}
                      </span>
                      <span>{msg.proposal.gameplayImpact}</span>
                    </div>
                  )}

                  <div className="pt-1 flex flex-wrap items-center gap-2">
                    {msg.proposal.proposedCode && (
                      <button
                        type="button"
                        disabled={msg.applied}
                        onClick={() => onApplyProposal(msg.id, msg.proposal!)}
                        className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs font-bold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                          msg.applied
                            ? 'bg-emerald-100 text-emerald-800 cursor-default'
                            : 'bg-[#F97316] hover:bg-[#EA580C] text-white'
                        }`}
                      >
                        <Check className="w-3.5 h-3.5" />
                        <span>{msg.applied ? copy.appliedBadge : copy.applyAiChanges}</span>
                      </button>
                    )}

                    <button
                      type="button"
                      onClick={() => onPlayPauseVoice(msg.text)}
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-[#F4FAF8] hover:bg-[#E6F4F1] text-[#0F766E] text-xs font-semibold cursor-pointer"
                    >
                      <Volume2 className="w-3.5 h-3.5" />
                      <span>{copy.readAloud}</span>
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        ))}

        {isLoading && (
          <div className="text-xs text-[#0F766E] font-medium flex items-center gap-2">
            <Sparkles className="w-3.5 h-3.5 animate-spin" />
            <span>
              {language === 'id'
                ? 'Eagle Bot sedang menganalisis kode dan menyiapkan tutorial...'
                : 'Eagle Bot is analyzing your code and preparing a tutorial...'}
            </span>
          </div>
        )}
      </div>

      {/* Suggested Prompts */}
      <div className="px-4 py-2 bg-[#F4FAF8] border-t border-[#132A2E]/10 flex items-center gap-1.5 overflow-x-auto">
        {prompts.map((p) => (
          <button
            key={p}
            type="button"
            disabled={isLoading}
            onClick={() => onSendPrompt(p, 'chat')}
            className="px-3 py-1 rounded-lg bg-white border border-[#132A2E]/12 text-xs font-medium text-[#132A2E] hover:bg-[#E6F4F1] hover:border-[#0D9488]/40 transition-colors whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-50"
          >
            {p}
          </button>
        ))}
      </div>

      {/* Chat Input + Speech-to-Text */}
      <form
        onSubmit={handleSubmit}
        className="p-3 bg-white border-t border-[#132A2E]/10 flex items-center gap-2"
      >
        {sttSupported && (
          <button
            type="button"
            onClick={onToggleMic}
            title={isListening ? copy.listening : copy.speakNow}
            className={`p-2.5 rounded-xl border transition-colors shrink-0 cursor-pointer ${
              isListening
                ? 'bg-rose-500 border-rose-500 text-white animate-pulse'
                : 'bg-[#F4FAF8] border-[#132A2E]/12 text-[#0F766E] hover:bg-[#E6F4F1]'
            }`}
          >
            {isListening ? <MicOff className="w-4 h-4" /> : <Mic className="w-4 h-4" />}
          </button>
        )}

        <input
          type="text"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder={copy.askPlaceholder}
          className="flex-1 px-3.5 py-2.5 rounded-xl bg-[#FFFDF7] border border-[#132A2E]/15 text-sm text-[#132A2E] placeholder:text-[#132A2E]/45 focus:outline-none focus:ring-2 focus:ring-[#0D9488]"
        />

        <button
          type="submit"
          disabled={!input.trim() || isLoading}
          className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-[#0D9488] hover:bg-[#0F766E] text-white text-sm font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-50"
        >
          <Send className="w-4 h-4" />
          <span>{copy.send}</span>
        </button>
      </form>
    </section>
  );
};
