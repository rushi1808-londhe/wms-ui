import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';

interface Props { title: string; subtitle?: string; back?: { to: string; label: string }; actions?: ReactNode; level?: 1 | 2 }

export function PageHeader({ title, subtitle, back, actions, level = 1 }: Props) {
  const Heading = level === 1 ? 'h1' : 'h2';
  return (
    <header className={`page-header ${level === 2 ? 'page-header-sub' : ''}`}>
      <div>
        {back && <div className="breadcrumb"><Link to={back.to}>← {back.label}</Link></div>}
        <Heading>{title}</Heading>
        {subtitle && <p>{subtitle}</p>}
      </div>
      {actions && <div className="actions">{actions}</div>}
    </header>
  );
}
