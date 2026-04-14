import { useState } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import { useProject, useDeleteProject, useProjectMembers } from '../hooks/useProjects';
import { useTasks } from '../hooks/useTasks';
import { TaskList } from '../components/tasks/TaskList';
import { TaskFilters } from '../components/tasks/TaskFilters';
import { TaskFormPanel } from '../components/tasks/TaskFormPanel';
import { Button } from '../components/ui/Button';
import { Spinner } from '../components/ui/Spinner';
import { Plus, ArrowLeft, Trash2 } from 'lucide-react';
import type { Task } from '../types';
import type { TaskFilters as Filters } from '../api/tasks';

export default function ProjectDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [showTaskForm, setShowTaskForm] = useState(false);
  const [editTask, setEditTask] = useState<Task | null>(null);
  const [filters, setFilters] = useState<Filters>({});

  const { data: project, isLoading: projectLoading, error: projectError } = useProject(id!);
  const { data: tasks, isLoading: tasksLoading, error: tasksError } = useTasks(id!, filters);
  const { data: members = [] } = useProjectMembers(id!);
  const deleteProject = useDeleteProject();

  const handleDeleteProject = async () => {
    if (!confirm('Delete this project and all its tasks?')) return;
    await deleteProject.mutateAsync(id!);
    navigate('/');
  };

  const handleEditTask = (task: Task) => {
    setEditTask(task);
    setShowTaskForm(true);
  };

  const handleCloseForm = () => {
    setShowTaskForm(false);
    setEditTask(null);
  };

  if (projectLoading) {
    return (
      <div className="flex justify-center py-16">
        <Spinner size="lg" className="text-primary" />
      </div>
    );
  }

  if (projectError || !project) {
    return (
      <div className="rounded-lg border border-destructive/20 bg-destructive/5 px-4 py-3 text-sm text-destructive">
        Failed to load project. <Link to="/" className="underline">Go back</Link>
      </div>
    );
  }

  return (
    <div>
      <div className="mb-6">
        <Link to="/" className="inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground mb-3 transition-colors">
          <ArrowLeft className="h-3.5 w-3.5" />
          All projects
        </Link>
        <div className="flex items-start justify-between gap-2">
          <div>
            <h1 className="text-2xl font-bold text-foreground">{project.name}</h1>
            {project.description && (
              <p className="text-sm text-muted-foreground mt-1">{project.description}</p>
            )}
          </div>
          <Button
            variant="ghost"
            size="sm"
            onClick={handleDeleteProject}
            loading={deleteProject.isPending}
            className="text-muted-foreground hover:text-destructive shrink-0"
          >
            <Trash2 className="h-4 w-4" />
            <span className="hidden sm:inline">Delete project</span>
          </Button>
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
        <TaskFilters filters={filters} onChange={setFilters} members={members} />
        <Button onClick={() => { setEditTask(null); setShowTaskForm(true); }} className="gap-1">
          <Plus className="h-4 w-4" />
          Add task
        </Button>
      </div>

      <TaskList
        tasks={tasks}
        isLoading={tasksLoading}
        error={tasksError as Error | null}
        projectId={id!}
        onEdit={handleEditTask}
      />

      <TaskFormPanel
        open={showTaskForm}
        onClose={handleCloseForm}
        projectId={id!}
        editTask={editTask}
      />
    </div>
  );
}
