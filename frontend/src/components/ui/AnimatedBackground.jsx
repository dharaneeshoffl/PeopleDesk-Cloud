
import { useEffect, useRef } from "react";

export default function AnimatedBackground({
  particleCount = 65,
  connectionDistance = 150,
  speed = 0.7,
  opacity = 0.8,
  color = "45, 212, 191",
}) {
  const canvasRef = useRef(null);

  useEffect(() => {
    const canvas = canvasRef.current;

    if (!canvas) return;

    const ctx = canvas.getContext("2d");

    if (!ctx) return;

    let width = 0;
    let height = 0;
    let particles = [];
    let animationId = null;
    let lastTime = 0;

    const reducedMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)"
    );

    // Create particles

    function createParticles() {
      particles = Array.from(
        { length: particleCount },
        () => ({
          x: Math.random() * width,
          y: Math.random() * height,

          vx: (Math.random() - 0.5) * speed,
          vy: (Math.random() - 0.5) * speed,

          radius: Math.random() * 1.4 + 0.6,
        })
      );
    }

    // Resize canvas

    function resize() {
      const rect = canvas.getBoundingClientRect();

      width = rect.width;
      height = rect.height;

      const dpr = Math.min(
        window.devicePixelRatio || 1,
        2
      );

      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);

      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      createParticles();
    }

    // Update particle positions

    function updateParticles(delta) {
      particles.forEach((particle) => {
        particle.x += particle.vx * delta;
        particle.y += particle.vy * delta;

        if (
          particle.x < 0 ||
          particle.x > width
        ) {
          particle.vx *= -1;

          particle.x = Math.max(
            0,
            Math.min(width, particle.x)
          );
        }

        if (
          particle.y < 0 ||
          particle.y > height
        ) {
          particle.vy *= -1;

          particle.y = Math.max(
            0,
            Math.min(height, particle.y)
          );
        }
      });
    }

    // Draw moving lines

    function drawLines() {
      for (let i = 0; i < particles.length; i++) {
        for (
          let j = i + 1;
          j < particles.length;
          j++
        ) {
          const first = particles[i];
          const second = particles[j];

          const distance = Math.hypot(
            first.x - second.x,
            first.y - second.y
          );

          if (distance < connectionDistance) {
            const lineOpacity =
              (1 - distance / connectionDistance) *
              0.45;

            ctx.beginPath();

            ctx.moveTo(first.x, first.y);
            ctx.lineTo(second.x, second.y);

            ctx.strokeStyle =
              `rgba(${color}, ${lineOpacity})`;

            ctx.lineWidth = 0.8;

            ctx.stroke();
          }
        }
      }
    }

    // Draw glowing dots

    function drawParticles() {
      particles.forEach((particle) => {
        ctx.beginPath();

        ctx.arc(
          particle.x,
          particle.y,
          particle.radius,
          0,
          Math.PI * 2
        );

        ctx.fillStyle = `rgba(${color}, 0.85)`;

        ctx.shadowBlur = 8;
        ctx.shadowColor = `rgb(${color})`;

        ctx.fill();

        ctx.shadowBlur = 0;
      });
    }

    // Draw complete animation

    function draw() {
      ctx.clearRect(0, 0, width, height);

      drawLines();
      drawParticles();
    }

    // Animation loop

    function animate(timestamp) {
      const delta = lastTime
        ? Math.min(
            (timestamp - lastTime) / 16.67,
            2
          )
        : 1;

      lastTime = timestamp;

      updateParticles(delta);

      draw();

      animationId =
        requestAnimationFrame(animate);
    }

    // Stop animation

    function stopAnimation() {
      if (animationId !== null) {
        cancelAnimationFrame(animationId);
        animationId = null;
      }

      lastTime = 0;
    }

    // Start animation

    function startAnimation() {
      stopAnimation();

      resize();

      if (!width || !height) return;

      draw();

      if (
        !reducedMotion.matches &&
        !document.hidden
      ) {
        animationId =
          requestAnimationFrame(animate);
      }
    }

    // Pause when browser tab is hidden

    function handleVisibility() {
      if (document.hidden) {
        stopAnimation();
      } else {
        startAnimation();
      }
    }

    const observer = new ResizeObserver(
      startAnimation
    );

    observer.observe(canvas);

    reducedMotion.addEventListener(
      "change",
      startAnimation
    );

    document.addEventListener(
      "visibilitychange",
      handleVisibility
    );

    startAnimation();

    // Cleanup

    return () => {
      stopAnimation();

      observer.disconnect();

      reducedMotion.removeEventListener(
        "change",
        startAnimation
      );

      document.removeEventListener(
        "visibilitychange",
        handleVisibility
      );
    };
  }, [
    particleCount,
    connectionDistance,
    speed,
    color,
  ]);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      style={{ opacity }}
      className="pointer-events-none absolute inset-0 z-0 h-full w-full"
    />
  );
}
