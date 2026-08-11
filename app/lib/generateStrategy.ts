import Anthropic from '@anthropic-ai/sdk';
import type { PlayerType } from '@prisma/client';

// ANTHROPIC_API_KEY を環境変数から解決（サーバー側でのみ実行）
const anthropic = new Anthropic();

type GenerateArgs = {
  nickname: string;
  memo: string;
  playerType: PlayerType;
};

// 構造化出力のスキーマ: 短い平文ポイントの配列を受け取る。
// （記法の混入を防ぐため、Markdown ではなく JSON 配列で受け取る）
const strategySchema = {
  type: 'object',
  properties: {
    points: {
      type: 'array',
      description:
        '3〜4個のエクスプロイト戦略のポイント。各要素は記号や装飾を含まない短い一文（40〜60字程度）。',
      items: { type: 'string' },
    },
  },
  required: ['points'],
  additionalProperties: false,
} as const;

// プレイヤー個別のエクスプロイト戦略を Claude に生成させる。
// メモとプレイヤータイプを渡し、3〜4個の短いポイントを改行区切りの文字列で返す。
export async function generateExploitStrategy({
  nickname,
  memo,
  playerType,
}: GenerateArgs): Promise<string> {
  const trimmedMemo = memo.trim();

  const system =
    'あなたはテキサスホールデムポーカーの熟練コーチです。' +
    '特定の相手プレイヤーに対する『エクスプロイト戦略』を、そのプレイヤーのタイプと観察メモに基づいて日本語で助言します。' +
    '各ポイントは短く具体的な一文にすること。' +
    '見出し・箇条書き記号（-, *, #）・太字（**）・番号などの記法は一切使わず、プレーンな文だけを返すこと。';

  const userParts = [
    `プレイヤータイプ: ${playerType.name}`,
    `タイプの説明: ${playerType.description}`,
    `タイプの基本戦略: ${playerType.exploitStrategy}`,
    trimmedMemo
      ? `このプレイヤー(${nickname})の観察メモ: ${trimmedMemo}`
      : `このプレイヤー(${nickname})の観察メモ: （まだ具体的なメモはなし）`,
    '',
    'このプレイヤーに特化したエクスプロイト戦略のポイントを3〜4個挙げてください。' +
      'メモに具体的な傾向があればそれを最優先で反映し、なければタイプの基本戦略をこのプレイヤー向けに言い換えてください。' +
      '各ポイントは短い一文で、記法は使わないこと。',
  ].join('\n');

  const response = await anthropic.messages.create({
    model: 'claude-haiku-4-5',
    max_tokens: 1024,
    system,
    messages: [{ role: 'user', content: userParts }],
    output_config: { format: { type: 'json_schema', schema: strategySchema } },
  });

  const raw = response.content
    .filter((block): block is Anthropic.TextBlock => block.type === 'text')
    .map((block) => block.text)
    .join('')
    .trim();

  // JSON をパースして points を改行区切りにまとめる。
  // 失敗時は生テキストへフォールバック（保存経路は壊さない）。
  try {
    const parsed = JSON.parse(raw) as { points?: unknown };
    if (Array.isArray(parsed.points)) {
      const points = parsed.points
        .map((p) => String(p).trim())
        .filter(Boolean);
      if (points.length > 0) return points.join('\n');
    }
  } catch {
    // フォールバックへ
  }
  return raw;
}
