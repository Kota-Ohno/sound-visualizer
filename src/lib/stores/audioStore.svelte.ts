/**
 * audioStore - 音声分析状態の管理
 * Svelte 5のrunesを使用
 */

import { AudioCapture } from '$lib/audio/AudioCapture';

// 状態の型定義
export interface AudioState {
  isCapturing: boolean;
  stream: MediaStream | null;
  error: string | null;
}

// シングルトンインスタンス
let audioCapture: AudioCapture | null = null;

// リアクティブな状態
let state = $state<AudioState>({
  isCapturing: false,
  stream: null,
  error: null
});

/**
 * 音声キャプチャを開始
 */
export async function startCapture(): Promise<boolean> {
  if (audioCapture?.isCapturing()) {
    return true;
  }

  state.error = null;

  audioCapture = new AudioCapture({
    onStreamReady: (stream) => {
      state.stream = stream;
      state.isCapturing = true;
    },
    onError: (error) => {
      state.error = error.message;
      state.isCapturing = false;
      state.stream = null;
    },
    onStop: () => {
      state.isCapturing = false;
      state.stream = null;
    }
  });

  const stream = await audioCapture.start();
  return stream !== null;
}

/**
 * 音声キャプチャを停止
 */
export function stopCapture(): void {
  audioCapture?.stop();
  audioCapture = null;
  state.isCapturing = false;
  state.stream = null;
}

/**
 * 現在の状態を取得（リアクティブ）
 */
export function getAudioState(): AudioState {
  return state;
}

/**
 * ストリームを取得
 */
export function getStream(): MediaStream | null {
  return state.stream;
}

/**
 * キャプチャ中かどうか
 */
export function isCapturing(): boolean {
  return state.isCapturing;
}

/**
 * エラーメッセージを取得
 */
export function getError(): string | null {
  return state.error;
}

/**
 * エラーをクリア
 */
export function clearError(): void {
  state.error = null;
}
