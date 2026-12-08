interface SphereTag {
  el: HTMLElement;
  x: number;
  y: number;
  z: number;
}

export function initTagSphere(): void {
  const container = document.getElementById('skills-sphere');
  if (!container) return;

  const tagEls = Array.from(
    container.querySelectorAll<HTMLElement>('[data-sphere-tag]')
  );
  if (tagEls.length === 0) return;

  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const coarsePointer = window.matchMedia('(pointer: coarse)').matches;
  const isMobile = window.innerWidth < 768 || coarsePointer;

  const count = tagEls.length;
  const goldenAngle = Math.PI * (3 - Math.sqrt(5));

  const tags: SphereTag[] = tagEls.map((el, i) => {
    const y = 1 - (i / Math.max(count - 1, 1)) * 2;
    const radiusAtY = Math.sqrt(Math.max(0, 1 - y * y));
    const theta = goldenAngle * i;
    return {
      el,
      x: Math.cos(theta) * radiusAtY,
      y,
      z: Math.sin(theta) * radiusAtY,
    };
  });

  let radius = Math.min(container.clientWidth, container.clientHeight) * 0.36;
  const updateRadius = () => {
    radius = Math.max(
      95,
      Math.min(container.clientWidth, container.clientHeight) * 0.36
    );
  };
  updateRadius();

  const render = () => {
    for (const tag of tags) {
      const px = tag.x * radius;
      const py = tag.y * radius;
      const depth = (tag.z + 1) * 0.5; // 0 (back) .. 1 (front)
      const scale = 0.72 + depth * 0.36;
      const opacity = 0.34 + depth * 0.66;
      const zIndex = Math.round(depth * 100);

      tag.el.style.transform = `translate3d(-50%, -50%, 0) translate3d(${px.toFixed(1)}px, ${py.toFixed(1)}px, 0) scale(${scale.toFixed(3)})`;
      tag.el.style.opacity = opacity.toFixed(2);
      tag.el.style.zIndex = String(zIndex);
    }
  };

  // Apply slight initial tilt so Fibonacci distribution looks balanced immediately
  const rotate = (ax: number, ay: number) => {
    const cosX = Math.cos(ax);
    const sinX = Math.sin(ax);
    const cosY = Math.cos(ay);
    const sinY = Math.sin(ay);

    for (const tag of tags) {
      const y1 = tag.y * cosX - tag.z * sinX;
      const z1 = tag.y * sinX + tag.z * cosX;
      const x2 = tag.x * cosY + z1 * sinY;
      const z2 = -tag.x * sinY + z1 * cosY;

      tag.x = x2;
      tag.y = y1;
      tag.z = z2;
    }
  };

  rotate(0.25, 0.35);
  render();

  const ro = new ResizeObserver(() => {
    updateRadius();
    render();
  });
  ro.observe(container);

  if (reducedMotion) return;

  let speedX = 0.0022;
  let speedY = 0.0055;
  let isPausedByHover = false;

  if (!isMobile) {
    container.addEventListener(
      'pointermove',
      (e) => {
        const rect = container.getBoundingClientRect();
        const nx = (e.clientX - rect.left) / rect.width - 0.5;
        const ny = (e.clientY - rect.top) / rect.height - 0.5;
        speedY = nx * 0.022;
        speedX = -ny * 0.018;
      },
      { passive: true }
    );

    container.addEventListener('pointerleave', () => {
      speedX = 0.0022;
      speedY = 0.0055;
    });
  }

  tagEls.forEach((el) => {
    el.addEventListener('mouseenter', () => {
      isPausedByHover = true;
    });
    el.addEventListener('mouseleave', () => {
      isPausedByHover = false;
    });
    el.addEventListener('focus', () => {
      isPausedByHover = true;
    });
    el.addEventListener('blur', () => {
      isPausedByHover = false;
    });
  });

  let isVisible = false;
  let rafId = 0;

  const tick = () => {
    if (document.hidden || !isVisible) {
      rafId = 0;
      return;
    }
    if (!isPausedByHover) {
      rotate(speedX, speedY);
      render();
    }
    rafId = requestAnimationFrame(tick);
  };

  const sync = () => {
    if (!document.hidden && isVisible) {
      if (!rafId) rafId = requestAnimationFrame(tick);
    } else if (rafId) {
      cancelAnimationFrame(rafId);
      rafId = 0;
    }
  };

  const io = new IntersectionObserver(
    (entries) => {
      isVisible = entries[0]?.isIntersecting ?? false;
      sync();
    },
    { threshold: 0.05 }
  );
  io.observe(container);
  document.addEventListener('visibilitychange', sync);
}
