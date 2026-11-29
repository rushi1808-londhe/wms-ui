import { useEffect, useState } from 'react';
import { Modal } from '../../components/common/Modal';
import { Field } from '../../components/common/Field';
import { useToast } from '../../components/common/Toast';
import { useFormErrors } from '../../hooks/useFormErrors';
import type { Role, User } from '../../types/api';
import { useAuth } from '../auth/AuthContext';
import { listActiveRoles } from '../roles/rolesApi';
import { RolePicker } from './RolePicker';
import { createUser, updateUser } from './usersApi';
import { RULES, check } from '../../utils/validation';

interface Props { open: boolean; user: User | null; onClose: () => void; onSaved: () => void }

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function UserFormDrawer({ open, user, onClose, onSaved }: Props) {
  const { can, user: me } = useAuth();
  const notify = useToast();
  const errors = useFormErrors();
  const editing = user !== null;
  const canAssign = can('users.assign_roles') && can('roles.view') && user?.id !== me?.id;

  const [form, setForm] = useState({ username: '', email: '', first_name: '', last_name: '', password: '' });
  const [roleIds, setRoleIds] = useState<number[]>([]);
  const [roles, setRoles] = useState<Role[]>([]);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!open) return;
    errors.reset();
    setForm({
      username: user?.username ?? '', email: user?.email ?? '',
      first_name: user?.first_name ?? '', last_name: user?.last_name ?? '', password: '',
    });
    setRoleIds(user?.roles.map((r) => r.id) ?? []);
    if (canAssign) listActiveRoles().then(setRoles, () => setRoles([]));
    // eslint-disable-next-line react-hooks/exhaustive-deps -- reset only when the drawer opens for a user
  }, [open, user]);

  const set = (key: keyof typeof form) => (e: React.ChangeEvent<HTMLInputElement>) =>
    setForm((f) => ({ ...f, [key]: e.target.value }));

  const validate = () => {
    const found: Record<string, string> = {};
    if (!editing && !RULES.username.pattern.test(form.username)) found.username = RULES.username.message;
    if (!EMAIL.test(form.email) || form.email.length > RULES.email.max) found.email = 'Enter a valid email address.';
    (['first_name', 'last_name'] as const).forEach((k) => { const m = check(RULES.personName, form[k]); if (m) found[k] = m; });
    if (!editing && form.password.length < 8) found.password = 'At least 8 characters.';
    if (editing && form.password && form.password.length < 8) found.password = 'At least 8 characters.';
    errors.setFields(found);
    return Object.keys(found).length === 0;
  };

  const save = async () => {
    if (!validate()) return;
    setSaving(true);
    try {
      const base = { email: form.email.trim(), first_name: form.first_name.trim(), last_name: form.last_name.trim() };
      // Inactive roles the user already holds are kept: the picker only lists active ones.
      const keptInactive = user?.roles.filter((r) => !r.is_active).map((r) => r.id) ?? [];
      const roles = canAssign ? { role_ids: [...roleIds.filter((id) => !keptInactive.includes(id)), ...keptInactive] } : {};
      if (editing) {
        await updateUser(user.id, { ...base, ...(form.password ? { password: form.password } : {}), ...roles });
      } else {
        await createUser({ ...base, username: form.username.trim(), password: form.password, ...roles });
      }
      notify('success', editing ? 'User updated.' : 'User created.');
      onSaved();
    } catch (error) {
      errors.fromApi(error);
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal open={open} title={editing ? `Edit ${user.username}` : 'Create user'} onClose={onClose}
      onSubmit={save} submitting={saving} submitLabel={editing ? 'Save changes' : 'Create user'}>
      <div className="form">
        {errors.form && <div className="form-error" role="alert">{errors.form}</div>}
        <Field label="Username" value={form.username} onChange={set('username')} readOnly={editing} maxLength={RULES.username.max}
          required autoComplete="off" error={errors.fields.username}
          hint={editing ? 'Usernames cannot be changed.' : undefined} />
        <Field label="Email" type="email" maxLength={RULES.email.max} value={form.email} onChange={set('email')} required error={errors.fields.email} />
        <Field label="First name" maxLength={RULES.personName.max} value={form.first_name} onChange={set('first_name')} error={errors.fields.first_name} />
        <Field label="Last name" maxLength={RULES.personName.max} value={form.last_name} onChange={set('last_name')} error={errors.fields.last_name} />
        <Field label={editing ? 'New password' : 'Password'} type="password" maxLength={RULES.password.max} value={form.password}
          onChange={set('password')} autoComplete="new-password" required={!editing} error={errors.fields.password}
          hint={editing ? 'Leave blank to keep the current password.' : 'At least 8 characters, not too common.'} />
        {canAssign && (
          <div className="field">
            <span className="label">Roles</span>
            <RolePicker roles={roles} selected={roleIds} onChange={setRoleIds} />
            {errors.fields.role_ids && <span className="error">{errors.fields.role_ids}</span>}
          </div>
        )}
      </div>
    </Modal>
  );
}
