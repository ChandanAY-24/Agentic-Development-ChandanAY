import crypto from 'node:crypto';

export type MeetingProvider = 'google_meet' | 'zoom' | 'webex' | 'custom';

export interface MeetingProviderStatus {
  provider: MeetingProvider;
  label: string;
  configured: boolean;
  supportsEmbed: boolean;
}

export interface NormalizedMeetingFields {
  provider: MeetingProvider;
  meetingUrl: string;
  externalMeetingId: string;
  passcode: string;
  locationLabel: string;
  recordingUrl: string;
  embeddable: boolean;
  presentationMode: boolean;
}

const PROVIDER_LABELS: Record<MeetingProvider, string> = {
  google_meet: 'Google Meet',
  zoom: 'Zoom',
  webex: 'Cisco Webex',
  custom: 'Custom Meet App',
};

export function parseProvider(raw: unknown): MeetingProvider {
  const val = String(raw ?? '').trim().toLowerCase();
  if (val === 'google_meet' || val === 'zoom' || val === 'webex' || val === 'custom') {
    return val;
  }
  return 'custom';
}

export function sanitizeUrl(rawUrl: string, allowCustomProtocols = false): string {
  const trimmed = rawUrl.trim();
  if (!trimmed) return '';
  let parsed: URL;
  try {
    parsed = new URL(trimmed);
  } catch {
    throw new Error('Invalid meeting or recording URL');
  }
  const proto = parsed.protocol.toLowerCase();
  const allowed = allowCustomProtocols
    ? ['https:', 'http:', 'zoommtg:', 'wbx:']
    : ['https:', 'http:'];
  if (!allowed.includes(proto)) {
    throw new Error(`Unsupported URL protocol: ${proto}`);
  }
  if (proto === 'http:') {
    const host = parsed.hostname.toLowerCase();
    const isLocal = host === 'localhost' || host === '127.0.0.1' || host === '::1' || host === '[::1]';
    if (!isLocal) {
      throw new Error('Insecure http:// URLs are only allowed for localhost; use https://');
    }
  }
  return parsed.toString();
}

export function normalizeMeetingInput(input: {
  provider?: unknown;
  meetingUrl?: unknown;
  externalMeetingId?: unknown;
  passcode?: unknown;
  locationLabel?: unknown;
  recordingUrl?: unknown;
  embeddable?: unknown;
  presentationMode?: unknown;
}): NormalizedMeetingFields {
  const provider = parseProvider(input.provider);
  const rawUrl = String(input.meetingUrl ?? '').trim();
  let externalMeetingId = String(input.externalMeetingId ?? '').trim();
  const passcode = String(input.passcode ?? '').trim();
  const rawRecording = String(input.recordingUrl ?? '').trim();
  const presentationMode = Boolean(input.presentationMode);
  const embeddable = provider === 'custom' ? Boolean(input.embeddable) : false;

  let meetingUrl = '';
  if (rawUrl) {
    if (provider === 'google_meet' && /^[a-z]{3}-[a-z]{4}-[a-z]{3}$/i.test(rawUrl)) {
      meetingUrl = `https://meet.google.com/${rawUrl.toLowerCase()}`;
      if (!externalMeetingId) externalMeetingId = rawUrl.toLowerCase();
    } else if (provider === 'zoom' && /^\d{9,12}$/.test(rawUrl.replace(/[\s-]/g, ''))) {
      const cleanId = rawUrl.replace(/[\s-]/g, '');
      meetingUrl = `https://zoom.us/j/${cleanId}`;
      if (!externalMeetingId) externalMeetingId = cleanId;
    } else {
      meetingUrl = sanitizeUrl(rawUrl, provider === 'zoom' || provider === 'webex');
    }
  }

  const recordingUrl = rawRecording ? sanitizeUrl(rawRecording, false) : '';
  const defaultLabel = PROVIDER_LABELS[provider];
  const locationLabel = String(input.locationLabel ?? '').trim() || defaultLabel;

  return {
    provider,
    meetingUrl,
    externalMeetingId,
    passcode,
    locationLabel,
    recordingUrl,
    embeddable,
    presentationMode,
  };
}

export function getMeetingProviderStatuses(customMeetBaseUrl?: string): MeetingProviderStatus[] {
  const googleConfigured = Boolean(
    process.env.GOOGLE_CLIENT_ID && process.env.GOOGLE_CLIENT_SECRET && process.env.GOOGLE_REFRESH_TOKEN
  );
  const zoomConfigured = Boolean(
    process.env.ZOOM_ACCOUNT_ID && process.env.ZOOM_CLIENT_ID && process.env.ZOOM_CLIENT_SECRET
  );
  const webexConfigured = Boolean(process.env.WEBEX_ACCESS_TOKEN);
  const customConfigured = Boolean(
    process.env.CUSTOM_MEET_WEBHOOK_URL ||
      process.env.CUSTOM_MEET_BASE_URL ||
      (customMeetBaseUrl && customMeetBaseUrl.trim())
  );

  return [
    { provider: 'google_meet', label: PROVIDER_LABELS.google_meet, configured: googleConfigured, supportsEmbed: false },
    { provider: 'zoom', label: PROVIDER_LABELS.zoom, configured: zoomConfigured, supportsEmbed: false },
    { provider: 'webex', label: PROVIDER_LABELS.webex, configured: webexConfigured, supportsEmbed: false },
    { provider: 'custom', label: PROVIDER_LABELS.custom, configured: customConfigured, supportsEmbed: true },
  ];
}

export interface ProvisionResult {
  provider: MeetingProvider;
  meetingUrl: string;
  externalMeetingId: string;
  passcode: string;
  locationLabel: string;
  embeddable: boolean;
}

export async function provisionMeetingLink(params: {
  provider: MeetingProvider;
  title: string;
  scheduledAt: string;
  durationMin: number;
  customMeetBaseUrl?: string;
  presentationMode?: boolean;
}): Promise<ProvisionResult> {
  const { provider, title, scheduledAt, durationMin, customMeetBaseUrl, presentationMode } = params;

  if (provider === 'google_meet') {
    const clientId = process.env.GOOGLE_CLIENT_ID;
    const clientSecret = process.env.GOOGLE_CLIENT_SECRET;
    const refreshToken = process.env.GOOGLE_REFRESH_TOKEN;
    if (!clientId || !clientSecret || !refreshToken) {
      throw new Error('Google Meet API is not configured (set GOOGLE_CLIENT_ID, GOOGLE_CLIENT_SECRET, GOOGLE_REFRESH_TOKEN)');
    }
    const tokenRes = await fetch('https://oauth2.googleapis.com/token', {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({
        client_id: clientId,
        client_secret: clientSecret,
        refresh_token: refreshToken,
        grant_type: 'refresh_token',
      }),
    });
    if (!tokenRes.ok) throw new Error('Google OAuth token exchange failed');
    const tokenData = (await tokenRes.json()) as { access_token?: string };
    const start = new Date(scheduledAt);
    const end = new Date(start.getTime() + durationMin * 60000);
    const calRes = await fetch(
      'https://www.googleapis.com/calendar/v3/calendars/primary/events?conferenceDataVersion=1',
      {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${tokenData.access_token}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          summary: title,
          start: { dateTime: start.toISOString() },
          end: { dateTime: end.toISOString() },
          conferenceData: {
            createRequest: {
              requestId: crypto.randomUUID(),
              conferenceSolutionKey: { type: 'hangoutsMeet' },
            },
          },
        }),
      }
    );
    if (!calRes.ok) throw new Error('Google Calendar Meet creation failed');
    const calData = (await calRes.json()) as { id?: string; hangoutLink?: string };
    if (!calData.hangoutLink) throw new Error('Google Calendar did not return a hangoutLink');
    return {
      provider: 'google_meet',
      meetingUrl: sanitizeUrl(calData.hangoutLink),
      externalMeetingId: calData.id ?? '',
      passcode: '',
      locationLabel: 'Google Meet',
      embeddable: false,
    };
  }

  if (provider === 'zoom') {
    const accountId = process.env.ZOOM_ACCOUNT_ID;
    const clientId = process.env.ZOOM_CLIENT_ID;
    const clientSecret = process.env.ZOOM_CLIENT_SECRET;
    if (!accountId || !clientId || !clientSecret) {
      throw new Error('Zoom API is not configured (set ZOOM_ACCOUNT_ID, ZOOM_CLIENT_ID, ZOOM_CLIENT_SECRET)');
    }
    const basic = Buffer.from(`${clientId}:${clientSecret}`).toString('base64');
    const tokenRes = await fetch(
      `https://zoom.us/oauth/token?grant_type=account_credentials&account_id=${encodeURIComponent(accountId)}`,
      { method: 'POST', headers: { Authorization: `Basic ${basic}` } }
    );
    if (!tokenRes.ok) throw new Error('Zoom OAuth token exchange failed');
    const tokenData = (await tokenRes.json()) as { access_token?: string };
    const zoomRes = await fetch('https://api.zoom.us/v2/users/me/meetings', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${tokenData.access_token}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        topic: title,
        type: 2,
        start_time: new Date(scheduledAt).toISOString(),
        duration: durationMin,
      }),
    });
    if (!zoomRes.ok) throw new Error('Zoom meeting creation failed');
    const zoomData = (await zoomRes.json()) as { id?: number | string; join_url?: string; password?: string };
    if (!zoomData.join_url) throw new Error('Zoom did not return a join_url');
    return {
      provider: 'zoom',
      meetingUrl: sanitizeUrl(zoomData.join_url),
      externalMeetingId: String(zoomData.id ?? ''),
      passcode: zoomData.password ?? '',
      locationLabel: 'Zoom',
      embeddable: false,
    };
  }

  if (provider === 'webex') {
    const token = process.env.WEBEX_ACCESS_TOKEN;
    if (!token) {
      throw new Error('Cisco Webex API is not configured (set WEBEX_ACCESS_TOKEN)');
    }
    const start = new Date(scheduledAt);
    const end = new Date(start.getTime() + durationMin * 60000);
    const webexRes = await fetch('https://webexapis.com/v1/meetings', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        title,
        start: start.toISOString(),
        end: end.toISOString(),
      }),
    });
    if (!webexRes.ok) throw new Error('Cisco Webex meeting creation failed');
    const webexData = (await webexRes.json()) as { webLink?: string; meetingNumber?: string; password?: string };
    if (!webexData.webLink) throw new Error('Cisco Webex did not return a webLink');
    return {
      provider: 'webex',
      meetingUrl: sanitizeUrl(webexData.webLink),
      externalMeetingId: webexData.meetingNumber ?? '',
      passcode: webexData.password ?? '',
      locationLabel: 'Cisco Webex',
      embeddable: false,
    };
  }

  // System-defined Custom Meet App (strictly requires CUSTOM_MEET_WEBHOOK_URL, CUSTOM_MEET_BASE_URL, or Settings customMeetBaseUrl)
  const webhookUrl = process.env.CUSTOM_MEET_WEBHOOK_URL?.trim();
  if (webhookUrl) {
    const safeWebhook = sanitizeUrl(webhookUrl, false);
    const res = await fetch(safeWebhook, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ title, scheduledAt, durationMin, presentationMode: Boolean(presentationMode) }),
    });
    if (!res.ok) throw new Error('Custom Meet webhook failed');
    const data = (await res.json()) as { meetingUrl?: string; roomId?: string; passcode?: string };
    if (!data.meetingUrl) throw new Error('Custom Meet webhook did not return meetingUrl');
    return {
      provider: 'custom',
      meetingUrl: sanitizeUrl(data.meetingUrl, false),
      externalMeetingId: data.roomId ?? '',
      passcode: data.passcode ?? '',
      locationLabel: 'Custom Meet App',
      embeddable: true,
    };
  }

  const rawBase = (process.env.CUSTOM_MEET_BASE_URL || customMeetBaseUrl || '').trim();
  if (!rawBase) {
    throw new Error(
      'System-defined Custom Meet URL is not configured (set CUSTOM_MEET_BASE_URL or Settings -> Custom Meet Base URL)'
    );
  }
  const baseUrl = sanitizeUrl(rawBase, false).replace(/\/+$/, '');
  const roomToken = `sdd-${crypto.randomBytes(12).toString('base64url')}`;
  const fullUrl = new URL(`${baseUrl}/${roomToken}`);
  if (presentationMode) {
    fullUrl.searchParams.set('presentation', '1');
  }
  return {
    provider: 'custom',
    meetingUrl: fullUrl.toString(),
    externalMeetingId: roomToken,
    passcode: '',
    locationLabel: 'Custom Meet App',
    embeddable: true,
  };
}
