import prisma from '../config/prisma';
import { NotFoundError, BadRequestError } from '../config/errors';
import { ReviewInsightInput, BulkReviewInput } from './review.schemas';

export async function getAll(userId: string) {
  return prisma.analysis.findMany({
    where: { userId },
    orderBy: { createdAt: 'desc' },
  });
}

export async function getById(userId: string, analysisId: string) {
  const analysis = await prisma.analysis.findUnique({
    where: { id: analysisId },
    include: { transactions: true, insights: true, report: true },
  });

  if (!analysis || analysis.userId !== userId) {
    throw new NotFoundError('Analysis not found');
  }

  return analysis;
}

export async function reviewInsight(
  userId: string,
  analysisId: string,
  insightId: string,
  data: ReviewInsightInput,
) {
  const analysis = await prisma.analysis.findUnique({
    where: { id: analysisId },
  });

  if (!analysis || analysis.userId !== userId) {
    throw new NotFoundError('Analysis not found');
  }

  if (analysis.status !== 'AWAITING_REVIEW') {
    throw new BadRequestError('Analysis is not awaiting review');
  }

  const insight = await prisma.insight.findUnique({
    where: { id: insightId },
  });

  if (!insight || insight.analysisId !== analysisId) {
    throw new NotFoundError('Insight not found');
  }

  return prisma.insight.update({
    where: { id: insightId },
    data: {
      status: data.status,
      humanFeedback: data.humanFeedback ?? null,
      reviewedAt: new Date(),
    },
  });
}

export async function bulkReviewInsights(
  userId: string,
  analysisId: string,
  reviews: BulkReviewInput,
) {
  const analysis = await prisma.analysis.findUnique({
    where: { id: analysisId },
  });

  if (!analysis || analysis.userId !== userId) {
    throw new NotFoundError('Analysis not found');
  }

  if (analysis.status !== 'AWAITING_REVIEW') {
    throw new BadRequestError('Analysis is not awaiting review');
  }

  await prisma.$transaction(
    reviews.map((review) =>
      prisma.insight.update({
        where: { id: review.insightId },
        data: {
          status: review.status,
          humanFeedback: review.humanFeedback ?? null,
          reviewedAt: new Date(),
        },
      }),
    ),
  );

  return prisma.analysis.findUniqueOrThrow({
    where: { id: analysisId },
    include: { insights: true },
  });
}

export async function checkAllInsightsReviewed(analysisId: string): Promise<boolean> {
  const pendingCount = await prisma.insight.count({
    where: { analysisId, status: 'PENDING' },
  });
  return pendingCount === 0;
}
