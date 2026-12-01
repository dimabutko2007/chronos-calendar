/**
 * Computes non-overlapping side-by-side column coordinates for events within a single day.
 *
 * Algorithm:
 * 1. Convert each event into [startMin, endMin] clamped to [0, 1440] with minimum visual span (28m).
 * 2. Sort chronologically by startMin asc, then duration desc.
 * 3. Partition into connected overlap clusters (events overlapping transitively share a cluster).
 * 4. Inside each cluster, greedily assign each event to the earliest free column.
 * 5. Assign width = 100 / columnCount (%) and left = columnIndex * width (%).
 */
export function layoutOverlappingEvents(dayEvents, dayStartDate) {
  if (!dayEvents || dayEvents.length === 0) return [];

  const dayStartMs = new Date(dayStartDate).setHours(0, 0, 0, 0);
  const dayEndMs = dayStartMs + 24 * 60 * 60 * 1000;

  const normalized = dayEvents.map((event) => {
    const rawStart = new Date(event.startDate).getTime();
    const rawEnd = new Date(event.endDate).getTime();
    const clampedStart = Math.max(dayStartMs, Math.min(dayEndMs - 15 * 60 * 1000, rawStart));
    const startMin = Math.floor((clampedStart - dayStartMs) / 60000);
    const rawEndMin = Math.ceil((Math.min(dayEndMs, rawEnd) - dayStartMs) / 60000);
    const endMin = Math.max(startMin + 28, Math.min(1440, rawEndMin));

    return {
      event,
      startMin,
      endMin,
    };
  });

  normalized.sort((a, b) => a.startMin - b.startMin || b.endMin - a.endMin);

  const clusters = [];
  let currentCluster = [];
  let clusterMaxEnd = -1;

  for (const item of normalized) {
    if (currentCluster.length === 0 || item.startMin < clusterMaxEnd) {
      currentCluster.push(item);
      clusterMaxEnd = Math.max(clusterMaxEnd, item.endMin);
    } else {
      clusters.push(currentCluster);
      currentCluster = [item];
      clusterMaxEnd = item.endMin;
    }
  }
  if (currentCluster.length > 0) {
    clusters.push(currentCluster);
  }

  const laidOut = [];

  for (const cluster of clusters) {
    const columnEndTimes = [];
    const assignments = [];

    for (const item of cluster) {
      let assignedCol = columnEndTimes.findIndex((colEnd) => colEnd <= item.startMin);
      if (assignedCol === -1) {
        assignedCol = columnEndTimes.length;
        columnEndTimes.push(item.endMin);
      } else {
        columnEndTimes[assignedCol] = item.endMin;
      }
      assignments.push({ item, colIndex: assignedCol });
    }

    const totalCols = Math.max(1, columnEndTimes.length);
    const widthPercent = 100 / totalCols;

    for (const { item, colIndex } of assignments) {
      laidOut.push({
        ...item.event,
        _layout: {
          startMin: item.startMin,
          endMin: item.endMin,
          topPercent: (item.startMin / 1440) * 100,
          heightPercent: ((item.endMin - item.startMin) / 1440) * 100,
          leftPercent: colIndex * widthPercent,
          widthPercent,
          colIndex,
          totalCols,
        },
      });
    }
  }

  return laidOut;
}
