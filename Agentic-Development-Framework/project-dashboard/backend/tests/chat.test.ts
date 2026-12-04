import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import test from 'node:test';
import { createDatabase } from '../src/db/database.js';
import { verifyAndExtractCitations } from '../src/services/citationGuard.js';
import { buildProjectContextBundle } from '../src/services/contextGraph.js';
import {
  detectAmbiguousBuildRequest,
  orchestrateChatMessage,
  parseTargetAgent,
} from '../src/services/chatOrchestrator.js';

function createTempProject(): string {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'sdd-chat-test-'));
  fs.mkdirSync(path.join(dir, 'src'), { recursive: true });
  fs.mkdirSync(path.join(dir, 'docs'), { recursive: true });
  fs.writeFileSync(path.join(dir, 'README.md'), '# Universal Demo\nSample project.', 'utf8');
  fs.writeFileSync(path.join(dir, 'CHANGELOG.md'), '## 1.0.0\n- Added authentication handler', 'utf8');
  fs.writeFileSync(
    path.join(dir, 'src', 'auth.ts'),
    'export function verifyUserToken(token: string) { return token.length > 0; }\n',
    'utf8'
  );
  return dir;
}

test('citationGuard verifies real paths and blocks unsafe links', () => {
  const root = createTempProject();
  try {
    const input =
      'Check [VERIFIED: src/auth.ts#L1] and [VERIFIED: src/missing.ts] and [Bad](javascript:alert(1)) and [Docs](https://example.com).';
    const res = verifyAndExtractCitations(root, input);
    assert.match(res.content, /\[VERIFIED: src\/auth\.ts#L1\]/);
    assert.match(res.content, /\[UNVERIFIED — NOT FOUND IN WORKSPACE: src\/missing\.ts\]/);
    assert.match(res.content, /\[BLOCKED UNSAFE LINK\]/);
    assert.ok(res.citations.some((c) => c.path === 'src/auth.ts' && c.verified === true));
    assert.ok(res.citations.some((c) => c.path === 'src/missing.ts' && c.verified === false));
    assert.ok(res.citations.some((c) => c.href === 'https://example.com' && c.verified === true));
  } finally {
    fs.rmSync(root, { recursive: true, force: true });
  }
});

test('contextGraph builds universal project bundle with code matches', () => {
  const root = createTempProject();
  try {
    const bundle = buildProjectContextBundle(root, 'where is verifyUserToken implemented?');
    assert.equal(bundle.isSddVibe, false);
    assert.match(bundle.readmeExcerpt, /Universal Demo/);
    assert.ok(bundle.codeMatches.some((m) => m.path === 'src/auth.ts' && m.line === 1));
  } finally {
    fs.rmSync(root, { recursive: true, force: true });
  }
});

test('chatOrchestrator routes @agent, triggers Intent Gate, and answers universal queries', async () => {
  const root = createTempProject();
  const dbPath = path.join(root, 'test.db');
  const db = await createDatabase({ provider: 'sqlite', databaseUrl: dbPath });
  try {
    const parsed = parseTargetAgent('@architect check auth');
    assert.equal(parsed.targetAgent, 'architect');
    assert.equal(parsed.cleanedContent, 'check auth');

    const gate = detectAmbiguousBuildRequest('/develop add notifications');
    assert.ok(gate);
    assert.equal(gate.status, 'needs_clarification');

    const gateReply = await orchestrateChatMessage({
      db,
      projectRoot: root,
      senderId: 'mem-lead',
      content: '@architect /develop add notifications',
      enginePreference: 'deterministic',
    });
    assert.equal(gateReply.kind, 'intent_gate');
    assert.equal(gateReply.targetAgent, 'architect');

    const searchReply = await orchestrateChatMessage({
      db,
      projectRoot: root,
      senderId: 'mem-lead',
      content: 'where is verifyUserToken?',
      enginePreference: 'deterministic',
    });
    assert.equal(searchReply.kind, 'text');
    assert.match(searchReply.content, /src\/auth\.ts#L1/);
    assert.ok(searchReply.citations.some((c) => c.targetType === 'file'));
  } finally {
    await db.close();
    fs.rmSync(root, { recursive: true, force: true });
  }
});
