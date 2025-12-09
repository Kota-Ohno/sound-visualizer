<script lang="ts">
  import { cn } from '$lib/utils';
  import type { Snippet } from 'svelte';
  import type { HTMLAttributes } from 'svelte/elements';

  type Variant = 'default' | 'secondary' | 'destructive' | 'outline' |
                 'donshari' | 'flat' | 'kamaboko' | 'wshape' |
                 'highrise' | 'lowrise' | 'midscoop';

  interface Props extends HTMLAttributes<HTMLDivElement> {
    variant?: Variant;
    class?: string;
    children?: Snippet;
  }

  let { variant = 'default', class: className = '', children, ...restProps }: Props = $props();

  const variantStyles: Record<Variant, string> = {
    default: 'border-transparent bg-primary text-primary-foreground',
    secondary: 'border-transparent bg-secondary text-secondary-foreground',
    destructive: 'border-transparent bg-destructive text-destructive-foreground',
    outline: 'text-foreground',
    // 音傾向タグ用カラー
    donshari: 'border-transparent bg-gradient-to-r from-orange-500 to-red-500 text-white',
    flat: 'border-transparent bg-gradient-to-r from-green-500 to-emerald-500 text-white',
    kamaboko: 'border-transparent bg-gradient-to-r from-blue-500 to-cyan-500 text-white',
    wshape: 'border-transparent bg-gradient-to-r from-purple-500 to-pink-500 text-white',
    highrise: 'border-transparent bg-gradient-to-r from-yellow-400 to-orange-400 text-black',
    lowrise: 'border-transparent bg-gradient-to-r from-indigo-600 to-blue-600 text-white',
    midscoop: 'border-transparent bg-gradient-to-r from-gray-500 to-slate-500 text-white'
  };

  const baseStyles = 'inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold transition-colors focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2';
</script>

<div
  class={cn(baseStyles, variantStyles[variant], className)}
  {...restProps}
>
  {#if children}
    {@render children()}
  {/if}
</div>
