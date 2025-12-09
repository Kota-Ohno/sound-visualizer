<script lang="ts">
  import { Badge } from '$lib/components/ui';
  import type { TagInfo, SoundTag } from '$lib/audio/TagDetector';
  import { TAG_LABELS } from '$lib/audio/TagDetector';

  interface Props {
    tagInfo: TagInfo | null;
  }

  let { tagInfo }: Props = $props();

  // タグに対応するBadge variant
  const tagVariants: Record<SoundTag, string> = {
    donshari: 'donshari',
    flat: 'flat',
    kamaboko: 'kamaboko',
    wshape: 'wshape',
    highrise: 'highrise',
    lowrise: 'lowrise',
    midscoop: 'midscoop',
    unknown: 'secondary'
  };

  // 確信度をパーセンテージに変換
  function formatConfidence(confidence: number): string {
    return `${Math.round(confidence * 100)}%`;
  }
</script>

<div class="space-y-3">
  {#if tagInfo}
    <div class="flex items-center gap-3">
      <Badge variant={tagVariants[tagInfo.tag] as any} class="text-sm px-3 py-1">
        {TAG_LABELS[tagInfo.tag]}
      </Badge>
      {#if tagInfo.tag !== 'unknown'}
        <span class="text-xs text-muted-foreground">
          確信度: {formatConfidence(tagInfo.confidence)}
        </span>
      {/if}
    </div>
    <p class="text-xs text-muted-foreground">
      {tagInfo.description}
    </p>
  {:else}
    <p class="text-sm text-muted-foreground">信号なし</p>
  {/if}
</div>
