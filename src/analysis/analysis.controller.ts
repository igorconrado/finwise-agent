import { Request, Response, NextFunction } from 'express';
import * as analysisService from './analysis.service';
import * as agentService from '../agent/agent.service';

export async function getAll(req: Request, res: Response, next: NextFunction) {
  try {
    const analyses = await analysisService.getAll(req.user!.userId);
    res.json(analyses);
  } catch (error) {
    next(error);
  }
}

export async function getById(req: Request, res: Response, next: NextFunction) {
  try {
    const analysis = await analysisService.getById(req.user!.userId, req.params.analysisId as string);
    res.json(analysis);
  } catch (error) {
    next(error);
  }
}

export async function runAnalysis(req: Request, res: Response, next: NextFunction) {
  try {
    const result = await agentService.runAnalysis(req.params.analysisId as string);
    res.json(result);
  } catch (error) {
    next(error);
  }
}

export async function reviewInsight(req: Request, res: Response, next: NextFunction) {
  try {
    const insight = await analysisService.reviewInsight(
      req.user!.userId,
      req.params.analysisId as string,
      req.params.insightId as string,
      req.body,
    );
    res.json(insight);
  } catch (error) {
    next(error);
  }
}

export async function bulkReviewInsights(req: Request, res: Response, next: NextFunction) {
  try {
    const result = await analysisService.bulkReviewInsights(
      req.user!.userId,
      req.params.analysisId as string,
      req.body,
    );
    res.json(result);
  } catch (error) {
    next(error);
  }
}
