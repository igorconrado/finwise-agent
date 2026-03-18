import { z } from 'zod';

export const ReviewInsightSchema = z.object({
  status: z.enum(['APPROVED', 'REJECTED']),
  humanFeedback: z.string().optional(),
});

export const BulkReviewSchema = z.array(
  z.object({
    insightId: z.string().min(1, 'insightId is required'),
    status: z.enum(['APPROVED', 'REJECTED']),
    humanFeedback: z.string().optional(),
  }),
);

export type ReviewInsightInput = z.infer<typeof ReviewInsightSchema>;
export type BulkReviewInput = z.infer<typeof BulkReviewSchema>;
