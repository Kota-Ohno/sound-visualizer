/**
 * settingsStore - アプリケーション設定の状態管理
 * Svelte 5のrunesを使用
 */

// FFTサイズの型定義
export type FFTSize = 512 | 1024 | 2048 | 4096 | 8192;

// 設定の型定義
export interface Settings {
  fftSize: FFTSize;
  smoothingTimeConstant: number; // 0-1の範囲、スムージング
  minDecibels: number;
  maxDecibels: number;
  enableBloom: boolean;
}

// デフォルト設定
const defaultSettings: Settings = {
  fftSize: 2048,
  smoothingTimeConstant: 0.8,
  minDecibels: -90,
  maxDecibels: -10,
  enableBloom: true
};

// リアクティブな状態
let settings = $state<Settings>({ ...defaultSettings });

/**
 * 現在の設定を取得
 */
export function getSettings(): Settings {
  return settings;
}

/**
 * FFTサイズを設定
 */
export function setFFTSize(size: FFTSize): void {
  settings.fftSize = size;
}

/**
 * スムージングを設定
 */
export function setSmoothingTimeConstant(value: number): void {
  settings.smoothingTimeConstant = Math.max(0, Math.min(1, value));
}

/**
 * デシベル範囲を設定
 */
export function setDecibelRange(min: number, max: number): void {
  settings.minDecibels = min;
  settings.maxDecibels = max;
}

/**
 * Bloom有効無効を設定
 */
export function setEnableBloom(enable: boolean): void {
  settings.enableBloom = enable;
}

/**
 * 設定をリセット
 */
export function resetSettings(): void {
  settings = { ...defaultSettings };
}
