import type { Language } from '../types/game';

interface VoiceCallbacks {
  onStart?: () => void;
  onEnd?: () => void;
}

class VoiceService {
  private currentUtterance: SpeechSynthesisUtterance | null = null;
  private currentAudio: HTMLAudioElement | null = null;
  private audioCancelFlag = false;
  private serverTtsUnavailable = false;
  private enabled = true;
  private paused = false;

  constructor() {
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.getVoices();
    }
  }

  isTtsSupported(): boolean {
    return typeof window !== 'undefined';
  }

  isSttSupported(): boolean {
    if (typeof window === 'undefined') return false;
    const win = window as unknown as {
      SpeechRecognition?: unknown;
      webkitSpeechRecognition?: unknown;
    };
    return Boolean(win.SpeechRecognition || win.webkitSpeechRecognition);
  }

  setEnabled(val: boolean) {
    this.enabled = val;
    if (!val) {
      this.stop();
    }
  }

  isEnabled(): boolean {
    return this.enabled;
  }

  private pickBrowserVoice(lang: Language): SpeechSynthesisVoice | null {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) return null;
    const voices = window.speechSynthesis.getVoices();
    if (!voices.length) return null;

    if (lang === 'id') {
      const idVoices = voices.filter((v) => {
        const l = v.lang.toLowerCase().replace('_', '-');
        const name = v.name.toLowerCase();
        return (
          l === 'id' ||
          l.startsWith('id-') ||
          l === 'in' ||
          l.startsWith('in-') ||
          name.includes('indonesia')
        );
      });
      // Prefer male Indonesian voices if available
      const maleId = idVoices.find((v) =>
        /ardi|andika|male|pria|laki/i.test(v.name)
      );
      return maleId || idVoices[0] || null;
    }

    const enVoices = voices.filter((v) => v.lang.toLowerCase().startsWith('en'));
    const maleEn = enVoices.find((v) =>
      /andrew|guy|david|mark|daniel|ryan|male/i.test(v.name)
    );
    return maleEn || enVoices[0] || voices[0] || null;
  }

  private splitIntoChunks(text: string, maxLen = 175): string[] {
    const sentences = text.split(/(?<=[.!?])\s+/);
    const chunks: string[] = [];
    let current = '';

    for (const sentence of sentences) {
      if (sentence.length > maxLen) {
        if (current) {
          chunks.push(current.trim());
          current = '';
        }
        const words = sentence.split(/\s+/);
        for (const w of words) {
          if ((current + ' ' + w).trim().length > maxLen) {
            if (current) chunks.push(current.trim());
            current = w;
          } else {
            current = (current + ' ' + w).trim();
          }
        }
      } else if ((current + ' ' + sentence).trim().length > maxLen) {
        if (current) chunks.push(current.trim());
        current = sentence;
      } else {
        current = (current + ' ' + sentence).trim();
      }
    }
    if (current) chunks.push(current.trim());
    return chunks.filter(Boolean);
  }

  private async playServerMaleTts(
    text: string,
    lang: Language,
    callbacks?: VoiceCallbacks
  ): Promise<boolean> {
    if (this.serverTtsUnavailable) return false;
    const chunks = this.splitIntoChunks(text, 175);
    if (!chunks.length) return false;

    this.audioCancelFlag = false;
    this.paused = false;
    let playedAny = false;
    let notifiedStart = false;

    for (const chunk of chunks) {
      if (this.audioCancelFlag || !this.enabled) break;
      const url = `/api/tts?lang=${encodeURIComponent(lang)}&text=${encodeURIComponent(chunk)}`;

      const ok = await new Promise<boolean>((resolve) => {
        const audio = new Audio(url);
        this.currentAudio = audio;
        audio.onplaying = () => {
          if (!notifiedStart) {
            notifiedStart = true;
            callbacks?.onStart?.();
          }
        };
        audio.onended = () => {
          this.currentAudio = null;
          resolve(true);
        };
        audio.onerror = () => {
          this.currentAudio = null;
          if (!playedAny) {
            this.serverTtsUnavailable = true;
          }
          resolve(false);
        };
        audio.play().catch(() => {
          this.currentAudio = null;
          resolve(false);
        });
      });

      if (!ok) {
        break;
      }
      playedAny = true;
    }

    this.currentAudio = null;
    this.paused = false;
    if (notifiedStart) {
      callbacks?.onEnd?.();
    }
    return playedAny;
  }

  private speakBrowserFallback(text: string, lang: Language, callbacks?: VoiceCallbacks) {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
    const matchedVoice = this.pickBrowserVoice(lang);
    if (lang === 'id' && !matchedVoice) return;

    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = lang === 'id' ? 'id-ID' : 'en-US';
    utterance.rate = 1.0;
    utterance.pitch = 0.85; // Deeper male-friendly tone if using browser synthesis
    if (matchedVoice) {
      utterance.voice = matchedVoice;
    }

    utterance.onstart = () => {
      this.paused = false;
      callbacks?.onStart?.();
    };
    utterance.onend = () => {
      this.paused = false;
      this.currentUtterance = null;
      callbacks?.onEnd?.();
    };
    utterance.onerror = () => {
      this.paused = false;
      this.currentUtterance = null;
      callbacks?.onEnd?.();
    };

    this.currentUtterance = utterance;
    window.speechSynthesis.speak(utterance);
  }

  speak(text: string, lang: Language, callbacks?: VoiceCallbacks) {
    if (!this.enabled || !text.trim()) return;
    this.stop();

    const cleanText = text
      .replace(/```[\s\S]*?```/g, '')
      .replace(/[*_`#"]/g, '')
      .trim();

    if (!cleanText) return;

    // Prefer server-side realistic male neural/shaped Indonesian & English voice,
    // falling back to browser SpeechSynthesis only if offline/unavailable.
    void this.playServerMaleTts(cleanText, lang, callbacks).then((played) => {
      if (!played && !this.audioCancelFlag && this.enabled) {
        this.speakBrowserFallback(cleanText, lang, callbacks);
      }
    });
  }

  pauseOrResume(): 'paused' | 'resumed' | 'idle' {
    if (this.currentAudio) {
      if (this.paused) {
        this.currentAudio.play().catch(() => {});
        this.paused = false;
        return 'resumed';
      } else {
        this.currentAudio.pause();
        this.paused = true;
        return 'paused';
      }
    }

    if (typeof window === 'undefined' || !('speechSynthesis' in window) || !this.currentUtterance) {
      return 'idle';
    }
    if (this.paused) {
      window.speechSynthesis.resume();
      this.paused = false;
      return 'resumed';
    } else {
      window.speechSynthesis.pause();
      this.paused = true;
      return 'paused';
    }
  }

  stop() {
    this.audioCancelFlag = true;
    if (this.currentAudio) {
      this.currentAudio.pause();
      this.currentAudio.src = '';
      this.currentAudio = null;
    }
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }
    this.paused = false;
    this.currentUtterance = null;
  }

  listenOnce(
    lang: Language,
    onResult: (transcript: string) => void,
    onError: (msg: string) => void,
    onEnd: () => void
  ): () => void {
    const win = window as unknown as {
      SpeechRecognition?: new () => {
        lang: string;
        interimResults: boolean;
        maxAlternatives: number;
        onresult: (e: { results: { [k: number]: { [k: number]: { transcript: string } } } }) => void;
        onerror: (e: { error: string }) => void;
        onend: () => void;
        start: () => void;
        stop: () => void;
      };
      webkitSpeechRecognition?: new () => {
        lang: string;
        interimResults: boolean;
        maxAlternatives: number;
        onresult: (e: { results: { [k: number]: { [k: number]: { transcript: string } } } }) => void;
        onerror: (e: { error: string }) => void;
        onend: () => void;
        start: () => void;
        stop: () => void;
      };
    };

    const Rec = win.SpeechRecognition || win.webkitSpeechRecognition;
    if (!Rec) {
      onError(
        lang === 'id'
          ? 'Browser ini belum mendukung pengenalan suara.'
          : 'Speech recognition is not supported in this browser.'
      );
      onEnd();
      return () => {};
    }

    const recognition = new Rec();
    recognition.lang = lang === 'id' ? 'id-ID' : 'en-US';
    recognition.interimResults = false;
    recognition.maxAlternatives = 1;

    recognition.onresult = (event) => {
      const text = event.results?.[0]?.[0]?.transcript;
      if (text) onResult(text);
    };
    recognition.onerror = (e) => {
      onError(e.error || 'Voice input error');
    };
    recognition.onend = () => {
      onEnd();
    };

    recognition.start();
    return () => {
      try {
        recognition.stop();
      } catch {
        // ignore
      }
    };
  }
}

export const voiceService = new VoiceService();
