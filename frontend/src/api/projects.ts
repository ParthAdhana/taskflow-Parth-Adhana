import client from './client';
import type { Project, Task } from '../types';

export interface ProjectWithTasks extends Project {
  tasks: Task[];
}

export async function getProjects(): Promise<Project[]> {
  const res = await client.get<{ projects: Project[] }>('/projects');
  return res.data.projects;
}

export async function getProject(id: string): Promise<ProjectWithTasks> {
  const res = await client.get<ProjectWithTasks>(`/projects/${id}`);
  return res.data;
}

export async function createProject(data: { name: string; description?: string }): Promise<Project> {
  const res = await client.post<Project>('/projects', data);
  return res.data;
}

export async function updateProject(id: string, data: { name?: string; description?: string }): Promise<Project> {
  const res = await client.patch<Project>(`/projects/${id}`, data);
  return res.data;
}

export async function deleteProject(id: string): Promise<void> {
  await client.delete(`/projects/${id}`);
}

export interface Member {
  id: string;
  name: string;
  email: string;
}

export async function getProjectMembers(id: string): Promise<Member[]> {
  const res = await client.get<{ members: Member[] }>(`/projects/${id}/members`);
  return res.data.members;
}
