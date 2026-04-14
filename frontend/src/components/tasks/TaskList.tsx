import type { Task } from '../../types';
import { TaskCard } from './TaskCard';
import { EmptyState } from '../ui/EmptyState';
import { Spinner } from '../ui/Spinner';

interface TaskListProps {
  tasks: Task[] | undefined;
  isLoading: boolean;
  error: Error | null;
  projectId: string;
  onEdit: (task: Task) => void;
}

export function TaskList({ tasks, isLoading, error, projectId, onEdit }: TaskListProps) {
  if (isLoading) {
    return (
      <div className="flex justify-center py-12">
        <Spinner size="lg" className="text-primary" />
      </div>
    );
  }

  if (error) {
    return (
      <div className="rounded-lg border border-destructive/20 bg-destructive/5 px-4 py-3 text-sm text-destructive">
        Failed to load tasks: {error.message}
      </div>
    );
  }

  if (!tasks || tasks.length === 0) {
    return (
      <EmptyState
        title="No tasks yet"
        description="Create your first task to get started."
      />
    );
  }

  return (
    <div className="grid gap-3 sm:grid-cols-1">
      {tasks.map((task) => (
        <TaskCard key={task.id} task={task} projectId={projectId} onEdit={onEdit} />
      ))}
    </div>
  );
}
