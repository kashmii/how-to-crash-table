import Link from 'next/link';
import StartSessionButton from './StartSessionButton';

export default function Home() {
  return (
    <main className="flex flex-1 flex-col items-center justify-center gap-6 px-6 py-16">
      <div className="text-center mb-4">
        <h1 className="text-3xl font-bold tracking-tight">
          Poker Session Tracker
        </h1>
        <p className="mt-2 text-sm text-emerald-200/60">
          同卓プレイヤーを記録してエクスプロイト
        </p>
      </div>

      <StartSessionButton />

      <Link
        href="/players"
        className="w-full max-w-sm rounded-2xl border border-emerald-400/30 bg-emerald-900/30 px-6 py-5 text-center text-lg font-semibold text-emerald-100 active:scale-[0.98] transition"
      >
        プレイヤーデータ
      </Link>
    </main>
  );
}
