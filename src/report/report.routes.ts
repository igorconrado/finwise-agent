import { Router, Request, Response, NextFunction } from 'express';
import { authenticate } from '../middleware/auth.middleware';
import * as reportService from './report.service';

const router = Router();

router.post('/:analysisId/report', authenticate, async (req: Request, res: Response, next: NextFunction) => {
  try {
    const report = await reportService.generateReport(req.user!.userId, req.params.analysisId as string);
    res.status(201).json(report);
  } catch (error) {
    next(error);
  }
});

export default router;
