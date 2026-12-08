import React from 'react';
import { ArrowRight, Code2, Gamepad2, Globe, Sparkles } from 'lucide-react';
import { IsttsLogo } from './IsttsLogo';
import type { Language } from '../types/game';
import { UI_COPY } from '../i18n/translations';
import heroExplorerImg from '../assets/images/hero_island_explorer_1795588344959.jpg';
import tropicalIslandImg from '../assets/images/tropical_welcome_island_1795588344811.jpg';

const ROBOT_EAGLE_IMG = `${import.meta.env.BASE_URL}assets/aistudio/image_ed8e264f.png`;

interface WelcomeScreenProps {
  language: Language;
  onLanguageChange: (lang: Language) => void;
  onStartGame: () => void;
  onOpenStudio: () => void;
}

export const WelcomeScreen: React.FC<WelcomeScreenProps> = ({
  language,
  onLanguageChange,
  onStartGame,
  onOpenStudio,
}) => {
  const copy = UI_COPY[language];

  return (
    <div className="min-h-screen bg-[#FFFDF7] text-[#132A2E] flex flex-col justify-between">
      {/* Clean 3-zone header */}
      <header className="max-w-[1360px] w-full mx-auto px-6 py-5 flex items-center justify-between gap-8">
        <div className="flex items-center gap-3 whitespace-nowrap shrink-0">
          <IsttsLogo className="w-10 h-10" />
          <span className="font-display text-lg font-bold tracking-tight text-[#132A2E]">
            Informatika iSTTS
          </span>
        </div>

        <div className="hidden md:flex items-center gap-4 text-sm text-[#132A2E]/70">
          <span>{copy.welcomeBadge}</span>
          <span aria-hidden="true">·</span>
          <span className="font-semibold text-[#0F766E]">{copy.tagline}</span>
        </div>

        <div className="flex items-center gap-1 p-1 bg-[#E6F4F1] rounded-xl shrink-0">
          <button
            type="button"
            onClick={() => onLanguageChange('id')}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              language === 'id'
                ? 'bg-white text-[#132A2E] shadow-sm'
                : 'text-[#132A2E]/65 hover:text-[#132A2E]'
            }`}
          >
            Bahasa ID
          </button>
          <button
            type="button"
            onClick={() => onLanguageChange('en')}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              language === 'en'
                ? 'bg-white text-[#132A2E] shadow-sm'
                : 'text-[#132A2E]/65 hover:text-[#132A2E]'
            }`}
          >
            English EN
          </button>
        </div>
      </header>

      {/* Main Welcome Hero */}
      <main className="max-w-[1360px] w-full mx-auto px-6 py-8 grid grid-cols-1 lg:grid-cols-12 gap-10 items-stretch">
        <div className="lg:col-span-6 flex flex-col justify-center gap-6">
          <div className="text-sm font-semibold text-[#0D9488] flex items-center gap-2">
            <Globe className="w-4 h-4" />
            <span>{copy.welcomeBadge}</span>
          </div>

          <h1 className="font-display text-4xl sm:text-5xl font-extrabold leading-[1.1] tracking-tight text-[#132A2E] text-balance">
            {copy.welcomeHeading}
          </h1>

          <p className="text-base sm:text-lg text-[#132A2E]/75 leading-relaxed max-w-xl">
            {copy.welcomeSubheading}
          </p>

          <p className="font-display text-lg font-bold text-[#F97316]">
            “{copy.tagline}”
          </p>

          <div className="flex flex-wrap items-center gap-3 pt-1">
            <button
              type="button"
              onClick={onStartGame}
              className="inline-flex items-center gap-2.5 px-7 py-3.5 rounded-xl bg-[#059669] hover:bg-[#047857] text-white font-semibold text-base shadow-sm transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Gamepad2 className="w-5 h-5" />
              <span>{copy.startPlaying}</span>
              <ArrowRight className="w-4 h-4" />
            </button>

            <button
              type="button"
              onClick={onOpenStudio}
              className="inline-flex items-center gap-2 px-6 py-3.5 rounded-xl bg-[#E6F4F1] hover:bg-[#D1EBE5] text-[#0F766E] font-semibold text-base transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Code2 className="w-5 h-5" />
              <span>{copy.exploreCodeAi}</span>
            </button>
          </div>

          {/* Control & Mascot Preview Strip */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-3">
            <div className="flex items-center gap-3.5 p-3.5 rounded-2xl bg-white border border-[#132A2E]/10">
              <img
                src={heroExplorerImg}
                alt="Tropical Explorer Hero Mascot"
                referrerPolicy="no-referrer"
                className="w-14 h-14 rounded-xl object-cover shrink-0 bg-[#FEF3C7]"
              />
              <div>
                <div className="text-sm font-bold text-[#132A2E]">
                  {language === 'id' ? 'Maskot Petualang' : 'Explorer Hero'}
                </div>
                <div className="text-xs text-[#132A2E]/70 leading-snug">
                  {copy.controlsKeyboard}
                </div>
              </div>
            </div>

            <div className="flex items-center gap-3.5 p-3.5 rounded-2xl bg-white border border-[#132A2E]/10">
              <img
                src={ROBOT_EAGLE_IMG}
                alt="Maskot Robot Eagle Informatika iSTTS"
                className="w-14 h-14 rounded-xl object-contain p-0.5 shrink-0 bg-white border border-[#132A2E]/10"
              />
              <div>
                <div className="text-sm font-bold text-[#132A2E]">Eagle Bot AI</div>
                <div className="text-xs text-[#132A2E]/70 leading-snug">
                  {language === 'id'
                    ? 'Maskot Robot Eagle iSTTS yang siap mengajar & mengubah game!'
                    : 'iSTTS Robot Eagle mascot ready to teach & modify your game!'}
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Visual Showcase */}
        <div className="lg:col-span-6 flex">
          <div className="relative w-full rounded-3xl overflow-hidden border border-[#132A2E]/12 bg-[#E6F4F1] shadow-sm min-h-[340px]">
            <img
              src={tropicalIslandImg}
              alt="Tropical Island Platformer World Artwork"
              referrerPolicy="no-referrer"
              className="w-full h-full object-cover"
            />
            <div className="absolute inset-x-0 bottom-0 p-5 bg-gradient-to-t from-[#132A2E]/85 via-[#132A2E]/45 to-transparent text-white">
              <div className="flex items-center gap-2 text-xs font-medium text-[#FDE047] mb-1">
                <Sparkles className="w-3.5 h-3.5" />
                <span>3 Pulau Tropis · 17 Kontrol Live · CodeMirror 6 · Gemini AI Mentor</span>
              </div>
              <p className="text-sm font-medium text-white/95">
                {copy.controlsTouch}
              </p>
            </div>
          </div>
        </div>
      </main>

      <footer className="max-w-[1360px] w-full mx-auto px-6 py-4 border-t border-[#132A2E]/10 flex flex-wrap items-center justify-between gap-4 text-xs text-[#132A2E]/65">
        <span>Institut Sains dan Teknologi Terpadu Surabaya (iSTTS) · Program Studi Informatika</span>
        <span>Interactive Creative Game Development Playground</span>
      </footer>
    </div>
  );
};
