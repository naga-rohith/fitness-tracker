import { useEffect, useRef } from 'react';
import { animate, useInView } from 'framer-motion';

export function AnimatedNumber({
  value,
  duration = 1.2,
  format = (v) => Math.round(v).toLocaleString('en-US'),
  className,
}: {
  value: number;
  duration?: number;
  format?: (v: number) => string;
  className?: string;
}) {
  const ref = useRef<HTMLSpanElement>(null);
  const inView = useInView(ref, { once: true, margin: '-40px' });

  useEffect(() => {
    if (!ref.current || !inView) return;
    const node = ref.current;
    const controls = animate(0, value, {
      duration,
      ease: [0.22, 1, 0.36, 1],
      onUpdate(latest) {
        node.textContent = format(latest);
      },
    });
    return () => controls.stop();
  }, [value, duration, inView, format]);

  return (
    <span ref={ref} className={className}>
      {format(0)}
    </span>
  );
}
