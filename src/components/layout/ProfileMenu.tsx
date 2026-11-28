import { useEffect, useId, useRef, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import type { UserDetail } from '../../types/api';
import { fullName, initials } from '../../utils/format';
import { Icon } from './icons';

/** Top-right profile pill with a small menu: My account, Sign out. */
export function ProfileMenu({ user, onSignOut }: { user: UserDetail; onSignOut: () => void }) {
  const [open, setOpen] = useState(false);
  const root = useRef<HTMLDivElement>(null);
  const button = useRef<HTMLButtonElement>(null);
  const menuId = useId();
  const { pathname } = useLocation();
  useEffect(() => setOpen(false), [pathname]);

  useEffect(() => {
    if (!open) return;
    const onClick = (e: MouseEvent) => { if (!root.current?.contains(e.target as Node)) setOpen(false); };
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') { setOpen(false); button.current?.focus(); } };
    document.addEventListener('mousedown', onClick);
    document.addEventListener('keydown', onKey);
    return () => { document.removeEventListener('mousedown', onClick); document.removeEventListener('keydown', onKey); };
  }, [open]);

  const roles = user.roles.map((r) => r.name).join(', ') || 'No roles';
  return (
    <div className="profile-menu" ref={root}>
      <button ref={button} type="button" className="profile" aria-haspopup="menu" aria-expanded={open} aria-controls={menuId}
        onClick={() => setOpen((o) => !o)}>
        <span className="avatar-wrap"><span className="avatar" aria-hidden="true">{initials(user)}</span></span>
        <span className="profile-text">
          <strong>{fullName(user)}</strong>
          <span>{roles}</span>
        </span>
        <span className="profile-chevron"><Icon name="chevron" size={16} /></span>
      </button>
      {open && (
        <div className="menu" id={menuId} role="menu" aria-label="Account">
          <div className="menu-head">
            <span className="avatar" aria-hidden="true">{initials(user)}</span>
            <div><strong>{fullName(user)}</strong><span>{user.email}</span></div>
          </div>
          <div className="menu-roles">{user.roles.map((r) => <span key={r.id} className="chip chip-plain">{r.name}</span>)}</div>
          <Link role="menuitem" className="menu-item" to="/account" autoFocus><Icon name="account" size={18} /> My account</Link>
          <button role="menuitem" type="button" className="menu-item danger" onClick={onSignOut}><Icon name="logout" size={18} /> Sign out</button>
        </div>
      )}
    </div>
  );
}
