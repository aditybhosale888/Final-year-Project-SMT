import { useEffect } from 'react';

const interactiveSelector = 'button, a[href]';

export default function MagneticInteractions() {
  useEffect(() => {
    const moveWithPointer = (event) => {
      if (
        event.pointerType !== 'mouse' ||
        !window.matchMedia('(pointer: fine)').matches ||
        window.matchMedia('(prefers-reduced-motion: reduce)').matches ||
        !(event.target instanceof Element)
      ) {
        return;
      }

      const element = event.target.closest(interactiveSelector);
      if (
        !element ||
        element.hasAttribute('data-magnetic-component') ||
        element.hasAttribute('data-hold-to-confirm') ||
        element.disabled
      ) return;

      const rect = element.getBoundingClientRect();
      const x = Math.max(-6, Math.min(6, (event.clientX - rect.left - rect.width / 2) * 0.1));
      const y = Math.max(-6, Math.min(6, (event.clientY - rect.top - rect.height / 2) * 0.1));
      element.style.translate = `${x}px ${y}px`;
    };

    const resetPointer = (event) => {
      if (!(event.target instanceof Element)) return;
      const element = event.target.closest(interactiveSelector);
      if (
        !element ||
        element.hasAttribute('data-magnetic-component') ||
        element.hasAttribute('data-hold-to-confirm')
      ) return;
      if (event.relatedTarget instanceof Node && element.contains(event.relatedTarget)) return;
      element.style.translate = '0px 0px';
    };

    document.addEventListener('pointermove', moveWithPointer);
    document.addEventListener('pointerout', resetPointer);
    return () => {
      document.removeEventListener('pointermove', moveWithPointer);
      document.removeEventListener('pointerout', resetPointer);
    };
  }, []);

  return null;
}
