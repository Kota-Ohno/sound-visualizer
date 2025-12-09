/**
 * AudioCapture - getDisplayMediaを使用してシステム音声をキャプチャ
 */

export interface AudioCaptureOptions {
  onStreamReady?: (stream: MediaStream) => void;
  onError?: (error: Error) => void;
  onStop?: () => void;
}

export class AudioCapture {
  private stream: MediaStream | null = null;
  private options: AudioCaptureOptions;

  constructor(options: AudioCaptureOptions = {}) {
    this.options = options;
  }

  /**
   * システム音声のキャプチャを開始
   * ユーザーに共有ダイアログが表示される
   */
  async start(): Promise<MediaStream | null> {
    try {
      // getDisplayMediaでシステム音声をキャプチャ
      // video: trueにすると画面共有ダイアログが表示され、音声付きで選択可能
      this.stream = await navigator.mediaDevices.getDisplayMedia({
        video: true, // 画面共有ダイアログ表示のため必要
        audio: {
          // 高品質なオーディオキャプチャ設定
          echoCancellation: false,
          noiseSuppression: false,
          autoGainControl: false,
        }
      });

      // 音声トラックが存在するか確認
      const audioTracks = this.stream.getAudioTracks();
      if (audioTracks.length === 0) {
        throw new Error('音声トラックが見つかりません。システム音声付きで共有してください。');
      }

      // ストリーム終了時のハンドリング
      this.stream.getVideoTracks().forEach(track => {
        track.onended = () => {
          this.stop();
        };
      });

      this.stream.getAudioTracks().forEach(track => {
        track.onended = () => {
          this.stop();
        };
      });

      console.log('AudioCapture: 音声キャプチャ開始', {
        audioTracks: audioTracks.length,
        videoTracks: this.stream.getVideoTracks().length
      });

      this.options.onStreamReady?.(this.stream);
      return this.stream;
    } catch (error) {
      const err = error instanceof Error ? error : new Error(String(error));
      console.error('AudioCapture: キャプチャエラー', err);
      this.options.onError?.(err);
      return null;
    }
  }

  /**
   * キャプチャを停止
   */
  stop(): void {
    if (this.stream) {
      this.stream.getTracks().forEach(track => {
        track.stop();
      });
      this.stream = null;
      console.log('AudioCapture: 音声キャプチャ停止');
      this.options.onStop?.();
    }
  }

  /**
   * 現在のストリームを取得
   */
  getStream(): MediaStream | null {
    return this.stream;
  }

  /**
   * キャプチャ中かどうか
   */
  isCapturing(): boolean {
    return this.stream !== null && this.stream.active;
  }
}
