export function StatusChip({ active }: { active: boolean }) {
  return <span className={`chip ${active ? 'chip-active' : 'chip-inactive'}`}>{active ? 'Active' : 'Inactive'}</span>;
}

export function TypeChip({ system }: { system: boolean }) {
  return <span className={`chip ${system ? 'chip-system' : 'chip-plain'}`}>{system ? 'System' : 'Custom'}</span>;
}
