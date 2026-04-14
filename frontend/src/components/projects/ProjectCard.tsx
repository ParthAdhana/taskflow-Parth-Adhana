import { Link } from 'react-router-dom';
import type { Project } from '../../types';
import { FolderOpen, Trash2 } from 'lucide-react';
import { Button } from '../ui/Button';

interface ProjectCardProps {
  project: Project;
  onDelete: (id: string) => void;
  isDeleting?: boolean;
}

export function ProjectCard({ project, onDelete, isDeleting }: ProjectCardProps) {
  return (
    <div className="group bg-background border border-border rounded-lg p-4 hover:border-primary/50 hover:shadow-sm transition-all">
      <div className="flex items-start justify-between gap-2">
        <Link to={`/projects/${project.id}`} className="flex items-start gap-3 flex-1 min-w-0">
          <FolderOpen className="h-5 w-5 text-primary mt-0.5 shrink-0" />
          <div className="min-w-0">
            <h3 className="font-medium text-foreground truncate group-hover:text-primary transition-colors">
              {project.name}
            </h3>
            {project.description && (
              <p className="text-sm text-muted-foreground mt-0.5 line-clamp-2">{project.description}</p>
            )}
            <p className="text-xs text-muted-foreground mt-1">
              {new Date(project.created_at).toLocaleDateString()}
            </p>
          </div>
        </Link>
        <Button
          variant="ghost"
          size="sm"
          className="opacity-0 group-hover:opacity-100 text-muted-foreground hover:text-destructive shrink-0"
          onClick={(e) => {
            e.preventDefault();
            onDelete(project.id);
          }}
          loading={isDeleting}
        >
          <Trash2 className="h-4 w-4" />
        </Button>
      </div>
    </div>
  );
}
