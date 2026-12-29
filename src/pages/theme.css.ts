import theme from '../styles/global.css?inline';

// Vite returns processed CSS as a string. Serve it as a static, same-origin
// file so HTML from an earlier deployment can always load the shared theme.
export function GET() {
  return new Response(theme, { headers: { 'Content-Type': 'text/css; charset=utf-8' } });
}
