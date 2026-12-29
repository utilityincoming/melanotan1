/** Fail early on clean-looking semantic merge damage and incomplete launch settings. */
import ts from 'typescript';
import { readFrontmatter, type Problem } from './guard.ts';

export function chapterMetadataProblems(file: string, source: string): Problem[] {
  const { body } = readFrontmatter(source);
  // Metadata belongs only to the opening frontmatter. An appended draft often
  // starts at description:, then repeats draft/sources, without another opener.
  const reserved = /^(?:status:\s*(?:draft|published)\s*$|(?:published|lastChecked):\s*["']?\d{4}-\d{2}-\d{2}["']?\s*$|sources:\s*$|number:\s*\d+\s*$)/gm;
  return [...body.matchAll(reserved)].map((match) => ({
    check: 'integrity',
    file,
    line: body.slice(0, match.index).split('\n').length,
    message: 'chapter metadata appears again after frontmatter; reconcile the overlapping drafts',
  }));
}

export function duplicateObjectProperties(file: string, source: string): Problem[] {
  const parsed = ts.createSourceFile(file, source, ts.ScriptTarget.Latest, true, ts.ScriptKind.TS);
  const problems: Problem[] = [];
  const visit = (node: ts.Node) => {
    if (ts.isObjectLiteralExpression(node)) {
      const keys = new Set<string>();
      for (const property of node.properties) {
        if (!ts.isPropertyAssignment(property)) continue;
        const name = property.name;
        if (!ts.isIdentifier(name) && !ts.isStringLiteral(name) && !ts.isNumericLiteral(name)) continue;
        if (keys.has(name.text)) problems.push({
          check: 'integrity', file,
          line: parsed.getLineAndCharacterOfPosition(name.getStart(parsed)).line + 1,
          message: `duplicate object property "${name.text}"; a merge may have fused two records`,
        });
        keys.add(name.text);
      }
    }
    ts.forEachChild(node, visit);
  };
  visit(parsed);
  return problems;
}

export function timelineProblems(events: readonly { id: string; date: string; sources: readonly string[] }[]): string[] {
  const seen = new Set<string>();
  const problems: string[] = [];
  let previous = '';
  for (const event of events) {
    if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(event.id) || seen.has(event.id)) problems.push(`invalid or duplicate event ID: ${event.id}`);
    seen.add(event.id);
    const validShape = /^\d{4}(?:-\d{2}(?:-\d{2})?)?$/.test(event.date);
    const full = (event.date.length === 4 ? event.date + '-01-01' : event.date.length === 7 ? event.date + '-01' : event.date);
    const parsed = new Date(full);
    if (!validShape || Number.isNaN(parsed.valueOf()) || parsed.toISOString().slice(0, 10) !== full) problems.push(`invalid event date: ${event.id}`);
    if (previous > event.date) problems.push(`out-of-order event: ${event.id}`);
    if (!event.sources.length) problems.push(`event has no sources: ${event.id}`);
    previous = event.date;
  }
  return problems;
}

export function launchProblems(settings: { launched: boolean; byline: string; corrections: string }, chapters: readonly { draft: unknown }[]): string[] {
  if (!settings.launched) return [];
  const problems: string[] = [];
  if (chapters.length !== 9 || chapters.some(({ draft }) => draft !== false)) problems.push('launch requires all nine chapters to be published');
  if (!settings.byline.trim()) problems.push('launch requires an owner-approved byline');
  if (!/^[^\s@<>]+@[^\s@<>]+\.[^\s@<>]+$/.test(settings.corrections)) problems.push('launch requires an owner-confirmed corrections email');
  return problems;
}
