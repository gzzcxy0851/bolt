import { useState } from 'react';

type GenerateResponse = {
  audioUrl: string;
  taskId?: string;
};

export default function MusicStudioPage() {
  const [prompt, setPrompt] = useState('Lo-fi chill beat with soft piano and vinyl crackle, 20 seconds');
  const [duration, setDuration] = useState(20);
  const [apiKey, setApiKey] = useState('');
  const [apiBaseUrl, setApiBaseUrl] = useState('https://api.box/v1');
  const [model, setModel] = useState('music-suno');
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<GenerateResponse | null>(null);

  async function onGenerate() {
    setIsLoading(true);
    setError(null);

    try {
      const response = await fetch('/api.music.generate', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          prompt,
          duration,
          apiKey,
          apiBaseUrl,
          model,
        }),
      });

      if (!response.ok) {
        const message = await response.text();
        throw new Error(message || '音乐生成失败');
      }

      const data = (await response.json()) as GenerateResponse;
      setResult(data);
    } catch (e) {
      setError(e instanceof Error ? e.message : '请求失败');
    } finally {
      setIsLoading(false);
    }
  }

  return (
    <main className="mx-auto max-w-4xl px-6 py-8 text-bolt-elements-textPrimary">
      <h1 className="text-3xl font-bold mb-2">AI 音乐生成应用</h1>
      <p className="mb-6 text-bolt-elements-textSecondary">
        输入提示词即可调用第三方 API 生成音乐。API Key 仅用于当前请求，不会写入仓库代码。
      </p>

      <section className="rounded-lg border border-bolt-elements-borderColor bg-bolt-elements-background-depth-2 p-4 space-y-4">
        <div>
          <label className="block text-sm mb-2">音乐提示词</label>
          <textarea
            className="w-full rounded-md border border-bolt-elements-borderColor bg-bolt-elements-background-depth-1 p-3"
            rows={4}
            value={prompt}
            onChange={(e) => setPrompt(e.target.value)}
          />
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <label className="text-sm">
            时长（秒）
            <input
              type="number"
              className="mt-2 w-full rounded-md border border-bolt-elements-borderColor bg-bolt-elements-background-depth-1 p-2"
              min={5}
              max={120}
              value={duration}
              onChange={(e) => setDuration(Number(e.target.value))}
            />
          </label>

          <label className="text-sm">
            模型
            <input
              className="mt-2 w-full rounded-md border border-bolt-elements-borderColor bg-bolt-elements-background-depth-1 p-2"
              value={model}
              onChange={(e) => setModel(e.target.value)}
            />
          </label>

          <label className="text-sm">
            API Base URL
            <input
              className="mt-2 w-full rounded-md border border-bolt-elements-borderColor bg-bolt-elements-background-depth-1 p-2"
              value={apiBaseUrl}
              onChange={(e) => setApiBaseUrl(e.target.value)}
            />
          </label>
        </div>

        <div>
          <label className="block text-sm mb-2">API Key</label>
          <input
            type="password"
            className="w-full rounded-md border border-bolt-elements-borderColor bg-bolt-elements-background-depth-1 p-2"
            value={apiKey}
            onChange={(e) => setApiKey(e.target.value)}
            placeholder="输入你的 API Key"
          />
        </div>

        <button
          type="button"
          onClick={onGenerate}
          disabled={isLoading || !prompt.trim() || !apiKey.trim()}
          className="rounded-md bg-accent-500 px-4 py-2 text-white disabled:opacity-50"
        >
          {isLoading ? '生成中...' : '生成音乐'}
        </button>

        {error ? <p className="text-red-400">{error}</p> : null}
      </section>

      {result ? (
        <section className="mt-6 rounded-lg border border-bolt-elements-borderColor bg-bolt-elements-background-depth-2 p-4">
          <h2 className="text-xl font-semibold mb-3">生成结果</h2>
          <audio controls className="w-full" src={result.audioUrl} />
          <p className="mt-3 text-sm break-all text-bolt-elements-textSecondary">音频地址：{result.audioUrl}</p>
          {result.taskId ? (
            <p className="mt-1 text-sm text-bolt-elements-textSecondary">任务 ID：{result.taskId}</p>
          ) : null}
        </section>
      ) : null}
    </main>
  );
}
