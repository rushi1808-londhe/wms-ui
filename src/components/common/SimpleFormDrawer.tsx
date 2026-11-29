import { useEffect, useId, useState, type ReactNode } from 'react';
import { useFormErrors } from '../../hooks/useFormErrors';
import { Modal } from './Modal';
import { Field } from './Field';
import { useToast } from './Toast';
import { RULES, check } from '../../utils/validation';

export interface CodeNameValues { code: string; name: string; description: string }

interface Props {
  open: boolean;
  title: string;
  initial: CodeNameValues | null; // null = create
  codePattern: RegExp;
  codeHint: string;
  codeMax?: number;
  extra?: ReactNode;
  onClose: () => void;
  onSave: (values: CodeNameValues) => Promise<unknown>;
  onSaved: () => void;
}

/** Create/edit form for code + name + description records (roles, modules, permissions). Code is fixed after creation. */
export function SimpleFormDrawer({ open, title, initial, codePattern, codeHint, codeMax = 50, extra, onClose, onSave, onSaved }: Props) {
  const notify = useToast();
  const errors = useFormErrors();
  const [values, setValues] = useState<CodeNameValues>({ code: '', name: '', description: '' });
  const [saving, setSaving] = useState(false);
  const editing = initial !== null;
  const descId = useId();

  useEffect(() => {
    if (!open) return;
    errors.reset();
    setValues(initial ?? { code: '', name: '', description: '' });
    // eslint-disable-next-line react-hooks/exhaustive-deps -- reset only when opened
  }, [open, initial]);

  const save = async () => {
    const found: Record<string, string> = {};
    if (!editing && !codePattern.test(values.code)) found.code = codeHint;
    const nameError = values.name.trim() ? check(RULES.displayName, values.name) : 'Name is required.';
    if (nameError) found.name = nameError;
    const descriptionError = check(RULES.description, values.description);
    if (descriptionError) found.description = descriptionError;
    errors.setFields(found);
    if (Object.keys(found).length) return;
    setSaving(true);
    try {
      await onSave({ ...values, name: values.name.trim(), description: values.description.trim() });
      notify('success', editing ? 'Changes saved.' : 'Created.');
      onSaved();
    } catch (error) {
      errors.fromApi(error);
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal open={open} title={title} onClose={onClose} onSubmit={save} submitting={saving}
      submitLabel={editing ? 'Save changes' : 'Create'}>
      <div className="form">
        {errors.form && <div className="form-error" role="alert">{errors.form}</div>}
        {extra}
        <Field label="Code" value={values.code} readOnly={editing} required maxLength={codeMax} autoComplete="off" className="code"
          onChange={(e) => setValues((v) => ({ ...v, code: e.target.value }))}
          error={errors.fields.code} hint={editing ? 'Codes cannot be changed.' : codeHint} />
        <Field label="Name" value={values.name} required maxLength={RULES.displayName.max} error={errors.fields.name}
          onChange={(e) => setValues((v) => ({ ...v, name: e.target.value }))} />
        <div className="field">
          <label htmlFor={descId}>Description</label>
          <textarea id={descId} value={values.description} maxLength={RULES.description.max}
            onChange={(e) => setValues((v) => ({ ...v, description: e.target.value }))} />
          {errors.fields.description && <span className="error">{errors.fields.description}</span>}
        </div>
      </div>
    </Modal>
  );
}

export const UPPER_CODE = /^[A-Z][A-Z0-9_]*$/;
export const UPPER_CODE_HINT = 'Upper-case letters, digits and underscores, e.g. SHIFT_LEAD.';
