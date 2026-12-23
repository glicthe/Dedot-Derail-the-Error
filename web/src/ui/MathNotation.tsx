import React from 'react';

/**
 * Mesin Typesetting Matematika Manusiawi (Zero-Dependency) untuk *Dedot: Derail the Error*.
 *
 * Mengubah string numerik mentah Python (`x_{n+1} = x_n - f(x_n) / f'(x_n)`, `P_1(3.0000)`,
 * `O(h^4)`, `3.19e-4`, `e^(0.5x)`, `sqrt(3)`, `dy/dt`, `alpha`, `Delta`, `epsilon`)
 * menjadi JSX matematika sejati yang mudah dibaca manusia (variabel miring, `<sub>`, `<sup>`,
 * pecahan bertumpuk sejati, akar radikal bergaris atas, integral `∫`, dan sigma `Σ`).
 */

const MATH_FUNCTIONS = new Set(['sin', 'cos', 'tan', 'exp', 'ln', 'log', 'abs', 'max', 'min']);

const SINGLE_LETTER_VARS = new Set([
  'x',
  'y',
  't',
  'a',
  'b',
  'c',
  'd',
  'e',
  'f',
  'g',
  'h',
  'i',
  'k',
  'm',
  'n',
  'p',
  'q',
  'r',
  's',
  'u',
  'v',
  'w',
  'z',
  'E',
  'I',
  'N',
  'O',
  'P',
  'R',
  'S',
  'T',
]);

const GREEK_WORDS: Record<string, string> = {
  Delta: 'Δ',
  delta: 'δ',
  epsilon: 'ε',
  alpha: 'α',
  beta: 'β',
  gamma: 'γ',
  omega: 'ω',
  theta: 'θ',
  lambda: 'λ',
  sigma: 'σ',
  pi: 'π',
};

const PROSE_WORDS_NOT_DENOM = new Set([
  'datar',
  'mendekati',
  'pembagian',
  'mundur',
  'maju',
  'terpusat',
  'tab',
  'esc',
  'atau',
  'dan',
  'tidak',
  'bisa',
  'genap',
  'ganjil',
  'target',
  'galat',
  'menang',
  'kalah',
  'guard',
  'status',
]);

/** Merapikan angka desimal panjang dengan menghapus nol berlebih di belakang koma secara akurat. */
export function trimDecimalString(raw: string): string {
  if (!raw.includes('.')) return raw;
  const trimmed = raw.replace(/(\.\d*?[1-9])0+$/, '$1').replace(/\.0+$/, '');
  return trimmed === '-0' ? '0' : trimmed;
}

/** Memformat nilai numerik JS untuk tampilan ubin statistik secara bersih & presisi. */
export function formatPrettyNumber(
  value: number | null | undefined,
  maxDecimals = 6,
): string {
  if (value === null || value === undefined || !Number.isFinite(value)) {
    return '∞';
  }
  if (Object.is(value, -0) || value === 0) {
    return '0';
  }
  const absVal = Math.abs(value);
  if ((absVal > 0 && absVal < 1e-4) || absVal >= 1e6) {
    return value.toExponential(3);
  }
  return trimDecimalString(value.toFixed(maxDecimals));
}

function renderNumberNode(raw: string, key: string): React.ReactNode {
  const sciMatch = raw.match(/^(-?)(\d+(?:\.\d+)?)[eE]([+-]?)(\d+)$/);
  if (sciMatch) {
    const [, sign, mantissaRaw, expSignRaw, expDigitsRaw] = sciMatch;
    const mantissa = trimDecimalString(mantissaRaw);
    const expDigits = expDigitsRaw.replace(/^0+(?=\d)/, '') || '0';
    const expSign = expSignRaw === '-' ? '−' : '';
    const leadSign = sign === '-' ? '−' : '';
    return (
      <span key={key} className="m-sci">
        <span className="m-num">
          {leadSign}
          {mantissa}
        </span>
        <span className="m-times">×</span>
        <span className="m-num">10</span>
        <sup className="m-sup">
          {expSign}
          {expDigits}
        </sup>
      </span>
    );
  }
  const neg = raw.startsWith('-');
  const body = trimDecimalString(neg ? raw.slice(1) : raw);
  return (
    <span key={key} className="m-num">
      {neg ? '−' : ''}
      {body}
    </span>
  );
}

/** Menemukan indeks kurung penutup yang cocok mulai dari indeks kurung pembuka. */
function findMatchingParen(src: string, openIdx: number, openCh = '(', closeCh = ')'): number {
  let depth = 0;
  for (let i = openIdx; i < src.length; i++) {
    const ch = src[i];
    if (ch === openCh) depth++;
    else if (ch === closeCh) {
      depth--;
      if (depth === 0) return i;
    }
  }
  return -1;
}

/** Mengecek apakah potongan teks merupakan ekspresi matematika ringkas yang layak dijadikan pembilang/penyebut. */
function isPlausibleMathChunk(chunk: string): boolean {
  const trimmed = chunk.trim();
  if (!trimmed || trimmed.length > 42) return false;
  if (/[,;:]/.test(trimmed)) return false;
  // Tolak jika mengandung kata prosa panjang di luar daftar fungsi/simbol matematika
  const words = trimmed.match(/[A-Za-z]{3,}/g) ?? [];
  for (const w of words) {
    const lw = w.toLowerCase();
    if (PROSE_WORDS_NOT_DENOM.has(lw)) return false;
    if (
      !MATH_FUNCTIONS.has(lw) &&
      !(w in GREEK_WORDS) &&
      lw !== 'sqrt' &&
      lw !== 'sum' &&
      lw !== 'baru' &&
      lw !== 'ganjil' &&
      lw !== 'genap'
    ) {
      return false;
    }
  }
  return true;
}

/** Mengecek apakah potongan di sebelah kiri tanda '-' menyiratkan minus uner (bukan tanda hubung kata). */
function isUnaryMinusContext(src: string, idx: number): boolean {
  let prev = idx - 1;
  while (prev >= 0 && src[prev] === ' ') prev--;
  if (prev < 0) return true;
  const ch = src[prev];
  if ('=([,{<>+*/^:~·'.includes(ch)) return true;
  // Misal "Stability -10" atau "berubah -0.5"
  if (idx > 0 && src[idx - 1] === ' ' && idx + 1 < src.length && /\d/.test(src[idx + 1])) {
    return true;
  }
  return false;
}

/** Membaca 1 atom matematika untuk pembilang/penyebut pecahan inline sederhana. */
function readMathAtom(src: string, start: number): number {
  let i = start;
  if (i >= src.length) return start;

  // Tanda minus uner opsional
  if (src[i] === '-' && i + 1 < src.length && /[A-Za-z0-9(]/.test(src[i + 1])) {
    i++;
  }

  // Grup kurung
  if (src[i] === '(') {
    const close = findMatchingParen(src, i);
    if (close !== -1) {
      i = close + 1;
    } else {
      return start;
    }
  } else if (/\d/.test(src[i])) {
    const m = src.slice(i).match(/^\d+(?:\.\d+)?(?:[eE][+-]?\d+)?/);
    if (m) i += m[0].length;
    // Koefisien implisit seperti 2h, 2x, 3k
    if (i < src.length && /[A-Za-z]/.test(src[i]) && (i + 1 >= src.length || !/[A-Za-z]/.test(src[i + 1]))) {
      i++;
    }
  } else if (/[A-Za-zΔδεαωπ]/.test(src[i])) {
    const m = src.slice(i).match(/^[A-Za-zΔδεαωπ]+/);
    if (m) i += m[0].length;
  } else {
    return start;
  }

  // Lampiran subscript, superscript, prime, faktorial, dan argumen fungsi
  let guard = 0;
  while (i < src.length && guard < 6) {
    guard++;
    if (src[i] === "'") {
      i++;
      continue;
    }
    if (src[i] === '!') {
      i++;
      continue;
    }
    if (src[i] === '_' || src[i] === '^') {
      if (src[i + 1] === '{') {
        const close = findMatchingParen(src, i + 1, '{', '}');
        if (close !== -1) {
          i = close + 1;
          continue;
        }
      } else if (src[i + 1] === '(') {
        const close = findMatchingParen(src, i + 1, '(', ')');
        if (close !== -1) {
          i = close + 1;
          continue;
        }
      } else {
        const m = src.slice(i + 1).match(/^[+-]?[A-Za-z0-9]+/);
        if (m) {
          i += 1 + m[0].length;
          continue;
        }
      }
    }
    if (src[i] === '(') {
      const close = findMatchingParen(src, i);
      if (close !== -1) {
        i = close + 1;
        continue;
      }
    }
    break;
  }

  return i;
}

/** Membaca subscript/superscript setelah suatu basis. */
function readScriptToken(src: string, idx: number): { content: string; nextIdx: number } | null {
  if (idx >= src.length) return null;
  if (src[idx] === '{') {
    const close = findMatchingParen(src, idx, '{', '}');
    if (close !== -1) {
      return { content: src.slice(idx + 1, close), nextIdx: close + 1 };
    }
  }
  if (src[idx] === '(') {
    const close = findMatchingParen(src, idx, '(', ')');
    if (close !== -1) {
      return { content: src.slice(idx + 1, close), nextIdx: close + 1 };
    }
  }
  // Superscript negatif langsung seperti 10^-2 atau x^-1
  const m = src.slice(idx).match(/^[+-]?[A-Za-z0-9]+/);
  if (m) {
    return { content: m[0], nextIdx: idx + m[0].length };
  }
  return null;
}

function renderInlineFraction(
  numRaw: string,
  denRaw: string,
  key: string,
  depth: number,
): React.ReactNode {
  return (
    <span key={key} className="m-frac">
      <span className="m-num-top">{renderMathNodes(numRaw.trim(), depth + 1, `${key}-n`)}</span>
      <span className="m-den-bot">{renderMathNodes(denRaw.trim(), depth + 1, `${key}-d`)}</span>
    </span>
  );
}

/** Mencoba mengenali pecahan inline bersih pada posisi `i` (misal `(0.0625 / 3.5)`, `(a + b) / 2`, `f(x_n) / f'(x_n)`, `dy/dt`). */
function tryParseInlineFraction(
  src: string,
  i: number,
  depth: number,
  key: string,
): { node: React.ReactNode; nextIdx: number } | null {
  if (depth >= 4) return null;

  // Kasus 1: Notasi turunan eksplisit `dy/dt`, `df/dx`
  const derivMatch = src.slice(i).match(/^d([a-zA-Z])\/d([a-zA-Z])(?![a-zA-Z])/);
  if (derivMatch) {
    const [, topVar, botVar] = derivMatch;
    return {
      node: (
        <span key={key} className="m-frac m-frac-deriv">
          <span className="m-num-top">
            <span className="m-op-d">d</span>
            <var className="m-var">{topVar}</var>
          </span>
          <span className="m-den-bot">
            <span className="m-op-d">d</span>
            <var className="m-var">{botVar}</var>
          </span>
        </span>
      ),
      nextIdx: i + derivMatch[0].length,
    };
  }

  // Kasus 2: Grup kurung `(...)` yang berisi `A / B` atau diikuti `/ denom`
  if (src[i] === '(') {
    const close = findMatchingParen(src, i);
    if (close !== -1) {
      const inner = src.slice(i + 1, close);

      // Subkasus 2a: `(expr) / denom`, contoh `(1.0000 + 2.0000) / 2` atau `(f(x + h) - f(x)) / (2h)`
      const afterClose = src.slice(close + 1);
      const slashAfter = afterClose.match(/^(\s*\/\s*)/);
      if (slashAfter && isPlausibleMathChunk(inner)) {
        const denStart = close + 1 + slashAfter[1].length;
        const denEnd = readMathAtom(src, denStart);
        if (denEnd > denStart) {
          let denText = src.slice(denStart, denEnd).trim();
          if (denText.startsWith('(') && denText.endsWith(')') && findMatchingParen(denText, 0) === denText.length - 1) {
            denText = denText.slice(1, -1);
          }
          if (isPlausibleMathChunk(denText)) {
            return {
              node: renderInlineFraction(inner, denText, key, depth),
              nextIdx: denEnd,
            };
          }
        }
      }

      // Subkasus 2b: `(A / B)` seperti `(0.062500 / 3.500000)` atau `(h/6)`
      // Jangan kupas kurung jika milik pemanggilan fungsi seperti `exp(-dE / T)` atau `sin(x / 2)`
      const isFunctionArgParen = i > 0 && /[A-Za-z]/.test(src[i - 1]);
      if (!isFunctionArgParen) {
        // Cari satu tanda `/` pada kedalaman kurung 0 di dalam `inner`
        let topSlashIdx = -1;
        let slashCount = 0;
        let pDepth = 0;
        for (let k = 0; k < inner.length; k++) {
          const c = inner[k];
          if (c === '(' || c === '[') pDepth++;
          else if (c === ')' || c === ']') pDepth--;
          else if (c === '/' && pDepth === 0) {
            topSlashIdx = k;
            slashCount++;
          }
        }
        if (slashCount === 1 && topSlashIdx > 0 && topSlashIdx < inner.length - 1) {
          const leftPart = inner.slice(0, topSlashIdx).trim();
          const rightPart = inner.slice(topSlashIdx + 1).trim();
          if (isPlausibleMathChunk(leftPart) && isPlausibleMathChunk(rightPart)) {
            // Pertahankan kurung jika dipangkatkan misal `(h/2)^2`
            const followedByPow = src[close + 1] === '^';
            if (!followedByPow) {
              return {
                node: renderInlineFraction(leftPart, rightPart, key, depth),
                nextIdx: close + 1,
              };
            }
          }
        }
      }
    }
  }

  // Kasus 3: Atom matematika langsung `atom / atom` misal `f(x_n) / f'(x_n)`, `a_0/2`, `-dE / T`, `1 / x`
  // Jangan pecah nama metode "Simpson 1/3" agar judul tetap ringkas alami
  const prevPrefix = src.slice(Math.max(0, i - 9), i).toLowerCase();
  if (prevPrefix.endsWith('simpson ') && src.slice(i, i + 3) === '1/3') {
    return null;
  }

  // Jangan mulai di tengah kata
  if (i > 0 && /[A-Za-z0-9]/.test(src[i - 1])) return null;

  const numEnd = readMathAtom(src, i);
  if (numEnd > i && numEnd < src.length) {
    const slashMatch = src.slice(numEnd).match(/^(\s*\/\s*)/);
    if (slashMatch) {
      const numText = src.slice(i, numEnd).trim();
      const denStart = numEnd + slashMatch[1].length;
      const denEnd = readMathAtom(src, denStart);
      if (denEnd > denStart) {
        let denText = src.slice(denStart, denEnd).trim();
        if (
          denText.startsWith('(') &&
          denText.endsWith(')') &&
          findMatchingParen(denText, 0) === denText.length - 1
        ) {
          denText = denText.slice(1, -1);
        }
        // Pastikan tidak terpotong di tengah kata prosa
        const nextAfterDen = src[denEnd];
        if (
          (!nextAfterDen || !/[A-Za-z]/.test(nextAfterDen)) &&
          isPlausibleMathChunk(numText) &&
          isPlausibleMathChunk(denText)
        ) {
          return {
            node: renderInlineFraction(numText, denText, key, depth),
            nextIdx: denEnd,
          };
        }
      }
    }
  }

  return null;
}

/** Parser inti rekursif yang mengubah string matematika/prosa campuran menjadi array ReactNode. */
function renderMathNodes(src: string, depth: number, keyPrefix: string): React.ReactNode[] {
  if (!src || depth > 6) return src ? [src] : [];

  const nodes: React.ReactNode[] = [];
  let i = 0;
  let tokId = 0;

  while (i < src.length) {
    const key = `${keyPrefix}-${tokId++}`;

    // 1. Coba pecahan inline terlebih dulu (`dy/dt`, `(a + b) / 2`, `(0.0625 / 3.5)`, `f(x_n) / f'(x_n)`)
    const frac = tryParseInlineFraction(src, i, depth, key);
    if (frac && frac.nextIdx > i) {
      nodes.push(frac.node);
      i = frac.nextIdx;
      continue;
    }

    const rest = src.slice(i);

    // 2. Akar kuadrat `sqrt(...)`
    if (rest.startsWith('sqrt(')) {
      const close = findMatchingParen(src, i + 4);
      if (close !== -1) {
        const inner = src.slice(i + 5, close);
        nodes.push(
          <span key={key} className="m-sqrt">
            <span className="m-sqrt-sym" aria-hidden="true">√</span>
            <span className="m-sqrt-rad">{renderMathNodes(inner, depth + 1, `${key}-r`)}</span>
          </span>,
        );
        i = close + 1;
        continue;
      }
    }

    // 3. Notasi penjumlahan `sum_{...}`
    if (rest.startsWith('sum_')) {
      const subTok = readScriptToken(src, i + 4);
      if (subTok) {
        nodes.push(
          <span key={key} className="m-sum-inline">
            <span className="m-sigma">Σ</span>
            <sub className="m-sub">{renderMathNodes(subTok.content, depth + 1, `${key}-sub`)}</sub>
          </span>,
        );
        i = subTok.nextIdx;
        continue;
      }
    }

    // 4. Operator multi-karakter (`<=`, `>=`, `!=`, `->`, `+/-`)
    if (rest.startsWith('<=')) {
      nodes.push(<span key={key} className="m-op">≤</span>);
      i += 2;
      continue;
    }
    if (rest.startsWith('>=')) {
      nodes.push(<span key={key} className="m-op">≥</span>);
      i += 2;
      continue;
    }
    if (rest.startsWith('!=')) {
      nodes.push(<span key={key} className="m-op">≠</span>);
      i += 2;
      continue;
    }
    if (rest.startsWith('->')) {
      nodes.push(<span key={key} className="m-arrow">→</span>);
      i += 2;
      continue;
    }
    if (rest.startsWith('+/-')) {
      nodes.push(<span key={key} className="m-op">±</span>);
      i += 3;
      continue;
    }

    // 5. `Delta E` atau `dE` sebagai energi ΔE
    const deltaEMatch = rest.match(/^(?:Delta\s+E|dE)(?![A-Za-z0-9_])/);
    if (deltaEMatch && (i === 0 || !/[A-Za-z0-9]/.test(src[i - 1]))) {
      nodes.push(
        <span key={key} className="m-delta-e">
          <span className="m-greek">Δ</span>
          <var className="m-var">E</var>
        </span>,
      );
      i += deltaEMatch[0].length;
      continue;
    }

    // 6. Grup kurung berpangkat, misal `(x^2 - 4)^2` atau `(x - a)^k`
    if (src[i] === '(') {
      const close = findMatchingParen(src, i);
      if (close !== -1 && src[close + 1] === '^') {
        const supTok = readScriptToken(src, close + 2);
        if (supTok) {
          const inner = src.slice(i + 1, close);
          nodes.push(
            <span key={key} className="m-pow-group">
              ({renderMathNodes(inner, depth + 1, `${key}-in`)})
              <sup className="m-sup">{renderMathNodes(supTok.content, depth + 1, `${key}-sup`)}</sup>
            </span>,
          );
          i = supTok.nextIdx;
          continue;
        }
      }
    }

    // 7. Angka (termasuk notasi ilmiah `3.19e-4` & pangkat seperti `10^-2`)
    const numMatch = rest.match(/^\d+(?:\.\d+)?(?:[eE][+-]?\d+)?/);
    if (numMatch && (i === 0 || !/[A-Za-z_]/.test(src[i - 1]))) {
      const rawNum = numMatch[0];
      let nextIdx = i + rawNum.length;
      let numNode: React.ReactNode = renderNumberNode(rawNum, `${key}-num`);

      // Cek apakah langsung dipangkatkan, misal `10^-2` atau `2^3`
      if (src[nextIdx] === '^') {
        const supTok = readScriptToken(src, nextIdx + 1);
        if (supTok) {
          numNode = (
            <span key={key} className="m-scripted">
              {numNode}
              <sup className="m-sup">{renderMathNodes(supTok.content, depth + 1, `${key}-sup`)}</sup>
            </span>
          );
          nextIdx = supTok.nextIdx;
        }
      }
      nodes.push(numNode);
      i = nextIdx;
      continue;
    }

    // 8. Pengenal / Kata / Variabel Matematika + subscript / superscript / prime
    const wordMatch = rest.match(/^[A-Za-z]+/);
    if (wordMatch) {
      const word = wordMatch[0];
      let nextIdx = i + word.length;

      // Khusus `k1`..`k4` (RK4) tanpa underscore
      const rkMatch =
        word.length === 1 &&
        word === 'k' &&
        /[1-4]/.test(src[nextIdx] ?? '') &&
        !/[A-Za-z0-9]/.test(src[nextIdx + 1] ?? '') &&
        (i === 0 || !/[A-Za-z]/.test(src[i - 1]));

      if (rkMatch) {
        const digit = src[nextIdx];
        nodes.push(
          <span key={key} className="m-scripted">
            <var className="m-var">k</var>
            <sub className="m-sub">{digit}</sub>
          </span>,
        );
        i = nextIdx + 1;
        continue;
      }

      // Khusus `w_0` -> ω₀ (frekuensi sudut Fourier)
      if (word === 'w' && src[nextIdx] === '_') {
        const subTok = readScriptToken(src, nextIdx + 1);
        if (subTok) {
          nodes.push(
            <span key={key} className="m-scripted">
              <span className="m-greek">ω</span>
              <sub className="m-sub">{renderMathNodes(subTok.content, depth + 1, `${key}-sub`)}</sub>
            </span>,
          );
          i = subTok.nextIdx;
          continue;
        }
      }

      // Khusus `sum_ganjil` / `sum_genap` pada Simpson 1/3
      if (word === 'sum' && src[nextIdx] === '_') {
        const subTok = readScriptToken(src, nextIdx + 1);
        if (subTok) {
          nodes.push(
            <span key={key} className="m-sum-inline">
              <span className="m-sigma">Σ</span>
              <sub className="m-sub">{renderMathNodes(subTok.content, depth + 1, `${key}-sub`)}</sub>
            </span>,
          );
          i = subTok.nextIdx;
          continue;
        }
      }

      // Khusus diferensial `dx`, `dt`, `dy` dan hasil kali `kx` dalam rumus
      if ((word === 'dx' || word === 'dt' || word === 'dy') && (i === 0 || !/[A-Za-z]/.test(src[i - 1]))) {
        nodes.push(
          <span key={key} className="m-scripted">
            <span className="m-op-d">d</span>
            <var className="m-var">{word[1]}</var>
          </span>,
        );
        i = nextIdx;
        continue;
      }
      if (word === 'kx' && (i === 0 || !/[A-Za-z]/.test(src[i - 1]))) {
        nodes.push(
          <span key={key} className="m-scripted">
            <var className="m-var">k</var>
            <var className="m-var">x</var>
          </span>,
        );
        i = nextIdx;
        continue;
      }

      // Fungsi trigonometri/log/exp tegak (sin, cos, exp, dll.) diikuti `(`
      if (MATH_FUNCTIONS.has(word) && src[nextIdx] === '(') {
        nodes.push(
          <span key={key} className="m-fn">
            {word}
          </span>,
        );
        i = nextIdx;
        continue;
      }

      // Kata Yunani (`alpha`, `epsilon`, `Delta`, `delta`, `omega`, `pi`)
      if (word in GREEK_WORDS) {
        const sym = GREEK_WORDS[word];
        let subNode: React.ReactNode = null;
        let supNode: React.ReactNode = null;

        let gGuard = 0;
        while (gGuard < 2 && nextIdx < src.length) {
          gGuard++;
          if (src[nextIdx] === '_') {
            const subTok = readScriptToken(src, nextIdx + 1);
            if (subTok) {
              subNode = <sub className="m-sub">{renderMathNodes(subTok.content, depth + 1, `${key}-gs`)}</sub>;
              nextIdx = subTok.nextIdx;
              continue;
            }
          }
          if (src[nextIdx] === '^') {
            const supTok = readScriptToken(src, nextIdx + 1);
            if (supTok) {
              supNode = <sup className="m-sup">{renderMathNodes(supTok.content, depth + 1, `${key}-gp`)}</sup>;
              nextIdx = supTok.nextIdx;
              continue;
            }
          }
          break;
        }

        nodes.push(
          <span key={key} className="m-scripted">
            <span className="m-greek">{sym}</span>
            {subNode}
            {supNode}
          </span>,
        );
        i = nextIdx;
        continue;
      }

      // Variabel 1 huruf (atau 1 huruf diikuti `_`, `^`, `'`)
      const hasAttachment =
        nextIdx < src.length && (src[nextIdx] === '_' || src[nextIdx] === '^' || src[nextIdx] === "'");

      if (word.length === 1 && (SINGLE_LETTER_VARS.has(word) || hasAttachment)) {
        // Kumpulkan prime, subscript, superscript (termasuk `f^(k)` -> f⁽ᵏ⁾)
        let primes = '';
        let subNode: React.ReactNode = null;
        let supNode: React.ReactNode = null;

        let aGuard = 0;
        while (aGuard < 4 && nextIdx < src.length) {
          aGuard++;
          if (src[nextIdx] === "'") {
            primes += '′';
            nextIdx++;
            continue;
          }
          if (src[nextIdx] === '_') {
            const subTok = readScriptToken(src, nextIdx + 1);
            if (subTok) {
              subNode = (
                <sub className="m-sub">
                  {renderMathNodes(subTok.content, depth + 1, `${key}-sub`)}
                </sub>
              );
              nextIdx = subTok.nextIdx;
              continue;
            }
          }
          if (src[nextIdx] === '^') {
            const isParenOrder = word === 'f' && src[nextIdx + 1] === '(';
            const supTok = readScriptToken(src, nextIdx + 1);
            if (supTok) {
              supNode = (
                <sup className="m-sup">
                  {isParenOrder ? '(' : ''}
                  {renderMathNodes(supTok.content, depth + 1, `${key}-sup`)}
                  {isParenOrder ? ')' : ''}
                </sup>
              );
              nextIdx = supTok.nextIdx;
              continue;
            }
          }
          break;
        }

        // Untuk `O(h^4)`, `O` tetap tegak / bergaya Big-O
        const baseNode =
          word === 'O' && src[nextIdx] === '(' ? (
            <span className="m-bigo">O</span>
          ) : (
            <var className="m-var">{word}</var>
          );

        nodes.push(
          <span key={key} className="m-scripted">
            {baseNode}
            {primes && <span className="m-prime">{primes}</span>}
            {subNode}
            {supNode}
          </span>,
        );
        i = nextIdx;
        continue;
      }

      // Kata biasa yang kebetulan memiliki underscore teknis (misal `alpha_baru` sudah ditangani; fallback aman)
      nodes.push(word);
      i = nextIdx;
      continue;
    }

    // 9. Tanda bintang perkalian `*` -> titik tengah `·`
    if (src[i] === '*') {
      nodes.push(
        <span key={key} className="m-dot">
          ·
        </span>,
      );
      i++;
      continue;
    }

    // 10. Tilde aproksimasi `~` -> `≈`
    if (src[i] === '~') {
      nodes.push(
        <span key={key} className="m-op">
          ≈
        </span>,
      );
      i++;
      continue;
    }

    // 11. Tanda minus / pengurangan `-` (pertahankan tanda hubung pada kata seperti `Newton-Raphson` atau `sumbu-x`)
    if (src[i] === '-') {
      const prevCh = i > 0 ? src[i - 1] : '';
      const nextCh = i + 1 < src.length ? src[i + 1] : '';
      if (prevCh === ' ' && nextCh === ' ') {
        nodes.push(
          <span key={key} className="m-minus-bin">
            −
          </span>,
        );
        i++;
        continue;
      }
      if (isUnaryMinusContext(src, i) && /[A-Za-z0-9(Δ]/.test(nextCh)) {
        nodes.push(
          <span key={key} className="m-minus-unary">
            −
          </span>,
        );
        i++;
        continue;
      }
      nodes.push('-');
      i++;
      continue;
    }

    // 12. Tanda `|` nilai mutlak
    if (src[i] === '|') {
      nodes.push(
        <span key={key} className="m-abs-bar">
          |
        </span>,
      );
      i++;
      continue;
    }

    // 12b. Tanda `=` rapat pada log Python (misal `n=4`, `f(a)=-2`, `k1=-9`) diberi spasi lega di level luar
    if (src[i] === '=' && depth === 0) {
      const prevSp = i > 0 && src[i - 1] === ' ';
      const nextSp = i + 1 < src.length && src[i + 1] === ' ';
      if (!prevSp && !nextSp) {
        nodes.push(
          <span key={key} className="m-eq-inline">
            {' = '}
          </span>,
        );
        i++;
        continue;
      }
    }

    // 13. Karakter tunggal lain (spasi, koma, titik, kurung, `=`, `<`, `>`, `+`, dll.)
    // Gabungkan spasi dan tanda baca biasa
    nodes.push(src[i]);
    i++;
  }

  return nodes;
}

export interface MathInlineProps {
  text: string;
  className?: string;
}

/**
 * Merender teks campuran (Bahasa Indonesia + notasi numerik/aljabar) menjadi
 * tipografi matematika yang bersih, elegan, dan langsung terbaca manusia.
 */
export const MathInline: React.FC<MathInlineProps> = ({ text, className }) => {
  const rendered = React.useMemo(() => renderMathNodes(text ?? '', 0, 'mi'), [text]);
  return <span className={className ? `math-inline ${className}` : 'math-inline'}>{rendered}</span>;
};

/** Alias praktis untuk komponen lain yang ingin memakai `<MathExpr text="..." />`. */
export const MathExpr = MathInline;

// ============================================================================
// KOMPONEN PERSAMAAN UTAMA BUKU TEKS (`PrettyFormulaDisplay`)
// ============================================================================

interface DisplayFracProps {
  num: React.ReactNode;
  den: React.ReactNode;
  accent?: boolean;
}

const DisplayFrac: React.FC<DisplayFracProps> = ({ num, den, accent = false }) => (
  <span className={`mf-frac ${accent ? 'is-accent' : ''}`}>
    <span className="mf-num">{num}</span>
    <span className="mf-bar" aria-hidden="true" />
    <span className="mf-den">{den}</span>
  </span>
);

interface BigOpProps {
  symbol: 'Σ' | '∫';
  top: React.ReactNode;
  bottom: React.ReactNode;
}

const BigOp: React.FC<BigOpProps> = ({ symbol, top, bottom }) => (
  <span className={`mf-bigop ${symbol === '∫' ? 'is-integral' : 'is-sigma'}`}>
    <span className="mf-lim-top">{top}</span>
    <span className="mf-bigsym" aria-hidden="true">
      {symbol}
    </span>
    <span className="mf-lim-bot">{bottom}</span>
  </span>
);

const V: React.FC<{ children: React.ReactNode; cls?: string }> = ({ children, cls = 'mf-var' }) => (
  <var className={cls}>{children}</var>
);

export interface PrettyFormulaDisplayProps {
  methodName: string;
  rawFormula: string;
  legendOverride?: string;
}

/**
 * Menampilkan persamaan utama dari 6 modul Komputasi Numerik dalam format buku teks
 * kalkulus berukuran besar dengan pecahan bertumpuk sejati, integral tinggi,
 * notasi sigma berbatas, dan kode warna semantik yang ramah mata.
 */
export const PrettyFormulaDisplay: React.FC<PrettyFormulaDisplayProps> = ({
  methodName,
  rawFormula,
  legendOverride,
}) => {
  const key = `${methodName} ${rawFormula}`.toLowerCase();

  let equation: React.ReactNode = null;
  let legend = '';

  if (key.includes('newton')) {
    equation = (
      <div className="mf-line">
        <span className="mf-lhs">
          <V cls="mf-lhs">x</V>
          <sub>n+1</sub>
        </span>
        <span className="mf-eq">=</span>
        <span className="mf-term">
          <V>x</V>
          <sub>n</sub>
        </span>
        <span className="mf-op mf-coral">−</span>
        <DisplayFrac
          accent
          num={
            <>
              <V>f</V>(<V>x</V>
              <sub>n</sub>)
            </>
          }
          den={
            <>
              <V cls="mf-accent">f′</V>(<V>x</V>
              <sub>n</sub>)
            </>
          }
        />
      </div>
    );
    legend = "Garis singgung meluncur cepat menuju akar f(x) = 0 · Syarat aman |f'(x_n)| >= 0.05";
  } else if (key.includes('bisection') || key.includes('(a + b) / 2')) {
    equation = (
      <div className="mf-line mf-line-wrap">
        <span className="mf-lhs">
          <V cls="mf-lhs">c</V>
        </span>
        <span className="mf-eq">=</span>
        <DisplayFrac
          accent
          num={
            <>
              <V>a</V> <span className="mf-op">+</span> <V>b</V>
            </>
          }
          den={<span className="mf-num">2</span>}
        />
        <span className="mf-cond-pill">
          <span className="mf-cond-label">syarat</span>
          <span>
            <V>f</V>(<V>a</V>) <span className="mf-op">·</span> <V>f</V>(<V>b</V>){' '}
            <span className="mf-op">&lt;</span> 0
          </span>
        </span>
      </div>
    );
    legend = 'Membelah selang [a, b] tepat setengahnya · Galat pasti menyusut 50% tiap langkah';
  } else if (key.includes('taylor') || key.includes('p_n(x)')) {
    equation = (
      <div className="mf-line">
        <span className="mf-lhs">
          <V cls="mf-lhs">P</V>
          <sub>n</sub>(<V cls="mf-lhs">x</V>)
        </span>
        <span className="mf-eq">=</span>
        <BigOp
          symbol="Σ"
          top={<V cls="mf-accent">n</V>}
          bottom={
            <>
              <V cls="mf-accent">k</V>=0
            </>
          }
        />
        <DisplayFrac
          accent
          num={
            <>
              <V>f</V>
              <sup>
                (<V>k</V>)
              </sup>
              (<V>x</V>
              <sub>0</sub>)
            </>
          }
          den={
            <>
              <V>k</V>!
            </>
          }
        />
        <span className="mf-op">·</span>
        <span className="mf-term">
          (<V>x</V> <span className="mf-op">−</span> <V>x</V>
          <sub>0</sub>)
          <sup>
            <V>k</V>
          </sup>
        </span>
      </div>
    );
    legend = 'Polinomial hampiran di sekitar titik jangkar x_0 · Sisa galat R_n(x) = |f(x) - P_n(x)|';
  } else if (key.includes('fourier') || key.includes('s_n(x)')) {
    equation = (
      <div className="mf-line mf-line-wrap">
        <span className="mf-lhs">
          <V cls="mf-lhs">S</V>
          <sub>N</sub>(<V cls="mf-lhs">x</V>)
        </span>
        <span className="mf-eq">=</span>
        <span className="mf-term">
          <V>a</V>
          <sub>0</sub>
        </span>
        <span className="mf-op">+</span>
        <BigOp
          symbol="Σ"
          top={<V cls="mf-accent">N</V>}
          bottom={
            <>
              <V cls="mf-accent">k</V>=1
            </>
          }
        />
        <span className="mf-bracket">[</span>
        <span className="mf-term">
          <V cls="mf-mint">a</V>
          <sub>k</sub> <span className="mf-fn">cos</span>(<V>k</V>ω<sub>0</sub>
          <V>x</V>)
        </span>
        <span className="mf-op">+</span>
        <span className="mf-term">
          <V cls="mf-accent">b</V>
          <sub>k</sub> <span className="mf-fn">sin</span>(<V>k</V>ω<sub>0</sub>
          <V>x</V>)
        </span>
        <span className="mf-bracket">]</span>
      </div>
    );
    legend = 'Uraian harmonik gelombang periodik dengan frekuensi dasar w_0 = 2pi / T';
  } else if (key.includes('simpson') || key.includes('i_simpson')) {
    equation = (
      <div className="mf-line mf-line-wrap">
        <BigOp symbol="∫" top={<V cls="mf-accent">b</V>} bottom={<V cls="mf-accent">a</V>} />
        <span className="mf-term">
          <V>f</V>(<V>x</V>) d<V>x</V>
        </span>
        <span className="mf-eq">≈</span>
        <DisplayFrac accent num={<V cls="mf-accent">h</V>} den={<span>3</span>} />
        <span className="mf-bracket">[</span>
        <span className="mf-term">
          <V>f</V>(<V>x</V>
          <sub>0</sub>) <span className="mf-op">+</span> <span className="mf-mint">4</span>
          <V>f</V>(<V>x</V>
          <sub>1</sub>) <span className="mf-op">+</span> <span className="mf-accent">2</span>
          <V>f</V>(<V>x</V>
          <sub>2</sub>) <span className="mf-op">+ … +</span> <V>f</V>(<V>x</V>
          <sub>n</sub>)
        </span>
        <span className="mf-bracket">]</span>
      </div>
    );
    legend = 'Aturan Simpson 1/3 parabola kuadratik · Wajib partisi n genap · Akurasi O(h^4)';
  } else if (key.includes('trapesium') || key.includes('i_trap')) {
    equation = (
      <div className="mf-line mf-line-wrap">
        <BigOp symbol="∫" top={<V cls="mf-accent">b</V>} bottom={<V cls="mf-accent">a</V>} />
        <span className="mf-term">
          <V>f</V>(<V>x</V>) d<V>x</V>
        </span>
        <span className="mf-eq">≈</span>
        <DisplayFrac accent num={<V cls="mf-accent">h</V>} den={<span>2</span>} />
        <span className="mf-bracket">[</span>
        <span className="mf-term">
          <V>f</V>(<V>x</V>
          <sub>0</sub>) <span className="mf-op">+</span> <span className="mf-mint">2</span>
          <span className="mf-mini-sigma">Σ</span>
          <V>f</V>(<V>x</V>
          <sub>i</sub>) <span className="mf-op">+</span> <V>f</V>(<V>x</V>
          <sub>n</sub>)
        </span>
        <span className="mf-bracket">]</span>
      </div>
    );
    legend = 'Integrasi Trapesium komposit dengan lebar langkah h = (b - a) / n · Akurasi O(h^2)';
  } else if (key.includes('persegi panjang') || key.includes('i_rect')) {
    equation = (
      <div className="mf-line mf-line-wrap">
        <BigOp symbol="∫" top={<V cls="mf-accent">b</V>} bottom={<V cls="mf-accent">a</V>} />
        <span className="mf-term">
          <V>f</V>(<V>x</V>) d<V>x</V>
        </span>
        <span className="mf-eq">≈</span>
        <V cls="mf-accent">h</V>
        <span className="mf-op">·</span>
        <BigOp
          symbol="Σ"
          top={
            <>
              <V cls="mf-accent">n</V>−1
            </>
          }
          bottom={
            <>
              <V cls="mf-accent">i</V>=0
            </>
          }
        />
        <span className="mf-term">
          <V>f</V>(<V>x</V>
          <sub>i</sub>)
        </span>
      </div>
    );
    legend = 'Integrasi Riemann pias persegi panjang dengan h = (b - a) / n · Akurasi O(h)';
  } else if (key.includes('terpusat') || key.includes('central')) {
    equation = (
      <div className="mf-line">
        <span className="mf-lhs">
          <V cls="mf-lhs">f′</V>(<V cls="mf-lhs">x</V>)
        </span>
        <span className="mf-eq">≈</span>
        <DisplayFrac
          accent
          num={
            <>
              <V>f</V>(<V>x</V> <span className="mf-op">+</span> <V cls="mf-accent">h</V>){' '}
              <span className="mf-op mf-coral">−</span> <V>f</V>(<V>x</V>{' '}
              <span className="mf-op mf-coral">−</span> <V cls="mf-accent">h</V>)
            </>
          }
          den={
            <>
              2<V cls="mf-accent">h</V>
            </>
          }
        />
      </div>
    );
    legend = 'Beda Hingga Terpusat simetris di kiri-kanan x · Akurasi tinggi O(h^2)';
  } else if (key.includes('mundur') || key.includes('backward')) {
    equation = (
      <div className="mf-line">
        <span className="mf-lhs">
          <V cls="mf-lhs">f′</V>(<V cls="mf-lhs">x</V>)
        </span>
        <span className="mf-eq">≈</span>
        <DisplayFrac
          accent
          num={
            <>
              <V>f</V>(<V>x</V>) <span className="mf-op mf-coral">−</span> <V>f</V>(<V>x</V>{' '}
              <span className="mf-op mf-coral">−</span> <V cls="mf-accent">h</V>)
            </>
          }
          den={<V cls="mf-accent">h</V>}
        />
      </div>
    );
    legend = 'Beda Hingga Mundur memanfaatkan titik sebelumnya (x - h) · Akurasi O(h)';
  } else if (key.includes('maju') || key.includes('forward')) {
    equation = (
      <div className="mf-line">
        <span className="mf-lhs">
          <V cls="mf-lhs">f′</V>(<V cls="mf-lhs">x</V>)
        </span>
        <span className="mf-eq">≈</span>
        <DisplayFrac
          accent
          num={
            <>
              <V>f</V>(<V>x</V> <span className="mf-op">+</span> <V cls="mf-accent">h</V>){' '}
              <span className="mf-op mf-coral">−</span> <V>f</V>(<V>x</V>)
            </>
          }
          den={<V cls="mf-accent">h</V>}
        />
      </div>
    );
    legend = 'Beda Hingga Maju mengintip kemiringan kurva ke depan (x + h) · Akurasi O(h)';
  } else if (key.includes('rk4') || key.includes('runge-kutta')) {
    equation = (
      <div className="mf-line mf-line-wrap">
        <span className="mf-lhs">
          <V cls="mf-lhs">y</V>
          <sub>n+1</sub>
        </span>
        <span className="mf-eq">=</span>
        <span className="mf-term">
          <V>y</V>
          <sub>n</sub>
        </span>
        <span className="mf-op">+</span>
        <DisplayFrac accent num={<V cls="mf-accent">h</V>} den={<span>6</span>} />
        <span className="mf-term">
          (<V cls="mf-mint">k</V>
          <sub>1</sub> <span className="mf-op">+</span> 2<V cls="mf-accent">k</V>
          <sub>2</sub> <span className="mf-op">+</span> 2<V cls="mf-accent">k</V>
          <sub>3</sub> <span className="mf-op">+</span> <V cls="mf-mint">k</V>
          <sub>4</sub>)
        </span>
      </div>
    );
    legend = 'Runge-Kutta Orde-4 merata-rata 4 gradien PDB · Galat lokal sangat kecil O(h^4)';
  } else if (key.includes('euler')) {
    equation = (
      <div className="mf-line">
        <span className="mf-lhs">
          <V cls="mf-lhs">y</V>
          <sub>n+1</sub>
        </span>
        <span className="mf-eq">=</span>
        <span className="mf-term">
          <V>y</V>
          <sub>n</sub>
        </span>
        <span className="mf-op">+</span>
        <V cls="mf-accent">h</V>
        <span className="mf-op">·</span>
        <span className="mf-term">
          <V cls="mf-mint">g</V>(<V>t</V>
          <sub>n</sub>, <V>y</V>
          <sub>n</sub>)
        </span>
      </div>
    );
    legend = 'Metode Euler melangkah searah gradien dy/dt = g(t_n, y_n) · Akurasi O(h)';
  } else if (key.includes('gradient descent') || key.includes('alpha * f')) {
    equation = (
      <div className="mf-line">
        <span className="mf-lhs">
          <V cls="mf-lhs">x</V>
          <sub>n+1</sub>
        </span>
        <span className="mf-eq">=</span>
        <span className="mf-term">
          <V>x</V>
          <sub>n</sub>
        </span>
        <span className="mf-op mf-coral">−</span>
        <span className="mf-accent">α</span>
        <span className="mf-op">·</span>
        <span className="mf-term">
          <V cls="mf-mint">f′</V>(<V>x</V>
          <sub>n</sub>)
        </span>
      </div>
    );
    legend = 'Menuruni gradien fungsi menuju lembah minimum dengan laju belajar alpha';
  } else if (key.includes('simulated annealing') || key.includes('exp(-de / t)')) {
    equation = (
      <div className="mf-line mf-line-wrap">
        <span className="mf-lhs">
          <V cls="mf-lhs">P</V>(terima)
        </span>
        <span className="mf-eq">=</span>
        <span className="mf-piecewise">
          <span className="mf-brace" aria-hidden="true">
            {'{'}
          </span>
          <span className="mf-cases">
            <span className="mf-case-row">
              <span className="mf-mint">1</span>
              <span className="mf-case-cond">
                jika Δ<V>E</V> ≤ 0
              </span>
            </span>
            <span className="mf-case-row">
              <span className="mf-exp-term">
                <span className="mf-fn">exp</span>
                <span>(</span>
                <span className="mf-coral">−</span>
                <DisplayFrac
                  accent
                  num={
                    <>
                      Δ<V>E</V>
                    </>
                  }
                  den={<V cls="mf-accent">T</V>}
                />
                <span>)</span>
              </span>
              <span className="mf-case-cond">
                jika Δ<V>E</V> &gt; 0
              </span>
            </span>
          </span>
        </span>
      </div>
    );
    legend = 'Probabilitas Boltzmann menerima lompatan uphill saat T tinggi agar lolos Local Minimum';
  } else if (key.includes('learning rate') || key.includes('alpha_baru')) {
    const factorMatch = rawFormula.match(/\*\s*([0-9.]+)/);
    const factorStr = factorMatch ? trimDecimalString(factorMatch[1]) : 'faktor';
    equation = (
      <div className="mf-line">
        <span className="mf-lhs">
          α<sub>baru</sub>
        </span>
        <span className="mf-eq">=</span>
        <span className="mf-accent">α</span>
        <span className="mf-op">·</span>
        <span className="mf-mint">{factorStr}</span>
      </div>
    );
    legend = 'Menyetel ulang besar langkah Gradient Descent agar cepat konvergen tanpa overshoot';
  } else if (key.includes('partisi') || key.includes('n_baru')) {
    equation = (
      <div className="mf-line">
        <span className="mf-lhs">
          <V cls="mf-lhs">n</V>
          <sub>baru</sub>
        </span>
        <span className="mf-eq">=</span>
        <V>n</V>
        <span className="mf-op">+</span>
        <span className="mf-accent">Δn</span>
      </div>
    );
    legend = 'Mengubah jumlah sub-interval integrasi (pastikan n genap untuk Simpson 1/3)';
  } else {
    equation = (
      <div className="mf-line mf-line-fallback">
        <MathInline text={rawFormula} />
      </div>
    );
    legend = 'Rumus komputasi numerik aktif';
  }

  const finalLegend = legendOverride ?? legend;

  return (
    <div className="mf-slate" role="region" aria-label={`Persamaan ${methodName}`}>
      <span className="mf-corner mf-c-tl" aria-hidden="true" />
      <span className="mf-corner mf-c-tr" aria-hidden="true" />
      <span className="mf-corner mf-c-bl" aria-hidden="true" />
      <span className="mf-corner mf-c-br" aria-hidden="true" />
      <div className="mf-equation-stage">{equation}</div>
      {finalLegend && (
        <div className="mf-legend">
          <MathInline text={finalLegend} />
        </div>
      )}
    </div>
  );
};
