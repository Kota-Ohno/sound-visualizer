<script lang="ts">
    import { onMount, onDestroy } from "svelte";

    interface Props {
        volume?: number; // 0.0 to 1.0 (approximately)
    }

    let { volume = 0 }: Props = $props();

    let canvas: HTMLCanvasElement;
    let ctx: CanvasRenderingContext2D | null = null;
    let animationId: number;

    // Particle System
    interface Particle {
        x: number;
        y: number;
        size: number;
        speedY: number;
        speedX: number;
        opacity: number;
        life: number;
        maxLife: number;
    }

    let particles: Particle[] = [];
    const PARTICLE_COUNT = 40; // Reduced from 100

    function initParticles(width: number, height: number) {
        particles = [];
        for (let i = 0; i < PARTICLE_COUNT; i++) {
            particles.push(createParticle(width, height, true));
        }
    }

    function createParticle(w: number, h: number, randomY = false): Particle {
        return {
            x: Math.random() * w,
            y: randomY ? Math.random() * h : h + 10,
            size: Math.random() * 4 + 2, // Larger for bokeh (2-6px)
            speedY: Math.random() * 0.4 + 0.1, // Slower float
            speedX: (Math.random() - 0.5) * 0.3,
            opacity: Math.random() * 0.4 + 0.1, // Lower base opacity
            life: 0,
            maxLife: Math.random() * 300 + 200, // Longer life
        };
    }

    // Lightning System
    interface Lightning {
        points: { x: number; y: number }[];
        life: number;
        maxLife: number;
        color: string;
    }

    let lightnings: Lightning[] = [];

    function createLightning(w: number, h: number): Lightning {
        const xStart = Math.random() * w;
        const xEnd = xStart + (Math.random() - 0.5) * 400; // Zigzag range
        const points = [];
        let currX = xStart;
        let currY = 0;

        points.push({ x: currX, y: currY });

        while (currY < h) {
            currY += Math.random() * 50 + 20;
            currX += (Math.random() - 0.5) * 50;
            points.push({ x: currX, y: currY });
        }

        // Random neon color
        const colors = ["#00ffff", "#ff00ff", "#ffffff"];
        const color = colors[Math.floor(Math.random() * colors.length)];

        return {
            points,
            color,
            life: 10, // Short life
            maxLife: 10,
        };
    }

    onMount(() => {
        ctx = canvas.getContext("2d");
        resize();
        window.addEventListener("resize", resize);
        animate();

        return () => {
            window.removeEventListener("resize", resize);
            cancelAnimationFrame(animationId);
        };
    });

    function resize() {
        if (canvas) {
            canvas.width = window.innerWidth;
            canvas.height = window.innerHeight;
            initParticles(canvas.width, canvas.height);
        }
    }

    function animate() {
        animationId = requestAnimationFrame(animate);
        if (!ctx || !canvas) return;

        const w = canvas.width;
        const h = canvas.height;

        ctx.clearRect(0, 0, w, h);

        // Update and draw particles
        const energy = Math.max(0, Math.min(1, volume * 2));

        // Use 'lighter' composite for glowing effect
        ctx.globalCompositeOperation = "lighter";

        // Draw Particles
        for (let i = 0; i < particles.length; i++) {
            let p = particles[i];

            // Update
            p.y -= p.speedY * (1 + energy * 2);
            p.x += p.speedX + Math.sin(p.y * 0.005) * 0.3; // Gentle sway
            p.life++;

            if (p.life > p.maxLife || p.y < -50) {
                particles[i] = createParticle(w, h);
                p = particles[i];
            }

            // Draw Bokeh (Radial Gradient)
            const radius = p.size * (1 + energy * 0.5);
            const gradient = ctx.createRadialGradient(
                p.x,
                p.y,
                0,
                p.x,
                p.y,
                radius,
            );

            // Core is white, edges fade out
            const alpha = p.opacity * (1 - p.life / p.maxLife);
            gradient.addColorStop(0, `rgba(255, 255, 255, ${alpha})`);
            gradient.addColorStop(0.4, `rgba(255, 255, 255, ${alpha * 0.4})`);
            gradient.addColorStop(1, `rgba(255, 255, 255, 0)`);

            ctx.fillStyle = gradient;
            ctx.beginPath();
            ctx.arc(p.x, p.y, radius, 0, Math.PI * 2);
            ctx.fill();
        }

        // Handle Lightning
        // Trigger condition: High energy + Random chance
        if (energy > 0.7 && Math.random() < 0.015) {
            lightnings.push(createLightning(w, h));
        }

        // Draw Lightnings
        for (let i = lightnings.length - 1; i >= 0; i--) {
            const l = lightnings[i];
            l.life--;

            if (l.life <= 0) {
                lightnings.splice(i, 1);
                continue;
            }

            const opacity = l.life / l.maxLife;

            ctx.beginPath();
            ctx.moveTo(l.points[0].x, l.points[0].y);
            for (let j = 1; j < l.points.length; j++) {
                ctx.lineTo(l.points[j].x, l.points[j].y);
            }

            ctx.strokeStyle = l.color;
            ctx.lineWidth = 2 + Math.random() * 2;
            ctx.globalAlpha = opacity;
            ctx.shadowBlur = 10;
            ctx.shadowColor = l.color;
            ctx.stroke();

            ctx.shadowBlur = 0; // Reset
            ctx.globalAlpha = 1.0;
        }

        ctx.globalCompositeOperation = "source-over";
        ctx.globalAlpha = 1.0;
    }
</script>

<div class="background-container" style="--volume-energy: {volume * 50}px;">
    <!-- True Aurora Layers (More Visible) -->
    <div class="aurora-layer layer-1"></div>
    <div class="aurora-layer layer-2"></div>
    <div class="aurora-layer layer-3"></div>
    <div class="aurora-layer layer-4"></div>

    <!-- Particles -->
    <canvas bind:this={canvas} class="particles-canvas"></canvas>
</div>

<style>
    .background-container {
        position: fixed;
        top: 0;
        left: 0;
        width: 100vw;
        height: 100vh;
        z-index: -50;
        background-color: #050505;
        overflow: hidden;
        /* Global aurora opacity is now constant, not volume-dependent */
        --volume-opacity: 0.4;
    }

    /* Aurora Layers */
    .aurora-layer {
        position: absolute;
        top: -50%;
        left: -50%;
        width: 200%;
        height: 200%;
        filter: blur(80px); /* Slightly less blur for definition */
        mix-blend-mode: screen;
        opacity: var(--volume-opacity, 0.5);
        transition: opacity 0.1s ease-out;
    }

    .layer-1 {
        background: radial-gradient(
            ellipse at 50% 50%,
            hsla(var(--primary) / 0.7),
            /* Slightly reduced opacity */ transparent 50%
                /* Sharper drop-off */
        );
        animation: drift 25s infinite alternate ease-in-out;
    }

    .layer-2 {
        background: radial-gradient(
            ellipse at 70% 30%,
            hsla(var(--accent) / 0.6),
            /* Reduced opacity */ transparent 45%
        );
        animation: drift-reverse 30s infinite alternate-reverse ease-in-out;
    }

    .layer-3 {
        background: radial-gradient(
            ellipse at 30% 70%,
            hsla(220, 100%, 40%, 0.6),
            /* Changed to Deep Blue for contrast */ transparent 45%
        );
        animation: float 40s infinite linear;
    }

    .layer-4 {
        background: radial-gradient(
            ellipse at 80% 80%,
            hsla(190, 100%, 50%, 0.5),
            /* Slightly more Cyan */ transparent 40%
        );
        animation: float 35s infinite reverse linear;
    }

    .particles-canvas {
        position: absolute;
        top: 0;
        left: 0;
        width: 100%;
        height: 100%;
        pointer-events: none;
        mix-blend-mode: screen;
    }

    @keyframes drift {
        0% {
            transform: translate(0, 0) scale(1);
        }
        100% {
            transform: translate(10%, 15%) scale(1.1);
        }
    }

    @keyframes drift-reverse {
        0% {
            transform: translate(0, 0) rotate(0deg);
        }
        100% {
            transform: translate(-10%, -10%) rotate(10deg);
        }
    }

    @keyframes float {
        0% {
            transform: rotate(0deg) scale(1.2);
        }
        50% {
            transform: rotate(180deg) scale(1.5);
        }
        100% {
            transform: rotate(360deg) scale(1.2);
        }
    }
</style>
