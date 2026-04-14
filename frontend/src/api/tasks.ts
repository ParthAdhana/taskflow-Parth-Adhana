import client from './client';
import type { Task, TaskStatus, TaskPriority } from '../types';

export interface TaskFilters {
  status?: TaskStatus;
  assignee?: string;
}

export interface CreateTaskData {
  title: string;
  description?: string;
  priority: TaskPriority;
  assignee_id?: string;
  due_date?: string;
}

export interface UpdateTaskData {
  title?: string;
  description?: string;
  status?: TaskStatus;
  priority?: TaskPriority;
  assignee_id?: string | null;
  due_date?: string | null;
}

export async function getTasks(projectId: string, filters?: TaskFilters): Promise<Task[]> {
  const params = new URLSearchParams();
  if (filters?.status) params.set('status', filters.status);
  if (filters?.assignee) params.set('assignee', filters.assignee);
  const query = params.toString() ? `?${params.toString()}` : '';
  const res = await client.get<{ tasks: Task[] }>(`/projects/${projectId}/tasks${query}`);
  return res.data.tasks;
}

export async function createTask(projectId: string, data: CreateTaskData): Promise<Task> {
  const res = await client.post<Task>(`/projects/${projectId}/tasks`, data);
  return res.data;
}

export async function updateTask(taskId: string, data: UpdateTaskData): Promise<Task> {
  const res = await client.patch<Task>(`/tasks/${taskId}`, data);
  return res.data;
}

export async function deleteTask(taskId: string): Promise<void> {
  await client.delete(`/tasks/${taskId}`);
}
