import { useEffect, useState } from 'react';
import { Modal } from '../../components/common/Modal';
import { Field } from '../../components/common/Field';
import { useToast } from '../../components/common/Toast';
import { useFormErrors } from '../../hooks/useFormErrors';
import { loadPallet } from './warehouseApi';
import { RULES, check } from '../../utils/validation';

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
    const rules = { pallet_number: RULES.palletNumber, barcode: RULES.barcode, item_name: RULES.itemName };
    (Object.keys(rules) as (keyof typeof rules)[]).forEach((k) => {
      const message = form[k].trim() ? check(rules[k], form[k]) : 'Required.';
      if (message) found[k] = message;
    });
    if (!/^[1-9]\d{0,6}$/.test(form.quantity) || Number(form.quantity) > 1_000_000) found.quantity = 'Enter a whole number from 1 to 1,000,000.';
    if (!form.location_code) found.location_code = 'Choose a free location.';
    errors.setFields(found);
    if (Object.keys(found).length) return;
    setSaving(true);
    try {
      const pallet = await loadPallet({
        pallet_number: form.pallet_number.trim().toUpperCase(), barcode: form.barcode.trim(), item_name: form.item_name.trim(),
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
        <Field label="Pallet number" value={form.pallet_number} onChange={set('pallet_number')} maxLength={RULES.palletNumber.max}
          required autoComplete="off" placeholder="PLT-261129-01" error={errors.fields.pallet_number}
          hint="Letters, digits and hyphens; saved in capitals." />
        <Field label="Barcode" value={form.barcode} onChange={set('barcode')} maxLength={RULES.barcode.max}
          required autoComplete="off" inputMode="numeric" placeholder="089044170000000123" error={errors.fields.barcode}
          hint="8–18 digits (EAN, UPC, GTIN or SSCC)." />
        <Field label="Item name" value={form.item_name} onChange={set('item_name')} maxLength={RULES.itemName.max}
          required error={errors.fields.item_name} />
        <Field label="Quantity" type="number" inputMode="numeric" min={1} max={1000000} step={1} value={form.quantity}
          onChange={set('quantity')} required error={errors.fields.quantity} />
      </div>
    </Modal>
  );
}
