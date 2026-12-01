import { format } from 'date-fns';
import { ArrowRight, CheckCircle2, Clock } from 'lucide-react';

const COLUMNS = [
  { id: 'todo', title: 'To Do', accent: '#D95D39' },
  { id: 'in_progress', title: 'In Progress', accent: '#F5B800' },
  { id: 'done', title: 'Done', accent: '#2A9D8F' },
];

export default function KanbanView({
  events,
  resolveEventColor,
  onSelectEvent,
  onMoveTaskStatus,
}) {
  const tasks = events.filter((e) => e.category === 'task');

  return (
    <div className="p-4 sm:p-6 overflow-y-auto h-full">
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 h-full">
        {COLUMNS.map((col) => {
          const colTasks = tasks.filter((t) => {
            const status = t.taskStatus || (t.isCompleted ? 'done' : 'todo');
            return status === col.id;
          });

          return (
            <div
              key={col.id}
              className="rounded-2xl bg-[var(--bg-elevated)] border border-[var(--border-grid)] flex flex-col min-h-[360px]"
            >
              <div
                style={{ borderTop: `4px solid ${col.accent}` }}
                className="px-4 py-3 border-b border-[var(--border-grid)] flex items-center justify-between"
              >
                <span className="font-display font-bold text-sm uppercase tracking-wider">
                  {col.title}
                </span>
                <span className="font-mono-num text-xs px-2 py-0.5 rounded-full bg-[var(--bg-subtle)]">
                  {colTasks.length}
                </span>
              </div>

              <div className="p-3 space-y-2.5 flex-1 overflow-y-auto">
                {colTasks.length === 0 ? (
                  <p className="text-xs text-[var(--text-muted)] text-center py-6 italic">
                    No tasks in {col.title}
                  </p>
                ) : (
                  colTasks.map((task) => {
                    const bgColor = resolveEventColor(task);
                    const nextStatus =
                      col.id === 'todo'
                        ? 'in_progress'
                        : col.id === 'in_progress'
                        ? 'done'
                        : 'todo';

                    return (
                      <div
                        key={task.instanceId || task._id}
                        onClick={() => onSelectEvent(task)}
                        className="p-3 rounded-xl bg-[var(--bg-surface)] border border-[var(--border-grid)] hover:border-[var(--accent-primary)] cursor-pointer transition space-y-2"
                      >
                        <div className="flex items-start justify-between gap-2">
                          <span
                            style={{ backgroundColor: bgColor }}
                            className="w-2 h-2 rounded-full mt-1.5 shrink-0"
                          />
                          <h4
                            className={`text-sm font-semibold flex-1 ${
                              task.isCompleted ? 'line-through opacity-70' : ''
                            }`}
                          >
                            {task.title}
                          </h4>
                        </div>

                        <div className="flex items-center justify-between text-[11px] font-mono-num text-[var(--text-muted)]">
                          <span className="inline-flex items-center gap-1">
                            <Clock className="w-3 h-3" />
                            Due {format(new Date(task.endDate), 'MMM d, HH:mm')}
                          </span>
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              onMoveTaskStatus(task, nextStatus);
                            }}
                            className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg bg-[var(--bg-subtle)] hover:bg-[var(--accent-primary)] hover:text-[var(--accent-text)] font-sans font-semibold transition"
                          >
                            {nextStatus === 'done' ? (
                              <>
                                <CheckCircle2 className="w-3 h-3" />
                                Complete
                              </>
                            ) : (
                              <>
                                Move
                                <ArrowRight className="w-3 h-3" />
                              </>
                            )}
                          </button>
                        </div>
                      </div>
                    );
                  })
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
