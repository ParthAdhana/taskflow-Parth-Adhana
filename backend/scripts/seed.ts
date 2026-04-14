import { Pool } from 'pg';

const pool = new Pool({ connectionString: process.env.DATABASE_URL });

async function seed() {
  console.log('Running seed...');
  const client = await pool.connect();
  try {
    await client.query('BEGIN');

    // Seed user — password is bcrypt hash of "password123" at cost 12
    await client.query(`
      INSERT INTO users (id, name, email, password, created_at)
      VALUES (
        'a0000000-0000-0000-0000-000000000001',
        'Test User',
        'test@example.com',
        '$2b$12$LQv3c1yqBWVHxkd0LHAkCOYz6TtxMQJqhN8/LewdBPj0oiJLKHYNW',
        NOW()
      )
      ON CONFLICT (email) DO NOTHING;
    `);

    // Seed project
    await client.query(`
      INSERT INTO projects (id, name, description, owner_id, created_at)
      VALUES (
        'b0000000-0000-0000-0000-000000000001',
        'Sample Project',
        'A demo project with sample tasks',
        'a0000000-0000-0000-0000-000000000001',
        NOW()
      )
      ON CONFLICT (id) DO NOTHING;
    `);

    // Seed tasks with different statuses
    await client.query(`
      INSERT INTO tasks (id, title, description, status, priority, project_id, assignee_id, created_at, updated_at)
      VALUES
        (
          'c0000000-0000-0000-0000-000000000001',
          'Set up project repository',
          'Initialize Git repo and configure CI/CD',
          'done',
          'high',
          'b0000000-0000-0000-0000-000000000001',
          'a0000000-0000-0000-0000-000000000001',
          NOW(), NOW()
        ),
        (
          'c0000000-0000-0000-0000-000000000002',
          'Design database schema',
          'Create ERD and write migration files',
          'in_progress',
          'high',
          'b0000000-0000-0000-0000-000000000001',
          'a0000000-0000-0000-0000-000000000001',
          NOW(), NOW()
        ),
        (
          'c0000000-0000-0000-0000-000000000003',
          'Write API documentation',
          'Document all endpoints with request/response examples',
          'todo',
          'medium',
          'b0000000-0000-0000-0000-000000000001',
          NULL,
          NOW(), NOW()
        )
      ON CONFLICT (id) DO NOTHING;
    `);

    await client.query('COMMIT');
    console.log('Seed complete.');
  } catch (err) {
    await client.query('ROLLBACK');
    throw err;
  } finally {
    client.release();
    await pool.end();
  }
}

seed().catch((err) => {
  console.error('Seed failed:', err);
  process.exit(1);
});
