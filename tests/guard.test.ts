import assert from 'node:assert/strict';
import { chapterMetadataProblems, duplicateObjectProperties, timelineProblems, launchProblems } from '../src/lib/release-integrity.ts';
import { spawnSync } from 'node:child_process';
import { cpSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { describe, it } from 'node:test';
import {
  checkDosing,
  checkVendor,
  dosingSignal,
  guardChapter,
  guardSource,
  type Check,
  type GuardContext,
} from '../src/lib/guard.ts';

const ctx: GuardContext = {
  references: new Map([
    ['good', true],
    ['unread', false],
  ]),
  allowedUrls: new Set(['https://pmc.ncbi.nlm.nih.gov/articles/PMC350149']),
  routes: new Set(['/', '/about/', '/timeline/', '/chapters/two-substitutions/']),
};

const FILE = 'src/content/chapters/sample.mdx';
const BODY_LINE = 11; // line of the first body paragraph below

function chapter({
  body = 'A claim.<Cite id="good" />',
  description = 'A description.' as string | null,
  sources = ['good'],
  extra = '',
  draft = false,
} = {}) {
  return [
    '---',
    'number: 3',
    'title: Sample',
    description === null ? '# no description' : `description: ${description}`,
    `status: ${draft ? 'draft' : 'published'}`,
    'published: 2026-12-28',
    'lastChecked: 2026-12-28',
    `sources: [${sources.join(', ')}]`,
    ...(extra ? [extra] : []),
    '---',
    '',
    body,
    '',
  ].join('\n');
}

const run = (options: Parameters<typeof chapter>[0]) => guardChapter(FILE, chapter(options), ctx);
const of = (check: Check, options: Parameters<typeof chapter>[0]) =>
  run(options).problems.filter((p) => p.check === check);

describe('check 1: citations', () => {
  it('passes a verified citation', () => {
    assert.deepEqual(run({}).problems, []);
  });
  it('fails an id missing from references.ts, with file and line', () => {
    const [p] = of('citation', { body: 'Text.\n\nA claim.<Cite id="ghost" /> <Cite id="good" />' });
    assert.equal(p?.file, FILE);
    assert.equal(p?.line, BODY_LINE + 2);
    assert.match(p!.message, /"ghost" is not in references\.ts/);
  });
  it('fails an unverified source, in the text and in frontmatter', () => {
    const found = of('citation', { sources: ['good', 'unread'], body: '<Cite id="good unread" />' });
    assert.deepEqual(found.map((p) => p.line), [8, BODY_LINE]);
    assert.match(found[0]!.message, /verified: false/);
  });
  it('fails a citation that the chapter does not list, and a source never cited', () => {
    assert.match(of('citation', { sources: [] })[0]!.message, /missing from the chapter's sources/);
    assert.match(of('citation', { body: 'No citation.' })[0]!.message, /never cited/);
  });
  it('covers data files such as the timeline', () => {
    const found = guardSource('src/data/timeline.ts', "x\nsources: ['good', 'unread'],", ctx);
    assert.deepEqual(found.map((p) => [p.check, p.line]), [['citation', 2]]);
  });
});

describe('check 2: dosing-protocol language', () => {
  it('always fails "inject 1 mg daily"', () => {
    const [p] = of('dosing', { body: 'First.\n\nThen inject 1 mg daily.<Cite id="good" />' });
    assert.equal(p?.line, BODY_LINE + 2);
  });

  // The documented decision: this wording passes with no waiver.
  it('passes "patients received implants containing 16 mg" without a waiver', () => {
    const body = 'In the trial, patients received implants containing 16 mg.<Cite id="good" />';
    assert.deepEqual(run({ body }).problems, []);
    assert.deepEqual(run({ body }).waiversUsed, []);
  });

  for (const text of [
    'Each Scenesse implant contains 16 mg of afamelanotide.',
    'The 16 mg implant was approved in 2019.',
    'Median pain-free time was 69.4 hours over 180 days.',
    'The reviewers read the file daily.',
    'It was 26 times as potent in the adenylate cyclase assay.',
    'The implant holds 16 mg. Patients kept a diary daily.',
    'The dose was 16 mg.',
  ]) {
    it(`passes: ${text}`, () => assert.deepEqual(checkDosing('f.md', text).problems, []));
  }

  for (const text of [
    'inject 1 mg daily',
    'Inject 1mg daily',
    'inject\n1 mg\ndaily',
    'inject **1** mg _daily_',
    'inject 1&nbsp;mg daily',
    'inject 1<b> mg</b> daily',
    'Take 0.5 mg per day.',
    'Take 250 mcg/day.',
    'Use 1 mg a day.',
    'Take half a milligram every other day.',
    'Add 2 ml of water to reconstitute it.',
    'An 8-week cycle of 10 mg.',
    'Use 1 mg every 3 days.',
    '| 1 mg | daily |',
    '- 10 units twice weekly',
  ]) {
    it(`fails: ${JSON.stringify(text)}`, () => assert.equal(checkDosing('f.md', text).problems.length, 1));
  }

  it('checks frontmatter text too', () => {
    assert.equal(of('dosing', { description: 'Inject 1 mg daily.' })[0]?.line, 4);
  });

  const sentence = 'Patients received implants containing 16 mg every 60 days.';
  const waiver = (text: string, reason = 'Trial design, as published.') =>
    `guardWaivers:\n  - text: ${text}\n    reason: "${reason}"`;

  it('needs a waiver once a schedule is stated, and accepts one for the exact text', () => {
    const body = `${sentence}<Cite id="good" />`;
    assert.equal(of('dosing', { body }).length, 1);
    const result = run({ body, extra: waiver(sentence) });
    assert.deepEqual(result.problems, []);
    assert.deepEqual(result.waiversUsed, [
      { text: sentence, reason: 'Trial design, as published.', file: FILE, line: 10 },
    ]);
  });
  it('rejects a waiver for other text, a fragment, or one with no reason', () => {
    const body = `${sentence}<Cite id="good" />`;
    assert.equal(of('dosing', { body, extra: waiver('Patients received implants.') }).length, 1);
    assert.equal(of('dosing', { body, extra: waiver('every 60 days') }).length, 1);
    assert.equal(of('dosing', { body, extra: waiver(sentence, '') }).length, 2);
  });
  it('does not let a waiver bypass another check', () => {
    const text = 'Use code SAVE20 today.';
    assert.equal(of('vendor', { body: `${text}<Cite id="good" />`, extra: waiver(text) }).length, 1);
  });
  it('names the signal it found', () => {
    assert.equal(dosingSignal('Take 1 mg twice daily'), 'daily');
  });
});

describe('check 3: vendors, affiliates and discount codes', () => {
  it('passes a link to a source, and prose about the policy', () => {
    const ok = [
      'See [the paper](https://pmc.ncbi.nlm.nih.gov/articles/PMC350149).',
      'No affiliate links, vendor referrals or discount codes.',
      'The genetic code DNA uses is shared.',
    ].join('\n');
    assert.deepEqual(checkVendor('f.md', ok, ctx.allowedUrls), []);
  });
  for (const text of [
    '[buy](https://peptides.example/shop)',
    'https://peptides.example',
    '<a href="//peptides.example/x">x</a>',
    '[about](/about/?ref=abc)',
    '[about](/about/?x=1&utm_source=y)',
    'Use code SAVE20 today.',
    'Coupon: TAN10',
    'Get 15% off.',
  ]) {
    it(`fails: ${text}`, () => {
      const found = checkVendor('f.md', `ok\n${text}`, ctx.allowedUrls);
      assert.ok(found.length >= 1);
      assert.equal(found[0]!.line, 2);
    });
  }
  it('checks links in pages', () => {
    const found = guardSource('src/pages/x.astro', '\n<a href="https://peptides.example/">x</a>', ctx);
    assert.deepEqual(found.map((p) => [p.check, p.line]), [['vendor', 2]]);
  });
});

describe('check 4: internal links in the source', () => {
  it('passes real pages, fragments and relative links', () => {
    const body = '[a](/timeline/#x) [b](#c) [d](../two-substitutions/)<Cite id="good" />';
    assert.deepEqual(run({ body }).problems, []);
  });
  it('fails a page that does not exist, with its line', () => {
    const [p] = of('link', { body: 'Hi.\n[a](/nowhere/)<Cite id="good" />' });
    assert.equal(p?.line, BODY_LINE + 1);
  });
  it('fails a missing trailing slash and says so', () => {
    assert.match(of('link', { body: '[a](/about)<Cite id="good" />' })[0]!.message, /trailing slash/);
  });
});

describe('check 5: description', () => {
  it('passes 160 characters', () => {
    assert.deepEqual(run({ description: 'x'.repeat(160) }).problems, []);
  });
  it('fails 161 characters, an empty one and a missing one', () => {
    assert.equal(of('description', { description: 'x'.repeat(161) })[0]?.line, 4);
    assert.equal(of('description', { description: '""' }).length, 1);
    assert.equal(of('description', { description: null }).length, 1);
  });
  it('applies to pages', () => {
    const page = (d: string) => guardSource('src/pages/x.astro', `\n<Base title="t"${d}>`, ctx);
    assert.deepEqual(page(' description="Fine."'), []);
    assert.equal(page('')[0]?.line, 2);
    assert.equal(page(` description="${'x'.repeat(161)}"`).length, 1);
  });
});

it('ignores drafts, and treats a missing status field as a draft', () => {
  const bad = { body: 'inject 1 mg daily', description: null };
  assert.deepEqual(run({ ...bad, draft: true }).problems, []);
  assert.deepEqual(guardChapter(FILE, chapter(bad).replace('status: published\n', ''), ctx).problems, []);
});

describe('the guard command', () => {
  const repo = resolve(import.meta.dirname, '..');
  const chapterFile = 'src/content/chapters/two-substitutions.mdx';

  function guardWith(edit: (text: string) => string) {
    const root = mkdtempSync(join(tmpdir(), 'guard-'));
    try {
      for (const dir of ['src', 'public']) cpSync(join(repo, dir), join(root, dir), { recursive: true });
      mkdirSync(join(root, 'src/content/chapters'), { recursive: true });
      writeFileSync(join(root, chapterFile), edit(readFileSync(join(repo, chapterFile), 'utf8')));
      const r = spawnSync(process.execPath, [join(repo, 'scripts/guard.ts'), root], { encoding: 'utf8' });
      return { status: r.status, output: r.stdout + r.stderr };
    } finally {
      rmSync(root, { recursive: true, force: true });
    }
  }

  it('passes the site as it stands', () => {
    assert.equal(guardWith((t) => t).status, 0);
  });

  const breaks: [Check, (t: string) => string][] = [
    ['citation', (t) => `${t}\nBad.<Cite id="ghost" />\n`],
    ['citation', (t) => `${t}\nBad.<Cite id="fda-snapshot" />\n`],
    ['dosing', (t) => `${t}\ninject 1 mg daily\n`],
    ['vendor', (t) => `${t}\n[shop](https://peptides.example/)\n`],
    ['link', (t) => `${t}\n[gone](/chapters/nonexistent-chapter/)\n`],
    ['description', (t) => t.replace(/^description: .*$/m, `description: ${'x'.repeat(161)}`)],
  ];
  for (const [check, edit] of breaks) {
    it(`exits 1 and names the file and line for a bad ${check}`, () => {
      const { status, output } = guardWith(edit);
      assert.equal(status, 1);
      assert.match(output, new RegExp(`${chapterFile}:\\d+  \\[${check}\\]`));
    });
  }

  it('prints every waiver it uses', () => {
    const text = 'Implants of 16 mg were placed every 60 days.';
    const { status, output } = guardWith((t) =>
      `${t.replace('\nsources:', `\nguardWaivers:\n  - text: ${text}\n    reason: Trial design.\nsources:`)}\n${text}\n`,
    );
    assert.equal(status, 0, output);
    assert.match(output, /1 waiver\(s\) used/);
    assert.ok(output.includes(text) && output.includes('reason: Trial design.'));
  });
});

describe('source registry integrity', () => {
  it('has unique stable identifiers and verification dates', async () => {
    const { registryProblems } = await import('../src/lib/provenance.ts');
    const { references } = await import('../src/data/references.ts');
    assert.deepEqual(registryProblems(references), []);
    assert.ok(registryProblems([references[0]!, references[0]!]).some((p) => p.includes('duplicate reference ID')));
    assert.ok(registryProblems([{ ...references[0]!, verifiedOn: '2026-02-30' }]).some((p) => p.includes('Invalid verification date')));
    assert.ok(registryProblems([{ ...references[0]!, verifiedOn: undefined }]).some((p) => p.includes('Missing verification date')));
    assert.ok(registryProblems([{ ...references[0]!, doi: 'not-a-doi' }]).some((p) => p.includes('Invalid DOI')));
  });
  it('rejects unavailable sources and deduplicates source backlinks', async () => {
    const { usageIndex } = await import('../src/lib/provenance.ts');
    const { references } = await import('../src/data/references.ts');
    const good = references.find((r) => r.verified)!;
    const bad = references.find((r) => !r.verified)!;
    const page = { path: '/atlas/#sources', title: 'Atlas', sources: [good.id, good.id] };
    assert.deepEqual(usageIndex(references, [page, page]).get(good.id), [
      { path: '/atlas/#ref-' + good.id, title: 'Atlas' },
    ]);
    assert.throws(() => usageIndex(references, [{ ...page, sources: [bad.id] }]), /Unverified/);
    assert.throws(() => usageIndex(references, [{ ...page, sources: ['unknown-source'] }]), /unknown/);
  });
});

describe('release integrity', () => {
  it('rejects merged chapter metadata even without an opening delimiter', () => {
    assert.deepEqual(chapterMetadataProblems(FILE, chapter()), []);
    const merged = chapter() + '\ndescription: Another draft\nstatus: published\npublished: 2026-12-27\nsources:\n  - good\n---\n';
    const problems = chapterMetadataProblems(FILE, merged);
    assert.equal(problems.length, 3);
    assert.ok(problems.every(p => p.check === 'integrity' && p.line > BODY_LINE));
  });

  it('detects duplicate properties in a fused data record with the precise line', () => {
    const data = 'const records = [{\n id: "one",\n "id": "two",\n sources: ["good"]\n}];';
    assert.deepEqual(duplicateObjectProperties('src/data/timeline.ts', data).map(p => [p.line, p.check]), [[3, 'integrity']]);
    assert.deepEqual(duplicateObjectProperties('data.ts', 'const entries = [{ id: "one" }, { id: "two" }];'), []);
  });

  it('rejects invalid, duplicate, unsourced or unordered timeline records', () => {
    assert.deepEqual(timelineProblems([{ id: 'a', date: '2020', sources: ['good'] }, { id: 'b', date: '2020-10-22', sources: ['good'] }]), []);
    const errors = timelineProblems([{ id: 'a', date: '2026-12-27', sources: ['good'] }, { id: 'a', date: '2025-02-30', sources: [] }]);
    assert.equal(errors.length, 4);
  });

  it('requires owner attribution, corrections contact and all chapters only when launching', () => {
    const chapters = Array.from({ length: 9 }, () => ({ draft: false }));
    const pending = { launched: false, byline: '', corrections: '' };
    assert.deepEqual(launchProblems(pending, []), []);
    assert.equal(launchProblems({ ...pending, launched: true }, []).length, 3);
    assert.deepEqual(launchProblems({ launched: true, byline: 'Editorial team', corrections: 'editor@example.org' }, chapters), []);
    assert.equal(launchProblems({ launched: true, byline: 'Editorial team', corrections: 'editor@example.org' }, [...chapters.slice(1), { draft: true }]).length, 1);
  });
});
