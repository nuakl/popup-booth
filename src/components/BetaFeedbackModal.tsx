import React, { useEffect, useState } from 'react';
import { BarChart3, CheckCircle2, Download, Star, X } from 'lucide-react';
import { exportBetaCsv, fetchBetaSummary, submitBetaFeedback } from '../services/betaService';
import type {
  BetaFeedbackRatings,
  BetaSessionRecord,
  BetaSummaryData,
  Language,
} from '../types/game';
import { UI_COPY } from '../i18n/translations';

interface BetaFeedbackModalProps {
  isOpen: boolean;
  language: Language;
  currentSession: BetaSessionRecord;
  onClose: () => void;
}

export const BetaFeedbackModal: React.FC<BetaFeedbackModalProps> = ({
  isOpen,
  language,
  currentSession,
  onClose,
}) => {
  const copy = UI_COPY[language];
  const [summary, setSummary] = useState<BetaSummaryData | null>(null);
  const [submitted, setSubmitted] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [ratings, setRatings] = useState<BetaFeedbackRatings>({
    easeOfUse: 5,
    gameFun: 5,
    aiHelpfulness: 5,
    codingUnderstanding: 5,
    isttsInterest: 5,
    consentToShareNotes: false,
    notes: '',
  });

  useEffect(() => {
    if (isOpen) {
      fetchBetaSummary().then((data) => {
        if (data) setSummary(data);
      });
    }
  }, [isOpen, submitted]);

  if (!isOpen) return null;

  const ratingCriteria: {
    key: 'easeOfUse' | 'gameFun' | 'aiHelpfulness' | 'codingUnderstanding' | 'isttsInterest';
    labelId: string;
    labelEn: string;
  }[] = [
    { key: 'easeOfUse', labelId: 'Kemudahan Penggunaan', labelEn: 'Ease of Use' },
    { key: 'gameFun', labelId: 'Keseruan Game Tropis', labelEn: 'Game Fun Factor' },
    { key: 'aiHelpfulness', labelId: 'Manfaat AI Coding Mentor', labelEn: 'AI Mentor Helpfulness' },
    { key: 'codingUnderstanding', labelId: 'Pemahaman Programming', labelEn: 'Programming Understanding' },
    { key: 'isttsInterest', labelId: 'Ketertarikan Belajar Informatika iSTTS', labelEn: 'Interest in Studying Informatics at iSTTS' },
  ];

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);
    const ok = await submitBetaFeedback(currentSession.sessionId, ratings);
    setIsSubmitting(false);
    if (ok) {
      setSubmitted(true);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-[#132A2E]/60 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto">
      <div className="bg-[#FFFDF7] border border-[#132A2E]/15 rounded-3xl max-w-4xl w-full p-6 shadow-xl my-6">
        {/* Header */}
        <div className="flex items-start justify-between gap-4 pb-4 border-b border-[#132A2E]/10">
          <div>
            <h2 className="font-display text-2xl font-bold text-[#132A2E] flex items-center gap-2">
              <BarChart3 className="w-6 h-6 text-[#0D9488]" />
              <span>{copy.betaTitle}</span>
            </h2>
            <p className="text-sm text-[#132A2E]/70 mt-0.5">{copy.betaSubtitle}</p>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => exportBetaCsv(currentSession)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#0F766E] hover:bg-[#0D9488] text-white text-xs font-bold transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Download className="w-4 h-4" />
              <span>{copy.exportCsv}</span>
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close modal"
              className="p-2 rounded-xl bg-[#F4FAF8] hover:bg-[#E6F4F1] text-[#132A2E] cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Inspirational Closing Banner */}
        <div className="mt-4 p-4 rounded-2xl bg-[#E6F4F1] border border-[#0D9488]/25 flex items-center gap-3.5">
          <img
            src={`${import.meta.env.BASE_URL}assets/aistudio/image_ed8e264f.png`}
            alt="Maskot Robot Eagle Informatika iSTTS"
            className="w-12 h-12 rounded-xl object-contain bg-white border border-[#0D9488]/20 p-0.5 shrink-0"
          />
          <p className="font-display text-base font-bold text-[#0F766E]">
            {copy.closingMessage}
          </p>
        </div>

        {/* Live Telemetry Summary Grid */}
        <div className="mt-5 grid grid-cols-2 sm:grid-cols-4 gap-3">
          <div className="p-3.5 rounded-2xl bg-white border border-[#132A2E]/10">
            <div className="text-xs text-[#132A2E]/65">
              {language === 'id' ? 'Total Sesi Booth' : 'Total Sessions'}
            </div>
            <div className="font-mono tabular-nums text-2xl font-bold text-[#132A2E] mt-1">
              {summary?.totalSessions ?? 1}
            </div>
          </div>
          <div className="p-3.5 rounded-2xl bg-white border border-[#132A2E]/10">
            <div className="text-xs text-[#132A2E]/65">
              {language === 'id' ? 'Interaksi Kustomisasi' : 'Customizations'}
            </div>
            <div className="font-mono tabular-nums text-2xl font-bold text-[#0D9488] mt-1">
              {summary?.totalCustomizations ?? currentSession.customizationsCount}
            </div>
          </div>
          <div className="p-3.5 rounded-2xl bg-white border border-[#132A2E]/10">
            <div className="text-xs text-[#132A2E]/65">
              {language === 'id' ? 'Permintaan AI & Kode' : 'AI & Code Applies'}
            </div>
            <div className="font-mono tabular-nums text-2xl font-bold text-[#F97316] mt-1">
              {summary?.totalAiRequests ?? currentSession.aiRequestsCount} /{' '}
              {summary?.totalSuccessfulCodeApplies ?? currentSession.successfulCodeApplies}
            </div>
          </div>
          <div className="p-3.5 rounded-2xl bg-white border border-[#132A2E]/10">
            <div className="text-xs text-[#132A2E]/65">
              {language === 'id' ? 'Waktu Sesi Ini' : 'Current Session Time'}
            </div>
            <div className="font-mono tabular-nums text-2xl font-bold text-[#0284C7] mt-1">
              {currentSession.interactionSeconds}s
            </div>
          </div>
        </div>

        <div className="mt-3 text-xs text-[#132A2E]/70 flex flex-wrap gap-3">
          <span>
            {language === 'id' ? 'Pengguna Advanced Mode:' : 'Advanced Mode Users:'}{' '}
            <strong className="font-mono tabular-nums">
              {summary?.advancedModeUsers ?? (currentSession.usedAdvancedMode ? 1 : 0)}
            </strong>
          </span>
          <span aria-hidden="true">·</span>
          <span>
            {language === 'id' ? 'Tutorial Selesai:' : 'Tutorials Completed:'}{' '}
            <strong className="font-mono tabular-nums">
              {summary?.totalTutorialsCompleted ?? currentSession.tutorialsCompleted}
            </strong>
          </span>
          <span aria-hidden="true">·</span>
          <span>
            {language === 'id' ? 'Rata-rata Durasi:' : 'Avg Duration:'}{' '}
            <strong className="font-mono tabular-nums">
              {summary?.averageInteractionSeconds ?? currentSession.interactionSeconds}s
            </strong>
          </span>
        </div>

        {/* Visitor 1-5 Feedback Form */}
        <div className="mt-6 pt-5 border-t border-[#132A2E]/10">
          {submitted ? (
            <div className="p-5 rounded-2xl bg-emerald-50 border border-emerald-200 flex items-center gap-3 text-emerald-900">
              <CheckCircle2 className="w-6 h-6 text-emerald-600 shrink-0" />
              <p className="text-sm font-semibold">{copy.feedbackThanks}</p>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-4">
              <h3 className="font-display text-lg font-bold text-[#132A2E]">
                {language === 'id'
                  ? 'Beri Penilaian (Skala 1–5)'
                  : 'Rate Your Experience (1–5 Scale)'}
              </h3>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {ratingCriteria.map((criterion) => {
                  const val = ratings[criterion.key];
                  return (
                    <div
                      key={criterion.key}
                      className="flex items-center justify-between gap-3 p-3 rounded-xl bg-white border border-[#132A2E]/10"
                    >
                      <span className="text-xs font-semibold text-[#132A2E]">
                        {language === 'id' ? criterion.labelId : criterion.labelEn}
                      </span>
                      <div className="flex items-center gap-1 shrink-0">
                        {[1, 2, 3, 4, 5].map((star) => (
                          <button
                            key={star}
                            type="button"
                            onClick={() =>
                              setRatings((prev) => ({ ...prev, [criterion.key]: star }))
                            }
                            aria-label={`${criterion.labelEn} ${star}`}
                            className="p-1 cursor-pointer"
                          >
                            <Star
                              className={`w-4 h-4 transition-colors ${
                                star <= val
                                  ? 'text-amber-400 fill-amber-400'
                                  : 'text-slate-300'
                              }`}
                            />
                          </button>
                        ))}
                      </div>
                    </div>
                  );
                })}
              </div>

              <div className="space-y-2">
                <label className="flex items-center gap-2 text-xs text-[#132A2E]/80 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={ratings.consentToShareNotes}
                    onChange={(e) =>
                      setRatings((prev) => ({
                        ...prev,
                        consentToShareNotes: e.target.checked,
                      }))
                    }
                    className="rounded accent-[#0D9488]"
                  />
                  <span>
                    {language === 'id'
                      ? 'Saya setuju menyimpan saran singkat secara anonim (tanpa data pribadi).'
                      : 'I consent to anonymously storing my brief feedback note (no personal data collected).'}
                  </span>
                </label>

                {ratings.consentToShareNotes && (
                  <textarea
                    rows={2}
                    maxLength={280}
                    value={ratings.notes}
                    onChange={(e) =>
                      setRatings((prev) => ({ ...prev, notes: e.target.value }))
                    }
                    placeholder={
                      language === 'id'
                        ? 'Tulis kesan atau saranmu di sini (opsional)...'
                        : 'Share your thoughts or suggestions (optional)...'
                    }
                    className="w-full px-3.5 py-2.5 rounded-xl bg-white border border-[#132A2E]/15 text-sm focus:outline-none focus:ring-2 focus:ring-[#0D9488]"
                  />
                )}
              </div>

              <div className="flex justify-end">
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="px-6 py-2.5 rounded-xl bg-[#F97316] hover:bg-[#EA580C] text-white font-bold text-sm transition-colors cursor-pointer disabled:opacity-50"
                >
                  {copy.submitFeedback}
                </button>
              </div>
            </form>
          )}
        </div>
      </div>
    </div>
  );
};
