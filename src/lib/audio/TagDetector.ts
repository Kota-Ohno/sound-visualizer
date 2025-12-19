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

// 周波数帯域ごとの補正値 (additive offsets)
// AnalyserNodeのデータはdB単位(0-255)なので、掛け算ではなく足し算で補正する
// ピンクノイズ(-3dB/oct)をフラット(1.0)に補正するためのオフセット値
const OFFSETS = {
  subBass: -45,   // 低域はエネルギー過多なので引き下げる
  bass: -30,
  lowMid: -15,
  mid: 0,         // 基準
  highMid: 20,    // 高域は減衰しているので持ち上げる
  treble: 45      // 超高域は大きく持ち上げる
};

/**
 * 帯域パワーを正規化（平均を1.0とする疑似比率に変換）
 * 0-255のdBスケール値を正規化し、1.0を中心とした比率として返す
 */
function normalizePowers(powers: BandPowers): BandPowers {
  // オフセットを適用 (dBリニアな補正)
  const corrected = {
    subBass: Math.max(0, powers.subBass + OFFSETS.subBass),
    bass: Math.max(0, powers.bass + OFFSETS.bass),
    lowMid: Math.max(0, powers.lowMid + OFFSETS.lowMid),
    mid: Math.max(0, powers.mid + OFFSETS.mid),
    highMid: Math.max(0, powers.highMid + OFFSETS.highMid),
    treble: Math.max(0, powers.treble + OFFSETS.treble)
  };

  const values = Object.values(corrected);
  const average = values.reduce((a, b) => a + b, 0) / values.length;

  if (average < THRESHOLD.minPower) {
    // 無音または非常に小さい音
    return {
      subBass: 0, bass: 0, lowMid: 0, mid: 0, highMid: 0, treble: 0
    };
  }

  // 平均との差分を比率（1.0中心）に変換
  // 差分 +50 で 2.0倍、-50 で 0.0倍 となるようなスケーリング (感度を上げる: 100 -> 50)
  // これにより、小さなバランスの違いも敏感に検知できるようになる
  const scale = 50;

  return {
    subBass: 1.0 + (corrected.subBass - average) / scale,
    bass: 1.0 + (corrected.bass - average) / scale,
    lowMid: 1.0 + (corrected.lowMid - average) / scale,
    mid: 1.0 + (corrected.mid - average) / scale,
    highMid: 1.0 + (corrected.highMid - average) / scale,
    treble: 1.0 + (corrected.treble - average) / scale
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

  // グループ化 (HighMidはHighに戻す)
  // 低音域（サブベース + ベース）
  const low = (norm.subBass + norm.bass) / 2;
  // 中音域（低中音 + 中音）- HighMidを除外して純粋な中域を見る
  const mid = (norm.lowMid + norm.mid) / 2;
  // 高音域（高中音 + 高音）
  const high = (norm.highMid + norm.treble) / 2;

  // タグ判定
  const results: TagInfo[] = [];

  // --- 厳密な判定 (High Confidence) ---

  // ドンシャリ: V字型
  if (low > 1.15 && high > 1.15 && mid < 0.9) {
    const confidence = Math.min(low - 1, high - 1, 1 - mid) / 0.3;
    results.push({
      tag: 'donshari',
      confidence: Math.min(1, Math.max(0, confidence)),
      description: '低音・高音強調 (V字型)'
    });
  }

  // カマボコ: 山型
  if (mid > 1.15 && low < 0.9 && high < 0.9) {
    const confidence = Math.min(mid - 1, 1 - low, 1 - high) / 0.3;
    results.push({
      tag: 'kamaboko',
      confidence: Math.min(1, Math.max(0, confidence)),
      description: '中音強調 (山型)'
    });
  }

  // W字型 (3点強調)
  if (norm.subBass > 1.15 && norm.mid > 1.1 && norm.treble > 1.15) {
    const confidence = Math.min(norm.subBass - 1, norm.mid - 1, norm.treble - 1) / 0.3;
    results.push({
      tag: 'wshape',
      confidence: Math.min(1, Math.max(0, confidence)),
      description: '3ピーク (W字型)'
    });
  }

  // ハイ上がり
  if (high > 1.15 && low < 1.0 && mid < 1.05) {
    const confidence = (high - 1) / 0.3;
    results.push({
      tag: 'highrise',
      confidence: Math.min(1, Math.max(0, confidence)),
      description: '高音強調'
    });
  }

  // ロー上がり
  if (low > 1.15 && high < 1.0 && mid < 1.05) {
    const confidence = (low - 1) / 0.3;
    results.push({
      tag: 'lowrise',
      confidence: Math.min(1, Math.max(0, confidence)),
      description: '低音強調'
    });
  }

  // 中抜け (U字型)
  if (mid < 0.85 && low > 0.9 && high > 0.9) {
    const confidence = (1 - mid) / 0.3;
    results.push({
      tag: 'midscoop',
      confidence: Math.min(1, Math.max(0, confidence)),
      description: '中音不足 (U字型)'
    });
  }

  // フラット (許容範囲: maxDiff 0.6 = 30 units)
  const allNorm = [norm.subBass, norm.bass, norm.lowMid, norm.mid, norm.highMid, norm.treble];
  const maxDiff = Math.max(...allNorm) - Math.min(...allNorm);
  if (maxDiff < 0.6) {
    const confidence = 1 - (maxDiff / 0.7);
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

  // --- フォールバック判定 (Low Confidence: 閾値0.1 = 5 units diff) ---
  const lowScore = low - 1;
  const midScore = mid - 1;
  const highScore = high - 1;

  // ドンシャリ傾向
  if (lowScore > 0 && highScore > 0 && midScore < 0) {
    return { tag: 'donshari', confidence: 0.6, description: 'V字傾向' };
  }

  // W字傾向
  if (norm.subBass > 1.05 && norm.mid > 1.05 && norm.treble > 1.05) {
    return { tag: 'wshape', confidence: 0.55, description: '3ピーク傾向' };
  }

  // ロー上がり傾向
  if (lowScore > midScore && lowScore > highScore) {
    if (lowScore > 0.1) {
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

  // それでもなければフラット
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
