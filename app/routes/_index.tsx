import { type MetaFunction } from '@remix-run/cloudflare';
import { Header } from '~/components/header/Header';
import { MusicChat } from '~/components/music/MusicChat';
import BackgroundRays from '~/components/ui/BackgroundRays';

export const meta: MetaFunction = () => {
  return [
    { title: 'Neon Muse · 对话式音乐生成' },
    {
      name: 'description',
      content: 'Neon Muse 是一款对话式音乐生成应用，让你用自然语言打造专属旋律。',
    },
  ];
};

export default function Index() {
  return (
    <div className="relative min-h-screen overflow-hidden bg-[#05030f]">
      <BackgroundRays />
      <Header />
      <div className="absolute inset-0 -z-10">
        <div className="absolute -left-40 top-10 h-96 w-96 rounded-full bg-fuchsia-500/20 blur-[120px]" />
        <div className="absolute right-0 top-40 h-80 w-80 rounded-full bg-cyan-400/20 blur-[120px]" />
        <div className="absolute bottom-0 left-1/3 h-96 w-96 rounded-full bg-emerald-400/10 blur-[140px]" />
      </div>
      <MusicChat />
    </div>
  );
}
