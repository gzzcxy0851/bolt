import { json, type ActionFunctionArgs } from '@remix-run/cloudflare';

type MusicApiResponse = {
  task_id?: string;
  id?: string;
  audio_url?: string;
  url?: string;
  output?: Array<{ url?: string; audio_url?: string; b64_audio?: string }>;
  data?: Array<{ url?: string; audio_url?: string; b64_audio?: string }>;
  b64_audio?: string;
};

const DEFAULT_TIMEOUT_MS = 90_000;

export async function action({ request }: ActionFunctionArgs) {
  if (request.method !== 'POST') {
    return new Response('Method Not Allowed', { status: 405 });
  }

  const body = await request.json<{
    prompt?: string;
    duration?: number;
    apiKey?: string;
    apiBaseUrl?: string;
    model?: string;
  }>();

  const prompt = body.prompt?.trim();
  const apiKey = body.apiKey?.trim();
  const apiBaseUrl = body.apiBaseUrl?.trim();
  const model = body.model?.trim() || 'music-suno';
  const duration = Number(body.duration ?? 20);

  if (!prompt) {
    return new Response('缺少 prompt', { status: 400 });
  }

  if (!apiKey) {
    return new Response('缺少 API Key', { status: 400 });
  }

  if (!apiBaseUrl) {
    return new Response('缺少 API Base URL', { status: 400 });
  }

  const baseUrl = apiBaseUrl.endsWith('/') ? apiBaseUrl.slice(0, -1) : apiBaseUrl;
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), DEFAULT_TIMEOUT_MS);

  try {
    const response = await fetch(`${baseUrl}/audio/generations`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${apiKey}`,
      },
      body: JSON.stringify({
        model,
        prompt,
        duration,
      }),
      signal: controller.signal,
    });

    if (!response.ok) {
      const text = await response.text();
      return new Response(`上游接口错误 (${response.status}): ${text}`, { status: response.status });
    }

    const data = (await response.json()) as MusicApiResponse;
    const audioUrl = extractAudioUrl(data);

    if (!audioUrl) {
      return new Response('未从响应中解析到音频地址，请检查接口文档后调整映射。', { status: 502 });
    }

    return json({
      audioUrl,
      taskId: data.task_id ?? data.id,
    });
  } catch (error) {
    if (error instanceof Error && error.name === 'AbortError') {
      return new Response('请求超时，请稍后重试', { status: 504 });
    }

    return new Response(error instanceof Error ? error.message : '未知错误', { status: 500 });
  } finally {
    clearTimeout(timeout);
  }
}

function extractAudioUrl(data: MusicApiResponse): string | null {
  const direct = data.audio_url ?? data.url;

  if (direct) {
    return direct;
  }

  const firstOutput = data.output?.[0] ?? data.data?.[0];

  if (firstOutput?.audio_url) {
    return firstOutput.audio_url;
  }

  if (firstOutput?.url) {
    return firstOutput.url;
  }

  const b64 = firstOutput?.b64_audio ?? data.b64_audio;

  if (b64) {
    return `data:audio/mpeg;base64,${b64}`;
  }

  return null;
}
