import type { Role } from '../../types/api';

interface Props { roles: Role[]; selected: number[]; onChange: (ids: number[]) => void; disabled?: boolean }

export function RolePicker({ roles, selected, onChange, disabled }: Props) {
  const toggle = (id: number) =>
    onChange(selected.includes(id) ? selected.filter((r) => r !== id) : [...selected, id]);
  if (roles.length === 0) return <p className="muted">No active roles exist yet.</p>;
  return (
    <fieldset className="check-list" disabled={disabled}>
      <legend className="visually-hidden">Roles</legend>
      {roles.map((role) => (
        <label key={role.id} className="check">
          <input type="checkbox" checked={selected.includes(role.id)} onChange={() => toggle(role.id)} />
          <span>{role.name}<small>{role.description || role.code}</small></span>
        </label>
      ))}
    </fieldset>
  );
}
