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

  it('exposes meeting provider discovery and provisioning endpoints', () => {
    assert.match(apiSource, /getMeetingProviders/);
    assert.match(apiSource, /provisionMeeting/);
  });

  it('exposes full CRUD, board management, doc viewer, and feature status endpoints', () => {
    assert.match(apiSource, /deleteProject/);
    assert.match(apiSource, /deleteTask/);
    assert.match(apiSource, /deleteMeeting/);
    assert.match(apiSource, /updateMember/);
    assert.match(apiSource, /deleteMember/);
    assert.match(apiSource, /updateTeamBoard/);
    assert.match(apiSource, /deleteTeamBoard/);
    assert.match(apiSource, /getWorkspaceDoc/);
    assert.match(apiSource, /updateFeatureStatus/);
    assert.match(apiSource, /Authorization.*Bearer/);
  });
});
