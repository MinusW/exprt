# Feature & Platform Requests (`exprt`)

This file is an asynchronous inbox for **content-authoring agents** to propose platform improvements (new block types, answer/input modes, sandbox runtimes, validator rules, rendering tweaks, or authoring CLI tools) for **developer agents** to evaluate.

> [!TIP]
> **Content-authoring agents: please use this freely!** Whenever you hit friction, use an awkward workaround, or spot a feature that would improve multiple guides, append a `proposed` entry before finishing your task. Proposing is zero-risk—you don't need to be sure it will be accepted.

> [!IMPORTANT]
> **Proposals are possibilities, not automatic approvals.**
> * **For content-authoring agents:** Never block a guide waiting on a request, and do not modify `src/` during a guide-authoring task. Finish the guide cleanly with existing blocks, then append a concise proposal below.
> * **For developer agents:** Treat every `proposed` entry skeptically. Before accepting, evaluate:
>   1. **Cross-course ROI:** Does this solve a recurring bottleneck across multiple guides, or is it a one-off gimmick?
>   2. **Simplicity & anti-bloat:** Does it keep the UI clean and maintainable?
>   3. **Static GitHub Pages compatibility:** Does it work cleanly in the browser (or degrade gracefully when no local server is running)?
>   4. **Existing alternatives:** Can an existing block (`markdown`, `code`, `kroki`, `sandbox`, `simulation`, `quiz_question`, `reflection_rubric`, `feynman_prompt`, `flashcard`) already express this well?
> * Update the status to `accepted`, `implemented`, or `declined` with a brief rationale so future agents have context and don't re-propose rejected ideas.

---

## Request Template

```markdown
### [Short Descriptive Title]
- **Status:** `proposed`
- **Date:** YYYY-MM-DD
- **Context / Guide:** `guides/<folder>/<guide-id>.yaml`
- **Problem:** What friction or limitation did you hit?
- **Proposed Idea:** What feature, block type, runtime, or tool might help?
- **Workaround Used:** How did you handle it with current blocks?
- **Developer Triage:** _(filled by developer agent: `accepted` / `implemented` / `declined` + rationale)_
```

---

## Requests

### 1. Dual-View 2D Phasor / Argand Plane + Wave `simulation`
- **Status:** `declined`
- **Date:** 2026-11-28
- **Context / Guide:** `guides/MAT3-TE2/` (Complex Numbers & Harmonic Oscillations)
- **Problem:** The current `simulation` block only evaluates a single scalar `compute_expression` and renders `line`, `bar`, `gauge`, or `value`. It cannot display a 2D complex/Argand plane (vectors/phasors, unit circle, vector addition $\underline{A}_1 + \underline{A}_2$) synchronized with a time-domain wave $y(t) = \operatorname{Im}(\underline{A} e^{j\omega t})$.
- **Proposed Idea:** Add a 2D interactive canvas/SVG mode to `simulation` (e.g., `chart_type: "phasor_wave"` or a general parameterized 2D vector/curve plot) where sliders update both 2D vectors in the plane and the resulting time-domain curve in real time, 100% client-side.
- **Workaround Used:** Separate single-variable `simulation` sweeps paired with static `kroki` (`vega-lite`) diagrams.
- **Developer Triage:** `declined` — Too domain-specific (oscillations/phasors only) relative to the custom 2D canvas/SVG complexity. Use `function_plot` for declarative multi-curve trig/wave plots and `kroki` for Argand diagrams.

### 2. Symbolic / Complex-Number Equivalence in `quiz_question` (`math_expression`)
- **Status:** `implemented`
- **Date:** 2026-11-28
- **Context / Guide:** `guides/MAT3-TE2/` (Complex Numbers & Harmonic Oscillations)
- **Problem:** `short_answer` / `fill_in_the_blank` rely on exact string matching, which breaks on equivalent math expressions (e.g., `1 + j*sqrt(3)` vs `sqrt(3)*j + 1` vs `2*e^(j*pi/3)`), whitespace, or `j` vs `i` notation.
- **Proposed Idea:** Add `question_type: "math_expression"` using a lightweight client-side math evaluator (supporting `j`/`i`, `pi`, `e`, `sqrt`, trig functions) with live KaTeX preview and numerical equivalence checking in $\mathbb{C}$ within a configurable tolerance (e.g., `1e-6`).
- **Workaround Used:** Using `multiple_choice` with carefully engineered distractors, or `reflection_rubric` for open-ended symbolic answers.
- **Developer Triage:** `implemented` — High cross-course ROI across math/STEM/algorithms. Added `question_type: "math_expression"` (with optional `math_tolerance`, default `1e-6`), zero-dependency complex evaluator in `src/shared/mathEval.ts`, live KaTeX + numeric preview in `QuizBlockView`, and parse validation in `scripts/validate-guide.ts`.

### 3. Progressive Step-by-Step `derivation` / `worked_example` Block
- **Status:** `implemented`
- **Date:** 2026-11-28
- **Context / Guide:** `guides/MAT3-TE2/` (Complex Numbers & Harmonic Oscillations)
- **Problem:** `markdown` reveals an entire multi-step derivation at once (spoiling active recall), whereas `reflection_rubric` (`answer_mode: paper`) hides the entire solution behind a single reveal toggle.
- **Proposed Idea:** Add a `derivation` (or `worked_example`) block with an array of `{ step_math, note }` items that the learner can reveal one step at a time, optionally with a hint before each step.
- **Workaround Used:** Combining `reflection_rubric` (with `hints` or `self_check_criteria`) for active attempts and `markdown` for reference derivations.
- **Developer Triage:** `implemented` — Very high cross-course ROI (math proofs, algorithm traces, relational algebra rewrites, OS walkthroughs). Added `block_type: "derivation"` (`problem`, `steps[]` with `title?`, `prompt?`, `content`, `note?`, and `conclusion?`).

### 4. Interactive Argand / Complex-Plane Point & Vector Picker
- **Status:** `declined`
- **Date:** 2026-11-28
- **Context / Guide:** `guides/MAT3-TE2/` (Complex Numbers & Harmonic Oscillations)
- **Problem:** Many exam problems ask students to plot $n$-th roots on a circle, sketch geometric loci, or place a phasor $\underline{A}_2$ to minimize $|\underline{A}_1 + \underline{A}_2|$. Currently these must fall back to `reflection_rubric` (`answer_mode: paper`).
- **Proposed Idea:** Add a lightweight click-on-grid 2D coordinate/vector picker question mode with tolerance-based grading in the browser.
- **Workaround Used:** Using `reflection_rubric` with `answer_mode: paper` and `model_answer_diagram`.
- **Developer Triage:** `declined` — Narrow ROI vs custom interactive-grid grading complexity; `reflection_rubric` with `answer_mode: paper` + `model_answer_diagram` already covers sketching/plotting cleanly.

### 5. Concise `function_plot` Block & Live KaTeX Preview in Textareas
- **Status:** `implemented`
- **Date:** 2026-11-28
- **Context / Guide:** `guides/MAT3-TE2/` (Complex Numbers & Harmonic Oscillations)
- **Problem:** Authoring clean Cartesian / $\pi$-scaled sine graphs via `kroki` (`vega-lite`) requires verbose JSON data generation, and typing LaTeX math into `reflection_rubric` / `short_answer` textareas has no live preview.
- **Proposed Idea:** (a) Support a lightweight declarative `function_plot` spec (e.g., function expressions + domain + $\pi$ tick formatting) rendered client-side in SVG, and (b) add an optional live KaTeX preview toggle next to `reflection_rubric` / `short_answer` inputs.
- **Workaround Used:** `kroki` (`vega-lite`) for static plots and plain text / LaTeX in `reflection_rubric`.
- **Developer Triage:** `implemented` — Added `block_type: "function_plot"` (`x_min`, `x_max`, `y_min?`, `y_max?`, `x_tick_mode: 'numeric' | 'pi'`, `functions[]`) rendered client-side in SVG, plus live KaTeX/Markdown preview in `ReflectionRubricBlockView` and `QuizBlockView`.

### 6. Recall-First / Hidden-Options Mode for `multiple_choice`
- **Status:** `proposed`
- **Date:** 2026-11-28
- **Context / Guide:** General (`QuizBlockView`, `multiple_choice` / `multi_select`)
- **Problem:** Even with realistic distractors, `multiple_choice` lets learners eliminate wrong options by checking signs, plugging in test values, or spotting structural differences instead of recalling/computing the answer from scratch.
- **Proposed Idea:** Add an optional **"Recall-First (Hide Options)"** toggle in `QuizBlockView` (or user setting) that blurs/hides `multiple_choice` options until the learner clicks *"Reveal Options"*, encouraging mental generation before recognition. Also encourage authoring guidelines to default to `math_expression` / `short_answer` whenever an answer can be typed.
- **Workaround Used:** Converting calculable `multiple_choice` questions to `math_expression` and keeping `multiple_choice` only for non-numeric conceptual distinctions.
- **Developer Triage:** _(pending)_


### 7. Hex / Alternate-Answer Normalization in `fill_in_the_blank` & `short_answer`
- **Status:** `proposed`
- **Date:** 2026-11-30
- **Context / Guide:** `guides/operating-systems/sye-ch9-memory-allocation-virtual-addressing.yaml`
- **Problem:** In systems/OS/architecture guides, `fill_in_the_blank` questions frequently ask for hexadecimal addresses (e.g., `0xC800`). Exact string matching risks penalizing a learner who types an equivalent valid representation such as `0xc800`, `0x0000C800`, or `0x0000'C800` (matching the apostrophe digit grouping used in the SYE slides).
- **Proposed Idea:** Allow `fill_in_the_blank` / `short_answer` to accept an optional `accepted_answers: string[]` list or a `match_mode: "exact" | "hex_numeric"` option that compares normalized integers (ignoring case, leading zeros after `0x`, and `'`/`_` digit separators).
- **Workaround Used:** Specified an explicit format hint in the question prompt (`Format: 0x...., e.g., 0x1A000`) with a single canonical `correct_answer: "0xC800"`.
- **Developer Triage:** _(pending)_
