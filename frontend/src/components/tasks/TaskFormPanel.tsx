import { useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { zodResolver } from '@hookform/resolvers/zod';
import type { Task } from '../../types';
import { Modal } from '../ui/Modal';
import { Input } from '../ui/Input';
import { Select } from '../ui/Select';
import { Button } from '../ui/Button';
import { useCreateTask, useUpdateTask } from '../../hooks/useTasks';
import { useProjectMembers } from '../../hooks/useProjects';

const schema = z.object({
  title: z.string().min(1, 'Title is required'),
  description: z.string().optional(),
  status: z.enum(['todo', 'in_progress', 'done']),
  priority: z.enum(['low', 'medium', 'high']),
  assignee_id: z.string().optional(),
  due_date: z.string().optional(),
});

type FormData = z.infer<typeof schema>;

interface TaskFormPanelProps {
  open: boolean;
  onClose: () => void;
  projectId: string;
  editTask?: Task | null;
}

export function TaskFormPanel({ open, onClose, projectId, editTask }: TaskFormPanelProps) {
  const createTask = useCreateTask(projectId);
  const updateTask = useUpdateTask(projectId);
  const { data: members = [] } = useProjectMembers(projectId);

  const isEditing = !!editTask;

  const { register, handleSubmit, reset, formState: { errors } } = useForm<FormData>({
    resolver: zodResolver(schema),
    defaultValues: { status: 'todo', priority: 'medium' },
  });

  useEffect(() => {
    if (editTask) {
      reset({
        title: editTask.title,
        description: editTask.description || '',
        status: editTask.status,
        priority: editTask.priority,
        assignee_id: editTask.assignee_id || '',
        due_date: editTask.due_date || '',
      });
    } else {
      reset({ status: 'todo', priority: 'medium', title: '', description: '', assignee_id: '', due_date: '' });
    }
  }, [editTask, reset, open]);

  const onSubmit = async (data: FormData) => {
    try {
      const assigneeId = data.assignee_id || null;
      if (isEditing && editTask) {
        await updateTask.mutateAsync({
          taskId: editTask.id,
          data: {
            ...data,
            assignee_id: assigneeId,
            due_date: data.due_date || null,
          },
        });
      } else {
        await createTask.mutateAsync({
          title: data.title,
          description: data.description,
          priority: data.priority,
          assignee_id: assigneeId || undefined,
          due_date: data.due_date || undefined,
        });
      }
      onClose();
    } catch {
      // errors displayed below
    }
  };

  const isPending = createTask.isPending || updateTask.isPending;
  const isError = createTask.isError || updateTask.isError;

  const memberOptions = [
    { value: '', label: 'Unassigned' },
    ...members.map((m) => ({ value: m.id, label: m.name })),
  ];

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={isEditing ? 'Edit Task' : 'New Task'}
      className="max-w-md"
    >
      <form onSubmit={handleSubmit(onSubmit)} className="flex flex-col gap-4">
        <Input
          label="Title"
          placeholder="Task title"
          error={errors.title?.message}
          {...register('title')}
        />
        <div className="flex flex-col gap-1">
          <label className="text-sm font-medium text-foreground">Description (optional)</label>
          <textarea
            className="flex min-h-[72px] w-full rounded-md border border-input bg-background px-3 py-2 text-sm shadow-sm placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
            placeholder="Task description..."
            {...register('description')}
          />
        </div>

        <div className="grid grid-cols-2 gap-3">
          <Select
            label="Status"
            options={[
              { value: 'todo', label: 'Todo' },
              { value: 'in_progress', label: 'In Progress' },
              { value: 'done', label: 'Done' },
            ]}
            error={errors.status?.message}
            {...register('status')}
          />
          <Select
            label="Priority"
            options={[
              { value: 'low', label: 'Low' },
              { value: 'medium', label: 'Medium' },
              { value: 'high', label: 'High' },
            ]}
            error={errors.priority?.message}
            {...register('priority')}
          />
        </div>

        <Select
          label="Assignee (optional)"
          options={memberOptions}
          error={errors.assignee_id?.message}
          {...register('assignee_id')}
        />

        <Input
          label="Due date (optional)"
          type="date"
          error={errors.due_date?.message}
          {...register('due_date')}
        />

        {isError && (
          <p className="text-sm text-destructive">Failed to save task. Please try again.</p>
        )}

        <div className="flex gap-2 justify-end">
          <Button type="button" variant="outline" onClick={onClose}>Cancel</Button>
          <Button type="submit" loading={isPending}>
            {isEditing ? 'Save changes' : 'Create task'}
          </Button>
        </div>
      </form>
    </Modal>
  );
}
