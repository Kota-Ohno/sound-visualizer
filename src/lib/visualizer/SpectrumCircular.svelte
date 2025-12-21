<script lang="ts">
    import { onMount, onDestroy } from "svelte";
    import type { AnalysisResult } from "$lib/audio/AudioAnalyzer";
    import { getHeatmapColor } from "./colormap";

    export let analysisResult: AnalysisResult | null = null;
    export let width = 800;
    export let height = 400;

    let canvas: HTMLCanvasElement;
    let ctx: CanvasRenderingContext2D | null = null;
    let animationId: number;

    let containerWidth = 800;
    let containerHeight = 400;

    onMount(() => {
        ctx = canvas.getContext("2d");
        animate();
        return () => cancelAnimationFrame(animationId);
    });

    function animate() {
        animationId = requestAnimationFrame(animate);
        if (!ctx || !analysisResult) return;

        // Use actual canvas dimensions to prevent stretching
        const w = canvas.width;
        const h = canvas.height;

        // Clear with transparency
        ctx.clearRect(0, 0, w, h);

        const centerX = w / 2;
        const centerY = h / 2;
        // Dynamic Dynamic max radius based on canvas size
        const maxRadius = Math.min(w, h) / 2 - 20; // Used more space
        const minRadius = 80;

        // Extract Bass for dynamics
        const bass =
            (analysisResult.bandPowers.subBass +
                analysisResult.bandPowers.bass) /
            2 /
            255;

        // 1. Dynamic Pulse (Scale)
        const baseScale = 1.0;
        const pulseScale = 1.0 + bass * 0.25; // Increased pulse

        ctx.save();
        ctx.translate(centerX, centerY);
        ctx.scale(pulseScale, pulseScale);
        // No rotation

        const data = analysisResult.frequencyData;
        const bufferLength = data.length;
        // Use lower 70% of frequencies
        const usefulDataLength = Math.floor(bufferLength * 0.7);

        // Performance Optimization: Limit bar count
        const MAX_BARS = 120; // Slightly more resolution
        const chunk = Math.max(1, Math.floor(usefulDataLength / MAX_BARS));
        const angleStep = Math.PI / MAX_BARS;

        ctx.lineCap = "round";
        ctx.lineWidth = 3;

        ctx.globalCompositeOperation = "lighter";

        for (let i = 0; i < MAX_BARS; i++) {
            // Aggregate values
            let sum = 0;
            const start = i * chunk;
            for (let j = 0; j < chunk; j++) {
                if (start + j < usefulDataLength) {
                    sum += data[start + j];
                }
            }
            const value = sum / chunk;

            const percent = Math.max(0.02, value / 255);

            // Exaggerate height
            // Increased multiplier to 1.8 for bigger amplitude
            const barHeight =
                (maxRadius - minRadius) * Math.pow(percent, 1.2) * 1.8;

            // Sophisticated Color: Cyber Blue -> Purple
            // Matches the "Deep Blue" background theme
            const hue = 210 + (i / MAX_BARS) * 50; // 210(Blue) -> 260(Purple)
            const saturation = 90;
            const lightness = 50 + percent * 40; // Highlight loud bars
            const alpha = 0.8 + percent * 0.2;

            const color = `hsla(${hue}, ${saturation}%, ${lightness}%, ${alpha})`;

            ctx.strokeStyle = color;

            // Draw Right Side (0 to PI) starting from -PI/2 (Top)
            const angleRight = -Math.PI / 2 + i * angleStep;
            // Draw Left Side (Mirrored)
            const angleLeft = -Math.PI / 2 - i * angleStep;

            // Right Bar
            ctx.beginPath();
            ctx.moveTo(
                Math.cos(angleRight) * minRadius,
                Math.sin(angleRight) * minRadius,
            );
            ctx.lineTo(
                Math.cos(angleRight) * (minRadius + barHeight),
                Math.sin(angleRight) * (minRadius + barHeight),
            );
            ctx.stroke();

            // Left Bar
            ctx.beginPath();
            ctx.moveTo(
                Math.cos(angleLeft) * minRadius,
                Math.sin(angleLeft) * minRadius,
            );
            ctx.lineTo(
                Math.cos(angleLeft) * (minRadius + barHeight),
                Math.sin(angleLeft) * (minRadius + barHeight),
            );
            ctx.stroke();
        }

        ctx.globalCompositeOperation = "source-over";

        ctx.restore();
    }
</script>

<div
    class="w-full h-[400px] relative"
    bind:clientWidth={containerWidth}
    bind:clientHeight={containerHeight}
>
    <canvas
        bind:this={canvas}
        width={containerWidth}
        height={containerHeight}
        data-visualizer="circular"
        class="w-full h-full"
    ></canvas>
</div>
```
