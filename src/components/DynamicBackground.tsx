import { useEffect, useRef } from 'react';

interface DynamicBackgroundProps {
  burstTrigger?: number;
}

interface AmbientParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  baseAlpha: number;
  phase: number;
  phaseSpeed: number;
  color: string;
  kind: 'ember' | 'bokeh';
}

interface BurstParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  alpha: number;
  decay: number;
  color: string;
}

const EMBER_COLORS = ['#f8d89c', '#f3c16f', '#ffe8be', '#e7a955', '#fff5e0'];
const BOKEH_COLORS = ['rgba(246, 204, 128, 0.16)', 'rgba(255, 232, 186, 0.12)', 'rgba(222, 166, 88, 0.14)'];

export const DynamicBackground = ({ burstTrigger = 0 }: DynamicBackgroundProps) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const spawnBurstRef = useRef<(() => void) | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let animationFrameId = 0;
    let width = window.innerWidth;
    let height = window.innerHeight;
    let ambient: AmbientParticle[] = [];
    const bursts: BurstParticle[] = [];

    const createAmbient = (randomY: boolean): AmbientParticle => {
      const isBokeh = Math.random() < 0.22;
      return {
        x: Math.random() * width,
        y: randomY ? Math.random() * height : height + 20 + Math.random() * 80,
        vx: (Math.random() - 0.5) * (isBokeh ? 0.18 : 0.32),
        vy: -(Math.random() * (isBokeh ? 0.22 : 0.55) + 0.15),
        radius: isBokeh ? Math.random() * 24 + 14 : Math.random() * 2.2 + 0.8,
        baseAlpha: isBokeh ? Math.random() * 0.25 + 0.12 : Math.random() * 0.65 + 0.25,
        phase: Math.random() * Math.PI * 2,
        phaseSpeed: Math.random() * 0.025 + 0.008,
        color: isBokeh
          ? BOKEH_COLORS[Math.floor(Math.random() * BOKEH_COLORS.length)]
          : EMBER_COLORS[Math.floor(Math.random() * EMBER_COLORS.length)],
        kind: isBokeh ? 'bokeh' : 'ember',
      };
    };

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      width = window.innerWidth;
      height = window.innerHeight;
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    const init = () => {
      ambient = [];
      const count = Math.min(72, Math.max(36, Math.floor((width * height) / 26000)));
      for (let i = 0; i < count; i++) {
        ambient.push(createAmbient(true));
      }
    };

    spawnBurstRef.current = () => {
      const cx = width * 0.5;
      const cy = height * 0.48;
      for (let i = 0; i < 64; i++) {
        const angle = (Math.PI * 2 * i) / 64 + (Math.random() - 0.5) * 0.2;
        const speed = Math.random() * 4.2 + 1.4;
        bursts.push({
          x: cx + (Math.random() - 0.5) * 30,
          y: cy + (Math.random() - 0.5) * 30,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed - 0.8,
          size: Math.random() * 2.8 + 1.1,
          alpha: 0.95,
          decay: Math.random() * 0.012 + 0.008,
          color: EMBER_COLORS[Math.floor(Math.random() * EMBER_COLORS.length)],
        });
      }
    };

    const animate = () => {
      ctx.clearRect(0, 0, width, height);

      for (let i = 0; i < ambient.length; i++) {
        const p = ambient[i];
        p.phase += p.phaseSpeed;
        p.x += p.vx + Math.sin(p.phase) * (p.kind === 'bokeh' ? 0.12 : 0.22);
        p.y += p.vy;

        if (p.y < -p.radius * 2) {
          ambient[i] = createAmbient(false);
          continue;
        }
        if (p.x < -p.radius * 2) p.x = width + p.radius;
        if (p.x > width + p.radius * 2) p.x = -p.radius;

        const twinkle = 0.55 + 0.45 * Math.sin(p.phase * 1.4);

        if (p.kind === 'bokeh') {
          const grad = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, p.radius);
          grad.addColorStop(0, p.color);
          grad.addColorStop(1, 'rgba(246, 204, 128, 0)');
          ctx.save();
          ctx.globalAlpha = p.baseAlpha * twinkle;
          ctx.fillStyle = grad;
          ctx.beginPath();
          ctx.arc(p.x, p.y, p.radius, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        } else {
          ctx.save();
          ctx.globalAlpha = p.baseAlpha * twinkle;
          ctx.shadowBlur = 10;
          ctx.shadowColor = p.color;
          ctx.fillStyle = p.color;
          ctx.beginPath();
          ctx.arc(p.x, p.y, p.radius, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        }
      }

      for (let i = bursts.length - 1; i >= 0; i--) {
        const b = bursts[i];
        b.vx *= 0.975;
        b.vy = b.vy * 0.975 + 0.035;
        b.x += b.vx;
        b.y += b.vy;
        b.alpha -= b.decay;

        if (b.alpha <= 0) {
          bursts.splice(i, 1);
          continue;
        }

        ctx.save();
        ctx.globalAlpha = b.alpha;
        ctx.shadowBlur = 12;
        ctx.shadowColor = b.color;
        ctx.fillStyle = b.color;
        ctx.beginPath();
        ctx.arc(b.x, b.y, b.size, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      animationFrameId = requestAnimationFrame(animate);
    };

    resize();
    init();
    animate();
    window.addEventListener('resize', resize);

    return () => {
      spawnBurstRef.current = null;
      window.removeEventListener('resize', resize);
      cancelAnimationFrame(animationFrameId);
    };
  }, []);

  useEffect(() => {
    if (burstTrigger > 0) {
      spawnBurstRef.current?.();
    }
  }, [burstTrigger]);

  return <canvas ref={canvasRef} className="absolute inset-0 pointer-events-none" />;
};
