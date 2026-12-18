import { z } from 'zod';

export const ACCENTS = ['slate', 'blue', 'emerald', 'amber', 'rose', 'violet'] as const;
export type Accent = (typeof ACCENTS)[number];

export function isValidTimezone(tz: string): boolean {
  try {
    new Intl.DateTimeFormat('en-US', { timeZone: tz });
    return true;
  } catch {
    return false;
  }
}

/** Yalnızca http:// veya https:// ile başlayan URL'ler güvenlidir (javascript: vb. reddedilir). */
export function isSafeUrl(url: string): boolean {
  const u = url.trim();
  if (!/^https?:\/\//i.test(u)) return false;
  try {
    const parsed = new URL(u);
    return parsed.protocol === 'http:' || parsed.protocol === 'https:';
  } catch {
    return false;
  }
}

const isoDate = z.string().refine((s) => !Number.isNaN(Date.parse(s)), 'Geçersiz ISO tarih');

const base = {
  id: z.string().min(1).max(64),
  title: z.string().min(1).max(80),
  accentColor: z.enum(ACCENTS),
  w: z.number().int().min(2).max(6),
  h: z.number().int().min(2).max(5),
};

export const CountdownSchema = z.object({
  ...base,
  type: z.literal('countdown'),
  targetIso: isoDate,
  createdIso: isoDate.optional(),
  showProgress: z.boolean(),
  subtitle: z.string().max(120).optional(),
});

export const TodoSchema = z.object({
  ...base,
  type: z.literal('todo'),
  items: z
    .array(z.object({ id: z.string().min(1).max(64), text: z.string().min(1).max(200), done: z.boolean() }))
    .max(50),
});

export const NoteSchema = z.object({
  ...base,
  type: z.literal('note'),
  content: z.string().max(5000),
  tags: z.array(z.string().min(1).max(30)).max(10).optional(),
});

export const ClockSchema = z.object({
  ...base,
  type: z.literal('clock'),
  city: z.string().min(1).max(60),
  timezone: z.string().refine(isValidTimezone, 'Geçersiz IANA timezone'),
  format24h: z.boolean(),
});

export const WeatherSchema = z.object({
  ...base,
  type: z.literal('weather'),
  city: z.string().min(1).max(60),
});

export const LinkSchema = z.object({
  ...base,
  type: z.literal('link'),
  links: z
    .array(
      z.object({
        label: z.string().min(1).max(60),
        url: z.string().max(2048).refine(isSafeUrl, 'Yalnızca http(s) URL kabul edilir'),
      }),
    )
    .min(1)
    .max(12),
});

export const MetricSchema = z.object({
  ...base,
  type: z.literal('metric'),
  value: z.number().finite(),
  target: z.number().finite(),
  unit: z.string().max(20),
  step: z.number().finite().positive().default(1),
});

export const WidgetSchema = z.discriminatedUnion('type', [
  CountdownSchema,
  TodoSchema,
  NoteSchema,
  ClockSchema,
  WeatherSchema,
  LinkSchema,
  MetricSchema,
]);

export type Widget = z.infer<typeof WidgetSchema>;
export type CountdownWidget = z.infer<typeof CountdownSchema>;
export type TodoWidget = z.infer<typeof TodoSchema>;
export type NoteWidget = z.infer<typeof NoteSchema>;
export type ClockWidget = z.infer<typeof ClockSchema>;
export type WeatherWidget = z.infer<typeof WeatherSchema>;
export type LinkWidget = z.infer<typeof LinkSchema>;
export type MetricWidget = z.infer<typeof MetricSchema>;
export type WidgetType = Widget['type'];

export const WIDGET_TYPES = ['countdown', 'todo', 'note', 'clock', 'weather', 'link', 'metric'] as const;

/** İstek gövdesi (frontend → proxy) */
export const WidgetRequestSchema = z.object({
  mode: z.enum(['create', 'edit']),
  prompt: z.string().trim().min(1, 'Boş istek').max(500),
  referenceTime: isoDate.optional(),
  currentWidget: WidgetSchema.optional(),
});
export type WidgetRequest = z.infer<typeof WidgetRequestSchema>;

/** localStorage'da saklanan kutu kaydı */
export const CanvasItemSchema = z.object({
  widget: WidgetSchema,
  x: z.number().int().min(0),
  y: z.number().int().min(0),
  w: z.number().int().min(1).max(12),
  h: z.number().int().min(1).max(30),
});
export type CanvasItem = z.infer<typeof CanvasItemSchema>;
