export class Recorder {
    private mediaRecorder: MediaRecorder | null = null;
    private chunks: Blob[] = [];
    private stream: MediaStream | null = null;

    constructor(private canvas: HTMLCanvasElement, private audioStream: MediaStream | null = null) { }

    start() {
        this.chunks = [];

        // Canvasから映像ストリームを取得 (30fps)
        const canvasStream = this.canvas.captureStream(30);

        // 音声トラックがあれば合成
        const tracks = [...canvasStream.getVideoTracks()];
        if (this.audioStream) {
            const audioTracks = this.audioStream.getAudioTracks();
            if (audioTracks.length > 0) {
                tracks.push(audioTracks[0]);
            }
        }

        this.stream = new MediaStream(tracks);

        // MediaRecorderの初期化
        // 対応コーデックをチェック
        const mimeType = this.getSupportedMimeType();

        this.mediaRecorder = new MediaRecorder(this.stream, {
            mimeType,
            videoBitsPerSecond: 5000000 // 5Mbps
        });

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
                this.stream?.getTracks().forEach(track => track.stop()); // ストリーム停止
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
