import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import VanillaTilt from 'vanilla-tilt';

gsap.registerPlugin(ScrollTrigger);

export function initAnimations(): void {
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const coarsePointer = window.matchMedia('(pointer: coarse)').matches;
  const smallScreen = window.innerWidth < 768;
  const lowCores =
    typeof navigator.hardwareConcurrency === 'number' && navigator.hardwareConcurrency <= 4;
  const disableTilt = reducedMotion || coarsePointer || smallScreen || lowCores;

  // 3D tilt on project cards (desktop & non-low-power only)
  if (!disableTilt) {
    const tiltCards = Array.from(
      document.querySelectorAll<HTMLElement>('[data-tilt-card]')
    );
    if (tiltCards.length > 0) {
      VanillaTilt.init(tiltCards, {
        max: 5,
        speed: 450,
        perspective: 1100,
        scale: 1.01,
        glare: false,
      });
    }
  }

  if (reducedMotion) return;

  // Smooth scroll-in with slight perspective rotation
  const sections = gsap.utils.toArray<HTMLElement>('[data-gsap-section]');
  sections.forEach((section) => {
    gsap.from(section, {
      opacity: 0,
      y: 22,
      rotationX: 2.5,
      transformPerspective: 950,
      transformOrigin: 'center top',
      duration: 0.55,
      ease: 'power2.out',
      clearProps: 'transform,opacity',
      scrollTrigger: {
        trigger: section,
        start: 'top 88%',
        once: true,
      },
    });
  });

  // Stagger stats cards gently
  const statCards = gsap.utils.toArray<HTMLElement>('[data-gsap-stat]');
  if (statCards.length > 0) {
    gsap.from(statCards, {
      opacity: 0,
      y: 14,
      rotationX: 3,
      transformPerspective: 800,
      duration: 0.45,
      stagger: 0.06,
      ease: 'power2.out',
      clearProps: 'transform,opacity',
      scrollTrigger: {
        trigger: statCards[0],
        start: 'top 90%',
        once: true,
      },
    });
  }
}
