import { z } from 'zod';

export const IngestPayloadSchema = z.object({
  v: z.literal(1),
  deviceId: z.string().uuid(),
  h3: z.string().regex(/^[0-9a-f]+$/), // Basic H3 hex validation
  ts: z.number().refine(val => Math.abs(Date.now() - val) < 600000, {
    message: "Timestamp must be within last 10 minutes" // Reject replays
  }),
  readings: z.array(z.object({
    p: z.number().min(870).max(1084), // Earth's recorded range
    t: z.number()
  })),
  delta: z.object({
    d: z.number(),
    dur: z.number(),
    class: z.enum(['STABLE', 'NOTABLE', 'SEVERE', 'EXTREME'])
  }),
  filtered: z.boolean(),
  filterReason: z.string().nullable()
});
