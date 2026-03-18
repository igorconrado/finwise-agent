import { Router } from 'express';
import { authenticate } from '../middleware/auth.middleware';
import { validate } from '../middleware/validate.middleware';
import { ReviewInsightSchema, BulkReviewSchema } from './review.schemas';
import * as analysisController from './analysis.controller';

const router = Router();

router.use(authenticate);

router.get('/', analysisController.getAll);
router.get('/:analysisId', analysisController.getById);
router.post('/:analysisId/run', analysisController.runAnalysis);
router.patch('/:analysisId/insights/:insightId/review', validate(ReviewInsightSchema), analysisController.reviewInsight);
router.post('/:analysisId/insights/bulk-review', validate(BulkReviewSchema), analysisController.bulkReviewInsights);

export default router;
