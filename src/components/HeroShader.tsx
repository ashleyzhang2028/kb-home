import {Shader, MeshGradient, SimplexNoise, Aurora, Sparkle, Vignette, CursorTrail} from 'shaders/react';
import {useEffect, useRef, useState, type CSSProperties} from 'react';

// Base layer: a CSS gradient that every browser shows.
const baseFrame: CSSProperties = {
  position: 'absolute',
  inset: 0,
  borderRadius: 'var(--radius-container)',
  overflow: 'hidden',
};

const LIGHT_GRADIENT = 'linear-gradient(160deg, #EAF3FF 0%, #F3EEF5 45%, #FFE9BF 100%)';
const DARK_GRADIENT = 'linear-gradient(160deg, #120E26 0%, #1E1430 50%, #2A1A08 100%)';

const shaderFrame: CSSProperties = {
  position: 'absolute',
  inset: 0,
};

// Light mode is pure CSS (no WebGPU canvas, so nothing can paint dark over it).
const LIGHT_BLOBS: {color: string; size: number; left: string; top: string; dx: number; dy: number; duration: number}[] = [
  {color: 'rgba(159, 205, 255, 0.55)', size: 420, left: '-8%', top: '-20%', dx: 60, dy: 40, duration: 16000},
  {color: 'rgba(255, 214, 150, 0.55)', size: 380, left: '60%', top: '40%', dx: -70, dy: -30, duration: 19000},
  {color: 'rgba(170, 232, 216, 0.4)', size: 300, left: '25%', top: '-10%', dx: 40, dy: 60, duration: 22000},
];

const LIGHT_SPARKLES: {left: string; top: string; delay: number}[] = [
  {left: '12%', top: '22%', delay: 0},
  {left: '28%', top: '70%', delay: 1.2},
  {left: '46%', top: '18%', delay: 2.4},
  {left: '62%', top: '64%', delay: 0.6},
  {left: '78%', top: '28%', delay: 1.8},
  {left: '88%', top: '76%', delay: 3},
  {left: '36%', top: '44%', delay: 2},
  {left: '70%', top: '10%', delay: 3.6},
];

/**
 * HeroShader takes the effective scheme (user choice, or OS preference while
 * in 'system' mode) resolved by App — always matching what the user sees.
 */
export default function HeroShader({
  scheme,
}: {
  scheme: 'light' | 'dark';
}) {
  const frameRef = useRef<HTMLDivElement>(null);
  const [reduced, setReduced] = useState(
    () => window.matchMedia('(prefers-reduced-motion: reduce)').matches,
  );

  // Track the OS "reduce motion" preference live.
  useEffect(() => {
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    const onChange = () => setReduced(mq.matches);
    mq.addEventListener?.('change', onChange);
    return () => mq.removeEventListener?.('change', onChange);
  }, []);

  // Light-mode motion via the Web Animations API. Skipped under reduced-motion.
  useEffect(() => {
    const frame = frameRef.current;
    if (scheme !== 'light' || !frame) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

    const anims: Animation[] = [];
    frame.querySelectorAll<HTMLElement>('[data-drift]').forEach((el) => {
      const dx = Number(el.dataset.dx);
      const dy = Number(el.dataset.dy);
      const duration = Number(el.dataset.duration);
      anims.push(
        el.animate(
          [
            {transform: 'translate(0, 0) scale(1)'},
            {transform: `translate(${dx}px, ${dy}px) scale(1.12)`},
            {transform: 'translate(0, 0) scale(1)'},
          ],
          {duration, iterations: Infinity, easing: 'ease-in-out'},
        ),
      );
    });
    frame.querySelectorAll<HTMLElement>('[data-twinkle]').forEach((el) => {
      anims.push(
        el.animate(
          [{opacity: 0}, {opacity: 1, offset: 0.5}, {opacity: 0}],
          {
            duration: 4200,
            delay: Number(el.dataset.delay) * 1000,
            iterations: Infinity,
            easing: 'ease-in-out',
          },
        ),
      );
    });
    const base = frame.animate(
      [
        {backgroundPosition: '0% 30%'},
        {backgroundPosition: '100% 70%'},
        {backgroundPosition: '40% 0%'},
        {backgroundPosition: '0% 30%'},
      ],
      {duration: 24000, iterations: Infinity, easing: 'ease-in-out'},
    );
    anims.push(base);
    return () => anims.forEach((a) => a.cancel());
  }, [scheme]);

  if (scheme === 'light') {
    return (
      <div
        ref={frameRef}
        style={{
          ...baseFrame,
          backgroundImage: LIGHT_GRADIENT,
          backgroundSize: '260% 260%',
        }}>
        {LIGHT_BLOBS.map((b, i) => (
          <div
            key={`blob-${i}`}
            data-drift
            data-dx={b.dx}
            data-dy={b.dy}
            data-duration={b.duration}
            style={{
              position: 'absolute',
              left: b.left,
              top: b.top,
              width: b.size,
              height: b.size,
              borderRadius: '50%',
              background: `radial-gradient(circle, ${b.color} 0%, transparent 70%)`,
              filter: 'blur(8px)',
              pointerEvents: 'none',
            }}
          />
        ))}
        {LIGHT_SPARKLES.map((s, i) => (
          <div
            key={`spark-${i}`}
            data-twinkle
            data-delay={s.delay}
            style={{
              position: 'absolute',
              left: s.left,
              top: s.top,
              width: 10,
              height: 10,
              borderRadius: '50%',
              background: 'radial-gradient(circle, #FFFFFF 0%, rgba(255,255,255,0) 70%)',
              boxShadow: '0 0 12px 4px rgba(255, 233, 191, 0.9)',
              opacity: 0,
              pointerEvents: 'none',
            }}
          />
        ))}
      </div>
    );
  }

  return (
    <div
      ref={frameRef}
      style={{...baseFrame, backgroundImage: DARK_GRADIENT}}>
      {/* Reduced motion: the shader package has no built-in guard, so the
          dark stage falls back to the same static gradient. */}
      {reduced ? null : (
        <Shader key={scheme} style={shaderFrame}>
        <MeshGradient
          colorA="#120E26"
          colorB="#2A1A08"
          colorSpace="oklab"
          speed={0.35}
        />
        <Aurora
          colorA="#3B2E8C"
          colorB="#F5C86B"
          colorC="#7FD4C4"
          colorSpace="oklab"
          intensity={70}
          curtainCount={4}
          speed={1.5}
          waviness={110}
          rayDensity={30}
          height={110}
          center={{x: 0.5, y: 0}}
          seed={7}
          opacity={0.75}
        />
        <SimplexNoise
          scale={3}
          speed={0.5}
          opacity={0.14}
          blendMode="softLight"
        />
        <Sparkle
          size={205}
          intensity={12}
          threshold={0.25}
          rayLength={6}
          colorize={0.5}
          speed={1}
          seed={3}
          opacity={0.7}
        />
        <Vignette radius={0.45} falloff={0.5} intensity={0.5} />
        <CursorTrail
          colorA="#FFD98E"
          colorB="#F5A93B"
          radius={0.3}
          length={0.4}
          opacity={0.45}
          blendMode="screen"
        />
        </Shader>
      )}
    </div>
  );
}
