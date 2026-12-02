import { useCallback, useId, useState } from 'react';

export function useHolidayTooltip() {
  const tooltipId = useId();
  const [activeTip, setActiveTip] = useState(null);

  const showTip = useCallback((key, anchorEl) => {
    setActiveTip((prev) => (prev?.pinned ? prev : { key, anchorEl, pinned: false }));
  }, []);

  const hideTip = useCallback(() => {
    setActiveTip((prev) => (prev?.pinned ? prev : null));
  }, []);

  const togglePinnedTip = useCallback((key, anchorEl) => {
    setActiveTip((prev) =>
      prev?.pinned && prev.key === key ? null : { key, anchorEl, pinned: true }
    );
  }, []);

  const closeTip = useCallback(() => setActiveTip(null), []);

  return {
    tooltipId,
    activeTip,
    showTip,
    hideTip,
    togglePinnedTip,
    closeTip,
  };
}
