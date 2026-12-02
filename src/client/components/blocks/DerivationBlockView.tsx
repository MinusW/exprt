import React, { useState } from 'react';
import { ListOrdered, ChevronRight, Eye, RotateCcw, CheckCircle2, Lightbulb } from 'lucide-react';
import type { DerivationBlock } from '../../types.js';
import { RichMarkdown } from '../RichMarkdown.js';
import { MathText } from '../MathText.js';

interface Props {
  block: DerivationBlock;
}

export const DerivationBlockView: React.FC<Props> = ({ block }) => {
  const [revealedCount, setRevealedCount] = useState(0);
  const totalSteps = block.steps.length;
  const allRevealed = revealedCount >= totalSteps;
  const nextStep = !allRevealed ? block.steps[revealedCount] : null;

  return (
    <div className="my-6 border border-slate-200 rounded-xl bg-white shadow-sm overflow-hidden">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-2 px-3 sm:px-4 py-2.5 bg-slate-50 border-b border-slate-200">
        <div className="flex flex-wrap items-center gap-1.5 sm:gap-2 min-w-0">
          <ListOrdered className="w-4 h-4 text-sky-600" />
          <span className="font-semibold text-xs sm:text-sm text-slate-800">
            {block.title || 'Step-by-Step Derivation'}
          </span>
          <span className="px-2 py-0.5 rounded-full bg-sky-100 text-sky-800 text-[10px] font-semibold">
            {revealedCount}/{totalSteps} steps
          </span>
        </div>

        <div className="flex items-center space-x-2">
          {revealedCount > 0 && (
            <button
              type="button"
              onClick={() => setRevealedCount(0)}
              className="inline-flex items-center space-x-1 text-[11px] text-slate-500 hover:text-slate-800 px-2 py-1 rounded hover:bg-slate-200/70 transition"
              title="Reset steps"
            >
              <RotateCcw className="w-3 h-3" />
              <span>Reset</span>
            </button>
          )}
          {!allRevealed && totalSteps > 1 && (
            <button
              type="button"
              onClick={() => setRevealedCount(totalSteps)}
              className="inline-flex items-center space-x-1 text-[11px] font-medium text-slate-600 hover:text-slate-900 px-2 py-1 rounded hover:bg-slate-200/70 transition"
            >
              <Eye className="w-3 h-3" />
              <span>Reveal All</span>
            </button>
          )}
        </div>
      </div>

      <div className="p-4 sm:p-5 space-y-4">
        {/* Problem Statement */}
        <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200/80 text-slate-800">
          <RichMarkdown content={block.problem} className="text-sm leading-relaxed" />
        </div>

        {/* Revealed Steps */}
        {revealedCount > 0 && (
          <div className="space-y-3">
            {block.steps.slice(0, revealedCount).map((step, idx) => (
              <div
                key={idx}
                className="p-3.5 rounded-xl border border-sky-200/80 bg-sky-50/30 space-y-2"
              >
                <div className="flex items-center space-x-2">
                  <span className="px-2 py-0.5 rounded-md bg-sky-600 text-white text-[10px] font-bold">
                    Step {idx + 1}
                  </span>
                  {step.title && (
                    <MathText
                      text={step.title}
                      className="text-xs sm:text-sm font-semibold text-slate-800"
                    />
                  )}
                </div>

                <RichMarkdown content={step.content} className="text-sm text-slate-800 leading-relaxed" />

                {step.note && (
                  <div className="pt-1.5 border-t border-sky-200/60 text-xs text-slate-600 flex items-start space-x-1.5">
                    <Lightbulb className="w-3.5 h-3.5 text-amber-500 flex-shrink-0 mt-0.5" />
                    <RichMarkdown content={step.note} className="text-xs text-slate-600 leading-relaxed" />
                  </div>
                )}
              </div>
            ))}
          </div>
        )}

        {/* Next Step Prompt (Active Recall before revealing) */}
        {nextStep && (
          <div className="p-3.5 rounded-xl border border-dashed border-slate-300 bg-slate-50/50 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="text-xs text-slate-600">
              <span className="font-semibold text-slate-700">
                Up next — Step {revealedCount + 1}
                {nextStep.title ? `: ` : ''}
              </span>
              {nextStep.title && <MathText text={nextStep.title} as="span" className="font-semibold text-slate-700" />}
              {nextStep.prompt && (
                <div className="mt-1 text-slate-600">
                  <RichMarkdown content={nextStep.prompt} className="text-xs leading-relaxed" />
                </div>
              )}
            </div>
            <button
              type="button"
              onClick={() => setRevealedCount((c) => Math.min(totalSteps, c + 1))}
              className="inline-flex items-center justify-center space-x-1.5 px-3.5 py-2 text-xs font-semibold rounded-lg bg-slate-800 hover:bg-slate-900 text-white transition shadow-sm whitespace-nowrap flex-shrink-0"
            >
              <span>Reveal Step {revealedCount + 1}</span>
              <ChevronRight className="w-3.5 h-3.5" />
            </button>
          </div>
        )}

        {/* Final Conclusion */}
        {allRevealed && block.conclusion && (
          <div className="p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-950 space-y-1">
            <div className="flex items-center space-x-1.5 text-xs font-bold text-emerald-800">
              <CheckCircle2 className="w-4 h-4 text-emerald-600" />
              <span>Conclusion</span>
            </div>
            <RichMarkdown content={block.conclusion} className="text-sm leading-relaxed" />
          </div>
        )}
      </div>
    </div>
  );
};
