import type { APIRoute } from 'astro';
import { referenceLibrary } from '../lib/reference-library.ts';

export const GET: APIRoute = async () => {
  const { rules } = await referenceLibrary();
  return new Response(rules, { headers: { 'Content-Type': 'text/css; charset=utf-8' } });
};
