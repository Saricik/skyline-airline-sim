import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';

const REPO_ROOT = path.resolve(__dirname, '..');

function walkTsFiles(dir: string): string[] {
  if (!fs.existsSync(dir)) return [];
  const results: string[] = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      results.push(...walkTsFiles(full));
    } else if (entry.isFile() && /\.(ts|tsx|js|mjs)$/.test(entry.name)) {
      results.push(full);
    }
  }
  return results;
}

describe('Hard Architectural Invariants (Section 5.2)', () => {
  it('src/sim/** and src/worker/** contain zero react, react-dom, or window.FL references', () => {
    const simFiles = walkTsFiles(path.join(REPO_ROOT, 'src', 'sim'));
    const workerFiles = walkTsFiles(path.join(REPO_ROOT, 'src', 'worker'));
    const dataFiles = walkTsFiles(path.join(REPO_ROOT, 'src', 'data'));
    const files = [...simFiles, ...workerFiles, ...dataFiles];

    expect(simFiles.length).toBeGreaterThan(0);
    expect(workerFiles.length).toBeGreaterThan(0);
    expect(dataFiles.length).toBeGreaterThan(0);

    const violations: string[] = [];
    const importReactRe = /from\s+['"]react(?:-dom)?(?:\/[^'"]*)?['"]|require\(\s*['"]react(?:-dom)?['"]\s*\)|import\s+['"]react(?:-dom)?['"]/;
    const windowFlRe = /\bwindow\.FL\b/;

    for (const file of files) {
      const rel = path.relative(REPO_ROOT, file);
      const lines = fs.readFileSync(file, 'utf8').split(/\r?\n/);
      lines.forEach((line, idx) => {
        const trimmed = line.trim();
        if (trimmed.startsWith('//') || trimmed.startsWith('*') || trimmed.startsWith('/*')) return;
        const codePart = line.replace(/\/\/.*$/, '');
        if (importReactRe.test(codePart)) {
          violations.push(`${rel}:${idx + 1} imports react/react-dom: ${trimmed}`);
        }
        if (windowFlRe.test(codePart)) {
          violations.push(`${rel}:${idx + 1} references window.FL: ${trimmed}`);
        }
      });
    }

    expect(violations).toEqual([]);
  });

  it('src/sim/** contains zero direct DOM/window access outside safe guards in persistence.ts', () => {
    const simFiles = walkTsFiles(path.join(REPO_ROOT, 'src', 'sim'));
    const domRe = /\b(document\.|elDrawer|innerHTML|querySelector|getElementById)\b/;
    const violations: string[] = [];

    for (const file of simFiles) {
      const rel = path.relative(REPO_ROOT, file);
      const lines = fs.readFileSync(file, 'utf8').split(/\r?\n/);
      lines.forEach((line, idx) => {
        if (line.trim().startsWith('//') || line.trim().startsWith('*')) return;
        if (rel === path.join('src', 'sim', 'persistence.ts') && /typeof\s+document\s*!==\s*['"]undefined['"]/.test(line)) {
          return;
        }
        if (rel === path.join('src', 'sim', 'persistence.ts') && /document\.addEventListener|document\.visibilityState/.test(line)) {
          return;
        }
        if (domRe.test(line)) {
          violations.push(`${rel}:${idx + 1} accesses DOM: ${line.trim()}`);
        }
      });
    }

    expect(violations).toEqual([]);
  });

  it('vite.config.ts configures GitHub Pages subpath safety and ES worker format (Invariant 3)', () => {
    const vitePath = path.join(REPO_ROOT, 'vite.config.ts');
    expect(fs.existsSync(vitePath)).toBe(true);
    const content = fs.readFileSync(vitePath, 'utf8');

    // Must set relative base './' or GITHUB_ACTIONS '/skyline-airline-sim/'
    const hasSubpathSafeBase =
      /base\s*:\s*['"]\.\/['"]/.test(content) ||
      (/GITHUB_ACTIONS/.test(content) && /\/skyline-airline-sim\//.test(content));
    expect(hasSubpathSafeBase).toBe(true);

    // Must set worker format to es
    expect(content).toMatch(/worker\s*:\s*\{[^}]*format\s*:\s*['"]es['"]/s);
  });

  it('workerClient.ts uses new Worker(new URL(..., import.meta.url), { type: "module" }) (Invariant 3)', () => {
    const wcPath = path.join(REPO_ROOT, 'src', 'worker', 'workerClient.ts');
    expect(fs.existsSync(wcPath)).toBe(true);
    const content = fs.readFileSync(wcPath, 'utf8');
    expect(content).toMatch(/new\s+Worker\(\s*new\s+URL\([^)]+import\.meta\.url\)\s*,\s*\{[^}]*type\s*:\s*['"]module['"]/s);
  });

  it('index.html includes viewport-fit=cover and does not load legacy window.FL scripts', () => {
    const htmlPath = path.join(REPO_ROOT, 'index.html');
    expect(fs.existsSync(htmlPath)).toBe(true);
    const html = fs.readFileSync(htmlPath, 'utf8');
    expect(html).toContain('viewport-fit=cover');
    expect(html).toContain('/src/main.tsx');
    expect(html).not.toMatch(/src=['"]js\/sim\.js['"]/);
  });
});
