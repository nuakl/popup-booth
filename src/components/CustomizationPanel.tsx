import React from 'react';
import { Check, RotateCcw, Sliders } from 'lucide-react';
import type { GameConfig, GameDifficulty, GameSwitches, Language, WorldTheme } from '../types/game';
import { UI_COPY } from '../i18n/translations';

interface CustomizationPanelProps {
  config: GameConfig;
  language: Language;
  hasPendingChanges: boolean;
  onUpdateConfig: (updater: (prev: GameConfig) => GameConfig) => void;
  onApplyChanges: () => void;
  onResetDefault: () => void;
}

interface SwitchItem {
  key: keyof GameSwitches;
  labelId: string;
  labelEn: string;
  group: 'world' | 'gameplay' | 'visual';
}

const SWITCH_ITEMS: SwitchItem[] = [
  // World & Weather
  { key: 'dayNight', labelId: 'Mode Malam (Day/Night)', labelEn: 'Night Mode (Day/Night)', group: 'world' },
  { key: 'rain', labelId: 'Hujan Tropis', labelEn: 'Rain', group: 'world' },
  { key: 'tropicalStorm', labelId: 'Badai Tropis', labelEn: 'Tropical Storm', group: 'world' },
  { key: 'fog', labelId: 'Kabut Pulau', labelEn: 'Fog', group: 'world' },
  { key: 'waterfall', labelId: 'Air Terjun', labelEn: 'Waterfall', group: 'world' },
  // Gameplay & Physics
  { key: 'movingPlatforms', labelId: 'Platform Bergerak', labelEn: 'Moving Platforms', group: 'gameplay' },
  { key: 'doubleJump', labelId: 'Double Jump', labelEn: 'Double Jump', group: 'gameplay' },
  { key: 'infiniteHealth', labelId: 'Nyawa Tak Terbatas', labelEn: 'Infinite Health', group: 'gameplay' },
  { key: 'enemySpawn', labelId: 'Munculkan Musuh', labelEn: 'Enemy Spawn', group: 'gameplay' },
  { key: 'collectibles', labelId: 'Item Buah & Koin', labelEn: 'Collectible Items', group: 'gameplay' },
  { key: 'speedBoost', labelId: 'Speed Boost', labelEn: 'Speed Boost', group: 'gameplay' },
  { key: 'underwaterMode', labelId: 'Mode Bawah Air', labelEn: 'Underwater Mode', group: 'gameplay' },
  // Visual & Audio
  { key: 'characterGlow', labelId: 'Aura Karakter', labelEn: 'Character Glow', group: 'visual' },
  { key: 'particles', labelId: 'Efek Partikel', labelEn: 'Particle Effects', group: 'visual' },
  { key: 'backgroundAnimation', labelId: 'Animasi Latar', labelEn: 'Background Animation', group: 'visual' },
  { key: 'music', labelId: 'Musik Tropis', labelEn: 'Music', group: 'visual' },
  { key: 'sfx', labelId: 'Efek Suara (SFX)', labelEn: 'Sound Effects', group: 'visual' },
];

export const CustomizationPanel: React.FC<CustomizationPanelProps> = ({
  config,
  language,
  hasPendingChanges,
  onUpdateConfig,
  onApplyChanges,
  onResetDefault,
}) => {
  const copy = UI_COPY[language];

  const toggleSwitch = (key: keyof GameSwitches) => {
    onUpdateConfig((prev) => ({
      ...prev,
      switches: {
        ...prev.switches,
        [key]: !prev.switches[key],
      },
    }));
  };

  const renderGroup = (group: 'world' | 'gameplay' | 'visual', title: string) => {
    const items = SWITCH_ITEMS.filter((s) => s.group === group);
    return (
      <div className="space-y-2">
        <h4 className="text-xs font-bold text-[#0F766E] tracking-wide">{title}</h4>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-1 xl:grid-cols-2 gap-2">
          {items.map((item) => {
            const checked = config.switches[item.key];
            return (
              <button
                key={item.key}
                type="button"
                role="switch"
                aria-checked={checked}
                onClick={() => toggleSwitch(item.key)}
                className={`flex items-center justify-between gap-2 px-3 py-2.5 rounded-xl border text-left transition-colors cursor-pointer ${
                  checked
                    ? 'bg-[#E6F4F1] border-[#0D9488]/40 text-[#132A2E]'
                    : 'bg-white border-[#132A2E]/12 text-[#132A2E]/75 hover:bg-[#F4FAF8]'
                }`}
              >
                <span className="text-xs font-semibold truncate">
                  {language === 'id' ? item.labelId : item.labelEn}
                </span>
                <span
                  className={`relative inline-flex h-5 w-9 shrink-0 rounded-full transition-colors ${
                    checked ? 'bg-[#0D9488]' : 'bg-[#CBD5E1]'
                  }`}
                >
                  <span
                    className={`inline-block h-4 w-4 transform rounded-full bg-white shadow transition-transform mt-0.5 ${
                      checked ? 'translate-x-4.5' : 'translate-x-0.5'
                    }`}
                  />
                </span>
              </button>
            );
          })}
        </div>
      </div>
    );
  };

  const difficultyLabel = (d: GameDifficulty) => {
    if (d === 1) return language === 'id' ? '1 · Mudah' : '1 · Easy';
    if (d === 3) return language === 'id' ? '3 · Sulit' : '3 · Hard';
    return language === 'id' ? '2 · Normal' : '2 · Normal';
  };

  return (
    <aside className="bg-white border border-[#132A2E]/12 rounded-2xl p-4 sm:p-5 flex flex-col gap-5 shadow-sm">
      <div className="flex items-start justify-between gap-3">
        <div>
          <h3 className="font-display text-lg font-bold text-[#132A2E] flex items-center gap-2">
            <Sliders className="w-4 h-4 text-[#0D9488]" />
            <span>{copy.customizeTitle}</span>
          </h3>
          <p className="text-xs text-[#132A2E]/70 mt-0.5">{copy.customizeSubtitle}</p>
        </div>
      </div>

      {/* Action Buttons: Apply Changes & Reset to Default */}
      <div className="flex items-center gap-2">
        <button
          type="button"
          onClick={onApplyChanges}
          className={`flex-1 inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl text-xs font-bold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
            hasPendingChanges
              ? 'bg-[#F97316] hover:bg-[#EA580C] text-white'
              : 'bg-[#0D9488] hover:bg-[#0F766E] text-white'
          }`}
        >
          <Check className="w-4 h-4" />
          <span>{copy.applyChanges}</span>
        </button>

        <button
          type="button"
          onClick={onResetDefault}
          className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2.5 rounded-xl bg-[#F4FAF8] hover:bg-[#E6F4F1] border border-[#132A2E]/12 text-[#132A2E] text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          <RotateCcw className="w-3.5 h-3.5" />
          <span>{copy.resetDefault}</span>
        </button>
      </div>

      {/* 5 Core Sliders */}
      <div className="space-y-3 pt-1 border-t border-[#132A2E]/10">
        <h4 className="text-xs font-bold text-[#0F766E] tracking-wide">{copy.slidersGroup}</h4>

        {/* Player Speed */}
        <label className="block space-y-1">
          <div className="flex justify-between text-xs font-semibold">
            <span>{language === 'id' ? 'Kecepatan Pemain (Player Speed)' : 'Player Speed'}</span>
            <span className="font-mono tabular-nums text-[#0F766E]">
              {config.playerSpeed.toFixed(1)} px/f
            </span>
          </div>
          <input
            type="range"
            min={2}
            max={12}
            step={0.2}
            value={config.playerSpeed}
            onChange={(e) =>
              onUpdateConfig((prev) => ({ ...prev, playerSpeed: parseFloat(e.target.value) }))
            }
            className="w-full accent-[#0D9488] cursor-pointer"
          />
        </label>

        {/* Jump Height */}
        <label className="block space-y-1">
          <div className="flex justify-between text-xs font-semibold">
            <span>{language === 'id' ? 'Tinggi Lompatan (Jump Height)' : 'Jump Height'}</span>
            <span className="font-mono tabular-nums text-[#0F766E]">
              {config.jumpForce.toFixed(1)} force
            </span>
          </div>
          <input
            type="range"
            min={6}
            max={22}
            step={0.5}
            value={config.jumpForce}
            onChange={(e) =>
              onUpdateConfig((prev) => ({ ...prev, jumpForce: parseFloat(e.target.value) }))
            }
            className="w-full accent-[#0D9488] cursor-pointer"
          />
        </label>

        {/* Gravity */}
        <label className="block space-y-1">
          <div className="flex justify-between text-xs font-semibold">
            <span>{language === 'id' ? 'Gravitasi (Gravity)' : 'Gravity'}</span>
            <span className="font-mono tabular-nums text-[#0F766E]">
              {config.gravity.toFixed(2)} g
            </span>
          </div>
          <input
            type="range"
            min={0.2}
            max={1.2}
            step={0.05}
            value={config.gravity}
            onChange={(e) =>
              onUpdateConfig((prev) => ({ ...prev, gravity: parseFloat(e.target.value) }))
            }
            className="w-full accent-[#0D9488] cursor-pointer"
          />
        </label>

        {/* Enemy Count */}
        <label className="block space-y-1">
          <div className="flex justify-between text-xs font-semibold">
            <span>{language === 'id' ? 'Jumlah Musuh (Enemy Count)' : 'Enemy Count'}</span>
            <span className="font-mono tabular-nums text-[#0F766E]">{config.enemyCount}</span>
          </div>
          <input
            type="range"
            min={0}
            max={12}
            step={1}
            value={config.enemyCount}
            onChange={(e) =>
              onUpdateConfig((prev) => ({ ...prev, enemyCount: parseInt(e.target.value, 10) }))
            }
            className="w-full accent-[#F97316] cursor-pointer"
          />
        </label>

        {/* Game Difficulty */}
        <label className="block space-y-1">
          <div className="flex justify-between text-xs font-semibold">
            <span>{language === 'id' ? 'Tingkat Kesulitan (Difficulty)' : 'Game Difficulty'}</span>
            <span className="font-mono tabular-nums text-[#0F766E]">
              {difficultyLabel(config.gameDifficulty)}
            </span>
          </div>
          <input
            type="range"
            min={1}
            max={3}
            step={1}
            value={config.gameDifficulty}
            onChange={(e) =>
              onUpdateConfig((prev) => ({
                ...prev,
                gameDifficulty: parseInt(e.target.value, 10) as GameDifficulty,
              }))
            }
            className="w-full accent-[#F97316] cursor-pointer"
          />
        </label>

        {/* Quick World Theme Selector */}
        <div className="pt-1 flex items-center justify-between gap-2">
          <span className="text-xs font-semibold">
            {language === 'id' ? 'Tema Dunia' : 'World Theme'}
          </span>
          <div className="flex items-center gap-1 p-1 bg-[#F4FAF8] rounded-lg">
            {(['tropical', 'snow', 'sunset'] as WorldTheme[]).map((theme) => (
              <button
                key={theme}
                type="button"
                onClick={() => onUpdateConfig((prev) => ({ ...prev, worldTheme: theme }))}
                className={`px-2.5 py-1 rounded-md text-xs font-semibold capitalize transition-colors cursor-pointer ${
                  config.worldTheme === theme
                    ? 'bg-white text-[#0F766E] shadow-sm'
                    : 'text-[#132A2E]/65 hover:text-[#132A2E]'
                }`}
              >
                {theme}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* 17 Switches in Clean Groups */}
      <div className="space-y-4 pt-2 border-t border-[#132A2E]/10 max-h-[420px] overflow-y-auto pr-1">
        {renderGroup('world', copy.worldWeatherGroup)}
        {renderGroup('gameplay', copy.gameplayPhysicsGroup)}
        {renderGroup('visual', copy.visualAudioGroup)}
      </div>
    </aside>
  );
};
