<script lang="ts">
  import { Button } from '$lib/components/ui';
  import i18n from '$lib/../i18n/ja.json';

  interface Props {
    isAnalyzing: boolean;
    onStart: () => void;
    onStop: () => void;
  }

  let { isAnalyzing, onStart, onStop }: Props = $props();
</script>

<div class="flex items-center gap-3">
  {#if isAnalyzing}
    <Button variant="destructive" onclick={onStop}>
      <span class="mr-2">⏹️</span>
      {i18n.controls.stop}
    </Button>
  {:else}
    <Button variant="default" onclick={onStart}>
      <span class="mr-2">▶️</span>
      {i18n.controls.start}
    </Button>
  {/if}
</div>
