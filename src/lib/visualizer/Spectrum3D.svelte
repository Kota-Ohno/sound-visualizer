<script lang="ts">
    import { Canvas } from "@threlte/core";
    import * as THREE from "three";
    import SpectrumScene from "./SpectrumScene.svelte";
    import type { AnalysisResult } from "$lib/audio/AudioAnalyzer";

    interface Props {
        analysisResult: AnalysisResult | null;
    }

    let { analysisResult }: Props = $props();
</script>

<div
    class="w-full h-[400px] rounded-md overflow-hidden bg-transparent relative"
>
    <div id="spectrum-3d-container" class="w-full h-full">
        <Canvas
            createRenderer={(canvas) => {
                const renderer = new THREE.WebGLRenderer({
                    canvas,
                    antialias: true,
                    preserveDrawingBuffer: true,
                    alpha: true,
                });
                return renderer;
            }}
            toneMapping={THREE.AgXToneMapping}
        >
            <SpectrumScene {analysisResult} />
        </Canvas>
    </div>
</div>
