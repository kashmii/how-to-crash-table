import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

const playerTypes = [
  {
    id: 1,
    name: 'ルースパッシブ（フィッシュ）',
    description: '広いレンジでコール、自分からはあまりベット・レイズしない',
    exploitStrategy:
      'バリューベットを厚くする。ブラフは控える。相手のベット・レイズは強いハンドを示すので降りる判断を早めに。薄いバリューでも積極的にベットして利益を取りに行く。',
  },
  {
    id: 2,
    name: 'コーリングステーション',
    description: 'ほぼ何でもコール、ナッツ級で突然攻撃的になる',
    exploitStrategy:
      'ブラフは完全に封印。バリューベットを最大化し、ミドルペア以上でも3ストリート打つ。相手が急にレイズ・大きく打ってきたらナッツ級なので即降り。',
  },
  {
    id: 3,
    name: 'タイトパッシブ（ロック）',
    description: '強いハンドしか参加しない、受動的',
    exploitStrategy:
      'ポジションから積極的にスチール。相手の参加・ベットは強さを意味するので、相手がアグレッシブな時はオーバーフォールド気味に。ブラフで小さなポットを拾い続ける。',
  },
  {
    id: 4,
    name: 'タイトアグレッシブ（TAG/ABC）',
    description:
      'レンジを絞って積極的にプレイ、標準的な強いプレイヤー。定石どおりで読みやすい',
    exploitStrategy:
      '基本はGTO寄りにバランスを保つ。大きなエッジは少ない。ポジションを活かし、無理なブラフ合戦は避ける。相手のCベットには適度にフロートして後で奪う。',
  },
  {
    id: 5,
    name: 'ルースアグレッシブ（LAG）',
    description: '広いレンジで攻撃的、ブラフ頻度が高い',
    exploitStrategy:
      'コールレンジを広げてブラフキャッチ。強いハンドはレイズで返さずトラップして膨らませる。3betに弱いタイプには軽めの3betでプレッシャー。降ろされにくいので薄いブラフは避ける。',
  },
  {
    id: 6,
    name: 'マニアック',
    description: '過剰なブラフ・オーバーベット、予測困難',
    exploitStrategy:
      'コールレンジを大きく広げてブラフキャッチ。自分からのブラフは不要。強いハンドでトラップ気味に構え、相手に打たせる。トップペアでもショーダウンまで行く価値あり。分散は覚悟する。',
  },
  {
    id: 7,
    name: '不明・未分類',
    description: '情報不足、初見、傾向がつかめない',
    exploitStrategy:
      '標準的なGTO寄りのプレイで様子見。リスクの高いブラフやヒーローコールは避ける。ハンドごとに傾向をメモして早めにタイプを特定する。',
  },
  {
    id: 8,
    name: '初心者',
    description:
      'ルールに慣れていない、ハンドの強弱判断が未熟、プレイがオープン',
    exploitStrategy:
      'バリューベットを厚くして確実に取る。凝ったブラフは不要（伝わらず無駄になりがち）。弱いキッカーやドローを過大評価しがちなので、強いハンドはしっかり膨らませる。逆に相手が急に強気になったら本物のことが多いので無理に張り合わない。',
  },
];

async function main() {
  for (const t of playerTypes) {
    await prisma.playerType.upsert({
      where: { id: t.id },
      update: {
        name: t.name,
        description: t.description,
        exploitStrategy: t.exploitStrategy,
      },
      create: t,
    });
  }
  console.log('Seeded player types:', playerTypes.length);
}

main()
  .then(() => prisma.$disconnect())
  .catch(async (e) => {
    console.error(e);
    await prisma.$disconnect();
    process.exit(1);
  });
