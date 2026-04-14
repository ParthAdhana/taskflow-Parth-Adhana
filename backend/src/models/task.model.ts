import { pool } from '../db';

export interface Task {
  id: string;
  title: string;
  description: string | null;
  status: 'todo' | 'in_progress' | 'done';
  priority: 'low' | 'medium' | 'high';
  project_id: string;
  assignee_id: string | null;
  assignee_name: string | null;
  due_date: string | null;
  created_at: Date;
  updated_at: Date;
}

export async function getTasksByProject(
  projectId: string,
  filters: { status?: string; assignee?: string }
): Promise<Task[]> {
  const conditions: string[] = ['t.project_id = $1'];
  const values: unknown[] = [projectId];
  let idx = 2;

  if (filters.status) {
    conditions.push(`t.status = $${idx++}::task_status`);
    values.push(filters.status);
  }
  if (filters.assignee) {
    conditions.push(`t.assignee_id = $${idx++}`);
    values.push(filters.assignee);
  }

  const res = await pool.query<Task>(
    `SELECT t.*, u.name AS assignee_name
     FROM tasks t
     LEFT JOIN users u ON u.id = t.assignee_id
     WHERE ${conditions.join(' AND ')}
     ORDER BY t.created_at DESC`,
    values
  );
  return res.rows;
}

export async function getTaskById(id: string): Promise<Task | null> {
  const res = await pool.query<Task>(
    `SELECT t.*, u.name AS assignee_name
     FROM tasks t
     LEFT JOIN users u ON u.id = t.assignee_id
     WHERE t.id = $1`,
    [id]
  );
  return res.rows[0] ?? null;
}

export async function createTask(data: {
  title: string;
  description?: string;
  priority: string;
  projectId: string;
  assigneeId?: string;
  dueDate?: string;
}): Promise<Task> {
  const res = await pool.query<Task>(
    `INSERT INTO tasks (title, description, priority, project_id, assignee_id, due_date)
     VALUES ($1, $2, $3::task_priority, $4, $5, $6)
     RETURNING *`,
    [
      data.title,
      data.description ?? null,
      data.priority,
      data.projectId,
      data.assigneeId ?? null,
      data.dueDate ?? null,
    ]
  );
  // Re-fetch with join to get assignee_name
  return (await getTaskById(res.rows[0].id))!;
}

export async function updateTask(
  id: string,
  data: {
    title?: string;
    description?: string;
    status?: string;
    priority?: string;
    assignee_id?: string | null;
    due_date?: string | null;
  }
): Promise<Task | null> {
  const allowed = ['title', 'description', 'status', 'priority', 'assignee_id', 'due_date'];
  const fields: string[] = [];
  const values: unknown[] = [];
  let idx = 1;

  for (const key of allowed) {
    if (Object.prototype.hasOwnProperty.call(data, key) && (data as Record<string, unknown>)[key] !== undefined) {
      if (key === 'status') {
        fields.push(`status = $${idx++}::task_status`);
      } else if (key === 'priority') {
        fields.push(`priority = $${idx++}::task_priority`);
      } else {
        fields.push(`${key} = $${idx++}`);
      }
      values.push((data as Record<string, unknown>)[key]);
    }
  }

  if (fields.length === 0) return getTaskById(id);

  fields.push(`updated_at = NOW()`);
  values.push(id);

  await pool.query(
    `UPDATE tasks SET ${fields.join(', ')} WHERE id = $${idx}`,
    values
  );
  return getTaskById(id);
}

export async function deleteTask(id: string): Promise<void> {
  await pool.query('DELETE FROM tasks WHERE id = $1', [id]);
}
