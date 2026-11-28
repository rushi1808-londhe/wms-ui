import { PageHeader } from '../../components/common/PageHeader';
import { StatusChip } from '../../components/common/StatusChip';
import { Icon } from '../../components/layout/icons';
import { formatDate, formatDateTime, fullName, groupBy, initials } from '../../utils/format';
import { useAuth } from '../auth/AuthContext';

export function AccountPage() {
  const { user } = useAuth();
  if (!user) return null;
  const modules = groupBy(user.permissions, (p) => p.module_name);

  return (
    <>
      <PageHeader title="My account" subtitle="Your profile and everything your roles allow you to do." />

      <section className="card profile-hero">
        <span className="avatar avatar-xl" aria-hidden="true">{initials(user)}</span>
        <div className="profile-hero-main">
          <h2>{fullName(user)}</h2>
          <p className="muted">@{user.username} · {user.email}</p>
          <div className="chips">
            <StatusChip active={user.is_active} />
            {user.roles.map((r) => <span key={r.id} className="chip chip-system">{r.name}</span>)}
          </div>
        </div>
        <dl className="hero-meta">
          <div><dt>Last sign-in</dt><dd>{formatDateTime(user.last_login)}</dd></div>
          <div><dt>Member since</dt><dd>{formatDate(user.date_joined)}</dd></div>
        </dl>
      </section>

      <div className="grid-2">
        <div className="span-4 stack">
          <section className="card">
            <div className="card-head"><h2>Account details</h2></div>
            <ul className="detail-list">
              <li><Icon name="account" size={18} /><span>Username</span><b>{user.username}</b></li>
              <li><Icon name="mail" size={18} /><span>Email</span><b>{user.email}</b></li>
              <li><Icon name="roles" size={18} /><span>Roles</span><b>{user.roles.map((r) => r.name).join(', ') || 'None'}</b></li>
              <li><Icon name="clock" size={18} /><span>Last sign-in</span><b>{formatDateTime(user.last_login)}</b></li>
              <li><Icon name="activity" size={18} /><span>Profile updated</span><b>{formatDateTime(user.updated_at)}</b></li>
            </ul>
          </section>
          <section className="card">
            <div className="card-head"><h2>Access summary</h2></div>
            <div className="summary-stats">
              <div><b className="tabular">{user.roles.length}</b><span>Roles</span></div>
              <div><b className="tabular">{user.permissions.length}</b><span>Permissions</span></div>
              <div><b className="tabular">{modules.length}</b><span>Modules</span></div>
            </div>
            <p className="note"><Icon name="key" size={16} /> Permissions come only from your roles. Ask an administrator if you need more access.</p>
          </section>
        </div>

        <section className="card span-8">
          <div className="card-head">
            <div><h2>Permissions by module</h2><p className="card-sub">What you can do, grouped by area of the system</p></div>
          </div>
          {modules.length === 0 ? (
            <div className="state"><strong>No permissions</strong><span>You have no active roles yet.</span></div>
          ) : (
            <div className="perm-modules">
              {modules.map(([module, perms]) => (
                <article key={module} className="perm-module">
                  <header><h3>{module}</h3><span className="count-badge tabular">{perms.length}</span></header>
                  <ul>
                    {perms.map((p) => (
                      <li key={p.code}>
                        <span className="perm-check" aria-hidden="true"><Icon name="check" size={14} /></span>
                        <span>{p.name}<small className="code">{p.code}</small></span>
                      </li>
                    ))}
                  </ul>
                </article>
              ))}
            </div>
          )}
        </section>
      </div>
    </>
  );
}
