<script lang="ts">
  import Header from '$lib/components/Header.svelte';
  import Controls from '$lib/components/Controls.svelte';
  import { Card, CardHeader, CardTitle, CardContent, Badge } from '$lib/components/ui';
  import { startCapture, stopCapture, getAudioState, clearError } from '$lib/stores/audioStore.svelte';
  import i18n from './i18n/ja.json';

  // 音声状態を取得
  const audioState = getAudioState();

  // isAnalyzingはaudioStateから派生
  let isAnalyzing = $derived(audioState.isCapturing);

  // 分析開始
  async function handleStart() {
    clearError();
    const success = await startCapture();
    if (!success) {
      console.error('音声キャプチャに失敗しました');
    }
  }

  // 分析停止
  function handleStop() {
    stopCapture();
  }
</script>

<div class="min-h-screen flex flex-col bg-background">
  <Header>
    {#snippet actions()}
      <Controls
        {isAnalyzing}
        onStart={handleStart}
        onStop={handleStop}
      />
    {/snippet}
  </Header>

  <main class="flex-1 p-6">
    <div class="grid grid-cols-1 lg:grid-cols-4 gap-6 h-full">
      <!-- メイン表示エリア（3カラム分） -->
      <div class="lg:col-span-3 space-y-6">
        <!-- スペクトラム表示エリア -->
        <Card class="h-80">
          <CardHeader>
            <CardTitle>スペクトラム</CardTitle>
          </CardHeader>
          <CardContent class="h-56 flex items-center justify-center">
            {#if isAnalyzing}
              <p class="text-muted-foreground">分析中...</p>
            {:else}
              <p class="text-muted-foreground">
                「分析開始」をクリックして音源を選択してください
              </p>
            {/if}
          </CardContent>
        </Card>

        <!-- 帯域別レベル表示 -->
        <Card>
          <CardHeader>
            <CardTitle>周波数帯域</CardTitle>
          </CardHeader>
          <CardContent>
            <div class="grid grid-cols-6 gap-4">
              {#each Object.entries(i18n.bands) as [key, label]}
                <div class="text-center">
                  <div class="h-24 bg-muted rounded-md flex items-end justify-center pb-2">
                    <div class="w-8 bg-primary/50 rounded-t-sm" style="height: 20%"></div>
                  </div>
                  <p class="text-xs text-muted-foreground mt-2">{label}</p>
                </div>
              {/each}
            </div>
          </CardContent>
        </Card>
      </div>

      <!-- サイドパネル（1カラム分） -->
      <div class="space-y-6">
        <!-- 音傾向タグ表示 -->
        <Card>
          <CardHeader>
            <CardTitle>音傾向</CardTitle>
          </CardHeader>
          <CardContent class="space-y-3">
            {#if isAnalyzing}
              <div class="flex flex-wrap gap-2">
                <Badge variant="flat">{i18n.tags.flat}</Badge>
              </div>
              <p class="text-xs text-muted-foreground">{i18n.tags.analyzing}</p>
            {:else}
              <p class="text-sm text-muted-foreground">{i18n.tags.noSignal}</p>
            {/if}
          </CardContent>
        </Card>

        <!-- 設定パネル（簡易版） -->
        <Card>
          <CardHeader>
            <CardTitle>{i18n.settings.title}</CardTitle>
          </CardHeader>
          <CardContent class="space-y-4">
            <div>
              <label class="text-sm text-muted-foreground block mb-2">
                {i18n.settings.fftSize}
              </label>
              <select class="w-full h-10 px-3 rounded-md border border-input bg-background text-sm">
                <option value="512">512</option>
                <option value="1024">1024</option>
                <option value="2048" selected>2048</option>
                <option value="4096">4096</option>
                <option value="8192">8192</option>
              </select>
            </div>
          </CardContent>
        </Card>

        <!-- ステータス -->
        <Card>
          <CardContent class="py-4">
            <div class="flex items-center gap-2">
              <div class={`w-2 h-2 rounded-full ${isAnalyzing ? 'bg-green-500 animate-pulse' : 'bg-muted-foreground'}`}></div>
              <span class="text-sm text-muted-foreground">
                {isAnalyzing ? i18n.status.analyzing : i18n.status.ready}
              </span>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  </main>
</div>
