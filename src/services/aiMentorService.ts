import { buildDemoMentorResponse } from '../data/demoMentorResponses';
import type { Language, MentorActionMode, MentorProposal } from '../types/game';

export interface MentorApiResult {
  proposal: MentorProposal;
  isDemoFallback: boolean;
  fallbackReason?: string;
}

export async function askAiMentor(params: {
  prompt: string;
  currentCode: string;
  previousCode?: string;
  language: Language;
  mode: MentorActionMode;
}): Promise<MentorApiResult> {
  let fallbackReason: string | undefined;

  try {
    const res = await fetch('/api/ai/mentor', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(params),
    });

    if (!res.ok) {
      try {
        const errBody = (await res.json()) as { error?: string };
        if (typeof errBody.error === 'string' && errBody.error.trim()) {
          fallbackReason = errBody.error.trim();
        }
      } catch {
        // ignore JSON parse failure
      }
      throw new Error(fallbackReason || `HTTP ${res.status}`);
    }

    const data = (await res.json()) as {
      proposal?: MentorProposal;
      isDemoFallback?: boolean;
    };

    if (!data.proposal || typeof data.proposal.explanation !== 'string') {
      throw new Error('Malformed mentor response');
    }

    return {
      proposal: data.proposal,
      isDemoFallback: Boolean(data.isDemoFallback),
    };
  } catch {
    return {
      proposal: buildDemoMentorResponse(
        params.prompt,
        params.currentCode,
        params.language,
        params.mode
      ),
      isDemoFallback: true,
      fallbackReason,
    };
  }
}
