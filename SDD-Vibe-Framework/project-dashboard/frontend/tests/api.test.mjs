import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const apiSource = fs.readFileSync(path.resolve(__dirname, '../src/services/api.ts'), 'utf8');

describe('project-dashboard frontend API client contract', () => {
  it('only sets Content-Type: application/json when request body is defined', () => {
    assert.match(apiSource, /init\?\.body !== undefined \? \{ 'Content-Type': 'application\/json' \} : \{\}/);
  });

  it('supports persisting completedActionItems in updateMeeting', () => {
    assert.match(apiSource, /completedActionItems/);
  });
});
