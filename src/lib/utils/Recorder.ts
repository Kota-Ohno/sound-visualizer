export class Recorder {
    private mediaRecorder: MediaRecorder | null = null;
    private chunks: Blob[] = [];
    public stream: MediaStream | null = null;

    constructor(private canvas: HTMLCanvasElement, private audioStream: MediaStream | null = null) { }

    start() {
        this.chunks = [];

        // Canvasから映像ストリームを取得 (60fpsに向上)
        const canvasStream = this.canvas.captureStream(60);

        // 音声トラックがあれば合成
        const tracks = [...canvasStream.getVideoTracks()];
        if (this.audioStream) {
            const audioTracks = this.audioStream.getAudioTracks();
            if (audioTracks.length > 0) {
                // 元のストリームを止めないようにクローンを作成
                tracks.push(audioTracks[0].clone());
            }
        }

        this.stream = new MediaStream(tracks);

        // MediaRecorderの初期化
        // 対応コーデックをチェック
        let mimeType: string | undefined = this.getSupportedMimeType();
        if (!mimeType) {
            console.warn("No specific MIME type supported, letting browser choose default.");
            mimeType = undefined;
        }

        try {
            this.mediaRecorder = new MediaRecorder(this.stream, {
                mimeType,
                videoBitsPerSecond: 12000000 // 12Mbpsに向上 (高品質)
            });
        } catch (error) {
            console.error("MediaRecorder initialization failed:", error);
            throw new Error(`MediaRecorder initialization failed: ${(error as Error).message}`);
        }

        this.mediaRecorder.ondataavailable = (event) => {
            if (event.data && event.data.size > 0) {
                this.chunks.push(event.data);
            }
        };

        this.mediaRecorder.start();
        console.log('Recording started', { mimeType });
    }

    stop(): Promise<Blob> {
        return new Promise((resolve, reject) => {
            if (!this.mediaRecorder) {
                reject(new Error('Recorder not initialized'));
                return;
            }

            this.mediaRecorder.onstop = () => {
                const blob = new Blob(this.chunks, { type: this.mediaRecorder?.mimeType || 'video/webm' });

                // ストリームの停止処理
                // 音声トラック(クローン含む)を停止すると元ストリームに影響が出る可能性があるため
                // 映像トラック（Canvas由来）のみを明示的に停止する
                this.stream?.getVideoTracks().forEach(track => track.stop());

                // 音声トラックは明示的に停止せず、参照を外すだけにする
                // (クローンであってもstop()が元ソースに影響するブラウザ挙動を回避)

                resolve(blob);
            };

            this.mediaRecorder.stop();
        });
    }

    private getSupportedMimeType(): string {
        const types = [
            'video/webm;codecs=vp9,opus',
            'video/webm;codecs=vp8,opus',
            'video/webm',
            'video/mp4'
        ];
        for (const type of types) {
            if (MediaRecorder.isTypeSupported(type)) {
                return type;
            }
        }
        return '';
    }

    static download(blob: Blob, filename = 'recording.webm') {
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = filename;
        document.body.appendChild(a);
        a.click();
        setTimeout(() => {
            document.body.removeChild(a);
            URL.revokeObjectURL(url);
        }, 100);
    }
}
