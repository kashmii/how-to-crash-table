// 戦略テキストを表示する共通コンポーネント。
// 改行区切りの複数ポイントは箇条書き（<ul>）、単一行はそのまま段落表示する。
// 旧データに含まれる Markdown 記号（-, *, #, **）は除去して読みやすく整形する。
export default function StrategyView({ text }: { text: string }) {
  const lines = text
    .split('\n')
    .map((l) =>
      l
        .replace(/^\s*#+\s*/, '') // 見出し記号
        .replace(/^\s*[-*・]+\s*/, '') // 箇条書き記号
        .replace(/\*\*/g, '') // 太字
        .trim(),
    )
    .filter(Boolean);

  if (lines.length <= 1) {
    return <p className="leading-relaxed">{lines[0] ?? text}</p>;
  }

  return (
    <ul className="list-disc space-y-1.5 pl-4 leading-relaxed marker:text-emerald-400/60">
      {lines.map((line, i) => (
        <li key={i}>{line}</li>
      ))}
    </ul>
  );
}
