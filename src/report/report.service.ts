import prisma from '../config/prisma';
import { NotFoundError, BadRequestError } from '../config/errors';
import * as agentService from '../agent/agent.service';

export async function generateReport(userId: string, analysisId: string) {
  const analysis = await prisma.analysis.findUnique({
    where: { id: analysisId },
    include: { insights: true },
  });

  if (!analysis || analysis.userId !== userId) {
    throw new NotFoundError('Analysis not found');
  }

  const hasPending = analysis.insights.some((i) => i.status === 'PENDING');
  if (hasPending) {
    throw new BadRequestError('All insights must be reviewed before generating a report');
  }

  return agentService.generateReport(analysisId);
}
