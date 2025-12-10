<script lang="ts">
    import type { VolumeResult } from "$lib/audio/AudioAnalyzer";

    interface Props {
        volume: VolumeResult | null;
        width?: number;
        height?: number;
        orientation?: "vertical" | "horizontal";
    }

    let {
        volume,
        width = 20,
        height = 200,
        orientation = "vertical",
    }: Props = $props();

    // 定数
    const MIN_DB = -60;
    const MAX_DB = 0;
    const RANGE = MAX_DB - MIN_DB;

    // ピークホールド用
    let peakHold = $state(-100);
    let peakHoldTimer: number | null = null;
    let lastPeakUpdateTime = 0;

    // volumeの変更を監視してピークホールドを更新
    $effect(() => {
        if (volume) {
            const currentPeak = volume.peak;
            // 新しいピークが来たら更新
            if (currentPeak > peakHold) {
                peakHold = currentPeak;
                lastPeakUpdateTime = Date.now();
            } else {
                // ピークが下がった場合、一定時間（1秒）は維持し、その後ゆっくり下げる
                // 簡易実装: 実際のアニメーションループがないため、ここでは単純にデータ駆動で下げる処理を入れるのは難しい
                const now = Date.now();
                if (now - lastPeakUpdateTime > 1000) {
                    peakHold = Math.max(currentPeak, peakHold - 0.5); // 減衰
                }
            }
        }
    });

    // dBをパーセンテージ(0-100)に変換
    function dbToPercent(db: number): number {
        const clamped = Math.max(MIN_DB, Math.min(MAX_DB, db));
        return ((clamped - MIN_DB) / RANGE) * 100;
    }

    let rmsPercent = $derived(volume ? dbToPercent(volume.rms) : 0);
    let peakPercent = $derived(volume ? dbToPercent(volume.peak) : 0);
    let peakHoldPercent = $derived(dbToPercent(peakHold));

    // クリップ警告（0dB近く）
    let isClipping = $derived(volume ? volume.peak > -0.5 : false);
</script>

<div
    class="relative bg-black/50 rounded overflow-hidden border border-border shadow-inner"
    style:width="{width}px"
    style:height="{height}px"
>
    <!-- 背景の目盛り線 (簡易) -->
    {#each [-6, -12, -24, -36, -48] as tick}
        {@const y = orientation === "vertical" ? dbToPercent(tick) : 0}
        <div
            class="absolute w-full h-[1px] bg-white/20 z-10"
            style:bottom="{y}%"
        ></div>
    {/each}

    <!-- RMSバー (本体) -->
    <div
        class="absolute bottom-0 left-0 w-full transition-all duration-75 ease-out"
        style:height="{rmsPercent}%"
        style:background="linear-gradient(to top, #22c55e 0%, #22c55e 60%,
        #eab308 80%, #ef4444 100%)"
    ></div>

    <!-- ピーク表示 (薄いバー) -->
    <div
        class="absolute bottom-0 left-0 w-full bg-white/30 transition-all duration-75 ease-out"
        style:height="{peakPercent}%"
    ></div>

    <!-- ピークホールド (ライン) -->
    <div
        class="absolute left-0 w-full h-[2px] bg-white shadow-[0_0_5px_rgba(255,255,255,0.8)] z-20 transition-all duration-300 ease-out"
        style:bottom="{peakHoldPercent}%"
    ></div>

    <!-- クリップインジケーター -->
    {#if isClipping}
        <div
            class="absolute top-0 left-0 w-full h-[4px] bg-red-500 shadow-[0_0_10px_#ef4444] z-30"
        ></div>
    {/if}
</div>

<!-- 数値表示 -->
<div
    class="mt-1 text-[10px] font-mono text-muted-foreground text-center tabular-nums w-full"
>
    {volume?.peak.toFixed(1) ?? "-inf"}
</div>
