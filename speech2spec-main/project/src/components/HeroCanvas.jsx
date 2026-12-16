// src/components/HeroCanvas.jsx
import { useEffect, useRef } from "react";

const HeroCanvas = () => {
  const canvasRef = useRef(null);
  const animRef   = useRef(null);
  const tRef      = useRef(0);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");

    const resize = () => {
      canvas.width  = canvas.offsetWidth;
      canvas.height = canvas.offsetHeight;
    };
    resize();
    window.addEventListener("resize", resize);

    const drawButterfly = (cx, cy, t) => {
      const isMobile = canvas.width < 768;
      // Scale down on mobile so wings fit nicely in the smaller viewport
      const scale  = isMobile ? 0.55 : 1;
      const LINES  = isMobile ? 24 : 32;

      for (let i = 0; i < LINES; i++) {
        const frac = i / LINES;
        const rx   = (80 + i * 5.5) * scale;
        const ry   = (30 + i * 2.2) * scale;

        [-1, 1].forEach((dir) => {
          const angle = t * 0.35 * dir + frac * Math.PI * 0.12 * dir;
          const hue   = 170 + frac * 40;
          const sat   = 90  + frac * 10;
          const lgt   = 50  + frac * 10;
          ctx.beginPath();
          ctx.save();
          ctx.translate(cx, cy);
          ctx.rotate(angle);
          ctx.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2);
          ctx.strokeStyle = `hsla(${hue},${sat}%,${lgt}%,0.55)`;
          ctx.lineWidth   = 0.85;
          ctx.stroke();
          ctx.restore();
        });
      }
    };

    const animate = () => {
      tRef.current += 0.013;
      const t = tRef.current;
      const W = canvas.width, H = canvas.height;
      ctx.clearRect(0, 0, W, H);
      drawButterfly(W / 2, H / 2, t);
      animRef.current = requestAnimationFrame(animate);
    };
    animate();

    return () => {
      cancelAnimationFrame(animRef.current);
      window.removeEventListener("resize", resize);
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      style={{ position: "absolute", inset: 0, width: "100%", height: "100%", pointerEvents: "none" }}
    />
  );
};

export default HeroCanvas;
