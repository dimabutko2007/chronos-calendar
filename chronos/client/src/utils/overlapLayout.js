const MIN_VISUAL_MINUTES = 20;

/**
 * Computes non-overlapping side-by-side column coordinates for events within a single day.
 *
 * Algorithm:
 * 1. Convert each event into [actualStartMin, actualEndMin] clamped to [0, 1440].
 * 2. Expand short events to at least MIN_VISUAL_MINUTES without crossing the next hour boundary
 *    when the event finishes at or before that hour (e.g. 17:55-18:00 stays inside 17:00-18:00).
 * 3. Sort chronologically by startMin asc, then duration desc.
 * 4. Partition into connected overlap clusters (events overlapping transitively share a cluster).
 * 5. Inside each cluster, greedily assign each event to the earliest free column.
 * 6. Assign width = 100 / columnCount (%) and left = columnIndex * width (%).
 */
export function layoutOverlappingEvents(dayEvents, dayStartDate) {
  if (!dayEvents || dayEvents.length === 0) return [];

  const dayStartMs = new Date(dayStartDate).setHours(0, 0, 0, 0);
  const dayEndMs = dayStartMs + 24 * 60 * 60 * 1000;

  const normalized = dayEvents.map((event) => {
    const rawStartMs = Math.max(dayStartMs, Math.min(dayEndMs, new Date(event.startDate).getTime()));
    const rawEndMs = Math.max(rawStartMs, Math.min(dayEndMs, new Date(event.endDate).getTime()));

    const actualStartMin = Math.floor((rawStartMs - dayStartMs) / 60000);
    const actualEndMin = Math.ceil((rawEndMs - dayStartMs) / 60000);

    let startMin = actualStartMin;
    let endMin = actualEndMin;

    if (endMin - startMin < MIN_VISUAL_MINUTES) {
      const hourBoundary =
        endMin === startMin
          ? startMin >= 1440
            ? 1440
            : Math.min(1440, (Math.floor(startMin / 60) + 1) * 60)
          : Math.ceil(endMin / 60) * 60;
      endMin = Math.min(1440, hourBoundary, Math.max(endMin, startMin + MIN_VISUAL_MINUTES));
      startMin = Math.max(0, Math.min(startMin, endMin - MIN_VISUAL_MINUTES));
    }

    return {
      event,
      startMin,
      endMin,
      actualStartMin,
      actualEndMin,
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
          actualStartMin: item.actualStartMin,
          actualEndMin: item.actualEndMin,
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
