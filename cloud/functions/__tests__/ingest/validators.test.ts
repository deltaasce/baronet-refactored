import { IngestPayloadSchema } from '../../src/ingest/validators';

describe('validators', () => {
  it('should validate correct payload', () => {
    const validPayload = {
      v: 1,
      deviceId: '123e4567-e89b-12d3-a456-426614174000',
      h3: '8928308280fffff',
      ts: Date.now(),
      readings: [
        { p: 1013.25, t: Date.now() - 5000 },
        { p: 1013.26, t: Date.now() }
      ],
      delta: {
        d: 0.01,
        dur: 5,
        class: 'STABLE'
      },
      filtered: false,
      filterReason: null
    };

    const result = IngestPayloadSchema.safeParse(validPayload);
    expect(result.success).toBe(true);
  });

  it('should reject payload missing deviceId', () => {
    const invalidPayload = {
      h3: '8928308280fffff',
      ts: 1620000000000,
      readings: [],
      delta: 0,
      filtered: false
    };

    const result = IngestPayloadSchema.safeParse(invalidPayload);
    expect(result.success).toBe(false);
  });
});
