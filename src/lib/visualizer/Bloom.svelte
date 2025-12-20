<script lang="ts">
    import { useThrelte, useTask } from "@threlte/core";
    import { EffectComposer } from "three/examples/jsm/postprocessing/EffectComposer.js";
    import { RenderPass } from "three/examples/jsm/postprocessing/RenderPass.js";
    import { UnrealBloomPass } from "three/examples/jsm/postprocessing/UnrealBloomPass.js";
    import * as THREE from "three";
    import { onDestroy, onMount } from "svelte";

    interface Props {
        strength?: number;
        radius?: number;
        threshold?: number;
    }

    let { strength = 1.5, radius = 0.4, threshold = 0 }: Props = $props();

    const { scene, renderer, camera, size, autoRender } = useThrelte();

    let composer: EffectComposer;

    // サイズ変更の監視
    $effect(() => {
        if (composer && $size) {
            composer.setSize($size.width, $size.height);
        }
    });

    onMount(() => {
        // デフォルトのレンダリングを停止
        autoRender.set(false);

        composer = new EffectComposer(renderer);

        // ベースのレンダリング
        // カメラが存在することを確認
        if (!camera.current || !(camera.current instanceof THREE.Camera)) {
            console.warn("Bloom: Camera not ready, skipping initialization");
            return;
        }

        const renderPass = new RenderPass(scene, camera.current);
        composer.addPass(renderPass);

        // Bloomパス
        const bloomPass = new UnrealBloomPass(
            new THREE.Vector2($size.width, $size.height),
            strength,
            radius,
            threshold,
        );
        composer.addPass(bloomPass);

        return () => {
            autoRender.set(true);
            composer.dispose();
        };
    });

    // パラメータの動的更新
    $effect(() => {
        if (composer && composer.passes.length > 1) {
            const bloomPass = composer.passes[1] as UnrealBloomPass;
            bloomPass.strength = strength;
            bloomPass.radius = radius;
            bloomPass.threshold = threshold;
        }
    });

    // レンダリングループ
    useTask((delta) => {
        if (composer) {
            composer.render();
        }
    });
</script>
