import type { ReactNode } from 'react';
import { ApiError } from '../../services/http';

interface Props {
  loading: boolean;
  error: Error | undefined;
  empty?: boolean;
  emptyTitle?: string;
  emptyText?: string;
  emptyAction?: ReactNode;
  onRetry: () => void;
  children: ReactNode;
}

/** Loading skeleton, error-with-retry and empty states shared by every data card. */
export function DataState({ loading, error, empty, emptyTitle = 'Nothing here yet', emptyText, emptyAction, onRetry, children }: Props) {
  if (error) {
    const forbidden = error instanceof ApiError && error.status === 403;
    return (
      <div className="state state-error" role="alert">
        <strong>{forbidden ? 'Access denied' : 'Could not load this data'}</strong>
        <span>{error.message}</span>
        {!forbidden && <button className="btn" onClick={onRetry}>Try again</button>}
      </div>
    );
  }
  if (loading && empty !== false) {
    return (
      <div className="skeleton-rows" aria-busy="true" aria-label="Loading">
        {[80, 65, 90, 55].map((w) => <div key={w} className="skeleton" style={{ width: `${w}%` }} />)}
      </div>
    );
  }
  if (empty) {
    return (
      <div className="state">
        <strong>{emptyTitle}</strong>
        {emptyText && <span>{emptyText}</span>}
        {emptyAction}
      </div>
    );
  }
  return <>{children}</>;
}
