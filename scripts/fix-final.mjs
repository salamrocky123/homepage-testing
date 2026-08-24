// One-shot utility: repairs the last two corruption forms. Idempotent.
import { readFileSync, writeFileSync } from 'fs';

const files = ['components/ui/CaseStudy.tsx', 'components/canvas/glsl.ts'];

for (const f of files) {
  let s = readFileSync(f, 'utf8');
  const before = s;
  // Doubled directive quote -> single.
  s = s.replace(/^""(use client";)/, '"$1');
  // Shader template literals: restore backticks that wrap GLSL sources.
  s = s.replace(/\/\* glsl \*\/ "/g, '/* glsl */ `');
  s = s.replace(/^";$/gm, '`;');
  if (s !== before) {
    writeFileSync(f, s);
    console.log('repaired:', f);
  } else {
    console.log('clean:', f);
  }
}
