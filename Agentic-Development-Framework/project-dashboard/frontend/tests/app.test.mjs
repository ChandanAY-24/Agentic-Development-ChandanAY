import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const srcRoot = path.resolve(__dirname, '../src');

const appSource = fs.readFileSync(path.join(srcRoot, 'App.tsx'), 'utf8');
const typesSource = fs.readFileSync(path.join(srcRoot, 'types/index.ts'), 'utf8');
const seedSource = fs.readFileSync(path.join(srcRoot, 'data/seed.ts'), 'utf8');
const appShellSource = fs.readFileSync(path.join(srcRoot, 'components/layout/AppShell.tsx'), 'utf8');

describe('project-dashboard frontend routes, types & seed integrity', () => {
  const expectedRoutes = ['/home', '/projects', '/meetings', '/team', '/analytics', '/calendar', '/settings'];

  it('registers all expected routes and page components in App.tsx', () => {
    for (const route of expectedRoutes) {
      assert.match(appSource, new RegExp(`path="${route}"`), `Missing route ${route} in App.tsx`);
    }
    const pagesDir = path.join(srcRoot, 'pages');
    const pageFiles = fs.readdirSync(pagesDir).filter((f) => f.endsWith('Page.tsx'));
    assert.ok(pageFiles.length >= 8, `Expected at least 8 page components, found ${pageFiles.length}`);
  });

  it('exposes navigation items in AppShell for core routes', () => {
    for (const route of expectedRoutes) {
      assert.match(appShellSource, new RegExp(route), `AppShell should reference ${route}`);
    }
  });

  it('defines core domain interfaces in types/index.ts', () => {
    for (const iface of ['Project', 'Task', 'Meeting', 'Member', 'TokenEvent', 'WorkspaceSnapshot']) {
      assert.match(typesSource, new RegExp(`export interface ${iface}\\b`), `Missing interface ${iface}`);
    }
  });

  it('provides valid initial seed data without hardcoded secrets', () => {
    assert.match(seedSource, /DEFAULT_SETTINGS|INITIAL_SNAPSHOT|SEED_/);
    assert.doesNotMatch(seedSource, /(AKIA[0-9A-Z]{16}|sk-[a-zA-Z0-9]{48}|ghp_[a-zA-Z0-9]{36})/);
  });
});
