import { useEffect, useState } from 'react';
import { Modal } from '../../components/common/Modal';
import { Field } from '../../components/common/Field';
import { useToast } from '../../components/common/Toast';
import { useFormErrors } from '../../hooks/useFormErrors';
import { loadPallet } from './warehouseApi';

interface Props { open: boolean; freeCodes: string[]; initialCode?: string; onClose: () => void; onLoaded: () => void }

const EMPTY = { pallet_number: '', barcode: '', item_name: '', quantity: '', location_code: '' };

export function LoadPalletDrawer({ open, freeCodes, initialCode, onClose, onLoaded }: Props) {
  const notify = useToast();
  const errors = useFormErrors();
  const [form, setForm] = useState(EMPTY);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!open) return;
    errors.reset();
    setForm({ ...EMPTY, location_code: initialCode ?? '' });
    // eslint-disable-next-line react-hooks/exhaustive-deps -- reset only when opened
  }, [open, initialCode]);

  const set = (key: keyof typeof EMPTY) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) =>
    setForm((f) => ({ ...f, [key]: e.target.value }));

  const save = async () => {
    const found: Record<string, string> = {};
    (['pallet_number', 'barcode', 'item_name'] as const).forEach((k) => { if (!form[k].trim()) found[k] = 'Required.'; });
    if (!/^[1-9]\d*$/.test(form.quantity)) found.quantity = 'Enter a whole number greater than 0.';
    if (!form.location_code) found.location_code = 'Choose a free location.';
    errors.setFields(found);
    if (Object.keys(found).length) return;
    setSaving(true);
    try {
      const pallet = await loadPallet({
        pallet_number: form.pallet_number.trim(), barcode: form.barcode.trim(), item_name: form.item_name.trim(),
        quantity: Number(form.quantity), location_code: form.location_code,
      });
      notify('success', `Pallet ${pallet.pallet_number} loaded into ${pallet.location_code}.`);
      onLoaded();
    } catch (error) {
      errors.fromApi(error);
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal open={open} title="Load pallet" onClose={onClose} onSubmit={save} submitting={saving} submitLabel="Load pallet">
      <div className="form">
        {errors.form && <div className="form-error" role="alert">{errors.form}</div>}
        <div className="field">
          <label htmlFor="load-location">Location</label>
          <select id="load-location" value={form.location_code} onChange={set('location_code')}
            aria-invalid={errors.fields.location_code ? true : undefined}>
            <option value="">Choose a free location…</option>
            {freeCodes.map((code) => <option key={code} value={code}>{code}</option>)}
          </select>
          {errors.fields.location_code
            ? <span className="error">{errors.fields.location_code}</span>
            : <span className="hint">A1 is the transfer point and cannot store pallets.</span>}
        </div>
        <Field label="Pallet number" value={form.pallet_number} onChange={set('pallet_number')} maxLength={50} required error={errors.fields.pallet_number} />
        <Field label="Barcode" value={form.barcode} onChange={set('barcode')} maxLength={64} required error={errors.fields.barcode} />
        <Field label="Item name" value={form.item_name} onChange={set('item_name')} maxLength={120} required error={errors.fields.item_name} />
        <Field label="Quantity" type="number" inputMode="numeric" min={1} step={1} value={form.quantity}
          onChange={set('quantity')} required error={errors.fields.quantity} />
      </div>
    </Modal>
  );
}
