import { useState } from 'react';
import type { Task, TaskStatus } from '../../types';
import { StatusBadge, PriorityBadge } from '../ui/Badge';
import { Button } from '../ui/Button';
import { Pencil, Trash2, Calendar, User } from 'lucide-react';
import { format } from 'date-fns';
import { useUpdateTask, useDeleteTask } from '../../hooks/useTasks';

const STATUS_CYCLE: TaskStatus[] = ['todo', 'in_progress', 'done'];

interface TaskCardProps {
  task: Task;
  projectId: string;
  onEdit: (task: Task) => void;
}

export function TaskCard({ task, projectId, onEdit }: TaskCardProps) {
  const updateTask = useUpdateTask(projectId);
  const deleteTask = useDeleteTask(projectId);
  const [deleting, setDeleting] = useState(false);

  const handleStatusClick = () => {
    const currentIdx = STATUS_CYCLE.indexOf(task.status);
    const nextStatus = STATUS_CYCLE[(currentIdx + 1) % STATUS_CYCLE.length];
    updateTask.mutate({ taskId: task.id, data: { status: nextStatus } });
  };

  const handleDelete = async () => {
    if (!confirm('Delete this task?')) return;
    setDeleting(true);
    deleteTask.mutate(task.id, { onSettled: () => setDeleting(false) });
  };

  return (
    <div className="group bg-background border border-border rounded-lg p-4 hover:shadow-sm transition-all">
      <div className="flex items-start justify-between gap-2">
        <div className="flex-1 min-w-0">
          <h4 className="font-medium text-foreground text-sm">{task.title}</h4>
          {task.description && (
            <p className="text-xs text-muted-foreground mt-1 line-clamp-2">{task.description}</p>
          )}
        </div>
        <div className="flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity shrink-0">
          <Button variant="ghost" size="sm" onClick={() => onEdit(task)} className="h-7 w-7 p-0">
            <Pencil className="h-3.5 w-3.5" />
          </Button>
          <Button variant="ghost" size="sm" onClick={handleDelete} loading={deleting} className="h-7 w-7 p-0 hover:text-destructive">
            <Trash2 className="h-3.5 w-3.5" />
          </Button>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-2 mt-3">
        <button
          onClick={handleStatusClick}
          disabled={updateTask.isPending}
          className="focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring rounded-full"
          title="Click to advance status"
        >
          <StatusBadge status={task.status} />
        </button>
        <PriorityBadge priority={task.priority} />

        {task.assignee_name && (
          <span className="flex items-center gap-1 text-xs text-muted-foreground">
            <User className="h-3 w-3" />
            {task.assignee_name}
          </span>
        )}

        {task.due_date && (
          <span className="flex items-center gap-1 text-xs text-muted-foreground ml-auto">
            <Calendar className="h-3 w-3" />
            {format(new Date(task.due_date), 'MMM d')}
          </span>
        )}
      </div>
    </div>
  );
}
