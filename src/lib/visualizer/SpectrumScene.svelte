<script lang="ts">
    import { Canvas, T, useTask } from "@threlte/core";
    import { OrbitControls, Grid } from "@threlte/extras";
    // NOTE: threlte-postprocessing might not be TS friendly or might need simple wrapper if types are missing.
    // Assuming standard usage.
    import * as THREE from "three";
    import Bloom from "./Bloom.svelte";
    import { getSettings } from "$lib/stores/settingsStore.svelte";
    import type { AnalysisResult } from "$lib/audio/AudioAnalyzer";

    const settings = getSettings();

    interface Props {
        analysisResult: AnalysisResult | null;
    }

    let { analysisResult }: Props = $props();

    // 定数設定
    const RINGS = 80;
    const BARS = 64;
    const TOTAL_COUNT = RINGS * BARS;
    const RING_GAP = 0.8;
    const INNER_RADIUS = 5;
    const OUTER_RADIUS = INNER_RADIUS + RINGS * RING_GAP;

    // 履歴バッファ
    let history: Uint8Array[] = [];

    // Three.js オブジェクト
    let mesh: THREE.InstancedMesh;
    const tempObj = new THREE.Object3D();
    const tempColor = new THREE.Color();

    // 平均パワー（ライト・ブルーム用）
    let averagePower = $derived.by(() => {
        if (!analysisResult?.averagePower) return 0;
        return analysisResult.averagePower / 255;
    });

    // アニメーションループ
    useTask((delta) => {
        if (!mesh) return;

        // 1. 履歴の更新
        if (analysisResult?.frequencyData) {
            // 新しいデータを先頭に追加
            history.unshift(new Uint8Array(analysisResult.frequencyData));
            // 最大数を超えたら古いものを削除
            if (history.length > RINGS) {
                history.pop();
            }
        }

        // 2. インスタンスの更新
        let index = 0;

        for (let r = 0; r < RINGS; r++) {
            const ringData = history[r];
            const radius = INNER_RADIUS + r * RING_GAP;
            const hasData = !!ringData;

            for (let b = 0; b < BARS; b++) {
                const angle = (b / BARS) * Math.PI * 2;

                let scaleY = 0.05; // 最小値をより小さく
                let value = 0;

                if (hasData) {
                    const dataIndex = Math.floor(
                        Math.pow(b / BARS, 1.5) * ringData.length,
                    );
                    value = ringData[dataIndex] / 255;
                    const decay = 1 - (r / RINGS) * 0.5;
                    // 音量0の時はほぼ見えなく、音量がある時はより高く（コントラスト向上）
                    scaleY = Math.max(value * 20 * decay, 0.05);
                }

                const x = Math.cos(angle) * radius;
                const z = Math.sin(angle) * radius;

                tempObj.position.set(x, scaleY / 2, z);
                tempObj.rotation.set(0, -angle, 0);
                tempObj.scale.set(1, scaleY, 1);
                tempObj.updateMatrix();

                mesh.setMatrixAt(index, tempObj.matrix);

                // 色の設定: 虹色（レインボー）
                // 周波数に応じて全色相(0-360)を使用
                const baseHue = (b / BARS) * 360;
                const hue = baseHue;

                // 音量に応じて明るさを変える
                const saturation = 100;
                // 最小輝度を少し上げて（10->30）、暗い色でも見やすくする
                const lightness = 30 + value * 40;

                tempColor.setHSL(hue / 360, saturation / 100, lightness / 100);
                mesh.setColorAt(index, tempColor);

                index++;
            }
        }

        mesh.instanceMatrix.needsUpdate = true;
        if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
    });
</script>

<T.PerspectiveCamera makeDefault position={[0, 40, 60]} fov={45}>
    <OrbitControls autoRotate={true} autoRotateSpeed={0.5} enableDamping />
</T.PerspectiveCamera>

<!-- ポストプロセス: ブルーム（きらめきのみを強調） -->
{#if settings.enableBloom}
    <Bloom strength={0.6 + averagePower * 1.8} radius={0.6} threshold={0.7} />
{/if}

<!-- ライティング -->
<!-- AmbientLight: 円柱自体の明るさを底上げ (Bloomには影響しにくい) -->
<T.AmbientLight intensity={2.0} />

<T.PointLight
    position={[0, 10, 0]}
    intensity={40 + averagePower * 60}
    distance={150}
    color="#ffffff"
/>

<!-- InstancedMesh -->
<T.InstancedMesh bind:ref={mesh} args={[undefined, undefined, TOTAL_COUNT]}>
    <!-- 丸みのあるカプセル形状 -->
    <T.CapsuleGeometry args={[0.15, 1, 4, 16]} />
    <T.MeshStandardMaterial
        toneMapped={false}
        color={[4, 4, 4]}
        emissive="#000"
        metalness={0.8}
        roughness={0.1}
    />
</T.InstancedMesh>

<!-- 周波数メモリ（外周のリング） -->
{#each Array(12) as _, i}
    {@const angle = (i / 12) * Math.PI * 2}
    {@const x = Math.cos(angle) * (OUTER_RADIUS + 2)}
    {@const z = Math.sin(angle) * (OUTER_RADIUS + 2)}
    <T.Mesh position={[x, 0, z]} rotation={[0, -angle, 0]}>
        <T.BoxGeometry args={[0.5, 0.2, 2]} />
        <T.MeshBasicMaterial color="#444" />
    </T.Mesh>
{/each}

<!-- グリッド -->
<Grid
    position={[0, -0.1, 0]}
    cellSize={1}
    sectionSize={5}
    cellColor="#222"
    sectionColor="#444"
    fadeDistance={80}
    infiniteGrid
/>
```
