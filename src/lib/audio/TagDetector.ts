/**
 * TagDetector - 音傾向タグの検出
 */

import type { BandPowers } from '$lib/audio/AudioAnalyzer';

// 音傾向タグの型定義
export type SoundTag =
  | 'donshari'  // ドンシャリ (V字型)
  | 'flat'      // フラット
  | 'kamaboko'  // カマボコ (山型)
  | 'wshape'    // W字型
  | 'highrise'  // ハイ上がり
  | 'lowrise'   // ロー上がり
  | 'midscoop'  // 中抜け
  | 'unknown';  // 判定不能

// タグ情報の型
export interface TagInfo {
  tag: SoundTag;
  confidence: number; // 0-1の確信度
  description: string;
}

// 日本語ラベル
export const TAG_LABELS: Record<SoundTag, string> = {
  donshari: 'ドンシャリ',
  flat: 'フラット',
  kamaboko: 'カマボコ',
  wshape: 'W字型',
  highrise: 'ハイ上がり',
  lowrise: 'ロー上がり',
  midscoop: '中抜け',
  unknown: '判定中'
};

// タグの説明
export const TAG_DESCRIPTIONS: Record<SoundTag, string> = {
  donshari: '低音と高音が強調された、迫力のあるサウンド (V字型)',
  flat: '全帯域がバランスよく出ている、原音に忠実なサウンド',
  kamaboko: '中音域（ボーカル等）が目立つサウンド (山型)',
  wshape: '低・中・高の3点が強調された、派手で元気なサウンド (W字型)',
  highrise: '高音域が際立っている、煌びやかでクリアなサウンド',
  lowrise: '低音域が支配的な、重厚で太いサウンド',
  midscoop: '中音域が控えめで、すっきりとしたサウンド (U字型)',
  unknown: '解析中...'
};

// 判定用の閾値
const THRESHOLD = {
  strong: 1.3,    // 強調とみなす比率
  weak: 0.7,      // 控えめとみなす比率
  balanced: 0.15, // フラット判定の許容誤差
  minPower: 10    // 最小パワー（無音判定）
};

// 周波数帯域ごとの重み付け
// ピンクノイズ(-3dB/oct)と一般的な音楽スペクトル(-4.5dB/oct)の中間的な傾き(-3.5dB/oct)を基準に正規化
// 1kHz (Midの中心) を基準(1.0)として逆補正値を計算
const WEIGHTS = {
  subBass: 0.25,  // -4.8oct * -3.5dB = +16.8dB -> Gain 0.15~0.25
  bass: 0.40,     // -3.0oct * -3.5dB = +10.5dB -> Gain 0.3
  lowMid: 0.70,   // -1.5oct * -3.5dB = +5.25dB -> Gain 0.55~0.7
  mid: 1.0,       // Reference
  highMid: 1.6,   // 少し抑える (1.8 -> 1.6)
  treble: 3.2     // 少し抑える (3.5 -> 3.2)
};

/**
 * 帯域パワーを正規化（平均を1.0とする）
 */
function normalizePowers(powers: BandPowers): BandPowers {
  // 重み付けを適用
  const weighted = {
    subBass: powers.subBass * WEIGHTS.subBass,
    bass: powers.bass * WEIGHTS.bass,
    lowMid: powers.lowMid * WEIGHTS.lowMid,
    mid: powers.mid * WEIGHTS.mid,
    highMid: powers.highMid * WEIGHTS.highMid,
    treble: powers.treble * WEIGHTS.treble
  };

  const values = Object.values(weighted);
  const average = values.reduce((a, b) => a + b, 0) / values.length;

  if (average < THRESHOLD.minPower) {
    // 無音または非常に小さい音
    return {
      subBass: 0,
      bass: 0,
      lowMid: 0,
      mid: 0,
      highMid: 0,
      treble: 0
    };
  }

  return {
    subBass: weighted.subBass / average,
    bass: weighted.bass / average,
    lowMid: weighted.lowMid / average,
    mid: weighted.mid / average,
    highMid: weighted.highMid / average,
    treble: weighted.treble / average
  };
}

/**
 * 音傾向タグを検出
 */
export function detectTag(powers: BandPowers): TagInfo {
  const norm = normalizePowers(powers);

  // 無音チェック
  const totalPower = Object.values(powers).reduce((a, b) => a + b, 0);
  if (totalPower < THRESHOLD.minPower * 6) {
    return { tag: 'unknown', confidence: 0, description: '信号なし' };
  }

  // 低音域（サブベース + ベース）
  const low = (norm.subBass + norm.bass) / 2;
  // 中音域（低中音 + 中音 + 高中音）- HighMid(2k-4k)は中音に含めるように変更
  const mid = (norm.lowMid + norm.mid + norm.highMid) / 3;
  // 高音域（高音のみ）- 4kHz以上のみを高音とする
  const high = norm.treble;

  // タグ判定
  const results: TagInfo[] = [];

  // --- 厳密な判定 (High Confidence) ---

  // ドンシャリ: V字型 (条件緩和)
  if (low > THRESHOLD.strong && high > THRESHOLD.strong && mid < 0.9) {
    const confidence = Math.min(low - 1, high - 1, 1 - mid) / 0.3;
    results.push({
      tag: 'donshari',
      confidence: Math.min(1, Math.max(0, confidence)),
      description: '低音・高音強調 (V字型)'
    });
  }

  // カマボコ: 山型
  if (mid > THRESHOLD.strong && low < THRESHOLD.weak && high < THRESHOLD.weak) {
    const confidence = Math.min(mid - 1, 1 - low, 1 - high) / 0.3;
    results.push({
      tag: 'kamaboko',
      confidence: Math.min(1, Math.max(0, confidence)),
      description: '中音強調 (山型)'
    });
  }

  // W字型 (条件緩和: Midの閾値を少し下げる)
  if (norm.subBass > THRESHOLD.strong && norm.mid > 1.1 && norm.treble > THRESHOLD.strong) {
    const confidence = Math.min(norm.subBass - 1, norm.mid - 1, norm.treble - 1) / 0.3;
    results.push({
      tag: 'wshape',
      confidence: Math.min(1, Math.max(0, confidence)),
      description: '3ピーク (W字型)'
    });
  }

  // ハイ上がり
  if (high > THRESHOLD.strong && low < 1 && mid < 1) {
    const confidence = (high - 1) / 0.3;
    results.push({
      tag: 'highrise',
      confidence: Math.min(1, Math.max(0, confidence)),
      description: '高音強調'
    });
  }

  // ロー上がり (少し厳しめに: 高域との差分も見る)
  if (low > THRESHOLD.strong && high < 0.9 && mid < 1) {
    const confidence = (low - 1) / 0.3;
    results.push({
      tag: 'lowrise',
      confidence: Math.min(1, Math.max(0, confidence)),
      description: '低音強調'
    });
  }

  // 中抜け (U字型)
  if (mid < THRESHOLD.weak * 0.8 && low > 0.9 && high > 0.9) {
    const confidence = (1 - mid) / 0.3;
    results.push({
      tag: 'midscoop',
      confidence: Math.min(1, Math.max(0, confidence)),
      description: '中音不足 (U字型)'
    });
  }

  // フラット (許容範囲をさらに拡大)
  const allNorm = [norm.subBass, norm.bass, norm.lowMid, norm.mid, norm.highMid, norm.treble];
  const maxDiff = Math.max(...allNorm) - Math.min(...allNorm);
  if (maxDiff < THRESHOLD.balanced * 3.0) { // 0.15 * 3.0 = 0.45
    const confidence = 1 - (maxDiff / (THRESHOLD.balanced * 3.5));
    results.push({
      tag: 'flat',
      confidence: Math.min(1, Math.max(0, confidence)),
      description: '全帯域バランス'
    });
  }

  // 厳密な判定があればそれを返す
  if (results.length > 0) {
    results.sort((a, b) => b.confidence - a.confidence);
    return results[0];
  }

  // --- フォールバック判定 (Low Confidence) ---
  // 厳密な条件に当てはまらない場合、相対的なバランスで決定する

  // 各帯域のスコア (差分)
  const lowScore = low - 1;
  const midScore = mid - 1;
  const highScore = high - 1;

  // ロー上がり傾向
  if (lowScore > midScore && lowScore > highScore) {
    // 重み付けで低音を厳しく評価しているため、閾値は標準的に戻す
    if (lowScore > 0.25 && lowScore > midScore + 0.15) {
      return { tag: 'lowrise', confidence: 0.6, description: '低音寄り' };
    }
  }

  // ハイ上がり傾向
  if (highScore > midScore && highScore > lowScore) {
    if (highScore > 0.1) {
      return { tag: 'highrise', confidence: 0.6, description: '高音寄り' };
    }
  }

  // カマボコ傾向
  if (midScore > lowScore && midScore > highScore) {
    if (midScore > 0.1) {
      return { tag: 'kamaboko', confidence: 0.6, description: '中音寄り' };
    }
  }

  // ドンシャリ傾向 (低と高が中より高い)
  if (lowScore > midScore && highScore > midScore) {
    // 差分が一定以上ある場合
    if (lowScore > midScore + 0.1 && highScore > midScore + 0.1) {
      return { tag: 'donshari', confidence: 0.6, description: 'V字傾向' };
    }
    return { tag: 'donshari', confidence: 0.5, description: 'V字傾向' };
  }

  // W字傾向 (SubBass, Mid, Trebleが高い)
  if (norm.subBass > 1.1 && norm.mid > 1.1 && norm.treble > 1.1) {
    return { tag: 'wshape', confidence: 0.55, description: '3ピーク傾向' };
  }

  // どれでもなければフラット扱い
  return { tag: 'flat', confidence: 0.4, description: 'バランス型' };
}

/**
 * 移動平均を使用した安定したタグ検出
 */
export class StableTagDetector {
  private history: TagInfo[] = [];
  private historySize: number;

  constructor(historySize: number = 10) {
    this.historySize = historySize;
  }

  detect(powers: BandPowers): TagInfo {
    const current = detectTag(powers);

    this.history.push(current);
    if (this.history.length > this.historySize) {
      this.history.shift();
    }

    // 最も頻出するタグを返す
    const tagCounts = new Map<SoundTag, { count: number; totalConfidence: number }>();

    for (const item of this.history) {
      const existing = tagCounts.get(item.tag) || { count: 0, totalConfidence: 0 };
      tagCounts.set(item.tag, {
        count: existing.count + 1,
        totalConfidence: existing.totalConfidence + item.confidence
      });
    }

    let bestTag: SoundTag = 'unknown';
    let bestCount = 0;
    let bestConfidence = 0;

    for (const [tag, data] of tagCounts) {
      if (data.count > bestCount || (data.count === bestCount && data.totalConfidence > bestConfidence)) {
        bestTag = tag;
        bestCount = data.count;
        bestConfidence = data.totalConfidence;
      }
    }

    return {
      tag: bestTag,
      confidence: bestConfidence / bestCount,
      description: current.description
    };
  }

  reset(): void {
    this.history = [];
  }
}
