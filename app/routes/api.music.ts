import { json, type ActionFunctionArgs } from '@remix-run/cloudflare';

const DEFAULT_API_URL = 'https://api.example.com/v1/music/generate';
const DEFAULT_API_KEY = 'e3e4f177f76d2d69f49e649ce8ae9366';

interface MusicRequestBody {
  prompt?: string;
  messages?: Array<{ role: string; content: string }>;
  settings?: {
    duration?: number;
    bpm?: number;
    mood?: string;
    genre?: string;
    loop?: boolean;
  };
}

function resolveAudioUrl(data: Record<string, any>): string | null {
  if (!data) {
    return null;
  }

  if (typeof data.audioUrl === 'string') {
    return data.audioUrl;
  }

  if (typeof data.audio_url === 'string') {
    return data.audio_url;
  }

  if (Array.isArray(data.data) && data.data.length > 0) {
    const item = data.data[0];
    return item?.audio_url ?? item?.audioUrl ?? item?.url ?? null;
  }

  if (Array.isArray(data.tracks) && data.tracks.length > 0) {
    const item = data.tracks[0];
    return item?.audio_url ?? item?.audioUrl ?? item?.url ?? null;
  }

  if (data.output?.audio?.url) {
    return data.output.audio.url;
  }

  return null;
}

function resolveTitle(data: Record<string, any>): string | undefined {
  if (!data) {
    return undefined;
  }

  return data.title ?? data.name ?? data?.data?.[0]?.title ?? data?.tracks?.[0]?.title ?? undefined;
}

function getApiConfig(context: ActionFunctionArgs['context']) {
  const env = context.cloudflare?.env as unknown as Record<string, string> | undefined;

  return {
    apiKey: env?.MUSIC_API_KEY ?? process.env.MUSIC_API_KEY ?? DEFAULT_API_KEY,
    apiUrl: env?.MUSIC_API_URL ?? process.env.MUSIC_API_URL ?? DEFAULT_API_URL,
  };
}

export async function action({ request, context }: ActionFunctionArgs) {
  const { apiKey, apiUrl } = getApiConfig(context);
  const body = (await request.json()) as MusicRequestBody;

  if (!body?.prompt) {
    return json({ error: '请提供音乐描述。' }, { status: 400 });
  }

  const payload = {
    prompt: body.prompt,
    messages: body.messages,
    settings: {
      duration: body.settings?.duration ?? 30,
      bpm: body.settings?.bpm ?? 110,
      mood: body.settings?.mood,
      genre: body.settings?.genre,
      loop: body.settings?.loop ?? false,
    },
  };

  const response = await fetch(apiUrl, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${apiKey}`,
      'X-API-Key': apiKey,
    },
    body: JSON.stringify(payload),
  });

  const contentType = response.headers.get('content-type');
  const data = contentType?.includes('application/json')
    ? ((await response.json()) as Record<string, any>)
    : await response.text();

  if (!response.ok) {
    const responseData = typeof data === 'string' ? null : data;
    const errorMessage =
      typeof data === 'string' ? data : (responseData?.error ?? responseData?.message ?? '音乐生成失败。');

    return json(
      {
        error: errorMessage,
        details: responseData ?? undefined,
      },
      { status: response.status },
    );
  }

  if (typeof data === 'string') {
    return json({
      audioUrl: data,
      description: '音乐已生成，请试听。',
    });
  }

  const responseData = data;

  return json({
    audioUrl: resolveAudioUrl(responseData),
    title: resolveTitle(responseData),
    description: responseData?.description ?? responseData?.message ?? '音乐已生成，请试听。',
    raw: responseData,
  });
}
