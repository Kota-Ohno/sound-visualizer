<script lang="ts">
    import { CircleHelp } from "lucide-svelte";
    import { Badge } from "$lib/components/ui";
    import {
        TAG_LABELS,
        TAG_DESCRIPTIONS,
        type SoundTag,
    } from "$lib/audio/TagDetector";

    let isHovered = $state(false);

    const tags: SoundTag[] = [
        "flat",
        "donshari",
        "kamaboko",
        "highrise",
        "lowrise",
        "wshape",
        "midscoop",
    ];

    const tagVariants: Record<SoundTag, string> = {
        donshari: "donshari",
        flat: "flat",
        kamaboko: "kamaboko",
        wshape: "wshape",
        highrise: "highrise",
        lowrise: "lowrise",
        midscoop: "midscoop",
        unknown: "secondary",
    };
</script>

<div
    class="relative inline-block ml-2"
    role="tooltip"
    onmouseenter={() => (isHovered = true)}
    onmouseleave={() => (isHovered = false)}
>
    <button
        class="text-muted-foreground hover:text-foreground transition-colors cursor-help p-0.5"
        aria-label="Help"
    >
        <CircleHelp size={16} />
    </button>

    {#if isHovered}
        <div
            class="absolute right-0 top-full mt-2 z-50 w-72 p-4 rounded-md border bg-popover text-popover-foreground shadow-md outline-none animate-in fade-in-0 zoom-in-95"
        >
            <h4 class="font-medium mb-3 text-sm">音傾向タイプ一覧</h4>
            <div class="space-y-3">
                {#each tags as tag}
                    <div class="flex flex-col gap-1 items-start">
                        <Badge
                            variant={tagVariants[tag] as any}
                            class="text-xs px-2 py-0.5"
                        >
                            {TAG_LABELS[tag]}
                        </Badge>
                        <p class="text-xs text-muted-foreground">
                            {TAG_DESCRIPTIONS[tag]}
                        </p>
                    </div>
                {/each}
            </div>
        </div>
    {/if}
</div>
