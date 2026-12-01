#!/usr/bin/env node
/**
 * Integration tests for SDD-Vibe Framework scripts, hooks, and agent assets.
 */
const assert = require('node:assert/strict');
const { execFileSync } = require('node:child_process');
const fs = require('node:fs');
const path = require('node:path');

const ROOT = path.resolve(__dirname, '..');

function resolvePython() {
  for (const cmd of ['python', 'python3']) {
    try {
      execFileSync(cmd, ['--version'], { stdio: 'ignore' });
      return cmd;
    } catch {
      // try next
    }
  }
  throw new Error('Python runtime not found on PATH');
}

const PYTHON = resolvePython();

// 1. check_docs.py passes
{
  const out = execFileSync(PYTHON, [path.join(ROOT, 'scripts', 'check_docs.py')], {
    cwd: ROOT,
    encoding: 'utf8',
  });
  assert.match(out, /OK - 0 error\(s\)/);
}

// 2. init_project.py --dry-run succeeds
{
  const out = execFileSync(PYTHON, [path.join(ROOT, 'scripts', 'init_project.py'), '--dry-run'], {
    cwd: ROOT,
    encoding: 'utf8',
  });
  assert.match(out, /init_project: OK/);
}

// 3. sync_ide_adapters.py --ides all --dry-run succeeds
{
  const out = execFileSync(
    PYTHON,
    [path.join(ROOT, 'scripts', 'sync_ide_adapters.py'), '--ides', 'all', '--dry-run'],
    { cwd: ROOT, encoding: 'utf8' }
  );
  assert.match(out, /\[dry-run\]/);
}

// 4. pre_tool_guard.py blocks --no-verify and allows safe commands
{
  let blockedCode = 0;
  try {
    execFileSync(PYTHON, [path.join(ROOT, 'scripts', 'hooks', 'pre_tool_guard.py')], {
      cwd: ROOT,
      input: JSON.stringify({ command: 'git commit --no-verify -m "skip"' }),
      stdio: ['pipe', 'pipe', 'pipe'],
    });
  } catch (err) {
    blockedCode = err.status;
  }
  assert.equal(blockedCode, 2, 'pre_tool_guard should exit 2 on --no-verify');

  execFileSync(PYTHON, [path.join(ROOT, 'scripts', 'hooks', 'pre_tool_guard.py')], {
    cwd: ROOT,
    input: JSON.stringify({ command: 'git status' }),
    stdio: ['pipe', 'pipe', 'pipe'],
  });
}

// 5. session_start.py outputs valid status JSON with zero missing files
{
  const out = execFileSync(PYTHON, [path.join(ROOT, 'scripts', 'hooks', 'session_start.py')], {
    cwd: ROOT,
    encoding: 'utf8',
  });
  const parsed = JSON.parse(out);
  assert.equal(parsed.framework, 'SDD-Vibe');
  assert.deepEqual(parsed.missing, []);
}

// 6. All 18 collision-free *-ca-agent.md commands exist
{
  const cmdsDir = path.join(ROOT, '.agents', 'commands');
  const cmds = fs.readdirSync(cmdsDir).filter((f) => f.endsWith('-ca-agent.md'));
  assert.equal(cmds.length, 18, `Expected 18 *-ca-agent.md commands, found ${cmds.length}`);
}

// 7. log_telemetry.py auto-adjusts effort/tier by command and skips empty events
{
  const planOut = execFileSync(
    PYTHON,
    [path.join(ROOT, 'scripts', 'log_telemetry.py'), '--command', '/plan-ca-agent', '--input', '100', '--dry-run'],
    { cwd: ROOT, encoding: 'utf8' }
  );
  const planJson = JSON.parse(planOut);
  assert.equal(planJson.effort, 'high');
  assert.equal(planJson.tier, 'full');
  assert.equal(planJson.autoAdjusted, true);

  const dashOut = execFileSync(
    PYTHON,
    [path.join(ROOT, 'scripts', 'log_telemetry.py'), '--command', '/dashboard-ca-agent', '--input', '100', '--dry-run'],
    { cwd: ROOT, encoding: 'utf8' }
  );
  const dashJson = JSON.parse(dashOut);
  assert.equal(dashJson.effort, 'low');
  assert.equal(dashJson.tier, 'lean');
  assert.equal(dashJson.autoAdjusted, true);

  const skipOut = execFileSync(
    PYTHON,
    [path.join(ROOT, 'scripts', 'log_telemetry.py'), '--command', '/implement-ca-agent'],
    { cwd: ROOT, encoding: 'utf8' }
  );
  assert.match(skipOut, /Skipped empty telemetry event/);
}

console.log('test_framework_scripts: all assertions passed');
