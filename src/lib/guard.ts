/**
 * Editorial checks. Pure functions: text in, problems with line numbers out.
 * scripts/guard.ts runs them over the source before every build.
 */
import { isMap, isScalar, isSeq, LineCounter, parseDocument, type Document } from 'yaml';

export type Check = 'citation' | 'dosing' | 'vendor' | 'link' | 'description' | 'integrity';

export interface Problem {
  check: Check;
  file: string;
  line: number;
  message: string;
}

export interface Waiver {
  text: string;
  reason: string;
}

export interface UsedWaiver extends Waiver {
  file: string;
  line: number;
}

export interface GuardContext {
  /** Reference id to whether it is verified. */
  references: Map<string, boolean>;
  /** Exact URLs that content may link to: those in references.ts. */
  allowedUrls: Set<string>;
  /** Internal paths that exist, such as /about/ and /favicon.svg. */
  routes: Set<string>;
}

export interface GuardResult {
  problems: Problem[];
  waiversUsed: UsedWaiver[];
  waiversUnused: UsedWaiver[];
}

const lineAt = (text: string, index: number) => text.slice(0, index).split('\n').length;

/** Same length and same newlines, so indexes and line numbers stay true. */
const blank = (s: string) => s.replace(/[^\n]/g, ' ');

export const squash = (s: string) => s.replace(/\s+/g, ' ').trim();

// ---------------------------------------------------------------- frontmatter

export interface Frontmatter {
  data: Record<string, unknown>;
  /** Line of a top-level key, or 1. */
  line: (key: string, index?: number) => number;
  /** The file with the frontmatter blanked out. */
  body: string;
  /** The file with only the guardWaivers block blanked out. */
  scannable: string;
}

export function readFrontmatter(text: string): Frontmatter {
  const m = /^---\r?\n([\s\S]*?)\r?\n---(?=\r?\n|$)/.exec(text);
  if (!m) return { data: {}, line: () => 1, body: text, scannable: text };

  const counter = new LineCounter();
  const doc: Document = parseDocument(m[1]!, { lineCounter: counter });
  const offset = text.indexOf('\n') + 1;
  const pairs = isMap(doc.contents) ? doc.contents.items : [];
  const find = (key: string) => pairs.find((p) => isScalar(p.key) && p.key.value === key);

  const line = (key: string, index?: number) => {
    const pair = find(key);
    if (!pair || !isScalar(pair.key)) return 1;
    let pos = pair.key.range?.[0] ?? 0;
    if (index !== undefined && isSeq(pair.value)) {
      const item = pair.value.items[index] as { range?: [number, number, number] } | undefined;
      pos = item?.range?.[0] ?? pos;
    }
    return counter.linePos(pos).line + 1; // +1 for the opening ---
  };

  let scannable = text;
  const waivers = find('guardWaivers');
  if (waivers && isScalar(waivers.key)) {
    const start = offset + (waivers.key.range?.[0] ?? 0);
    const value = waivers.value as { range?: [number, number, number] } | null;
    const end = offset + (value?.range?.[2] ?? start - offset);
    scannable = text.slice(0, start) + blank(text.slice(start, end)) + text.slice(end);
  }

  const data = (doc.toJS() ?? {}) as Record<string, unknown>;
  return { data, line, body: blank(m[0]) + text.slice(m[0].length), scannable };
}

// ------------------------------------------------------------------ sentences

interface Sentence {
  text: string;
  line: number;
}

const ENTITIES: Record<string, string> = {
  nbsp: ' ',
  thinsp: ' ',
  ensp: ' ',
  emsp: ' ',
  micro: 'µ',
  mu: 'μ',
};

/**
 * Reduces markup to prose, then splits it into sentences. Wrapped lines are
 * joined. Tags, emphasis and entities inside a phrase do not hide it.
 */
export function sentences(source: string): Sentence[] {
  // Map each kept character back to its index in the source.
  let out = '';
  const at: number[] = [];
  const push = (s: string, i: number) => {
    for (const ch of s) {
      for (let k = 0; k < ch.length; k++) at.push(i);
      out += ch;
    }
  };
  // Inline tags vanish; any other tag ends the sentence.
  const token =
    /<\/?(?:a|abbr|b|cite|em|i|small|span|strong|sub|sup|Cite)\b[^>]*>|<!--[\s\S]*?-->|<[^>]*>|&(?:#(\d+)|#x([\da-f]+)|(\w+));|[*`]|\u00a0|\u2009|\u202f|(\n[ \t]*)(?=\n|[-+*|#>][ \t]|\d+\.[ \t])|[\s\S]/giu;
  for (const m of source.matchAll(token)) {
    const t = m[0];
    const i = m.index;
    if (m[1]) push(String.fromCodePoint(Number(m[1])), i);
    else if (m[2]) push(String.fromCodePoint(parseInt(m[2], 16)), i);
    else if (m[3]) push(ENTITIES[m[3]] ?? ' ', i);
    else if (/^<\/?(?:a|abbr|b|cite|em|i|small|span|strong|sub|sup|Cite)\b/i.test(t)) continue;
    else if (t.startsWith('<!--')) continue;
    else if (t.length > 1 && t.startsWith('<')) push('\u0000', i);
    else if (t === '*' || t === '`') continue;
    else if (t === '\u00a0' || t === '\u2009' || t === '\u202f') push(' ', i);
    else if (m[4]) push('\u0000', i); // blank line, list item, heading or table row
    else push(t, i);
  }

  const found: Sentence[] = [];
  for (const m of out.matchAll(/(?:[^\u0000.!?]|[.!?](?!\s|\u0000|$))+[.!?]*/gu)) {
    const text = squash(m[0]);
    if (!text) continue;
    const lead = m[0].length - m[0].trimStart().length;
    found.push({ text, line: lineAt(source, at[m.index + lead] ?? 0) });
  }
  return found;
}

// --------------------------------------------------------------------- dosing

const NUMBER = String.raw`(?:\d[\d.,]*|half an?|an?|one|two|three|four|five|six|seven|eight|nine|ten|twenty|fifty|hundred)`;
const UNIT = String.raw`(?:mg|mcg|ug|µg|μg|g|iu|ml|cc|units?|(?:milli|micro)grams?|(?:milli|micro)grammes?|millilit(?:er|re)s?)`;
const QUANTITY = new RegExp(String.raw`(?<![\w.])${NUMBER}[\s-]*${UNIT}(?![\w])`, 'i');

const COUNT = String.raw`(?:\d+|other|second|third|two|three|four|five|six|seven|few|couple of)`;
const PERIOD = String.raw`(?:hours?|days?|weeks?|months?|mornings?|evenings?|nights?)`;
const ADMINISTRATION = [
  /\binject(?:s|ed|ing|ions?)?\b/i,
  /\breconstitut\w*/i,
  /\bbacteriostatic\b/i,
  /\bsyringes?\b/i,
  /\btitrat\w*/i,
  /\bloading (?:dose|phase)\b/i,
  /\bmaintenance dose\b/i,
  /\b(?:administer|self-administer\w*)\b/i,
  /\bcycl(?:es?|ing)\b/i,
  /\b(?:daily|nightly|weekly|biweekly|fortnightly|monthly)\b/i,
  new RegExp(String.raw`(?:\bper|\ba|\beach|/)\s*(?:day|week|month|night)\b`, 'i'),
  /(?:\bper|\beach|\/)\s*dose\b/i,
  new RegExp(String.raw`\bevery\s+(?:${COUNT}\s+)?${PERIOD}\b`, 'i'),
];

/** Returns the administration signal if the sentence also states a quantity. */
export function dosingSignal(sentence: string): string | undefined {
  if (!QUANTITY.test(sentence)) return undefined;
  for (const signal of ADMINISTRATION) {
    const m = signal.exec(sentence);
    if (m) return m[0];
  }
  return undefined;
}

export function checkDosing(
  file: string,
  source: string,
  waivers: Waiver[] = [],
  waiverLine: (index: number) => number = () => 1,
): GuardResult {
  const problems: Problem[] = [];
  const used = new Set<number>();
  for (const s of sentences(source)) {
    const signal = dosingSignal(s.text);
    if (!signal) continue;
    const w = waivers.findIndex((x) => squash(x.text) === s.text);
    if (w >= 0) {
      used.add(w);
      continue;
    }
    const quantity = QUANTITY.exec(s.text)![0];
    problems.push({
      check: 'dosing',
      file,
      line: s.line,
      message: `dosing-protocol language ("${quantity}" with "${signal}"): "${s.text}"`,
    });
  }
  const located = waivers.map((w, i) => ({ ...w, file, line: waiverLine(i) }));
  return {
    problems,
    waiversUsed: located.filter((_, i) => used.has(i)),
    waiversUnused: located.filter((_, i) => !used.has(i)),
  };
}

// --------------------------------------------------------------------- vendor

const AFFILIATE_PARAM =
  /[?&](?:amp;)?(ref|refid|referral|referrer|aff|affid|aff_id|affiliate\w*|partner\w*|coupon|discount|promo|voucher|tag|via|irclickid|clickid|utm_\w+)=/i;
const DISCOUNT = [
  // "coupon: TAN10", "promo code SAVE"
  /\b(?:[Cc]oupon|[Pp]romo|[Dd]iscount|[Vv]oucher|[Rr]eferral)(?:\s+code)?\W{1,4}[A-Z][A-Z0-9_-]{2,}\b/,
  // "use code save20", "with our code SAVE"
  /\b(?:[Uu]se|[Ee]nter|[Aa]pply|[Ww]ith)\s+(?:\w+\s+){0,2}code\W{1,4}(?:[A-Z][A-Z0-9_-]{2,}|(?=\w*\d)\w{4,})\b/,
  /\b\d{1,2}\s?% off\b/i,
];

/** Absolute URLs that a reader could follow. */
function outboundLinks(source: string, markdown: boolean) {
  const found: { url: string; index: number }[] = [];
  const pattern = markdown
    ? /(?:https?:)?\/\/[\w-]+(?:\.[\w-]+)+[^\s"'<>\]]*/gi
    : /\bhref\s*=\s*\{?\s*["'`]((?:https?:)?\/\/[^"'`]+)/gi;
  for (const m of source.matchAll(pattern)) {
    let url = m[1] ?? m[0];
    if (markdown) {
      // Trailing punctuation belongs to the prose; so does an unmatched ")".
      url = url.replace(/[.,;:!?]+$/, '');
      while (url.endsWith(')') && url.split(')').length > url.split('(').length) {
        url = url.slice(0, -1).replace(/[.,;:!?]+$/, '');
      }
    }
    found.push({ url: url.replaceAll('&amp;', '&'), index: m.index });
  }
  return found;
}

export function checkVendor(
  file: string,
  source: string,
  allowedUrls: Set<string>,
  markdown = /\.mdx?$/.test(file),
): Problem[] {
  const problems: Problem[] = [];
  const add = (index: number, message: string) =>
    problems.push({ check: 'vendor', file, line: lineAt(source, index), message });

  for (const { url, index } of outboundLinks(source, markdown)) {
    if (!allowedUrls.has(url)) {
      add(index, `outbound link is not a source in references.ts: ${url}`);
    }
  }
  source.split('\n').forEach((text, i) => {
    const param = AFFILIATE_PARAM.exec(text);
    if (param) {
      problems.push({
        check: 'vendor',
        file,
        line: i + 1,
        message: `affiliate or tracking parameter "${param[1]}="`,
      });
    }
    const code = DISCOUNT.map((d) => d.exec(text)).find(Boolean);
    if (code) {
      problems.push({ check: 'vendor', file, line: i + 1, message: `discount code: "${code[0]}"` });
    }
  });
  return problems;
}

// ------------------------------------------------------------- internal links

export function checkInternalLinks(
  file: string,
  source: string,
  routes: Set<string>,
  /** Path of the page itself, to resolve relative links. */
  base = '/',
): Problem[] {
  const problems: Problem[] = [];
  const patterns = [
    /\]\(\s*<?([^)\s>]+)/g, // [text](target)
    /^\s{0,3}\[[^\]]+\]:\s*<?([^\s>]+)/gm, // [label]: target
    /\b(?:href|src)\s*=\s*\{?\s*["'`]([^"'`]+)["'`]/g,
  ];
  for (const pattern of patterns) {
    for (const m of source.matchAll(pattern)) {
      const target = m[1]!;
      if (/^(?:[a-z][a-z\d+.-]*:|\/\/|#)/i.test(target) || target.includes('${')) continue;
      const path = decodeURI(new URL(target, `https://site.invalid${base}`).pathname);
      if (routes.has(path)) continue;
      const hint = routes.has(`${path}/`) ? ' (needs a trailing slash)' : '';
      problems.push({
        check: 'link',
        file,
        line: lineAt(source, m.index),
        message: `broken internal link: ${target}${hint}`,
      });
    }
  }
  return problems;
}

// ------------------------------------------------------------------ citations

function citationProblem(id: string, references: Map<string, boolean>): string | undefined {
  if (!references.has(id)) return `citation "${id}" is not in references.ts`;
  if (!references.get(id)) return `citation "${id}" has verified: false`;
  return undefined;
}

/** Ids used in <Cite id="a b" /> and in `sources: ['a', 'b']`. */
export function citedIds(source: string) {
  const found: { id: string; index: number }[] = [];
  const collect = (list: string, start: number, pattern: RegExp) => {
    for (const m of list.matchAll(pattern)) {
      found.push({ id: m[1] ?? m[0], index: start + m.index });
    }
  };
  for (const m of source.matchAll(/<Cite\b[^>]*?\bid\s*=\s*\{?\s*["'`]([^"'`]*)["'`]/g)) {
    collect(m[1]!, m.index + m[0].length - 1 - m[1]!.length, /\S+/g);
  }
  for (const m of source.matchAll(/\bsources:\s*\[([^\]]*)\]/g)) {
    collect(m[1]!, m.index + m[0].length - 1 - m[1]!.length, /["'`]([^"'`]+)["'`]/g);
  }
  return found;
}

export function checkCitations(
  file: string,
  source: string,
  references: Map<string, boolean>,
): Problem[] {
  return citedIds(source).flatMap(({ id, index }) => {
    const message = citationProblem(id, references);
    return message
      ? [{ check: 'citation' as const, file, line: lineAt(source, index), message }]
      : [];
  });
}

// ---------------------------------------------------------------- whole files

/** Runs every check on one chapter. A draft is never published, so it passes. */
export function guardChapter(file: string, text: string, ctx: GuardContext): GuardResult {
  const { data, line, body, scannable } = readFrontmatter(text);
  // Same default as the content schema: absent means draft.
  if (data.status !== 'published') return { problems: [], waiversUsed: [], waiversUnused: [] };

  const problems: Problem[] = [];

  const { description } = data;
  if (typeof description !== 'string' || !description.trim()) {
    problems.push({
      check: 'description',
      file,
      line: line('description'),
      message: 'description is missing',
    });
  } else if (description.length > 160) {
    problems.push({
      check: 'description',
      file,
      line: line('description'),
      message: `description is ${description.length} characters; the limit is 160`,
    });
  }

  const sources = Array.isArray(data.sources) ? data.sources.map(String) : [];
  sources.forEach((id, i) => {
    const message = citationProblem(id, ctx.references);
    if (message) problems.push({ check: 'citation', file, line: line('sources', i), message });
  });
  problems.push(...checkCitations(file, body, ctx.references));
  const cited = citedIds(body);
  for (const { id, index } of cited) {
    if (ctx.references.has(id) && !sources.includes(id)) {
      problems.push({
        check: 'citation',
        file,
        line: lineAt(body, index),
        message: `citation "${id}" is missing from the chapter's sources`,
      });
    }
  }
  sources.forEach((id, i) => {
    if (!cited.some((c) => c.id === id)) {
      problems.push({
        check: 'citation',
        file,
        line: line('sources', i),
        message: `source "${id}" is listed but never cited in the text`,
      });
    }
  });

  const waivers = (Array.isArray(data.guardWaivers) ? data.guardWaivers : []) as Waiver[];
  const valid = waivers.filter((w) => w?.text?.trim() && w?.reason?.trim());
  if (valid.length !== waivers.length) {
    problems.push({
      check: 'dosing',
      file,
      line: line('guardWaivers'),
      message: 'a guard waiver needs both its exact text and a written reason',
    });
  }
  const dosing = checkDosing(file, body, valid, (i) =>
    line('guardWaivers', waivers.indexOf(valid[i]!)),
  );
  // Published too, and too short to need a waiver.
  for (const key of ['title', 'description']) {
    for (const p of checkDosing(file, String(data[key] ?? '')).problems) {
      dosing.problems.push({ ...p, line: line(key) });
    }
  }

  const slug = file.split('/').pop()!.replace(/\.mdx?$/, '');
  problems.push(
    ...dosing.problems,
    ...checkVendor(file, scannable, ctx.allowedUrls),
    ...checkInternalLinks(file, body, ctx.routes, `/chapters/${slug}/`),
  );
  return { ...dosing, problems };
}

/** Runs every check that applies to pages, components and data files. */
export function guardSource(file: string, text: string, ctx: GuardContext): Problem[] {
  return [
    ...checkCitations(file, text, ctx.references),
    ...checkDosing(file, text).problems,
    ...checkVendor(file, text, ctx.allowedUrls),
    ...(file.endsWith('.astro') ? checkInternalLinks(file, text, ctx.routes) : []),
    ...checkPageDescription(file, text),
  ];
}

/** A page passes its description to the layout as a literal, so it can be measured. */
export function checkPageDescription(file: string, text: string): Problem[] {
  const layout = /<Base\b[^>]*>/.exec(text);
  if (!layout || !/(^|\/)src\/pages\//.test(file)) return [];
  const at = { check: 'description' as const, file, line: lineAt(text, layout.index) };
  const literal = /\bdescription="([^"]*)"/.exec(layout[0]);
  if (literal) {
    if (!literal[1]!.trim()) return [{ ...at, message: 'description is missing' }];
    if (literal[1]!.length > 160) {
      return [{ ...at, message: `description is ${literal[1]!.length} characters; the limit is 160` }];
    }
    return [];
  }
  return /\bdescription=\{/.test(layout[0]) ? [] : [{ ...at, message: 'description is missing' }];
}

export const formatProblem = (p: Problem) => `${p.file}:${p.line}  [${p.check}] ${p.message}`;
