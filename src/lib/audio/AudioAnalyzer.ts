/**
 * AudioAnalyzer - Web Audio APIを使用したFFT分析
 */

import type { FFTSize } from '$lib/stores/settingsStore.svelte';

// 6帯域の周波数範囲定義
// 一般的なミキシング/オーディオエンジニアリングの帯域区分に準拠
export const FREQUENCY_BANDS = {
  subBass: { min: 20, max: 60, label: 'サブベース' },       // 超低域: 重厚感、振動
  bass: { min: 60, max: 250, label: '低音' },              // 低域: 基本音、リズムの太さ
  lowMid: { min: 250, max: 500, label: '低中音' },         // 低中域: 厚み、こもり
  mid: { min: 500, max: 2000, label: '中音' },             // 中域: ボーカル、楽器の芯
  highMid: { min: 2000, max: 4000, label: '高中音' },      // 高中域 (Presence): アタック感、存在感
  treble: { min: 4000, max: 20000, label: '高音' }         // 高域 (Brilliance): 空気感、きらびやかさ
} as const;

export type BandName = keyof typeof FREQUENCY_BANDS;

// 帯域別パワーの型
export interface BandPowers {
  subBass: number;
  bass: number;
  lowMid: number;
  mid: number;
  highMid: number;
  treble: number;
}

// 分析結果の型
export interface AnalysisResult {
  frequencyData: Uint8Array;
  bandPowers: BandPowers;
  averagePower: number;
  peakFrequency: number;
}

export interface VolumeResult {
  rms: number;
  peak: number;
}

export class AudioAnalyzer {
  private audioContext: AudioContext | null = null;
  private analyserNode: AnalyserNode | null = null;
  private sourceNode: MediaStreamAudioSourceNode | null = null;
  private frequencyData: Uint8Array<ArrayBuffer> | null = null;
  private timeDomainData: Float32Array<ArrayBuffer> | null = null;
  private sampleRate: number = 44100;


  /**
   * アナライザーを初期化
   */
  async initialize(
    stream: MediaStream,
    fftSize: FFTSize = 2048,
    smoothingTimeConstant: number = 0.8,
    minDecibels: number = -90,
    maxDecibels: number = -10
  ): Promise<void> {
    // AudioContext作成
    this.audioContext = new AudioContext();
    this.sampleRate = this.audioContext.sampleRate;

    // AnalyserNode作成
    this.analyserNode = this.audioContext.createAnalyser();
    this.analyserNode.fftSize = fftSize;
    this.analyserNode.smoothingTimeConstant = smoothingTimeConstant;
    this.analyserNode.minDecibels = minDecibels;
    this.analyserNode.maxDecibels = maxDecibels;

    // MediaStreamからソース作成
    this.sourceNode = this.audioContext.createMediaStreamSource(stream);
    this.sourceNode.connect(this.analyserNode);

    // 周波数データ用バッファ作成
    this.frequencyData = new Uint8Array(this.analyserNode.frequencyBinCount);
    // 波形データ用バッファ作成 (音量計算用)
    this.timeDomainData = new Float32Array(this.analyserNode.fftSize);

    console.log('AudioAnalyzer: 初期化完了', {
      fftSize,
      frequencyBinCount: this.analyserNode.frequencyBinCount,
      sampleRate: this.sampleRate
    });
  }

  // ... (existing methods)

  /**
   * 現在の音量（RMSとPeak）を取得
   * @returns {VolumeResult} dB単位の音量
   */
  getVolume(): VolumeResult {
    if (!this.analyserNode || !this.timeDomainData) {
      return { rms: -100, peak: -100 };
    }

    // 波形データを取得
    this.analyserNode.getFloatTimeDomainData(this.timeDomainData);

    let sumSquares = 0;
    let peak = 0;

    // RMSとPeakを計算
    for (let i = 0; i < this.timeDomainData.length; i++) {
      const amplitude = Math.abs(this.timeDomainData[i]);
      sumSquares += amplitude * amplitude;
      if (amplitude > peak) {
        peak = amplitude;
      }
    }

    const rms = Math.sqrt(sumSquares / this.timeDomainData.length);

    // リニア値をdBに変換
    // 最小値は -100dB とする
    const rmsDb = rms > 0 ? 20 * Math.log10(rms) : -100;
    const peakDb = peak > 0 ? 20 * Math.log10(peak) : -100;

    return {
      rms: Math.max(-100, rmsDb),
      peak: Math.max(-100, peakDb)
    };
  }

  /**
   * FFTサイズを変更
   */
  setFFTSize(size: FFTSize): void {
    if (this.analyserNode) {
      this.analyserNode.fftSize = size;
      this.frequencyData = new Uint8Array(this.analyserNode.frequencyBinCount);
    }
  }

  /**
   * 周波数からFFTビンインデックスを計算
   */
  private frequencyToBin(frequency: number): number {
    if (!this.analyserNode) return 0;
    const nyquist = this.sampleRate / 2;
    const binCount = this.analyserNode.frequencyBinCount;
    return Math.round((frequency / nyquist) * binCount);
  }

  /**
   * 指定した周波数範囲の平均パワーを計算
   */
  private getBandPower(minFreq: number, maxFreq: number): number {
    if (!this.frequencyData || !this.analyserNode) return 0;

    const startBin = this.frequencyToBin(minFreq);
    const endBin = this.frequencyToBin(maxFreq);

    if (startBin >= endBin) return 0;

    let sum = 0;
    for (let i = startBin; i < endBin && i < this.frequencyData.length; i++) {
      sum += this.frequencyData[i];
    }

    return sum / (endBin - startBin);
  }

  /**
   * 分析を実行して結果を返す
   */
  analyze(): AnalysisResult | null {
    if (!this.analyserNode || !this.frequencyData) {
      return null;
    }

    // 周波数データを取得
    this.analyserNode.getByteFrequencyData(this.frequencyData);

    // 6帯域のパワーを計算
    const bandPowers: BandPowers = {
      subBass: this.getBandPower(FREQUENCY_BANDS.subBass.min, FREQUENCY_BANDS.subBass.max),
      bass: this.getBandPower(FREQUENCY_BANDS.bass.min, FREQUENCY_BANDS.bass.max),
      lowMid: this.getBandPower(FREQUENCY_BANDS.lowMid.min, FREQUENCY_BANDS.lowMid.max),
      mid: this.getBandPower(FREQUENCY_BANDS.mid.min, FREQUENCY_BANDS.mid.max),
      highMid: this.getBandPower(FREQUENCY_BANDS.highMid.min, FREQUENCY_BANDS.highMid.max),
      treble: this.getBandPower(FREQUENCY_BANDS.treble.min, FREQUENCY_BANDS.treble.max)
    };

    // 平均パワー計算
    const allBandPowers = Object.values(bandPowers);
    const averagePower = allBandPowers.reduce((a, b) => a + b, 0) / allBandPowers.length;

    // ピーク周波数を検出
    let maxValue = 0;
    let maxIndex = 0;
    for (let i = 0; i < this.frequencyData.length; i++) {
      if (this.frequencyData[i] > maxValue) {
        maxValue = this.frequencyData[i];
        maxIndex = i;
      }
    }
    const nyquist = this.sampleRate / 2;
    const peakFrequency = (maxIndex / this.frequencyData.length) * nyquist;

    return {
      frequencyData: new Uint8Array(this.frequencyData),
      bandPowers,
      averagePower,
      peakFrequency
    };
  }

  /**
   * クリーンアップ
   */
  destroy(): void {
    if (this.sourceNode) {
      this.sourceNode.disconnect();
      this.sourceNode = null;
    }
    if (this.analyserNode) {
      this.analyserNode.disconnect();
      this.analyserNode = null;
    }
    if (this.audioContext) {
      this.audioContext.close();
      this.audioContext = null;
    }
    this.frequencyData = null;
    console.log('AudioAnalyzer: 破棄完了');
  }

  /**
   * 周波数ビン数を取得
   */
  getFrequencyBinCount(): number {
    return this.analyserNode?.frequencyBinCount ?? 0;
  }

  /**
   * サンプルレートを取得
   */
  getSampleRate(): number {
    return this.sampleRate;
  }
}
