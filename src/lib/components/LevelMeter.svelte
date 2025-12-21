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

    const MIN_DB = -60;
    const MAX_DB = 0;
    const RANGE = MAX_DB - MIN_DB;

    let peakHold = $state(-100);
    let peakHoldTimer: number | null = null;
    let lastPeakUpdateTime = 0;

    $effect(() => {
        if (volume) {
            const currentPeak = volume.peak;
            if (currentPeak > peakHold) {
                peakHold = currentPeak;
                lastPeakUpdateTime = Date.now();
            } else {
                const now = Date.now();
                if (now - lastPeakUpdateTime > 1000) {
                    peakHold = Math.max(currentPeak, peakHold - 0.5);
                }
            }
        } else {
            peakHold = MIN_DB;
        }
    });

    function dbToPercent(db: number): number {
        const clamped = Math.max(MIN_DB, Math.min(MAX_DB, db));
        return ((clamped - MIN_DB) / RANGE) * 100;
    }

    let rmsPercent = $derived(volume ? dbToPercent(volume.rms) : 0);
    let peakPercent = $derived(volume ? dbToPercent(volume.peak) : 0);
    let peakHoldPercent = $derived(dbToPercent(peakHold));
    let isClipping = $derived(volume ? volume.peak > -0.5 : false);
</script>

<div class="flex flex-col items-center gap-1">
    <div
        class={"relative bg-black/10 rounded overflow-hidden border border-white/5 shadow-inner"}
        style:width={`${width}px`}
        style:height={`${height}px`}
    >
        {#each [-6, -12, -24, -36, -48] as tick}
            {@const y = orientation === "vertical" ? dbToPercent(tick) : 0}
            <div
                class={"absolute w-full h-[1px] bg-white/20 z-10"}
                style:bottom={`${y}%`}
            ></div>
        {/each}

        <div
            class={"absolute bottom-0 left-0 w-full transition-all duration-75 ease-out"}
            style:height={`${rmsPercent}%`}
            style:background={`linear-gradient(to top, #22c55e 0%, #22c55e 60%, #eab308 80%, #ef4444 100%)`}
        ></div>

        <div
            class={"absolute bottom-0 left-0 w-full bg-white/30 transition-all duration-75 ease-out"}
            style:height={`${peakPercent}%`}
        ></div>

        <div
            class={"absolute left-0 w-full h-[2px] bg-white shadow-[0_0_5px_rgba(255,255,255,0.8)] z-20 transition-all duration-300 ease-out"}
            style:bottom={`${peakHoldPercent}%`}
        ></div>

        {#if isClipping}
            <div
                class={"absolute top-0 left-0 w-full h-[4px] bg-red-500 shadow-[0_0_10px_#ef4444] z-30"}
            ></div>
        {/if}
    </div>

    <div
        class={"text-xs font-mono text-muted-foreground text-center tabular-nums w-12 shrink-0"}
    >
        {volume?.peak.toFixed(1) ?? "-inf"}
    </div>
</div>
