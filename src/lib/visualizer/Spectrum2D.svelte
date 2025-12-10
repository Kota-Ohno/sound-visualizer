<script lang="ts">
  import { onMount, onDestroy } from "svelte";
  import type { AnalysisResult } from "$lib/audio/AudioAnalyzer";

  interface Props {
    analysisResult: AnalysisResult | null;
    width?: number;
    height?: number;
  }

  let { analysisResult, width = 800, height = 200 }: Props = $props();

  let canvas: HTMLCanvasElement;
  let ctx: CanvasRenderingContext2D | null = null;
  let animationId: number | null = null;

  // カラーグラデーション設定
  const colors = {
    background: "#0a0a0a",
    bar: "rgba(99, 102, 241, 0.8)", // primary color
    barGlow: "rgba(168, 85, 247, 0.6)", // accent color
    grid: "rgba(39, 39, 42, 0.5)",
  };

  onMount(() => {
    ctx = canvas.getContext("2d");
    if (ctx) {
      // 高DPI対応
      const dpr = window.devicePixelRatio || 1;
      canvas.width = width * dpr;
      canvas.height = height * dpr;
      ctx.scale(dpr, dpr);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
    }
  });

  onDestroy(() => {
    if (animationId) {
      cancelAnimationFrame(animationId);
    }
  });

  // analysisResultが変わるたびに描画
  $effect(() => {
    if (ctx && analysisResult) {
      draw(analysisResult);
    } else if (ctx) {
      drawEmpty();
    }
  });

  function drawEmpty() {
    if (!ctx) return;
    ctx.fillStyle = colors.background;
    ctx.fillRect(0, 0, width, height);

    // グリッド線
    ctx.strokeStyle = colors.grid;
    ctx.lineWidth = 1;
    for (let i = 0; i < 10; i++) {
      const y = (height / 10) * i;
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(width, y);
      ctx.stroke();
    }
  }

  function draw(result: AnalysisResult) {
    if (!ctx) return;

    const { frequencyData } = result;
    const barCount = Math.min(frequencyData.length, 128); // 表示するバー数を制限
    const barWidth = width / barCount;
    const barGap = 1;

    // 背景クリア
    ctx.fillStyle = colors.background;
    ctx.fillRect(0, 0, width, height);

    // グリッド線
    ctx.strokeStyle = colors.grid;
    ctx.lineWidth = 1;
    for (let i = 0; i < 10; i++) {
      const y = (height / 10) * i;
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(width, y);
      ctx.stroke();
    }

    // バー描画
    for (let i = 0; i < barCount; i++) {
      // 対数スケールでインデックスをマッピング（低周波数をより詳細に）
      const dataIndex = Math.floor(
        Math.pow(i / barCount, 1.5) * frequencyData.length,
      );
      const value = frequencyData[dataIndex] || 0;
      const barHeight = (value / 255) * height;

      const x = i * barWidth;
      const y = height - barHeight;

      // グラデーション
      const gradient = ctx.createLinearGradient(x, height, x, y);
      gradient.addColorStop(0, colors.bar);
      gradient.addColorStop(1, colors.barGlow);

      ctx.fillStyle = gradient;
      ctx.fillRect(x + barGap / 2, y, barWidth - barGap, barHeight);
    }
  }
</script>

<canvas
  bind:this={canvas}
  width={800}
  height={400}
  data-visualizer="2d"
  class="w-full h-full block"
></canvas>
