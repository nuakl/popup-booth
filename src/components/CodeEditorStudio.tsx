import React, { useEffect, useMemo, useRef, useState } from 'react';
import { EditorState, StateEffect, StateField } from '@codemirror/state';
import { Decoration, type DecorationSet, EditorView, keymap, lineNumbers } from '@codemirror/view';
import { defaultKeymap, history, historyKeymap, redo, undo } from '@codemirror/commands';
import { javascript } from '@codemirror/lang-javascript';
import { HighlightStyle, syntaxHighlighting } from '@codemirror/language';
import { tags } from '@lezer/highlight';
import {
  AlertTriangle,
  CheckCircle2,
  Code2,
  GitCompare,
  History,
  Play,
  Redo2,
  RotateCcw,
  Undo2,
  Volume2,
  X,
} from 'lucide-react';
import { computeDiffAndChangedLines } from '../engine/gameScriptCodec';
import type { Language, TutorialBubble } from '../types/game';
import { UI_COPY } from '../i18n/translations';

interface CodeEditorStudioProps {
  code: string;
  baselineCode: string;
  highlightedLines: number[];
  modifiedLines: number[];
  syntaxError: { message: string; line?: number } | null;
  tutorials: TutorialBubble[];
  canRestorePrevious: boolean;
  language: Language;
  onCodeChange: (newCode: string) => void;
  onApplyCode: () => void;
  onResetCode: () => void;
  onRestorePrevious: () => void;
  onDismissTutorials: () => void;
  onCompleteTutorial: () => void;
  onReadTutorial: (text: string) => void;
}

const setHighlightLinesEffect = StateEffect.define<{
  highlighted: number[];
  modified: number[];
}>();

const lineHighlightField = StateField.define<DecorationSet>({
  create() {
    return Decoration.none;
  },
  update(decorations, tr) {
    for (const effect of tr.effects) {
      if (effect.is(setHighlightLinesEffect)) {
        const builder: { from: number; dec: Decoration }[] = [];
        const doc = tr.state.doc;

        for (const lineNum of effect.value.modified) {
          if (lineNum >= 1 && lineNum <= doc.lines) {
            const line = doc.line(lineNum);
            builder.push({
              from: line.from,
              dec: Decoration.line({ class: 'cm-modified-line' }),
            });
          }
        }
        for (const lineNum of effect.value.highlighted) {
          if (lineNum >= 1 && lineNum <= doc.lines) {
            const line = doc.line(lineNum);
            builder.push({
              from: line.from,
              dec: Decoration.line({ class: 'cm-highlighted-line' }),
            });
          }
        }

        builder.sort((a, b) => a.from - b.from);
        return Decoration.set(builder.map((b) => b.dec.range(b.from)));
      }
    }
    return decorations.map(tr.changes);
  },
  provide: (f) => EditorView.decorations.from(f),
});

const tropicalHighlightStyle = HighlightStyle.define([
  { tag: tags.keyword, color: '#0F766E', fontWeight: '600' },
  { tag: [tags.name, tags.deleted, tags.character, tags.macroName], color: '#132A2E' },
  { tag: [tags.propertyName], color: '#0369A1' },
  { tag: [tags.function(tags.variableName), tags.labelName], color: '#B45309', fontWeight: '600' },
  { tag: [tags.color, tags.constant(tags.name), tags.standard(tags.name)], color: '#C2410C' },
  { tag: [tags.number, tags.bool], color: '#EA580C', fontWeight: '600' },
  { tag: [tags.string], color: '#059669' },
  { tag: [tags.comment], color: '#64748B', fontStyle: 'italic' },
]);

export const CodeEditorStudio: React.FC<CodeEditorStudioProps> = ({
  code,
  baselineCode,
  highlightedLines,
  modifiedLines,
  syntaxError,
  tutorials,
  canRestorePrevious,
  language,
  onCodeChange,
  onApplyCode,
  onResetCode,
  onRestorePrevious,
  onDismissTutorials,
  onCompleteTutorial,
  onReadTutorial,
}) => {
  const copy = UI_COPY[language];
  const editorMountRef = useRef<HTMLDivElement | null>(null);
  const viewRef = useRef<EditorView | null>(null);
  const onCodeChangeRef = useRef(onCodeChange);
  onCodeChangeRef.current = onCodeChange;

  const [showDiff, setShowDiff] = useState(false);
  const [tutorialIdx, setTutorialIdx] = useState(0);

  useEffect(() => {
    setTutorialIdx(0);
  }, [tutorials]);

  // Mount CodeMirror 6 once
  useEffect(() => {
    if (!editorMountRef.current) return;

    const theme = EditorView.theme({
      '&': {
        fontSize: '13px',
        fontFamily: 'var(--font-mono)',
        backgroundColor: '#FFFDF7',
        color: '#132A2E',
        height: '380px',
      },
      '.cm-scroller': {
        overflow: 'auto',
      },
      '.cm-gutters': {
        backgroundColor: '#F4FAF8',
        color: '#64748B',
        borderRight: '1px solid rgba(19, 42, 46, 0.1)',
      },
      '.cm-activeLineGutter': {
        backgroundColor: '#E6F4F1',
      },
      '.cm-content': {
        padding: '10px 0',
      },
    });

    const startState = EditorState.create({
      doc: code,
      extensions: [
        lineNumbers(),
        history(),
        keymap.of([...defaultKeymap, ...historyKeymap]),
        javascript(),
        syntaxHighlighting(tropicalHighlightStyle),
        lineHighlightField,
        theme,
        EditorView.updateListener.of((update) => {
          if (update.docChanged) {
            onCodeChangeRef.current(update.state.doc.toString());
          }
        }),
      ],
    });

    const view = new EditorView({
      state: startState,
      parent: editorMountRef.current,
    });
    viewRef.current = view;

    return () => {
      view.destroy();
      viewRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Sync external code changes (e.g. from AI Mentor or Customization Panel) into CodeMirror
  useEffect(() => {
    const view = viewRef.current;
    if (!view) return;
    const currentDoc = view.state.doc.toString();
    if (currentDoc !== code) {
      view.dispatch({
        changes: { from: 0, to: currentDoc.length, insert: code },
      });
    }
  }, [code]);

  // Sync line highlight decorations and scroll to first highlighted line
  useEffect(() => {
    const view = viewRef.current;
    if (!view) return;
    view.dispatch({
      effects: setHighlightLinesEffect.of({
        highlighted: highlightedLines,
        modified: modifiedLines,
      }),
    });
    const focusLine = highlightedLines[0] || modifiedLines[0];
    if (focusLine && focusLine >= 1 && focusLine <= view.state.doc.lines) {
      const linePos = view.state.doc.line(focusLine).from;
      view.dispatch({
        effects: EditorView.scrollIntoView(linePos, { y: 'center' }),
      });
    }
  }, [highlightedLines, modifiedLines, code]);

  const diffData = useMemo(
    () => computeDiffAndChangedLines(baselineCode, code),
    [baselineCode, code]
  );

  const activeTutorial = tutorials[tutorialIdx] || null;

  return (
    <section className="bg-white border border-[#132A2E]/12 rounded-2xl overflow-hidden shadow-sm flex flex-col">
      {/* Studio Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 bg-[#F4FAF8] border-b border-[#132A2E]/10">
        <div>
          <h3 className="font-display text-base font-bold text-[#132A2E] flex items-center gap-2">
            <Code2 className="w-4 h-4 text-[#0D9488]" />
            <span>{copy.advancedModeTitle}</span>
          </h3>
          <p className="text-xs text-[#132A2E]/70">{copy.advancedModeSubtitle}</p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => viewRef.current && undo(viewRef.current)}
            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-white border border-[#132A2E]/15 text-xs font-semibold text-[#132A2E] hover:bg-[#E6F4F1] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Undo2 className="w-3.5 h-3.5" />
            <span>{copy.undo}</span>
          </button>

          <button
            type="button"
            onClick={() => viewRef.current && redo(viewRef.current)}
            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-white border border-[#132A2E]/15 text-xs font-semibold text-[#132A2E] hover:bg-[#E6F4F1] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Redo2 className="w-3.5 h-3.5" />
            <span>{copy.redo}</span>
          </button>

          <button
            type="button"
            onClick={() => setShowDiff((v) => !v)}
            className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              showDiff
                ? 'bg-[#0D9488] border-[#0D9488] text-white'
                : 'bg-white border-[#132A2E]/15 text-[#132A2E] hover:bg-[#E6F4F1]'
            }`}
          >
            <GitCompare className="w-3.5 h-3.5" />
            <span>{showDiff ? copy.hideDiff : copy.showDiff}</span>
          </button>

          {canRestorePrevious && (
            <button
              type="button"
              onClick={onRestorePrevious}
              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-white border border-[#132A2E]/15 text-xs font-semibold text-[#132A2E] hover:bg-[#E6F4F1] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <History className="w-3.5 h-3.5" />
              <span>{copy.restorePrevious}</span>
            </button>
          )}

          <button
            type="button"
            onClick={onResetCode}
            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-white border border-[#132A2E]/15 text-xs font-semibold text-[#132A2E] hover:bg-[#E6F4F1] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>{copy.resetCode}</span>
          </button>

          <button
            type="button"
            onClick={onApplyCode}
            className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-lg bg-[#059669] hover:bg-[#047857] text-white text-xs font-bold shadow-sm transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Play className="w-3.5 h-3.5" />
            <span>{copy.applyRunCode}</span>
          </button>
        </div>
      </div>

      {/* Live Error Detection Banner */}
      {syntaxError ? (
        <div className="px-4 py-2.5 bg-rose-50 border-b border-rose-200 flex items-center gap-2 text-xs text-rose-800 font-medium">
          <AlertTriangle className="w-4 h-4 text-rose-600 shrink-0" />
          <span>
            {syntaxError.line ? `Baris ${syntaxError.line}: ` : ''}
            {syntaxError.message}
          </span>
        </div>
      ) : (
        <div className="px-4 py-1.5 bg-[#FFFDF7] border-b border-[#132A2E]/8 flex items-center justify-between text-xs text-[#132A2E]/65">
          <span className="inline-flex items-center gap-1.5 text-emerald-700 font-medium">
            <CheckCircle2 className="w-3.5 h-3.5" />
            {language === 'id' ? 'Sintaks JavaScript valid' : 'Valid JavaScript syntax'}
          </span>
          <span className="font-mono tabular-nums">
            {modifiedLines.length > 0
              ? `${modifiedLines.length} ${language === 'id' ? 'baris dimodifikasi' : 'modified lines'}`
              : language === 'id'
              ? 'Siap diedit langsung'
              : 'Ready for live editing'}
          </span>
        </div>
      )}

      {/* Interactive Tutorial Bubble Popover */}
      {activeTutorial && (
        <div className="mx-4 mt-3 p-3.5 rounded-xl bg-amber-50 border border-amber-300 text-[#132A2E] shadow-sm">
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-start gap-3">
              <img
                src={`${import.meta.env.BASE_URL}assets/aistudio/image_ed8e264f.png`}
                alt="iSTTS Robot Eagle Mentor"
                className="w-11 h-11 rounded-xl object-contain bg-white border border-amber-200 p-0.5 shrink-0"
              />
              <div>
                <div className="text-xs font-bold text-amber-800">
                  {copy.tutorialStepLabel} {tutorialIdx + 1}/{tutorials.length} · Line{' '}
                  {activeTutorial.line}
                </div>
                <h4 className="font-display text-sm font-bold mt-0.5">{activeTutorial.title}</h4>
                <p className="text-xs text-[#132A2E]/85 mt-1 leading-relaxed">
                  {activeTutorial.message}
                </p>
                <div className="mt-2 flex flex-wrap items-center gap-2">
                <span className="text-xs font-mono font-semibold text-[#0F766E]">
                  Target: {activeTutorial.actionHint}
                </span>
                <button
                  type="button"
                  onClick={() => onReadTutorial(activeTutorial.message)}
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-white border border-amber-300 text-xs font-semibold text-amber-900 hover:bg-amber-100 cursor-pointer"
                >
                  <Volume2 className="w-3.5 h-3.5" />
                  <span>{copy.readAloud}</span>
                </button>
                {tutorialIdx < tutorials.length - 1 ? (
                  <button
                    type="button"
                    onClick={() => setTutorialIdx((i) => i + 1)}
                    className="px-3 py-1 rounded-lg bg-amber-500 hover:bg-amber-600 text-white text-xs font-bold cursor-pointer"
                  >
                    {copy.nextStep}
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => {
                      onCompleteTutorial();
                      onDismissTutorials();
                    }}
                    className="px-3 py-1 rounded-lg bg-[#059669] hover:bg-[#047857] text-white text-xs font-bold cursor-pointer"
                  >
                    {copy.finishTutorial}
                  </button>
                )}
              </div>
              </div>
            </div>

            <button
              type="button"
              onClick={onDismissTutorials}
              aria-label="Close tutorial bubble"
              className="p-1 rounded-lg hover:bg-amber-200/50 text-amber-900 cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}

      {/* Main Editor + Optional Before/After Diff View */}
      <div className={`grid ${showDiff ? 'grid-cols-1 lg:grid-cols-2' : 'grid-cols-1'} divide-y lg:divide-y-0 lg:divide-x divide-[#132A2E]/10`}>
        <div ref={editorMountRef} className="w-full" />

        {showDiff && (
          <div className="h-[380px] overflow-auto bg-[#FFFDF7] p-3 font-mono text-xs">
            <div className="font-sans text-xs font-bold text-[#0F766E] mb-2">
              {language === 'id' ? 'Perbandingan Before & After' : 'Before & After Comparison'}
            </div>
            <div className="space-y-0.5">
              {diffData.diffLines.map((line, i) => (
                <div
                  key={`${line.lineNumber}_${line.type}_${i}`}
                  className={`px-2 py-0.5 rounded flex gap-2 whitespace-pre ${
                    line.type === 'added'
                      ? 'bg-emerald-50 text-emerald-900'
                      : line.type === 'removed'
                      ? 'bg-rose-50 text-rose-800 line-through'
                      : 'text-[#132A2E]/70'
                  }`}
                >
                  <span className="w-6 shrink-0 text-right opacity-60 select-none">
                    {line.lineNumber}
                  </span>
                  <span className="w-3 shrink-0 select-none">
                    {line.type === 'added' ? '+' : line.type === 'removed' ? '-' : ' '}
                  </span>
                  <span className="overflow-x-auto">{line.text}</span>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </section>
  );
};
