<script lang="ts">
    import { onMount, onDestroy } from "svelte";

    export let volume = 0; // 0.0 to 1.0 (approximately)
    export let bass = 0; // 0.0 - 1.0 (Low frequency energy)
    export let treble = 0; // 0.0 - 1.0 (High frequency energy)

    let canvas: HTMLCanvasElement;
    let ctx: CanvasRenderingContext2D | null = null;
    let animationId: number;

    // Particle System
    let particles: Particle[] = [];
    const PARTICLE_COUNT = 40; // Reduced from 100

    class Particle {
        x: number;
        y: number;
        vx: number;
        vy: number;
        size: number;
        baseSize: number;
        color: string;
        life: number;
        maxLife: number;

        constructor(w: number, h: number) {
            this.x = Math.random() * w;
            this.y = Math.random() * h;
            this.vx = (Math.random() - 0.5) * 0.5;
            this.vy = (Math.random() - 0.5) * 0.5;
            this.baseSize = Math.random() * 3 + 1;
            this.size = this.baseSize;
            this.color = `hsl(${Math.random() * 60 + 180}, 100%, 70%)`; // Cyan to Blue
            this.maxLife = Math.random() * 200 + 100;
            this.life = Math.random() * this.maxLife;
        }

        update(w: number, h: number, energy: number, bassEnergy: number) {
            // Bass Reaction: Pulse size and push away from center
            let speedMultiplier = 1;
            if (bassEnergy > 0.4) {
                this.size = this.baseSize * (1 + bassEnergy * 2); // Pulse
                speedMultiplier = 1 + bassEnergy * 3;

                // Slight repulsion from center on strong bass
                const dx = this.x - w / 2;
                const dy = this.y - h / 2;
                const dist = Math.sqrt(dx * dx + dy * dy);
                if (dist > 0) {
                    this.vx += (dx / dist) * 0.05 * bassEnergy;
                    this.vy += (dy / dist) * 0.05 * bassEnergy;
                }
            } else {
                this.size = this.baseSize + this.baseSize * energy;
            }

            this.x += this.vx * speedMultiplier;
            this.y += this.vy * speedMultiplier;

            if (this.x < 0 || this.x > w || this.y < 0 || this.y > h) {
                // Reset to random position when off screen
                this.x = Math.random() * w;
                this.y = Math.random() * h;
                this.vx = (Math.random() - 0.5) * 0.5;
                this.vy = (Math.random() - 0.5) * 0.5;
            }

            this.life--;
            if (this.life <= 0) {
                this.life = this.maxLife;
                this.x = Math.random() * w;
                this.y = Math.random() * h;
            }
        }

        draw(ctx: CanvasRenderingContext2D, trebleEnergy: number) {
            const opacity = (this.life / this.maxLife) * 0.5;

            // Treble Reaction: Sparkle (increase opacity and add glow)
            const sparkle = trebleEnergy > 0.3 ? trebleEnergy * 0.8 : 0;

            ctx.beginPath();
            // Create soft glow (bokeh)
            const gradient = ctx.createRadialGradient(
                this.x,
                this.y,
                0,
                this.x,
                this.y,
                this.size * 2,
            );
            gradient.addColorStop(0, this.color);
            gradient.addColorStop(1, "transparent");

            ctx.fillStyle = gradient;
            ctx.globalAlpha = Math.min(1, opacity + sparkle);
            ctx.arc(this.x, this.y, this.size * 2, 0, Math.PI * 2);
            ctx.fill();
            ctx.globalAlpha = 1.0;
        }
    }

    function initParticles(width: number, height: number) {
        particles = [];
        for (let i = 0; i < PARTICLE_COUNT; i++) {
            particles.push(new Particle(width, height));
        }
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
        const startX = Math.random() * w;
        const points = [{ x: startX, y: 0 }];
        let currentX = startX;
        let currentY = 0;

        while (currentY < h) {
            currentX += (Math.random() - 0.5) * 50;
            currentY += Math.random() * 30 + 10;
            points.push({ x: currentX, y: currentY });
        }

        const colors = ["#00ffff", "#ff00ff", "#ffffff"];
        return {
            points,
            color: colors[Math.floor(Math.random() * colors.length)],
            life: 20,
            maxLife: 20,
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
        particles.forEach((p) => {
            p.update(w, h, energy, bass);
            if (ctx) p.draw(ctx, treble);
        });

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
