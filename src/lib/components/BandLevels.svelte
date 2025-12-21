<script lang="ts">
  import type { BandPowers } from "$lib/audio/AudioAnalyzer";
  import { FREQUENCY_BANDS, type BandName } from "$lib/audio/AudioAnalyzer";

  interface Props {
    bandPowers: BandPowers | null;
  }

  let { bandPowers }: Props = $props();

  // 帯域の順序
  const bandOrder: BandName[] = [
    "subBass",
    "bass",
    "lowMid",
    "mid",
    "highMid",
    "treble",
  ];

  // 帯域ごとのカラー
  const bandColors: Record<BandName, string> = {
    subBass: "from-indigo-600 to-indigo-400",
    bass: "from-blue-600 to-blue-400",
    lowMid: "from-cyan-600 to-cyan-400",
    mid: "from-green-600 to-green-400",
    highMid: "from-yellow-500 to-yellow-300",
    treble: "from-orange-500 to-orange-300",
  };

  // パワーをパーセンテージに変換（0-255を0-100%に）
  function powerToPercent(power: number): number {
    return Math.min(100, Math.max(0, (power / 255) * 100));
  }
</script>

<div class="grid grid-cols-6 gap-4">
  {#each bandOrder as band}
    {@const power = bandPowers?.[band] ?? 0}
    {@const percent = powerToPercent(power)}
    <div class="text-center">
      <div
        class="h-24 bg-black/10 rounded-md flex items-end justify-center pb-1 relative overflow-hidden ring-1 ring-white/5"
      >
        <!-- バー -->
        <div
          class="w-8 rounded-t-sm bg-gradient-to-t {bandColors[
            band
          ]} transition-all duration-75"
          style="height: {percent}%"
        ></div>
        <!-- パーセンテージ表示 -->
        <span
          class="absolute top-1 left-1/2 -translate-x-1/2 text-xs text-muted-foreground"
        >
          {Math.round(percent)}%
        </span>
      </div>
      <p class="text-xs text-muted-foreground mt-2">
        {FREQUENCY_BANDS[band].label}
      </p>
    </div>
  {/each}
</div>
