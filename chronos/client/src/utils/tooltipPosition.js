function clamp(value, min, max) {
  return Math.min(Math.max(value, min), Math.max(min, max));
}

export function computeTooltipPosition({
  anchor,
  tooltip,
  viewport,
  boundary = null,
  gap = 8,
  margin = 8,
}) {
  let minX = margin;
  let maxX = viewport.width - margin;
  if (boundary) {
    const boundedMin = Math.max(minX, boundary.left + margin);
    const boundedMax = Math.min(maxX, boundary.right - margin);
    if (boundedMax - boundedMin >= tooltip.width) {
      minX = boundedMin;
      maxX = boundedMax;
    }
  }

  const anchorCenterX = anchor.left + anchor.width / 2;
  const left = clamp(anchorCenterX - tooltip.width / 2, minX, maxX - tooltip.width);

  const minY = boundary ? Math.max(margin, boundary.top + margin) : margin;
  const maxY = boundary
    ? Math.min(viewport.height - margin, boundary.bottom - margin)
    : viewport.height - margin;

  const spaceAbove = anchor.top - gap - minY;
  const spaceBelow = maxY - (anchor.bottom + gap);
  const placement =
    tooltip.height <= spaceAbove || spaceAbove >= spaceBelow ? 'top' : 'bottom';

  const rawTop =
    placement === 'top' ? anchor.top - gap - tooltip.height : anchor.bottom + gap;
  const top = clamp(rawTop, margin, viewport.height - margin - tooltip.height);

  const arrowX = clamp(anchorCenterX - left, 14, tooltip.width - 14);

  return { top, left, placement, arrowX };
}
