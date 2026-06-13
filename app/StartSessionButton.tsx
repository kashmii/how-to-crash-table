"use client";

import { useRouter } from "next/navigation";

// 「セッションを開始する」: 前回の座席・自分の席をクリアしてから遷移する。
// これにより毎回まっさらな状態（自分の席選択から）で始まる。
export default function StartSessionButton() {
  const router = useRouter();

  function start() {
    try {
      localStorage.removeItem("pst.currentSeats");
      localStorage.removeItem("pst.heroSeat");
    } catch {
      // 失敗してもセッション画面側で空席として扱われる
    }
    router.push("/session");
  }

  return (
    <button
      onClick={start}
      className="w-full max-w-sm rounded-2xl bg-emerald-500 px-6 py-5 text-center text-lg font-bold text-emerald-950 shadow-lg active:scale-[0.98] transition"
    >
      ♠ セッションを開始する
    </button>
  );
}
