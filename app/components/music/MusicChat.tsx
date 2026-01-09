import { useEffect, useMemo, useRef, useState } from 'react';
import { classNames } from '~/utils/classNames';

interface MusicMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  createdAt: string;
  audioUrl?: string;
  title?: string;
  mood?: string;
}

interface MusicSettings {
  duration: number;
  bpm: number;
  mood: string;
  genre: string;
  loop: boolean;
}

interface MusicApiResponse {
  audioUrl?: string;
  title?: string;
  description?: string;
  error?: string;
}

const starterPrompts = [
  '帮我生成一段赛博朋克城市夜景的氛围音乐，带一点鼓机节拍。',
  '我想要一段适合雨夜写作的钢琴+弦乐氛围音乐，温暖一点。',
  '生成一段复古Synthwave风格的日落公路音乐。',
  '来一段激励人心的电子音乐，适合运动开场。',
];

const moodOptions = ['梦幻', '热血', '宁静', '神秘', '浪漫', '史诗'];
const genreOptions = ['电子', 'Lo-fi', '管弦', '合成器', '氛围', '实验'];

const defaultSettings: MusicSettings = {
  duration: 28,
  bpm: 108,
  mood: moodOptions[0],
  genre: genreOptions[0],
  loop: false,
};

function createMessageId() {
  return typeof crypto !== 'undefined' && 'randomUUID' in crypto
    ? crypto.randomUUID()
    : `msg_${Date.now()}_${Math.random().toString(16).slice(2)}`;
}

export function MusicChat() {
  const [messages, setMessages] = useState<MusicMessage[]>([]);
  const [input, setInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [settings, setSettings] = useState<MusicSettings>(defaultSettings);
  const scrollRef = useRef<HTMLDivElement>(null);

  const conversationPayload = useMemo(
    () =>
      messages.map((message) => ({
        role: message.role,
        content: message.content,
      })),
    [messages],
  );

  useEffect(() => {
    scrollRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, isLoading]);

  const handleSend = async (prompt?: string) => {
    const content = (prompt ?? input).trim();

    if (!content || isLoading) {
      return;
    }

    const newMessage: MusicMessage = {
      id: createMessageId(),
      role: 'user',
      content,
      createdAt: new Date().toISOString(),
    };

    setMessages((prev) => [...prev, newMessage]);
    setInput('');
    setIsLoading(true);
    setError(null);

    try {
      const response = await fetch('/api/music', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          prompt: content,
          messages: [...conversationPayload, { role: 'user', content }],
          settings,
        }),
      });

      const data = (await response.json()) as MusicApiResponse;

      if (!response.ok) {
        throw new Error(data?.error ?? '音乐生成失败，请稍后再试。');
      }

      const assistantMessage: MusicMessage = {
        id: createMessageId(),
        role: 'assistant',
        content: data?.description || '你的音乐已生成，请试听并告诉我需要的调整。',
        audioUrl: data?.audioUrl,
        title: data?.title,
        mood: settings.mood,
        createdAt: new Date().toISOString(),
      };

      setMessages((prev) => [...prev, assistantMessage]);
    } catch (caughtError) {
      const message = caughtError instanceof Error ? caughtError.message : '未知错误';
      setError(message);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <section className="relative z-10 mx-auto flex w-full max-w-6xl flex-1 flex-col gap-8 px-6 pb-24 pt-10">
      <div className="grid gap-6 lg:grid-cols-[1.1fr_0.9fr]">
        <div className="space-y-6">
          <div className="inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/5 px-4 py-1 text-xs uppercase tracking-[0.2em] text-white/70">
            <span className="i-ph:waveform text-base text-fuchsia-300" />
            Neon Muse Console
          </div>
          <h1 className="text-4xl font-semibold leading-tight text-white md:text-5xl">
            对话式音乐生成，
            <span className="bg-gradient-to-r from-fuchsia-400 via-cyan-300 to-emerald-300 bg-clip-text text-transparent">
              用语言雕刻旋律
            </span>
          </h1>
          <p className="text-lg text-white/70">
            描述你的情绪、场景或节奏偏好，Neon Muse 会即时生成专属音乐片段。可以继续对话调整节奏、乐器与风格。
          </p>
          <div className="flex flex-wrap gap-3">
            {starterPrompts.map((prompt) => (
              <button
                key={prompt}
                type="button"
                onClick={() => handleSend(prompt)}
                className="rounded-full border border-white/10 bg-white/5 px-4 py-2 text-sm text-white/80 transition hover:border-fuchsia-400/70 hover:text-white"
              >
                {prompt}
              </button>
            ))}
          </div>
        </div>
        <div className="rounded-3xl border border-white/10 bg-gradient-to-br from-white/10 via-white/5 to-white/10 p-6 shadow-[0_0_120px_rgba(59,130,246,0.3)] backdrop-blur">
          <h2 className="text-lg font-semibold text-white">生成偏好</h2>
          <p className="mt-1 text-sm text-white/60">调节音乐氛围，让 AI 更精准理解你的需求。</p>
          <div className="mt-6 grid gap-4">
            <label className="flex flex-col gap-2 text-sm text-white/70">
              情绪
              <select
                value={settings.mood}
                onChange={(event) =>
                  setSettings((prev) => ({
                    ...prev,
                    mood: event.target.value,
                  }))
                }
                className="rounded-xl border border-white/10 bg-black/40 px-3 py-2 text-white outline-none focus:border-fuchsia-400/70"
              >
                {moodOptions.map((option) => (
                  <option key={option} value={option} className="text-black">
                    {option}
                  </option>
                ))}
              </select>
            </label>
            <label className="flex flex-col gap-2 text-sm text-white/70">
              风格
              <select
                value={settings.genre}
                onChange={(event) =>
                  setSettings((prev) => ({
                    ...prev,
                    genre: event.target.value,
                  }))
                }
                className="rounded-xl border border-white/10 bg-black/40 px-3 py-2 text-white outline-none focus:border-cyan-300/70"
              >
                {genreOptions.map((option) => (
                  <option key={option} value={option} className="text-black">
                    {option}
                  </option>
                ))}
              </select>
            </label>
            <label className="flex flex-col gap-2 text-sm text-white/70">
              时长（秒）
              <input
                type="number"
                min={10}
                max={90}
                value={settings.duration}
                onChange={(event) =>
                  setSettings((prev) => ({
                    ...prev,
                    duration: Number(event.target.value),
                  }))
                }
                className="rounded-xl border border-white/10 bg-black/40 px-3 py-2 text-white outline-none focus:border-emerald-300/70"
              />
            </label>
            <label className="flex flex-col gap-2 text-sm text-white/70">
              BPM
              <input
                type="number"
                min={60}
                max={160}
                value={settings.bpm}
                onChange={(event) =>
                  setSettings((prev) => ({
                    ...prev,
                    bpm: Number(event.target.value),
                  }))
                }
                className="rounded-xl border border-white/10 bg-black/40 px-3 py-2 text-white outline-none focus:border-violet-300/70"
              />
            </label>
            <label className="flex items-center justify-between rounded-xl border border-white/10 bg-black/40 px-3 py-2 text-sm text-white/70">
              循环播放
              <input
                type="checkbox"
                checked={settings.loop}
                onChange={(event) =>
                  setSettings((prev) => ({
                    ...prev,
                    loop: event.target.checked,
                  }))
                }
                className="h-4 w-4 accent-fuchsia-400"
              />
            </label>
          </div>
          <div className="mt-6 rounded-2xl border border-dashed border-white/20 bg-black/30 p-4 text-xs text-white/60">
            提示：继续对话可以让模型重新混音，比如“更强调合成器低音”或“减少鼓点”。
          </div>
        </div>
      </div>

      <div className="rounded-3xl border border-white/10 bg-black/40 p-6 shadow-[0_0_140px_rgba(236,72,153,0.25)] backdrop-blur">
        <div className="flex items-center justify-between">
          <div>
            <h3 className="text-xl font-semibold text-white">创作对话</h3>
            <p className="text-sm text-white/60">像聊天一样描述需求，我们实时生成音乐片段。</p>
          </div>
          <div className="flex items-center gap-2 text-xs text-white/50">
            <span className="i-ph:radio text-base text-fuchsia-300" />
            Live Sync
          </div>
        </div>

        <div className="mt-6 flex flex-col gap-4">
          {messages.length === 0 ? (
            <div className="rounded-2xl border border-white/10 bg-white/5 p-6 text-center text-sm text-white/60">
              还没有开始创作，输入你的第一个提示词吧！
            </div>
          ) : (
            <div className="flex flex-col gap-4">
              {messages.map((message) => (
                <div
                  key={message.id}
                  className={classNames('flex flex-col gap-3 rounded-2xl border px-4 py-3', {
                    'ml-auto border-fuchsia-400/40 bg-fuchsia-500/10 text-white': message.role === 'user',
                    'mr-auto border-cyan-400/30 bg-cyan-500/10 text-white': message.role === 'assistant',
                  })}
                >
                  <div className="flex items-center justify-between text-xs uppercase tracking-[0.15em] text-white/50">
                    <span>{message.role === 'user' ? 'You' : 'Neon Muse'}</span>
                    <span>{new Date(message.createdAt).toLocaleTimeString()}</span>
                  </div>
                  <p className="text-sm leading-relaxed text-white/80">{message.content}</p>
                  {message.role === 'assistant' && (
                    <div className="space-y-3 rounded-xl border border-white/10 bg-black/30 p-3">
                      <div className="flex items-center justify-between text-xs text-white/60">
                        <span>{message.title ?? 'Untitled Session'}</span>
                        <span>{message.mood ?? settings.mood}</span>
                      </div>
                      {message.audioUrl ? (
                        <audio controls preload="none" className="w-full">
                          <source src={message.audioUrl} />
                          你的浏览器不支持音频播放。
                        </audio>
                      ) : (
                        <div className="text-xs text-white/50">音频生成中或未返回，请尝试再次生成。</div>
                      )}
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
          {isLoading && (
            <div className="rounded-2xl border border-white/10 bg-white/5 px-4 py-3 text-sm text-white/60">
              AI 正在生成音乐，请稍候…
            </div>
          )}
          {error && (
            <div className="rounded-2xl border border-rose-400/40 bg-rose-500/10 px-4 py-3 text-sm text-rose-100">
              {error}
            </div>
          )}
        </div>

        <div className="mt-6 flex flex-col gap-3 md:flex-row">
          <textarea
            value={input}
            onChange={(event) => setInput(event.target.value)}
            rows={3}
            placeholder="例如：生成一段带女声吟唱的未来感氛围音乐"
            className="flex-1 resize-none rounded-2xl border border-white/10 bg-black/50 px-4 py-3 text-sm text-white/80 outline-none transition focus:border-fuchsia-400/70"
          />
          <button
            type="button"
            onClick={() => handleSend()}
            disabled={isLoading}
            className="inline-flex items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-fuchsia-500 via-purple-500 to-cyan-400 px-6 py-3 text-sm font-semibold text-white shadow-[0_15px_40px_rgba(236,72,153,0.45)] transition hover:translate-y-[-1px] disabled:cursor-not-allowed disabled:opacity-60"
          >
            <span className="i-ph:sparkle text-base" />
            生成音乐
          </button>
        </div>
      </div>

      <div className="grid gap-4 text-sm text-white/60 md:grid-cols-3">
        {[
          {
            title: '语义记忆',
            detail: '每条对话都会成为下一段音乐的灵感来源。',
          },
          {
            title: '多维控制',
            detail: '支持情绪、风格、节奏、时长等多维调参。',
          },
          {
            title: '实时试听',
            detail: '生成后立即播放，继续对话即可微调。',
          },
        ].map((feature) => (
          <div
            key={feature.title}
            className="rounded-2xl border border-white/10 bg-white/5 p-4 shadow-[0_0_40px_rgba(59,130,246,0.15)]"
          >
            <h4 className="text-base font-semibold text-white">{feature.title}</h4>
            <p className="mt-1 text-sm text-white/60">{feature.detail}</p>
          </div>
        ))}
      </div>

      <div ref={scrollRef} />
    </section>
  );
}
