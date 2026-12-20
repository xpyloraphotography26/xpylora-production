import React, { useEffect, useRef } from 'react';
import { useStudio } from '../lib/store';
import { getColomboToday } from '../lib/utils';

export const SEASONAL_MONTH_LABELS: Record<number, { en: string; si: string; effect: string }> = {
  1: { en: 'January', si: 'ජනවාරි', effect: 'New Year Gold Sparkles' },
  2: { en: 'February', si: 'පෙබරවාරි', effect: 'Soft Blossom Petals' },
  3: { en: 'March', si: 'මාර්තු', effect: 'Warm Golden Breeze' },
  4: { en: 'April', si: 'අප්‍රේල්', effect: 'Sinhala & Tamil Avurudu Petals' },
  5: { en: 'May', si: 'මැයි', effect: 'Vesak Glowing Lanterns (පහන් කූඩු)' },
  6: { en: 'June', si: 'ජූනි', effect: 'Poson Silver Moonlight' },
  7: { en: 'July', si: 'ජූලි', effect: 'Gentle Fireflies' },
  8: { en: 'August', si: 'අගෝස්තු', effect: 'Perahera Golden Embers' },
  9: { en: 'September', si: 'සැප්තැම්බර්', effect: 'Monsoon Mist Sparkles' },
  10: { en: 'October', si: 'ඔක්තෝබර්', effect: 'Golden Autumn Leaves' },
  11: { en: 'November', si: 'නොවැම්බර්', effect: 'Deepavali Warm Diya Glow' },
  12: { en: 'December', si: 'දෙසැම්බර්', effect: 'Winter Snowflakes' },
};

type ThemeKind =
  | 'sparkles'
  | 'blossom'
  | 'breeze'
  | 'avurudu'
  | 'vesak'
  | 'poson'
  | 'fireflies'
  | 'perahera'
  | 'mist'
  | 'leaves'
  | 'diya'
  | 'snow';

const MONTH_THEME: Record<number, ThemeKind> = {
  1: 'sparkles',
  2: 'blossom',
  3: 'breeze',
  4: 'avurudu',
  5: 'vesak',
  6: 'poson',
  7: 'fireflies',
  8: 'perahera',
  9: 'mist',
  10: 'leaves',
  11: 'diya',
  12: 'snow',
};

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  alpha: number;
  phase: number;
  rotation: number;
  rotSpeed: number;
  color: string;
}

function getColors(theme: ThemeKind): string[] {
  switch (theme) {
    case 'snow':
      return ['#FFFFFF', '#E2EEFF', '#CBD5E1'];
    case 'vesak':
      return ['#FCD34D', '#F59E0B', '#FB923C', '#FEF08A', '#F472B6'];
    case 'avurudu':
      return ['#FACC15', '#EF4444', '#F97316', '#E5CA95'];
    case 'blossom':
      return ['#FBCFE8', '#F9A8D4', '#FDE68A'];
    case 'poson':
      return ['#E2E8F0', '#F8FAFC', '#C7D2FE'];
    case 'fireflies':
      return ['#FDE047', '#BEF264', '#FEF08A'];
    case 'perahera':
      return ['#F59E0B', '#F97316', '#D3AF70'];
    case 'leaves':
      return ['#D97706', '#EA580C', '#D3AF70', '#FBBF24'];
    case 'diya':
      return ['#FDE047', '#FB923C', '#F59E0B'];
    case 'mist':
      return ['#BAE6FD', '#E2E8F0', '#CBD5E1'];
    case 'breeze':
      return ['#E5CA95', '#D3AF70', '#F7F2E9'];
    case 'sparkles':
    default:
      return ['#FDE68A', '#D3AF70', '#FFFFFF'];
  }
}

export const SeasonalEffects: React.FC = () => {
  const { seasonal } = useStudio();
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  const currentColomboMonth = Number(getColomboToday().split('-')[1]) || 12;
  const activeMonth =
    seasonal.mode === 'off'
      ? null
      : seasonal.mode === 'on'
      ? seasonal.preview_month || currentColomboMonth
      : currentColomboMonth;

  useEffect(() => {
    if (!activeMonth) return;
    if (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      return;
    }

    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const theme = MONTH_THEME[activeMonth] || 'snow';
    const colors = getColors(theme);
    let width = (canvas.width = window.innerWidth);
    let height = (canvas.height = window.innerHeight);

    const handleResize = () => {
      width = canvas.width = window.innerWidth;
      height = canvas.height = window.innerHeight;
    };
    window.addEventListener('resize', handleResize);

    const isMobile = width < 640;
    const baseCount =
      theme === 'vesak' ? 14 : theme === 'snow' ? 42 : theme === 'fireflies' ? 24 : 26;
    const count = isMobile ? Math.max(8, Math.round(baseCount * 0.35)) : baseCount;

    const particles: Particle[] = Array.from({ length: count }).map(() => {
      const goesUp = theme === 'vesak' || theme === 'perahera' || theme === 'diya';
      return {
        x: Math.random() * width,
        y: Math.random() * height,
        vx: (Math.random() - 0.5) * (theme === 'breeze' ? 1.1 : 0.45),
        vy: goesUp ? -(0.3 + Math.random() * 0.55) : 0.35 + Math.random() * 0.85,
        size:
          theme === 'vesak'
            ? 8 + Math.random() * 7
            : theme === 'snow'
            ? 1.5 + Math.random() * 3
            : theme === 'leaves' || theme === 'avurudu' || theme === 'blossom'
            ? 3.5 + Math.random() * 4
            : 1.8 + Math.random() * 2.5,
        alpha: isMobile ? 0.14 + Math.random() * 0.22 : 0.25 + Math.random() * 0.5,
        phase: Math.random() * Math.PI * 2,
        rotation: Math.random() * Math.PI * 2,
        rotSpeed: (Math.random() - 0.5) * 0.025,
        color: colors[Math.floor(Math.random() * colors.length)],
      };
    });

    let rafId = 0;
    let tick = 0;

    const drawVesakLantern = (p: Particle) => {
      ctx.save();
      ctx.translate(p.x, p.y);
      ctx.globalAlpha = p.alpha * (0.75 + 0.25 * Math.sin(tick * 0.03 + p.phase));

      // Soft ambient glow
      const glow = ctx.createRadialGradient(0, 0, 1, 0, 0, p.size * 2.2);
      glow.addColorStop(0, p.color);
      glow.addColorStop(1, 'rgba(255,200,80,0)');
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(0, 0, p.size * 2.2, 0, Math.PI * 2);
      ctx.fill();

      // Octagonal paper lantern body
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.moveTo(0, -p.size);
      ctx.lineTo(p.size * 0.72, -p.size * 0.25);
      ctx.lineTo(p.size * 0.72, p.size * 0.35);
      ctx.lineTo(0, p.size * 0.85);
      ctx.lineTo(-p.size * 0.72, p.size * 0.35);
      ctx.lineTo(-p.size * 0.72, -p.size * 0.25);
      ctx.closePath();
      ctx.fill();

      // Delicate bottom tassels (රැලි)
      ctx.strokeStyle = p.color;
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(-p.size * 0.25, p.size * 0.75);
      ctx.lineTo(-p.size * 0.25, p.size * 1.45);
      ctx.moveTo(0, p.size * 0.85);
      ctx.lineTo(0, p.size * 1.65);
      ctx.moveTo(p.size * 0.25, p.size * 0.75);
      ctx.lineTo(p.size * 0.25, p.size * 1.45);
      ctx.stroke();

      ctx.restore();
    };

    const draw = () => {
      tick += 1;
      ctx.clearRect(0, 0, width, height);

      for (const p of particles) {
        p.x += p.vx + Math.sin(tick * 0.015 + p.phase) * 0.25;
        p.y += p.vy;
        p.rotation += p.rotSpeed;

        if (p.vy > 0 && p.y > height + 24) {
          p.y = -20;
          p.x = Math.random() * width;
        }
        if (p.vy < 0 && p.y < -30) {
          p.y = height + 20;
          p.x = Math.random() * width;
        }
        if (p.x > width + 24) p.x = -20;
        if (p.x < -24) p.x = width + 20;

        if (theme === 'vesak') {
          drawVesakLantern(p);
        } else if (theme === 'leaves' || theme === 'avurudu' || theme === 'blossom') {
          ctx.save();
          ctx.translate(p.x, p.y);
          ctx.rotate(p.rotation);
          ctx.globalAlpha = p.alpha;
          ctx.fillStyle = p.color;
          ctx.beginPath();
          ctx.ellipse(0, 0, p.size, p.size * 0.52, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        } else if (theme === 'fireflies' || theme === 'sparkles' || theme === 'diya' || theme === 'perahera') {
          const pulse = 0.45 + 0.55 * Math.sin(tick * 0.045 + p.phase);
          ctx.save();
          ctx.globalAlpha = p.alpha * pulse;
          const g = ctx.createRadialGradient(p.x, p.y, 0.5, p.x, p.y, p.size * 3.2);
          g.addColorStop(0, p.color);
          g.addColorStop(1, 'rgba(255,255,255,0)');
          ctx.fillStyle = g;
          ctx.beginPath();
          ctx.arc(p.x, p.y, p.size * 3.2, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        } else {
          // snow, poson, breeze, mist
          ctx.save();
          ctx.globalAlpha = p.alpha;
          ctx.fillStyle = p.color;
          ctx.beginPath();
          ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        }
      }

      rafId = window.requestAnimationFrame(draw);
    };

    rafId = window.requestAnimationFrame(draw);
    return () => {
      window.cancelAnimationFrame(rafId);
      window.removeEventListener('resize', handleResize);
    };
  }, [activeMonth]);

  if (!activeMonth) return null;

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="fixed inset-0 z-30 pointer-events-none no-print"
    />
  );
};
