// プレイヤータイプIDごとの色（座席バッジ・ラベル用）
export const typeColor: Record<
  number,
  { bg: string; ring: string; text: string; label: string }
> = {
  1: {
    bg: 'bg-sky-500/90',
    ring: 'ring-sky-300',
    text: 'text-sky-950',
    label: 'ルースP',
  },
  2: {
    bg: 'bg-cyan-500/90',
    ring: 'ring-cyan-300',
    text: 'text-cyan-950',
    label: 'コーリングST',
  },
  3: {
    bg: 'bg-slate-400/90',
    ring: 'ring-slate-200',
    text: 'text-slate-950',
    label: 'タイトP',
  },
  4: {
    bg: 'bg-emerald-500/90',
    ring: 'ring-emerald-300',
    text: 'text-emerald-950',
    label: 'TAG',
  },
  5: {
    bg: 'bg-amber-500/90',
    ring: 'ring-amber-300',
    text: 'text-amber-950',
    label: 'LAG',
  },
  6: {
    bg: 'bg-rose-500/90',
    ring: 'ring-rose-300',
    text: 'text-rose-950',
    label: 'マニアック',
  },
  7: {
    bg: 'bg-zinc-600/90',
    ring: 'ring-zinc-400',
    text: 'text-zinc-50',
    label: '未分類',
  },
  8: {
    bg: 'bg-lime-500/90',
    ring: 'ring-lime-300',
    text: 'text-lime-950',
    label: '初心者',
  },
};

export function colorFor(typeId: number) {
  return typeColor[typeId] ?? typeColor[7];
}
