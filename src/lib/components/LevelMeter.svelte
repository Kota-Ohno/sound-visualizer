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

<div
    class={orientation === "vertical"
        ? "flex flex-col items-center gap-1"
        : "flex flex-row items-center gap-2"}
>
    <div
        class="relative bg-black/10 rounded overflow-hidden border border-white/5 shadow-inner"
        style:width={`${width}px`}
        style:height={`${height}px`}
    >
        {#each [-6, -12, -24, -36, -48] as tick}
            {@const percent = dbToPercent(tick)}
            <div
                class="absolute bg-white/20 z-10"
                class:w-full={orientation === "vertical"}
                class:h-[1px]={orientation === "vertical"}
                class:h-full={orientation === "horizontal"}
                class:w-[1px]={orientation === "horizontal"}
                style:bottom={orientation === "vertical"
                    ? `${percent}%`
                    : undefined}
                style:left={orientation === "horizontal"
                    ? `${percent}%`
                    : undefined}
            ></div>
        {/each}

        <!-- RMS Bar -->
        <div
            class="absolute bottom-0 left-0 transition-all duration-75 ease-out"
            class:w-full={orientation === "vertical"}
            class:h-full={orientation === "horizontal"}
            style:height={orientation === "vertical"
                ? `${rmsPercent}%`
                : "100%"}
            style:width={orientation === "horizontal"
                ? `${rmsPercent}%`
                : "100%"}
            style:background={`linear-gradient(${orientation === "vertical" ? "to top" : "to right"}, #22c55e 0%, #22c55e 60%, #eab308 80%, #ef4444 100%)`}
        ></div>

        <!-- Peak Bar -->
        <div
            class="absolute bottom-0 left-0 bg-white/30 transition-all duration-75 ease-out"
            class:w-full={orientation === "vertical"}
            class:h-full={orientation === "horizontal"}
            style:height={orientation === "vertical"
                ? `${peakPercent}%`
                : "100%"}
            style:width={orientation === "horizontal"
                ? `${peakPercent}%`
                : "100%"}
        ></div>

        <!-- Peak Hold Line -->
        <div
            class="absolute bg-white shadow-[0_0_5px_rgba(255,255,255,0.8)] z-20 transition-all duration-300 ease-out"
            class:left-0={orientation === "vertical"}
            class:bottom-0={orientation === "horizontal"}
            class:w-full={orientation === "vertical"}
            class:h-[2px]={orientation === "vertical"}
            class:h-full={orientation === "horizontal"}
            class:w-[2px]={orientation === "horizontal"}
            style:bottom={orientation === "vertical"
                ? `${peakHoldPercent}%`
                : undefined}
            style:left={orientation === "horizontal"
                ? `${peakHoldPercent}%`
                : undefined}
        ></div>

        <!-- Clipping Indicator -->
        {#if isClipping}
            <div
                class="absolute z-30 bg-red-500 shadow-[0_0_10px_#ef4444] top-0"
                class:left-0={orientation === "vertical"}
                class:w-full={orientation === "vertical"}
                class:h-[4px]={orientation === "vertical"}
                class:right-0={orientation === "horizontal"}
                class:h-full={orientation === "horizontal"}
                class:w-[4px]={orientation === "horizontal"}
            ></div>
        {/if}
    </div>

    <div
        class="text-xs font-mono text-muted-foreground text-center tabular-nums shrink-0"
        class:w-12={orientation === "vertical"}
        class:w-10={orientation === "horizontal"}
    >
        {volume?.peak.toFixed(1) ?? "-inf"}
    </div>
</div>
