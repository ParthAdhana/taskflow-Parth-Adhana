import { pool } from '../db';

export interface Project {
  id: string;
  name: string;
  description: string | null;
  owner_id: string;
  created_at: Date;
}

export async function getProjectsByUser(userId: string): Promise<Project[]> {
  const res = await pool.query<Project>(
    `SELECT DISTINCT p.*
     FROM projects p
     LEFT JOIN tasks t ON t.project_id = p.id
     WHERE p.owner_id = $1 OR t.assignee_id = $1
     ORDER BY p.created_at DESC`,
    [userId]
  );
  return res.rows;
}

export async function getProjectById(id: string): Promise<Project | null> {
  const res = await pool.query<Project>('SELECT * FROM projects WHERE id = $1', [id]);
  return res.rows[0] ?? null;
}

export async function createProject(data: {
  name: string;
  description?: string;
  ownerId: string;
}): Promise<Project> {
  const res = await pool.query<Project>(
    'INSERT INTO projects (name, description, owner_id) VALUES ($1, $2, $3) RETURNING *',
    [data.name, data.description ?? null, data.ownerId]
  );
  return res.rows[0];
}

export async function updateProject(
  id: string,
  data: { name?: string; description?: string }
): Promise<Project | null> {
  const fields: string[] = [];
  const values: unknown[] = [];
  let idx = 1;

  if (data.name !== undefined) { fields.push(`name = $${idx++}`); values.push(data.name); }
  if (data.description !== undefined) { fields.push(`description = $${idx++}`); values.push(data.description); }

  if (fields.length === 0) {
    return getProjectById(id);
  }

  values.push(id);
  const res = await pool.query<Project>(
    `UPDATE projects SET ${fields.join(', ')} WHERE id = $${idx} RETURNING *`,
    values
  );
  return res.rows[0] ?? null;
}

export async function deleteProject(id: string): Promise<void> {
  await pool.query('DELETE FROM projects WHERE id = $1', [id]);
}
