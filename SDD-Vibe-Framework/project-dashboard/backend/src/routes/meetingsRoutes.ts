import { FastifyInstance } from 'fastify';
import {
  getMeetingProviderStatuses,
  normalizeMeetingInput,
  parseProvider,
  provisionMeetingLink,
} from '../services/meetingProviders.js';
import {
  asBody,
  finiteNumber,
  getSettings,
  mapMeetingRow,
  newId,
  resolveDefaultProjectId,
  RouteContext,
} from './helpers.js';

export function registerMeetingsRoutes(app: FastifyInstance, { db, broadcast }: RouteContext): void {
  app.get('/api/v1/meetings/providers', async () => {
    const settings = await getSettings(db);
    return {
      meetingsEnabled: Boolean(settings.meetingsEnabled),
      customMeetBaseUrl: String(settings.customMeetBaseUrl ?? ''),
      providers: getMeetingProviderStatuses(
        typeof settings.customMeetBaseUrl === 'string' ? settings.customMeetBaseUrl : undefined
      ),
    };
  });

  app.post('/api/v1/meetings', async (req, reply) => {
    const settings = await getSettings(db);
    if (!settings.meetingsEnabled) {
      return reply.code(403).send({ error: 'Meeting features are disabled. Enable them in Meetings or Settings.' });
    }
    const body = asBody(req.body);
    const id = newId('meet');
    const projectId = body.projectId ? String(body.projectId) : await resolveDefaultProjectId(db);
    const title = String(body.title ?? '');
    const scheduledAt = String(body.scheduledAt ?? new Date().toISOString());
    const durationMin = finiteNumber(body.durationMin, 30);

    let normalized;
    try {
      normalized = normalizeMeetingInput({
        provider: body.provider,
        meetingUrl: body.meetingUrl,
        externalMeetingId: body.externalMeetingId,
        passcode: body.passcode,
        locationLabel: body.locationLabel,
        recordingUrl: body.recordingUrl,
        embeddable: body.embeddable,
        presentationMode: body.presentationMode,
      });
    } catch (err) {
      return reply.code(400).send({ error: err instanceof Error ? err.message : 'Invalid meeting input' });
    }

    if (body.autoProvision === true && !normalized.meetingUrl) {
      try {
        const provisioned = await provisionMeetingLink({
          provider: normalized.provider,
          title,
          scheduledAt,
          durationMin,
          customMeetBaseUrl: typeof settings.customMeetBaseUrl === 'string' ? settings.customMeetBaseUrl : undefined,
          presentationMode: normalized.presentationMode,
        });
        normalized = {
          ...normalized,
          ...provisioned,
        };
      } catch (err) {
        return reply.code(400).send({ error: err instanceof Error ? err.message : 'Meeting provisioning failed' });
      }
    }

    await db.execute(
      `INSERT INTO meetings (
         id, project_id, title, scheduled_at, duration_min, status, agenda, attendee_ids, session_tokens, action_items,
         provider, meeting_url, external_meeting_id, passcode, location_label, recording_url, embeddable, presentation_mode
       )
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        id,
        projectId,
        title,
        scheduledAt,
        durationMin,
        String(body.status ?? 'upcoming'),
        String(body.agenda ?? ''),
        JSON.stringify(Array.isArray(body.attendeeIds) ? body.attendeeIds : []),
        finiteNumber(body.sessionTokens, 0),
        JSON.stringify(Array.isArray(body.actionItems) ? body.actionItems : []),
        normalized.provider,
        normalized.meetingUrl,
        normalized.externalMeetingId,
        normalized.passcode,
        normalized.locationLabel,
        normalized.recordingUrl,
        db.provider === 'postgres' ? normalized.embeddable : normalized.embeddable ? 1 : 0,
        db.provider === 'postgres' ? normalized.presentationMode : normalized.presentationMode ? 1 : 0,
      ]
    );
    const rows = await db.query<Record<string, unknown>>('SELECT * FROM meetings WHERE id = ?', [id]);
    return reply.code(201).send(rows[0] ? mapMeetingRow(rows[0]) : { id, projectId, ...body, ...normalized });
  });

  app.post('/api/v1/meetings/:id/provision', async (req, reply) => {
    const settings = await getSettings(db);
    if (!settings.meetingsEnabled) {
      return reply.code(403).send({ error: 'Meeting features are disabled. Enable them in Meetings or Settings.' });
    }
    const { id } = req.params as { id: string };
    const rows = await db.query<Record<string, unknown>>('SELECT * FROM meetings WHERE id = ?', [id]);
    if (!rows[0]) return reply.code(404).send({ error: 'Meeting not found' });
    const existing = mapMeetingRow(rows[0]);
    const body = asBody(req.body);
    const provider = body.provider ? parseProvider(body.provider) : existing.provider;
    const presentationMode =
      body.presentationMode !== undefined ? Boolean(body.presentationMode) : existing.presentationMode;

    try {
      const provisioned = await provisionMeetingLink({
        provider,
        title: existing.title,
        scheduledAt: existing.scheduledAt,
        durationMin: existing.durationMin,
        customMeetBaseUrl: typeof settings.customMeetBaseUrl === 'string' ? settings.customMeetBaseUrl : undefined,
        presentationMode,
      });
      await db.execute(
        `UPDATE meetings
         SET provider = ?, meeting_url = ?, external_meeting_id = ?, passcode = ?, location_label = ?, embeddable = ?, presentation_mode = ?
         WHERE id = ?`,
        [
          provisioned.provider,
          provisioned.meetingUrl,
          provisioned.externalMeetingId,
          provisioned.passcode,
          provisioned.locationLabel,
          db.provider === 'postgres' ? provisioned.embeddable : provisioned.embeddable ? 1 : 0,
          db.provider === 'postgres' ? presentationMode : presentationMode ? 1 : 0,
          id,
        ]
      );
      const updated = await db.query<Record<string, unknown>>('SELECT * FROM meetings WHERE id = ?', [id]);
      return mapMeetingRow(updated[0]);
    } catch (err) {
      return reply.code(400).send({ error: err instanceof Error ? err.message : 'Provisioning failed' });
    }
  });

  app.patch('/api/v1/meetings/:id', async (req, reply) => {
    const { id } = req.params as { id: string };
    const body = asBody(req.body) as {
      status?: string;
      actionItems?: string[];
      completedActionItems?: number[];
      provider?: string;
      meetingUrl?: string;
      externalMeetingId?: string;
      passcode?: string;
      locationLabel?: string;
      recordingUrl?: string;
      embeddable?: boolean;
      presentationMode?: boolean;
    };
    const sets: string[] = [];
    const params: unknown[] = [];
    if (body.status !== undefined) { sets.push('status = ?'); params.push(String(body.status)); }
    if (body.actionItems !== undefined) { sets.push('action_items = ?'); params.push(JSON.stringify(body.actionItems)); }
    if (body.completedActionItems !== undefined) {
      const clean = Array.isArray(body.completedActionItems)
        ? body.completedActionItems.map((n) => Number(n)).filter((n) => Number.isInteger(n) && n >= 0)
        : [];
      sets.push('completed_action_items = ?');
      params.push(JSON.stringify(clean));
    }
    if (
      body.provider !== undefined ||
      body.meetingUrl !== undefined ||
      body.externalMeetingId !== undefined ||
      body.passcode !== undefined ||
      body.locationLabel !== undefined ||
      body.recordingUrl !== undefined ||
      body.embeddable !== undefined ||
      body.presentationMode !== undefined
    ) {
      const existingRows = await db.query<Record<string, unknown>>('SELECT * FROM meetings WHERE id = ?', [id]);
      if (!existingRows[0]) return reply.code(404).send({ error: 'Meeting not found' });
      const cur = mapMeetingRow(existingRows[0]);
      let normalized;
      try {
        normalized = normalizeMeetingInput({
          provider: body.provider ?? cur.provider,
          meetingUrl: body.meetingUrl ?? cur.meetingUrl,
          externalMeetingId: body.externalMeetingId ?? cur.externalMeetingId,
          passcode: body.passcode ?? cur.passcode,
          locationLabel: body.locationLabel ?? cur.locationLabel,
          recordingUrl: body.recordingUrl ?? cur.recordingUrl,
          embeddable: body.embeddable ?? cur.embeddable,
          presentationMode: body.presentationMode ?? cur.presentationMode,
        });
      } catch (err) {
        return reply.code(400).send({ error: err instanceof Error ? err.message : 'Invalid meeting input' });
      }
      sets.push(
        'provider = ?',
        'meeting_url = ?',
        'external_meeting_id = ?',
        'passcode = ?',
        'location_label = ?',
        'recording_url = ?',
        'embeddable = ?',
        'presentation_mode = ?'
      );
      params.push(
        normalized.provider,
        normalized.meetingUrl,
        normalized.externalMeetingId,
        normalized.passcode,
        normalized.locationLabel,
        normalized.recordingUrl,
        db.provider === 'postgres' ? normalized.embeddable : normalized.embeddable ? 1 : 0,
        db.provider === 'postgres' ? normalized.presentationMode : normalized.presentationMode ? 1 : 0
      );
    }
    if (sets.length === 0) return reply.code(400).send({ error: 'No meeting fields provided' });
    params.push(id);
    await db.execute(`UPDATE meetings SET ${sets.join(', ')} WHERE id = ?`, params);
    const rows = await db.query<Record<string, unknown>>('SELECT * FROM meetings WHERE id = ?', [id]);
    if (!rows[0]) return reply.code(404).send({ error: 'Meeting not found' });
    return mapMeetingRow(rows[0]);
  });

  app.delete('/api/v1/meetings/:id', async (req, reply) => {
    const { id } = req.params as { id: string };
    const existing = await db.query<{ id: string }>('SELECT id FROM meetings WHERE id = ?', [id]);
    if (!existing[0]) return reply.code(404).send({ error: 'Meeting not found' });
    await db.execute('DELETE FROM meetings WHERE id = ?', [id]);
    broadcast('workspace-updated', { reason: 'meeting-deleted', timestamp: new Date().toISOString() });
    return { ok: true, id };
  });
}
