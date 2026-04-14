import type { TaskStatus } from '../../types';
import type { TaskFilters as Filters } from '../../api/tasks';
import type { Member } from '../../hooks/useProjects';

interface TaskFiltersProps {
  filters: Filters;
  onChange: (filters: Filters) => void;
  members?: Member[];
}

const STATUS_OPTIONS = [
  { value: '', label: 'All statuses' },
  { value: 'todo', label: 'Todo' },
  { value: 'in_progress', label: 'In Progress' },
  { value: 'done', label: 'Done' },
];

export function TaskFilters({ filters, onChange, members = [] }: TaskFiltersProps) {
  const hasActiveFilter = filters.status || filters.assignee;

  return (
    <div className="flex flex-wrap gap-2 items-center">
      <select
        value={filters.status || ''}
        onChange={(e) => onChange({ ...filters, status: (e.target.value as TaskStatus) || undefined })}
        className="h-8 rounded-md border border-input bg-background px-2 text-sm focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
      >
        {STATUS_OPTIONS.map((opt) => (
          <option key={opt.value} value={opt.value}>{opt.label}</option>
        ))}
      </select>

      {members.length > 0 && (
        <select
          value={filters.assignee || ''}
          onChange={(e) => onChange({ ...filters, assignee: e.target.value || undefined })}
          className="h-8 rounded-md border border-input bg-background px-2 text-sm focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
        >
          <option value="">All assignees</option>
          {members.map((m) => (
            <option key={m.id} value={m.id}>{m.name}</option>
          ))}
        </select>
      )}

      {hasActiveFilter && (
        <button
          onClick={() => onChange({})}
          className="h-8 px-2 text-xs text-muted-foreground hover:text-foreground border border-input rounded-md hover:bg-accent transition-colors"
        >
          Clear filters
        </button>
      )}
    </div>
  );
}
