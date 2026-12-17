import { z } from 'zod';

z.config({ jitless: true }); // no eval/new Function probing — keeps the strict CSP clean

export const contactSchema = z.object({
  name: z.string('נא למלא שם מלא').trim().min(2, 'נא למלא שם מלא').max(80, 'השם ארוך מדי'),
  phone: z.string('נא למלא מספר טלפון').trim().regex(/^[0-9+\-\s()]{9,16}$/, 'נא למלא מספר טלפון תקין, לדוגמה 050-1234567'),
  email: z.string().trim().max(120).refine((v) => v === '' || /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v), 'כתובת הדואר האלקטרוני אינה תקינה').default(''),
  message: z.string('נא לתאר בקצרה את נושא הפנייה').trim().min(5, 'נא לתאר בקצרה את נושא הפנייה').max(2000, 'ההודעה ארוכה מדי (עד 2,000 תווים)'),
});
export type ContactInput = z.infer<typeof contactSchema>;
export type FieldErrors = Partial<Record<keyof ContactInput, string>>;

export function validateContact(data: unknown): { ok: true; data: ContactInput } | { ok: false; errors: FieldErrors } {
  const r = contactSchema.safeParse(data);
  if (r.success) return { ok: true, data: r.data };
  const errors: FieldErrors = {};
  for (const i of r.error.issues) { const k = i.path[0] as keyof ContactInput; if (!errors[k]) errors[k] = i.message; }
  return { ok: false, errors };
}
