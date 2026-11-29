/** Field rules shared by the forms. They mirror the API serializers, which remain the real check. */
export interface Rule { max: number; pattern?: RegExp; message?: string }

export const RULES = {
  palletNumber: { max: 30, pattern: /^[A-Za-z0-9][A-Za-z0-9-]{2,29}$/, message: 'Use 3–30 letters, digits or hyphens, e.g. PLT-261129-01.' },
  barcode: { max: 18, pattern: /^[0-9]{8,18}$/, message: 'Use 8 to 18 digits.' },
  itemName: { max: 120, pattern: /^[A-Za-z0-9][A-Za-z0-9 .,&()/'%+-]*$/, message: "Start with a letter or digit; use letters, digits, spaces and . , & ( ) / ' % + -" },
  username: { max: 30, pattern: /^[A-Za-z0-9@.+_-]{3,30}$/, message: '3–30 letters, digits and @ . + - _ (no spaces).' },
  email: { max: 254 },
  personName: { max: 50, pattern: /^[A-Za-z][A-Za-z .'-]*$/, message: "Use letters, spaces, apostrophes, dots and hyphens." },
  password: { max: 128 },
  displayName: { max: 100, pattern: /^[A-Za-z0-9][A-Za-z0-9 &()/,.'-]*$/, message: "Start with a letter or digit; use letters, digits, spaces and & ( ) / , . ' -" },
  description: { max: 255, pattern: /^[^\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f<>]*$/, message: 'Remove < > and control characters.' },
  search: { max: 100 },
} satisfies Record<string, Rule>;

/** Error message for a trimmed value, or undefined when valid. Empty values are the caller's "required" check. */
export function check(rule: Rule, value: string): string | undefined {
  const v = value.trim();
  if (!v) return undefined;
  if (v.length > rule.max) return `At most ${rule.max} characters.`;
  if (rule.pattern && !rule.pattern.test(v)) return rule.message;
  return undefined;
}
