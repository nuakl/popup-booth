import type {
  BetaFeedbackRatings,
  BetaSessionRecord,
  BetaSummaryData,
} from '../types/game';

interface LocalBetaFeedback extends BetaFeedbackRatings {
  sessionId: string;
  submittedAt: string;
}

interface LocalBetaStore {
  sessions: Record<string, BetaSessionRecord>;
  feedbacks: LocalBetaFeedback[];
}

const LOCAL_BETA_KEY = 'istts_booth_beta_store_v1';

function readLocalStore(): LocalBetaStore {
  if (typeof window === 'undefined') {
    return { sessions: {}, feedbacks: [] };
  }
  try {
    const raw = window.localStorage.getItem(LOCAL_BETA_KEY);
    if (!raw) return { sessions: {}, feedbacks: [] };
    const parsed = JSON.parse(raw) as Partial<LocalBetaStore>;
    return {
      sessions: parsed.sessions && typeof parsed.sessions === 'object' ? parsed.sessions : {},
      feedbacks: Array.isArray(parsed.feedbacks) ? parsed.feedbacks : [],
    };
  } catch {
    return { sessions: {}, feedbacks: [] };
  }
}

function writeLocalStore(store: LocalBetaStore): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(LOCAL_BETA_KEY, JSON.stringify(store));
  } catch {
    // Ignore storage quota issues
  }
}

function saveLocalSession(session: BetaSessionRecord): void {
  const store = readLocalStore();
  store.sessions[session.sessionId] = session;
  writeLocalStore(store);
}

function buildLocalSummary(): BetaSummaryData {
  const store = readLocalStore();
  const sessions = Object.values(store.sessions);
  const feedbacks = store.feedbacks;

  const totalSessions = sessions.length;
  const totalCustomizations = sessions.reduce((s, x) => s + (x.customizationsCount || 0), 0);
  const totalAiRequests = sessions.reduce((s, x) => s + (x.aiRequestsCount || 0), 0);
  const totalSuccessfulCodeApplies = sessions.reduce(
    (s, x) => s + (x.successfulCodeApplies || 0),
    0
  );
  const advancedModeUsers = sessions.filter((x) => x.usedAdvancedMode).length;
  const totalTutorialsCompleted = sessions.reduce(
    (s, x) => s + (x.tutorialsCompleted || 0),
    0
  );
  const averageInteractionSeconds =
    totalSessions > 0
      ? Math.round(
          sessions.reduce((s, x) => s + (x.interactionSeconds || 0), 0) / totalSessions
        )
      : 0;

  const avg = (
    key: keyof Pick<
      LocalBetaFeedback,
      'easeOfUse' | 'gameFun' | 'aiHelpfulness' | 'codingUnderstanding' | 'isttsInterest'
    >
  ) => {
    if (feedbacks.length === 0) return 0;
    const sum = feedbacks.reduce((acc, f) => acc + (Number(f[key]) || 0), 0);
    return Number((sum / feedbacks.length).toFixed(2));
  };

  return {
    totalSessions,
    totalCustomizations,
    totalAiRequests,
    totalSuccessfulCodeApplies,
    advancedModeUsers,
    totalTutorialsCompleted,
    averageInteractionSeconds,
    averageRatings: {
      easeOfUse: avg('easeOfUse'),
      gameFun: avg('gameFun'),
      aiHelpfulness: avg('aiHelpfulness'),
      codingUnderstanding: avg('codingUnderstanding'),
      isttsInterest: avg('isttsInterest'),
    },
    feedbackCount: feedbacks.length,
  };
}

function csvSafeCell(val: string | number | boolean): string {
  const str = String(val ?? '');
  const sanitized = /^[=+\-@\t\r]/.test(str) ? `'${str}` : str;
  return `"${sanitized.replace(/"/g, '""')}"`;
}

export async function syncBetaSession(session: BetaSessionRecord): Promise<void> {
  saveLocalSession(session);
  try {
    await fetch('/api/beta/session', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(session),
    });
  } catch {
    // Non-blocking telemetry sync
  }
}

export async function submitBetaFeedback(
  sessionId: string,
  ratings: BetaFeedbackRatings
): Promise<boolean> {
  const localStore = readLocalStore();
  localStore.feedbacks.push({
    ...ratings,
    notes: ratings.consentToShareNotes ? ratings.notes : '',
    sessionId,
    submittedAt: new Date().toISOString(),
  });
  writeLocalStore(localStore);

  try {
    const res = await fetch('/api/beta/feedback', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ sessionId, ...ratings }),
    });
    const contentType = res.headers.get('content-type') || '';
    if (res.ok && contentType.includes('application/json')) {
      return true;
    }
    // Static hosting (GitHub Pages): localStorage already persisted the feedback
    return true;
  } catch {
    return true;
  }
}

export async function fetchBetaSummary(): Promise<BetaSummaryData | null> {
  try {
    const res = await fetch('/api/beta/summary');
    const contentType = res.headers.get('content-type') || '';
    if (res.ok && contentType.includes('application/json')) {
      return (await res.json()) as BetaSummaryData;
    }
    return buildLocalSummary();
  } catch {
    return buildLocalSummary();
  }
}

export async function exportBetaCsv(currentSession: BetaSessionRecord): Promise<void> {
  saveLocalSession(currentSession);

  try {
    const res = await fetch('/api/beta/export.csv');
    const contentType = res.headers.get('content-type') || '';
    if (res.ok && contentType.includes('text/csv')) {
      const blob = await res.blob();
      triggerCsvDownload(blob);
      return;
    }
  } catch {
    // Fallback to client-side CSV export on static hosting
  }

  const store = readLocalStore();
  const feedbackBySession = new Map<string, LocalBetaFeedback>();
  for (const fb of store.feedbacks) {
    feedbackBySession.set(fb.sessionId, fb);
  }

  const headers = [
    'sessionId',
    'startedAt',
    'language',
    'interactionSeconds',
    'customizationsCount',
    'aiRequestsCount',
    'successfulCodeApplies',
    'usedAdvancedMode',
    'tutorialsCompleted',
    'highestLevelReached',
    'highestScore',
    'easeOfUse',
    'gameFun',
    'aiHelpfulness',
    'codingUnderstanding',
    'isttsInterest',
    'notes',
  ];

  const rows = [headers.join(',')];
  const seenSessions = new Set<string>();

  for (const s of Object.values(store.sessions)) {
    seenSessions.add(s.sessionId);
    const fb = feedbackBySession.get(s.sessionId);
    rows.push(
      [
        csvSafeCell(s.sessionId),
        csvSafeCell(s.startedAt),
        csvSafeCell(s.language),
        csvSafeCell(s.interactionSeconds),
        csvSafeCell(s.customizationsCount),
        csvSafeCell(s.aiRequestsCount),
        csvSafeCell(s.successfulCodeApplies),
        csvSafeCell(s.usedAdvancedMode),
        csvSafeCell(s.tutorialsCompleted),
        csvSafeCell(s.highestLevelReached),
        csvSafeCell(s.highestScore),
        csvSafeCell(fb ? fb.easeOfUse : ''),
        csvSafeCell(fb ? fb.gameFun : ''),
        csvSafeCell(fb ? fb.aiHelpfulness : ''),
        csvSafeCell(fb ? fb.codingUnderstanding : ''),
        csvSafeCell(fb ? fb.isttsInterest : ''),
        csvSafeCell(fb ? fb.notes : ''),
      ].join(',')
    );
  }

  for (const fb of store.feedbacks) {
    if (seenSessions.has(fb.sessionId)) continue;
    rows.push(
      [
        csvSafeCell(fb.sessionId),
        csvSafeCell(fb.submittedAt),
        csvSafeCell('id'),
        csvSafeCell(0),
        csvSafeCell(0),
        csvSafeCell(0),
        csvSafeCell(0),
        csvSafeCell(false),
        csvSafeCell(0),
        csvSafeCell(1),
        csvSafeCell(0),
        csvSafeCell(fb.easeOfUse),
        csvSafeCell(fb.gameFun),
        csvSafeCell(fb.aiHelpfulness),
        csvSafeCell(fb.codingUnderstanding),
        csvSafeCell(fb.isttsInterest),
        csvSafeCell(fb.notes),
      ].join(',')
    );
  }

  const blob = new Blob([rows.join('\n')], { type: 'text/csv;charset=utf-8;' });
  triggerCsvDownload(blob);
}

function triggerCsvDownload(blob: Blob): void {
  if (typeof window === 'undefined') return;
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = 'istts_booth_beta_testing.csv';
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}
