import { m, useReducedMotion } from 'framer-motion';

export default function MagneticButton({ children, onPointerMove, onPointerLeave, ...props }) {
  const reduceMotion = useReducedMotion();

  const handlePointerMove = (event) => {
    const element = event.currentTarget;
    if (
      event.pointerType !== 'mouse' ||
      !window.matchMedia('(pointer: fine)').matches ||
      reduceMotion
    ) {
      element.style.translate = '0px 0px';
      onPointerMove?.(event);
      return;
    }

    const rect = element.getBoundingClientRect();
    const x = Math.max(-6, Math.min(6, (event.clientX - rect.left - rect.width / 2) * 0.12));
    const y = Math.max(-6, Math.min(6, (event.clientY - rect.top - rect.height / 2) * 0.12));
    element.style.translate = `${x}px ${y}px`;
    onPointerMove?.(event);
  };

  const handlePointerLeave = (event) => {
    event.currentTarget.style.translate = '0px 0px';
    onPointerLeave?.(event);
  };

  return (
    <m.button
      data-magnetic-component="true"
      whileHover={reduceMotion ? undefined : { scale: 1.015, y: -1 }}
      whileTap={reduceMotion ? undefined : { scale: 0.97 }}
      transition={{ type: 'spring', stiffness: 420, damping: 24 }}
      onPointerMove={handlePointerMove}
      onPointerLeave={handlePointerLeave}
      {...props}
    >
      {children}
    </m.button>
  );
}
