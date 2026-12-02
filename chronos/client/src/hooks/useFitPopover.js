import { useLayoutEffect, useRef, useState } from 'react';

export function useFitPopover(open) {
  const popoverRef = useRef(null);
  const shiftRef = useRef(0);
  const [horizontalShift, setHorizontalShift] = useState(0);

  useLayoutEffect(() => {
    if (!open) return undefined;
    function fitPopover() {
      const rect = popoverRef.current?.getBoundingClientRect();
      if (!rect) return;
      const unshiftedLeft = rect.left - shiftRef.current;
      const minLeft = 24;
      const maxLeft = Math.max(minLeft, window.innerWidth - rect.width - 24);
      const shift = Math.min(maxLeft, Math.max(minLeft, unshiftedLeft)) - unshiftedLeft;
      shiftRef.current = shift;
      setHorizontalShift(shift);
    }
    fitPopover();
    window.addEventListener('resize', fitPopover);
    return () => window.removeEventListener('resize', fitPopover);
  }, [open]);

  return { popoverRef, horizontalShift };
}
