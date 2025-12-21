<script lang="ts">
    import { onMount, onDestroy } from "svelte";
    import type { AnalysisResult } from "$lib/audio/AudioAnalyzer";
    import { getHeatmapRGB } from "./colormap";

    interface Props {
        analysisResult: AnalysisResult | null;
        width?: number;
        height?: number;
    }

    let { analysisResult, width = 800, height = 400 }: Props = $props();

    let canvas: HTMLCanvasElement;
    let ctx: CanvasRenderingContext2D | null = null;
    let animationId: number;

    // オフスクリーンキャンバス（スクロール処理用）
    let tempCanvas: HTMLCanvasElement;
    let tempCtx: CanvasRenderingContext2D | null = null;

    onMount(() => {
        ctx = canvas.getContext("2d", { willReadFrequently: true });

        // 一時キャンバスの作成
        tempCanvas = document.createElement("canvas");
        tempCanvas.width = width;
        tempCanvas.height = height;
        tempCtx = tempCanvas.getContext("2d", { willReadFrequently: true });

        if (ctx) {
            ctx.clearRect(0, 0, width, height);
        }

        animate();
    });

    onDestroy(() => {
        if (animationId) cancelAnimationFrame(animationId);
    });

    function animate() {
        animationId = requestAnimationFrame(animate);
        if (!analysisResult || !ctx || !tempCtx) return;

        const data = analysisResult.frequencyData;
        if (!data) return;

        // 1. 現在のキャンバスの内容を一時キャンバスにコピー
        // (1ピクセル下にずらして描画するため、現在の状態を保存)
        tempCtx.drawImage(canvas, 0, 0);

        // 2. メインキャンバスに、一時キャンバスの内容を1px下にずらして描画
        // これにより全体が下にスクロールする
        ctx.drawImage(tempCanvas, 0, 1);

        // 3. 最上部（Y=0）に新しいデータを描画
        // ImageDoatを使用して直接ピクセルを操作
        const rowImageData = ctx.createImageData(width, 1);
        const pixels = rowImageData.data;

        for (let x = 0; x < width; x++) {
            // キャンバスのX座標を周波数データのインデックスにマッピング
            // 対数スケールを使用して、低周波数を広く表示する
            // (x / width) ^ 2 程度が良いバランス
            const freqIndex = Math.floor(
                Math.pow(x / width, 1.5) * data.length,
            );

            // データ取得 (0-255)
            const value = data[freqIndex] || 0;

            // カラーマップ変換
            const [r, g, b] = getHeatmapRGB(value / 255);

            const pixelIndex = x * 4;
            pixels[pixelIndex] = r;
            pixels[pixelIndex + 1] = g;
            pixels[pixelIndex + 2] = b;
            // Alphaを値に応じて変える（0に近いほど透明）
            // 最小値を少し持たせて（20）、完全に透明にはしない（履歴が見えるように）
            pixels[pixelIndex + 3] = value < 5 ? 0 : 255;
        }

        ctx.putImageData(rowImageData, 0, 0);
    }
</script>

<div
    class="w-full h-[400px] bg-transparent rounded-lg overflow-hidden border border-border relative"
>
    <canvas
        bind:this={canvas}
        width={800}
        height={400}
        data-visualizer="spectrogram"
        class="w-full h-full block"
    ></canvas>

    <!-- 周波数軸ラベル（簡易） -->
    <div
        class="absolute bottom-0 left-0 w-full h-6 bg-black/50 text-[10px] text-muted-foreground flex justify-between px-2 items-center pointer-events-none"
    >
        <span>Low</span>
        <span>1kHz</span>
        <span>5kHz</span>
        <span>10kHz</span>
        <span>High</span>
    </div>
</div>
