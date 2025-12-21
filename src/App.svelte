<script lang="ts">
  import { onDestroy } from "svelte";
  import Header from "$lib/components/Header.svelte";
  import Controls from "$lib/components/Controls.svelte";
  import TagDisplay from "$lib/components/TagDisplay.svelte";
  import TagHelper from "$lib/components/TagHelper.svelte";
  import BandLevels from "$lib/components/BandLevels.svelte";
  import Spectrum2D from "$lib/visualizer/Spectrum2D.svelte";
  import Spectrum3D from "$lib/visualizer/Spectrum3D.svelte";
  import SpectrumCircular from "$lib/visualizer/SpectrumCircular.svelte";
  import Spectrogram from "$lib/visualizer/Spectrogram.svelte";
  import LevelMeter from "$lib/components/LevelMeter.svelte";
  import Background from "$lib/components/visual/Background.svelte";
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
    setEnableBloom,
    type FFTSize,
  } from "$lib/stores/settingsStore.svelte";
  import {
    AudioAnalyzer,
    type AnalysisResult,
    type VolumeResult,
  } from "$lib/audio/AudioAnalyzer";
  import { StableTagDetector, type TagInfo } from "$lib/audio/TagDetector";
  import { Recorder } from "$lib/utils/Recorder";
  import i18n from "./i18n/ja.json";

  // propsの受け取り
  interface Props {
    // なし
  }

  // 表示モード（2D/3D切替）
  type VisualMode = "2d" | "3d" | "circular" | "spectrogram";
  let visualMode = $state<VisualMode>("3d");

  // 音声状態を取得
  const audioState = getAudioState();
  const settings = getSettings();

  // 録画状態
  let isRecording = $state(false);
  let recorder: Recorder | null = null;

  // 録画ハンドラ
  async function toggleRecording() {
    if (isRecording) {
      // 停止処理
      try {
        if (recorder) {
          const blob = await recorder.stop();
          const timestamp = new Date()
            .toISOString()
            .replace(/[:.]/g, "-")
            .slice(0, 19);
          Recorder.download(blob, `visualizer-${timestamp}.webm`);
        }
      } catch (e) {
        console.error("Recording stop failed:", e);
        alert("録画の保存に失敗しました");
      } finally {
        // 成功・失敗に関わらずクリーンアップ
        recorder = null;
        isRecording = false;
      }
    } else {
      // 開始処理
      const stream = getStream(); // 音声ストリーム
      if (!stream) {
        alert("音声ストリームが見つかりません。分析を開始してください。");
        return;
      }

      // 表示モードに応じてキャンバスを取得
      let canvas: HTMLCanvasElement | null = null;
      if (visualMode === "3d") {
        canvas = document.querySelector("#spectrum-3d-container canvas");
      } else if (visualMode === "2d") {
        canvas = document.querySelector('canvas[data-visualizer="2d"]');
      } else if (visualMode === "circular") {
        canvas = document.querySelector('canvas[data-visualizer="circular"]');
      } else if (visualMode === "spectrogram") {
        canvas = document.querySelector(
          'canvas[data-visualizer="spectrogram"]',
        );
      }

      if (!canvas) {
        alert("キャンバスが見つかりません。");
        return;
      }

      try {
        recorder = new Recorder(canvas, stream);
        recorder.start();
        isRecording = true;
      } catch (e) {
        console.error("Recording failed:", e);
        alert("録画の開始に失敗しました: " + (e as Error).message);
        recorder = null;
        isRecording = false;
      }
    }
  }

  // isAnalyzingはaudioStateから派生
  let isAnalyzing = $derived(audioState.isCapturing);

  // 分析結果
  let analysisResult = $state<AnalysisResult | null>(null);
  let volumeResult = $state<VolumeResult | null>(null); // 音量データ
  let tagInfo = $state<TagInfo | null>(null);

  // Background needs normalized volume (0-1)
  let normalizedVolume = $derived.by(() => {
    if (!volumeResult) return 0;
    // Map -60dB to 0dB -> 0.0 to 1.0
    const MIN = -60;
    const MAX = 0;
    const val = Math.max(MIN, Math.min(MAX, volumeResult.rms));
    return (val - MIN) / (MAX - MIN);
  });

  // アナライザーとタグ検出器
  let analyzer: AudioAnalyzer | null = null;
  // タグ検出器 (安定化のため履歴サイズを増加: 60fpsで約5秒分)
  const tagDetector = new StableTagDetector(300);
  let animationId = $state<number | null>(null);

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
    volumeResult = null;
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

  function handleFFTSizeChange(event: Event) {
    const target = event.target as HTMLSelectElement;
    const size = parseInt(target.value) as FFTSize;
    setFFTSize(size);
    if (analyzer) {
      analyzer.setFFTSize(size);
    }
  }

  // クリーンアップ
  onDestroy(async () => {
    handleStop();

    // レコーダーのクリーンアップ
    if (recorder) {
      // 録画中の場合は停止を試みる
      try {
        await recorder.stop();
      } catch (e) {
        // 既に停止している場合などは無視
        console.debug("Recorder stop error on destroy:", e);
      }

      // ストリームのトラックを停止
      if (recorder.stream) {
        recorder.stream.getTracks().forEach((track) => track.stop());
      }
      recorder = null;
    }
    isRecording = false;
  });

  // Frequency data for Background
  let bassEnergy = $derived.by(() => {
    if (!analysisResult) return 0;
    // Normalize 0-255 range to 0-1
    return (
      (analysisResult.bandPowers.subBass + analysisResult.bandPowers.bass) /
      2 /
      255
    );
  });

  let trebleEnergy = $derived.by(() => {
    if (!analysisResult) return 0;
    const { highMid, treble } = analysisResult.bandPowers;
    return (highMid + treble) / 2 / 255;
  });

  function handleBeforeUnload(event: BeforeUnloadEvent) {
    if (isAnalyzing) {
      event.preventDefault();
      event.returnValue = "";
    }
  }
</script>

<svelte:window onbeforeunload={handleBeforeUnload} />

<Background volume={normalizedVolume} bass={bassEnergy} treble={trebleEnergy} />

<div class="min-h-screen flex flex-col bg-transparent">
  {#snippet headerActions()}
    <div class="flex items-center gap-4">
      <Controls
        isAnalyzing={!!animationId}
        onStart={handleStart}
        onStop={handleStop}
      />

      <div class="h-6 w-px bg-border hidden md:block"></div>

      <button
        onclick={toggleRecording}
        class={`flex items-center gap-2 px-4 py-2 rounded-full font-bold transition-all shadow-lg text-sm border border-white/10 glass-panel ${
          isRecording
            ? "bg-red-500/80 text-white animate-pulse ring-2 ring-red-300"
            : "text-white hover:bg-white/10"
        }`}
        title="画面収録"
      >
        {#if isRecording}
          <div class="w-2 h-2 rounded-full bg-white"></div>
          REC
        {:else}
          <div class="w-2 h-2 rounded-full bg-red-500"></div>
          REC
        {/if}
      </button>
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
            <div
              class="flex items-center space-x-1 bg-black/20 p-1 rounded-lg border border-white/5"
            >
              <button
                class={`px-3 py-1 text-xs rounded-md transition-all ${visualMode === "2d" ? "bg-primary/50 text-white shadow-sm" : "text-muted-foreground hover:text-foreground hover:bg-white/5"}`}
                onclick={() => (visualMode = "2d")}
              >
                2D
              </button>
              <button
                class={`px-3 py-1 text-xs rounded-md transition-all ${visualMode === "3d" ? "bg-primary/50 text-white shadow-sm" : "text-muted-foreground hover:text-foreground hover:bg-white/5"}`}
                onclick={() => (visualMode = "3d")}
              >
                3D
              </button>
              <button
                class={`px-3 py-1 text-xs rounded-md transition-all ${visualMode === "circular" ? "bg-primary/50 text-white shadow-sm" : "text-muted-foreground hover:text-foreground hover:bg-white/5"}`}
                onclick={() => (visualMode = "circular")}
              >
                Circular
              </button>
              <button
                class={`px-3 py-1 text-xs rounded-md transition-all ${visualMode === "spectrogram" ? "bg-primary/50 text-white shadow-sm" : "text-muted-foreground hover:text-foreground hover:bg-white/5"}`}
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
              {:else if visualMode === "circular"}
                <SpectrumCircular {analysisResult} width={800} height={400} />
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
      </div>

      <!-- サイドパネル（1カラム分） -->
      <div class="space-y-6 lg:col-span-1">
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
              <p class="text-sm text-muted-foreground">
                {i18n.tags.noSignal}
              </p>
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
                class="w-full h-10 px-3 rounded-md border border-white/10 glass-panel text-sm text-foreground focus:ring-2 focus:ring-primary/50"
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

        <!-- レベルメーター (一番下に配置) -->
        <Card>
          <CardHeader>
            <CardTitle>Level</CardTitle>
          </CardHeader>
          <CardContent class="flex justify-center py-6">
            <div class="flex gap-4">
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
    </div>
  </main>
</div>
