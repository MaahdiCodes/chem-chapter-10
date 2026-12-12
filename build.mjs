// Builds self-contained lessons: inlines src/common.css, src/motion.js, and src/common.js
// into every src/*.html at the <!--#common--> marker, writing the result next to this script.
// Run: node build.mjs
import { readFileSync, writeFileSync, readdirSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const dir = dirname(fileURLToPath(import.meta.url));
const src = join(dir, 'src');
const meta = '<meta name="claude:search" content="Playful Bangla interactive lessons for class 9-10 chemistry, chapter 10: minerals, metals and non-metals. Students tap and drag pictures, run furnaces and electrolysis cells, balance equations and win stars. Colorful game-like science lessons with quizzes and flashcards.">';
const css = readFileSync(join(src, 'common.css'), 'utf8');
const motion = readFileSync(join(src, 'motion.js'), 'utf8');
const commonJs = readFileSync(join(src, 'common.js'), 'utf8');
const common = `${meta}\n<style>\n${css}</style>\n<script>\n${motion}\n${commonJs}</script>`;

for (const f of readdirSync(src).filter(n => n.endsWith('.html')).sort()) {
  const html = readFileSync(join(src, f), 'utf8');
  if (!html.includes('<!--#common-->')) throw new Error(`${f}: missing <!--#common--> marker`);
  writeFileSync(join(dir, f), html.replace('<!--#common-->', () => common));
  console.log('built', f);
}
