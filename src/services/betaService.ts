import type {
  BetaFeedbackRatings,
  BetaSessionRecord,
  BetaSummaryData,
} from '../types/game';

export async function syncBetaSession(session: BetaSessionRecord): Promise<void> {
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
  try {
    const res = await fetch('/api/beta/feedback', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ sessionId, ...ratings }),
    });
    return res.ok;
  } catch {
    return false;
  }
}

export async function fetchBetaSummary(): Promise<BetaSummaryData | null> {
  try {
    const res = await fetch('/api/beta/summary');
    if (!res.ok) return null;
    return (await res.json()) as BetaSummaryData;
  } catch {
    return null;
  }
}
