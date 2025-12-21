<script lang="ts">
  import type { Snippet } from "svelte";
  import i18n from "$lib/../i18n/ja.json";

  interface Props {
    actions?: Snippet;
  }

  let { actions }: Props = $props();
</script>

<header
  class="flex items-center justify-between px-6 py-4 border-b border-white/10 glass-panel border-x-0 border-t-0 rounded-none backdrop-blur-xl"
>
  <div class="flex items-center gap-3">
    <img src="/logo.png" alt="OtoVisu Logo" class="w-10 h-10 object-contain" />
    <div>
      <h1 class="text-xl font-bold text-foreground">{i18n.appName}</h1>
      <p class="text-sm text-muted-foreground">{i18n.tagline}</p>
    </div>
  </div>

  <div class="flex items-center gap-2">
    {#if actions}
      {@render actions()}
    {/if}
  </div>
</header>
