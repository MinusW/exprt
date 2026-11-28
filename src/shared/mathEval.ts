/**
 * Lightweight complex & real mathematical expression evaluator.
 * Runs 100% client-side (and in Node/tsx for validation) with zero external dependencies.
 */

export interface Complex {
  re: number;
  im: number;
}

const C_ZERO: Complex = { re: 0, im: 0 };
const C_I: Complex = { re: 0, im: 1 };

function cAdd(a: Complex, b: Complex): Complex {
  return { re: a.re + b.re, im: a.im + b.im };
}

function cSub(a: Complex, b: Complex): Complex {
  return { re: a.re - b.re, im: a.im - b.im };
}

function cMul(a: Complex, b: Complex): Complex {
  return {
    re: a.re * b.re - a.im * b.im,
    im: a.re * b.im + a.im * b.re,
  };
}

function cDiv(a: Complex, b: Complex): Complex {
  const denom = b.re * b.re + b.im * b.im;
  if (denom === 0) return { re: NaN, im: NaN };
  return {
    re: (a.re * b.re + a.im * b.im) / denom,
    im: (a.im * b.re - a.re * b.im) / denom,
  };
}

function cAbs(a: Complex): number {
  return Math.hypot(a.re, a.im);
}

function cArg(a: Complex): number {
  return Math.atan2(a.im, a.re);
}

function cExp(a: Complex): Complex {
  const ea = Math.exp(a.re);
  return { re: ea * Math.cos(a.im), im: ea * Math.sin(a.im) };
}

function cLn(a: Complex): Complex {
  const r = cAbs(a);
  if (r === 0) return { re: NaN, im: NaN };
  return { re: Math.log(r), im: cArg(a) };
}

function cPow(a: Complex, b: Complex): Complex {
  if (a.re === 0 && a.im === 0) {
    if (b.re === 0 && b.im === 0) return { re: 1, im: 0 };
    if (b.re > 0 && b.im === 0) return C_ZERO;
    return { re: NaN, im: NaN };
  }
  // Fast exact path for real integer exponents
  if (b.im === 0 && Number.isInteger(b.re) && Math.abs(b.re) <= 32) {
    let n = b.re;
    if (n === 0) return { re: 1, im: 0 };
    let base = a;
    if (n < 0) {
      base = cDiv({ re: 1, im: 0 }, a);
      n = -n;
    }
    let res: Complex = { re: 1, im: 0 };
    while (n > 0) {
      if (n & 1) res = cMul(res, base);
      base = cMul(base, base);
      n >>= 1;
    }
    return res;
  }
  return cExp(cMul(b, cLn(a)));
}

function cSqrt(a: Complex): Complex {
  const r = cAbs(a);
  if (r === 0) return C_ZERO;
  const re = Math.sqrt((r + a.re) / 2);
  const imSign = a.im < 0 ? -1 : 1;
  const im = imSign * Math.sqrt(Math.max(0, (r - a.re) / 2));
  return { re, im };
}

function cSin(a: Complex): Complex {
  return {
    re: Math.sin(a.re) * Math.cosh(a.im),
    im: Math.cos(a.re) * Math.sinh(a.im),
  };
}

function cCos(a: Complex): Complex {
  return {
    re: Math.cos(a.re) * Math.cosh(a.im),
    im: -Math.sin(a.re) * Math.sinh(a.im),
  };
}

function cTan(a: Complex): Complex {
  return cDiv(cSin(a), cCos(a));
}

function cAsin(a: Complex): Complex {
  // -i * ln(i*z + sqrt(1 - z^2))
  const iz = cMul(C_I, a);
  const root = cSqrt(cSub({ re: 1, im: 0 }, cMul(a, a)));
  return cMul({ re: 0, im: -1 }, cLn(cAdd(iz, root)));
}

function cAcos(a: Complex): Complex {
  // pi/2 - asin(z)
  return cSub({ re: Math.PI / 2, im: 0 }, cAsin(a));
}

function cAtan(a: Complex): Complex {
  // (i/2) * ln((1 - i*z) / (1 + i*z))
  const iz = cMul(C_I, a);
  const ratio = cDiv(cSub({ re: 1, im: 0 }, iz), cAdd({ re: 1, im: 0 }, iz));
  return cMul({ re: 0, im: 0.5 }, cLn(ratio));
}

type Token =
  | { type: 'num'; value: number }
  | { type: 'ident'; value: string }
  | { type: 'op'; value: string }
  | { type: 'lparen' }
  | { type: 'rparen' }
  | { type: 'comma' };

function tokenize(input: string): Token[] {
  const tokens: Token[] = [];
  let i = 0;
  const src = input.replace(/×/g, '*').replace(/÷/g, '/').replace(/−/g, '-').replace(/π/g, 'pi');

  while (i < src.length) {
    const ch = src[i];
    if (/\s/.test(ch)) {
      i++;
      continue;
    }
    if (/[0-9.]/.test(ch)) {
      let numStr = '';
      while (i < src.length && /[0-9.]/.test(src[i])) {
        numStr += src[i++];
      }
      if (i < src.length && (src[i] === 'e' || src[i] === 'E') && /[0-9+-]/.test(src[i + 1] || '')) {
        numStr += src[i++];
        if (src[i] === '+' || src[i] === '-') numStr += src[i++];
        while (i < src.length && /[0-9]/.test(src[i])) {
          numStr += src[i++];
        }
      }
      const value = Number(numStr);
      if (!Number.isFinite(value)) {
        throw new Error(`Invalid number "${numStr}"`);
      }
      tokens.push({ type: 'num', value });
      continue;
    }
    if (/[a-zA-Z_]/.test(ch)) {
      let ident = '';
      while (i < src.length && /[a-zA-Z0-9_]/.test(src[i])) {
        ident += src[i++];
      }
      tokens.push({ type: 'ident', value: ident.toLowerCase() });
      continue;
    }
    if ('+-*/^'.includes(ch)) {
      tokens.push({ type: 'op', value: ch });
      i++;
      continue;
    }
    if (ch === '(') {
      tokens.push({ type: 'lparen' });
      i++;
      continue;
    }
    if (ch === ')') {
      tokens.push({ type: 'rparen' });
      i++;
      continue;
    }
    if (ch === ',') {
      tokens.push({ type: 'comma' });
      i++;
      continue;
    }
    throw new Error(`Unexpected character "${ch}"`);
  }

  // Insert implicit multiplication:
  // num -> ident | lparen
  // rparen -> num | ident | lparen
  // constant-ident -> lparen | num (note: function-ident followed by lparen is a call!)
  const out: Token[] = [];
  const fnNames = new Set([
    'sqrt', 'abs', 'arg', 're', 'im', 'conj',
    'sin', 'cos', 'tan', 'asin', 'acos', 'atan',
    'exp', 'ln', 'log', 'log10', 'sinh', 'cosh', 'tanh',
  ]);

  for (let k = 0; k < tokens.length; k++) {
    const cur = tokens[k];
    const prev = out[out.length - 1];
    if (prev) {
      const prevIsValue =
        prev.type === 'num' ||
        prev.type === 'rparen' ||
        (prev.type === 'ident' && !fnNames.has(prev.value));
      const curStartsFactor =
        cur.type === 'num' ||
        cur.type === 'ident' ||
        cur.type === 'lparen';
      if (prevIsValue && curStartsFactor) {
        out.push({ type: 'op', value: '*' });
      }
    }
    out.push(cur);
  }
  return out;
}

const FUNCTIONS: Record<string, (args: Complex[]) => Complex> = {
  sqrt: ([z]) => cSqrt(z),
  abs: ([z]) => ({ re: cAbs(z), im: 0 }),
  arg: ([z]) => ({ re: cArg(z), im: 0 }),
  re: ([z]) => ({ re: z.re, im: 0 }),
  im: ([z]) => ({ re: z.im, im: 0 }),
  conj: ([z]) => ({ re: z.re, im: -z.im }),
  sin: ([z]) => cSin(z),
  cos: ([z]) => cCos(z),
  tan: ([z]) => cTan(z),
  asin: ([z]) => cAsin(z),
  acos: ([z]) => cAcos(z),
  atan: ([z]) => cAtan(z),
  exp: ([z]) => cExp(z),
  ln: ([z]) => cLn(z),
  log: ([z]) => cLn(z),
  log10: ([z]) => cDiv(cLn(z), { re: Math.LN10, im: 0 }),
  sinh: ([z]) => cDiv(cSub(cExp(z), cExp({ re: -z.re, im: -z.im })), { re: 2, im: 0 }),
  cosh: ([z]) => cDiv(cAdd(cExp(z), cExp({ re: -z.re, im: -z.im })), { re: 2, im: 0 }),
  tanh: ([z]) => {
    const ep = cExp(z);
    const em = cExp({ re: -z.re, im: -z.im });
    return cDiv(cSub(ep, em), cAdd(ep, em));
  },
};

export type MathEvalResult =
  | { ok: true; value: Complex }
  | { ok: false; error: string };

/**
 * Evaluate a mathematical expression in C (or R with optional scalar variables like `x`).
 */
export function evaluateComplexExpression(
  expr: string,
  vars: Record<string, number> = {}
): MathEvalResult {
  const trimmed = expr.trim();
  if (!trimmed) return { ok: false, error: 'Empty expression' };

  try {
    const tokens = tokenize(trimmed);
    let pos = 0;

    const peek = () => tokens[pos];
    const consume = () => tokens[pos++];

    function parseExpr(): Complex {
      let left = parseTerm();
      while (peek()?.type === 'op' && (peek() as { type: 'op'; value: string }).value.match(/^[+-]$/)) {
        const op = (consume() as { type: 'op'; value: string }).value;
        const right = parseTerm();
        left = op === '+' ? cAdd(left, right) : cSub(left, right);
      }
      return left;
    }

    function parseTerm(): Complex {
      let left = parseUnary();
      while (peek()?.type === 'op' && (peek() as { type: 'op'; value: string }).value.match(/^[*/]$/)) {
        const op = (consume() as { type: 'op'; value: string }).value;
        const right = parseUnary();
        left = op === '*' ? cMul(left, right) : cDiv(left, right);
      }
      return left;
    }

    function parseUnary(): Complex {
      if (peek()?.type === 'op' && (peek() as { type: 'op'; value: string }).value === '+') {
        consume();
        return parseUnary();
      }
      if (peek()?.type === 'op' && (peek() as { type: 'op'; value: string }).value === '-') {
        consume();
        const val = parseUnary();
        return { re: -val.re, im: -val.im };
      }
      return parsePower();
    }

    function parsePower(): Complex {
      const base = parsePrimary();
      if (peek()?.type === 'op' && (peek() as { type: 'op'; value: string }).value === '^') {
        consume();
        const exp = parseUnary();
        return cPow(base, exp);
      }
      return base;
    }

    function parsePrimary(): Complex {
      const tok = peek();
      if (!tok) throw new Error('Unexpected end of expression');

      if (tok.type === 'num') {
        consume();
        return { re: tok.value, im: 0 };
      }

      if (tok.type === 'lparen') {
        consume();
        const val = parseExpr();
        if (peek()?.type !== 'rparen') throw new Error('Missing closing parenthesis');
        consume();
        return val;
      }

      if (tok.type === 'ident') {
        consume();
        const name = tok.value;

        if (peek()?.type === 'lparen') {
          const fn = FUNCTIONS[name];
          if (!fn) throw new Error(`Unknown function "${name}"`);
          consume();
          const args: Complex[] = [];
          if (peek()?.type !== 'rparen') {
            args.push(parseExpr());
            while (peek()?.type === 'comma') {
              consume();
              args.push(parseExpr());
            }
          }
          if (peek()?.type !== 'rparen') throw new Error(`Missing ")" after ${name}(...)`);
          consume();
          if (args.length !== 1) throw new Error(`Function "${name}" expects 1 argument`);
          return fn(args);
        }

        if (name in vars) return { re: vars[name], im: 0 };
        if (name === 'i' || name === 'j') return C_I;
        if (name === 'pi') return { re: Math.PI, im: 0 };
        if (name === 'tau') return { re: 2 * Math.PI, im: 0 };
        if (name === 'e') return { re: Math.E, im: 0 };

        throw new Error(`Unknown symbol "${name}"`);
      }

      throw new Error('Unexpected token in expression');
    }

    const value = parseExpr();
    if (pos < tokens.length) {
      throw new Error('Unexpected trailing input');
    }
    if (!Number.isFinite(value.re) || !Number.isFinite(value.im)) {
      return { ok: false, error: 'Expression evaluated to NaN or Infinity' };
    }
    return { ok: true, value };
  } catch (err: unknown) {
    return { ok: false, error: err instanceof Error ? err.message : String(err) };
  }
}

/**
 * Evaluate a real-valued function f(x) safely (returns NaN if complex/undefined).
 */
export function evaluateRealFunction(expr: string, x: number): number {
  const res = evaluateComplexExpression(expr, { x });
  if (!res.ok) return NaN;
  if (Math.abs(res.value.im) > 1e-7) return NaN;
  return res.value.re;
}

/**
 * Check whether two mathematical expressions are numerically equivalent in C.
 */
export function areMathExpressionsEquivalent(
  userExpr: string,
  expectedExpr: string | string[],
  tolerance = 1e-6
): boolean {
  const u = evaluateComplexExpression(userExpr);
  if (!u.ok) return false;

  const candidates = Array.isArray(expectedExpr) ? expectedExpr : [expectedExpr];
  return candidates.some((exp) => {
    const e = evaluateComplexExpression(exp);
    if (!e.ok) return false;
    return Math.hypot(u.value.re - e.value.re, u.value.im - e.value.im) <= tolerance;
  });
}

/**
 * Convert simple ASCII math input (e.g. `2*e^(j*pi/3)` or `1 + j*sqrt(3)`)
 * into readable LaTeX for live KaTeX preview.
 */
export function mathExpressionToLatex(expr: string): string {
  return expr
    .trim()
    .replace(/\bpi\b/gi, '\\pi')
    .replace(/\btau\b/gi, '\\tau')
    .replace(/\*/g, ' \\cdot ')
    .replace(/\bsqrt\s*\(([^()]+)\)/gi, '\\sqrt{$1}')
    .replace(/\b(sin|cos|tan|asin|acos|atan|exp|ln|log)\b/gi, '\\$1')
    .replace(/\^\(([^()]+)\)/g, '^{$1}');
}
