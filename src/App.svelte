<script lang="ts">
  import { onDestroy } from "svelte";
  import Header from "$lib/components/Header.svelte";
  import Controls from "$lib/components/Controls.svelte";
  import TagDisplay from "$lib/components/TagDisplay.svelte";
  import TagHelper from "$lib/components/TagHelper.svelte";
  import BandLevels from "$lib/components/BandLevels.svelte";
  import Spectrum2D from "$lib/visualizer/Spectrum2D.svelte";
  import Spectrum3D from "$lib/visualizer/Spectrum3D.svelte";
  import Spectrogram from "$lib/visualizer/Spectrogram.svelte";
  import LevelMeter from "$lib/components/LevelMeter.svelte";
  import { Card, CardHeader, CardTitle, CardContent } from "$lib/components/ui";
  import {
    startCapture,
    stopCapture,
    getAudioState,
    getStream,
    clearError,
  } from "$lib/stores/audioStore.svelte";
  import {
    getSettings,
    setFFTSize,
    type FFTSize,
  } from "$lib/stores/settingsStore.svelte";
  import {
    AudioAnalyzer,
    type AnalysisResult,
    type VolumeResult,
  } from "$lib/audio/AudioAnalyzer";
  import { StableTagDetector, type TagInfo } from "$lib/audio/TagDetector";
  import i18n from "./i18n/ja.json";

  // 表示モード（2D/3D切替）
  type VisualMode = "2d" | "3d" | "spectrogram";
  let visualMode = $state<VisualMode>("3d");

  // 音声状態を取得
  const audioState = getAudioState();
  const settings = getSettings();

  // isAnalyzingはaudioStateから派生
  let isAnalyzing = $derived(audioState.isCapturing);

  // 分析結果
  let analysisResult = $state<AnalysisResult | null>(null);
  let volumeResult = $state<VolumeResult | null>(null); // 音量データ
  let tagInfo = $state<TagInfo | null>(null);

  // アナライザーとタグ検出器
  let analyzer: AudioAnalyzer | null = null; // タグ検出器 (履歴サイズを増やして安定化: 約2秒分)
  const tagDetector = new StableTagDetector(120);
  let animationId: number | null = null;

  // FFTサイズの選択肢
  const fftSizeOptions: FFTSize[] = [512, 1024, 2048, 4096, 8192];

  // 分析開始
  async function handleStart() {
    clearError();
    const success = await startCapture();
    if (success) {
      const stream = getStream();
      if (stream) {
        analyzer = new AudioAnalyzer();
        await analyzer.initialize(
          stream,
          settings.fftSize,
          settings.smoothingTimeConstant,
          settings.minDecibels,
          settings.maxDecibels,
        );
        tagDetector.reset();
        startAnalysisLoop();
      }
    }
  }

  // 分析停止
  function handleStop() {
    stopAnalysisLoop();
    analyzer?.destroy();
    analyzer = null;
    analysisResult = null;
    tagInfo = null;
    stopCapture();
  }

  // 分析ループ
  function startAnalysisLoop() {
    function loop() {
      if (analyzer && audioState.isCapturing) {
        const result = analyzer.analyze();
        volumeResult = analyzer.getVolume();
        if (result) {
          analysisResult = result;
          tagInfo = tagDetector.detect(result.bandPowers);
        }
        animationId = requestAnimationFrame(loop);
      }
    }
    loop();
  }

  function stopAnalysisLoop() {
    if (animationId) {
      cancelAnimationFrame(animationId);
      animationId = null;
    }
  }

  // FFTサイズ変更
  import { Button } from "$lib/components/ui/button";

  function handleSnapshot() {
    console.log("Snapshot clicked. Mode:", visualMode);
    let canvas: HTMLCanvasElement | null = null;

    if (visualMode === "3d") {
      // 3Dモード: ID付きコンテナからCanvasを探す
      const container = document.getElementById("spectrum-3d-container");
      if (container) {
        canvas = container.querySelector("canvas");
      }

      // フォールバック
      if (!canvas) {
        canvas = document.querySelector('canvas[data-engine="three.js"]');
      }
    } else if (visualMode === "spectrogram") {
      canvas = document.querySelector('canvas[data-visualizer="spectrogram"]');
    } else {
      canvas = document.querySelector('canvas[data-visualizer="2d"]');
    }

    console.log("Found canvas:", canvas);

    if (canvas) {
      try {
        const link = document.createElement("a");
        const timestamp = new Date()
          .toISOString()
          .replace(/[-:T.]/g, "")
          .slice(0, 14);
        link.download = `visualizer_${timestamp}.png`;
        link.href = canvas.toDataURL("image/png");
        document.body.appendChild(link); // Firefox対策で追加
        link.click();
        document.body.removeChild(link);
        console.log("Download triggered");
      } catch (e) {
        console.error("Snapshot failed:", e);
      }
    } else {
      console.error("Canvas not found for snapshot");
      // フォールバック: 画面上の全canvasリストを表示
      const allCanvases = document.querySelectorAll("canvas");
      console.log("Available canvases:", allCanvases);
    }
  }

  function handleFFTSizeChange(event: Event) {
    const target = event.target as HTMLSelectElement;
    const size = parseInt(target.value) as FFTSize;
    setFFTSize(size);
    if (analyzer) {
      analyzer.setFFTSize(size);
    }
  }

  // クリーンアップ
  onDestroy(() => {
    handleStop();
  });

  function handleBeforeUnload(event: BeforeUnloadEvent) {
    if (isAnalyzing) {
      event.preventDefault();
      event.returnValue = "";
    }
  }
</script>

<svelte:window onbeforeunload={handleBeforeUnload} />

<div class="min-h-screen flex flex-col bg-background">
  {#snippet headerActions()}
    <div class="flex items-center gap-2">
      <Controls {isAnalyzing} onStart={handleStart} onStop={handleStop} />
      <Button
        variant="outline"
        size="icon"
        onclick={handleSnapshot}
        title="Snapshot"
      >
        <span class="text-lg">📷</span>
      </Button>
    </div>
  {/snippet}

  <Header actions={headerActions} />

  <main class="flex-1 p-6">
    <div class="grid grid-cols-1 lg:grid-cols-4 gap-6 h-full">
      <!-- メイン表示エリア（3カラム分） -->
      <div class="lg:col-span-3 space-y-6">
        <!-- スペクトラム表示エリア -->
        <Card>
          <CardHeader class="flex flex-row items-center justify-between">
            <CardTitle>スペクトラム</CardTitle>
            <div class="flex items-center space-x-1 bg-muted/50 p-1 rounded-lg">
              <button
                class={`px-3 py-1 text-xs rounded-md transition-colors ${visualMode === "2d" ? "bg-background shadow-sm text-foreground" : "text-muted-foreground hover:text-foreground"}`}
                onclick={() => (visualMode = "2d")}
              >
                2D
              </button>
              <button
                class={`px-3 py-1 text-xs rounded-md transition-colors ${visualMode === "3d" ? "bg-background shadow-sm text-foreground" : "text-muted-foreground hover:text-foreground"}`}
                onclick={() => (visualMode = "3d")}
              >
                3D
              </button>
              <button
                class={`px-3 py-1 text-xs rounded-md transition-colors ${visualMode === "spectrogram" ? "bg-background shadow-sm text-foreground" : "text-muted-foreground hover:text-foreground"}`}
                onclick={() => (visualMode = "spectrogram")}
              >
                Spectrogram
              </button>
            </div>
          </CardHeader>
          <CardContent>
            {#if isAnalyzing}
              {#if visualMode === "2d"}
                <Spectrum2D {analysisResult} width={800} height={400} />
              {:else if visualMode === "3d"}
                <Spectrum3D {analysisResult} />
              {:else if visualMode === "spectrogram"}
                <div class="w-full flex justify-center">
                  <Spectrogram {analysisResult} width={800} height={400} />
                </div>
              {/if}
            {:else}
              <div
                class="h-[400px] flex items-center justify-center text-muted-foreground"
              >
                「分析開始」をクリックして音源を選択してください
              </div>
            {/if}
          </CardContent>
        </Card>

        <!-- 帯域別レベル表示 -->
        <Card>
          <CardHeader>
            <CardTitle>周波数帯域</CardTitle>
          </CardHeader>
          <CardContent>
            <BandLevels bandPowers={analysisResult?.bandPowers ?? null} />
          </CardContent>
        </Card>

        <!-- レベルメーター -->
        <Card>
          <CardHeader>
            <CardTitle>レベルメーター</CardTitle>
          </CardHeader>
          <CardContent class="flex justify-center h-auto py-6">
            <div class="flex space-x-4">
              <!-- 簡易的にL/Rに見立てて2本置くが、データはまだモノラル(mix) -->
              <div>
                <LevelMeter volume={volumeResult} width={30} height={220} />
                <div class="text-xs text-center mt-1 text-muted-foreground">
                  L
                </div>
              </div>
              <div>
                <LevelMeter volume={volumeResult} width={30} height={220} />
                <div class="text-xs text-center mt-1 text-muted-foreground">
                  R
                </div>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      <!-- サイドパネル（1カラム分） -->
      <div class="space-y-6">
        <!-- 音傾向タグ表示 -->
        <Card>
          <CardHeader>
            <div class="flex items-center justify-between">
              <CardTitle>音傾向</CardTitle>
              <TagHelper />
            </div>
          </CardHeader>
          <CardContent>
            {#if isAnalyzing}
              <TagDisplay {tagInfo} />
            {:else}
              <p class="text-sm text-muted-foreground">{i18n.tags.noSignal}</p>
            {/if}
          </CardContent>
        </Card>

        <!-- 設定パネル -->
        <Card>
          <CardHeader>
            <CardTitle>{i18n.settings.title}</CardTitle>
          </CardHeader>
          <CardContent class="space-y-4">
            <div>
              <label
                for="fft-size-select"
                class="text-sm text-muted-foreground block mb-2"
              >
                {i18n.settings.fftSize}
              </label>
              <select
                id="fft-size-select"
                class="w-full h-10 px-3 rounded-md border border-input bg-background text-sm"
                value={settings.fftSize}
                onchange={handleFFTSizeChange}
              >
                {#each fftSizeOptions as size}
                  <option value={size}>{size}</option>
                {/each}
              </select>
            </div>
          </CardContent>
        </Card>

        <!-- ステータス -->
        <Card>
          <CardContent class="py-4">
            <div class="flex items-center gap-2">
              <div
                class={`w-2 h-2 rounded-full ${isAnalyzing ? "bg-green-500 animate-pulse" : "bg-muted-foreground"}`}
              ></div>
              <span class="text-sm text-muted-foreground">
                {isAnalyzing ? i18n.status.analyzing : i18n.status.ready}
              </span>
            </div>
            {#if audioState.error}
              <p class="text-xs text-destructive mt-2">{audioState.error}</p>
            {/if}
          </CardContent>
        </Card>
      </div>
    </div>
  </main>
</div>
