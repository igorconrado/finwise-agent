// TODO: Replace mock responses with real Anthropic Claude API calls
// when ANTHROPIC_API_KEY is available. Prompt templates are in prompts.ts.

import prisma from '../config/prisma';
import { NotFoundError } from '../config/errors';
import { Transaction, InsightType } from '@prisma/client';

interface CategorizedTransaction {
  id: string;
  category: string;
  isAnomaly: boolean;
  anomalyReason: string | null;
}

const CATEGORY_KEYWORDS: Record<string, string[]> = {
  Salary: ['salário', 'salary', 'monthly salary'],
  Freelance: ['freelance'],
  Housing: ['aluguel', 'rent', 'rent payment'],
  Food: ['mercado', 'supermercado', 'food', 'grocery', 'restaurant', 'coffee'],
  Transport: ['uber', 'ônibus', 'transport', 'gas station', 'bus'],
  Entertainment: ['netflix', 'spotify', 'cinema', 'movie', 'streaming', 'theater'],
  Health: ['farmácia', 'médico', 'health', 'pharmacy', 'gym', 'health insurance'],
  Utilities: ['electricity', 'internet', 'water', 'luz', 'água'],
  Shopping: ['clothing', 'shopping', 'store', 'roupa'],
  Investment: ['investment', 'dividends', 'investimento'],
};

function categorizeByKeyword(description: string): string {
  const lower = description.toLowerCase();
  for (const [category, keywords] of Object.entries(CATEGORY_KEYWORDS)) {
    if (keywords.some((kw) => lower.includes(kw))) {
      return category;
    }
  }
  return 'Other';
}

export async function categorizeTransactions(transactions: Transaction[]) {
  const categorized: CategorizedTransaction[] = transactions.map((t) => {
    const category = t.type === 'INCOME'
      ? categorizeByKeyword(t.description)
      : categorizeByKeyword(t.description);

    const isAnomaly = t.type === 'EXPENSE' && t.amount > 1000;
    const anomalyReason = isAnomaly
      ? `Valor de R$ ${t.amount.toFixed(2)} acima do esperado para a categoria ${category}`
      : null;

    return { id: t.id, category, isAnomaly, anomalyReason };
  });

  for (const item of categorized) {
    await prisma.transaction.update({
      where: { id: item.id },
      data: {
        category: item.category,
        isAnomaly: item.isAnomaly,
        anomalyReason: item.anomalyReason,
      },
    });
  }

  return categorized;
}

export async function generateInsights(analysisId: string) {
  const analysis = await prisma.analysis.findUniqueOrThrow({
    where: { id: analysisId },
    include: { transactions: true },
  });

  const categoryBreakdown = analysis.transactions
    .filter((t) => t.type === 'EXPENSE')
    .reduce<Record<string, number>>((acc, t) => {
      const cat = t.category || 'Other';
      acc[cat] = (acc[cat] || 0) + t.amount;
      return acc;
    }, {});

  const sorted = Object.entries(categoryBreakdown).sort(([, a], [, b]) => b - a);
  const topCategory = sorted[0] || ['Other', 0];

  const anomalies = analysis.transactions.filter((t) => t.isAnomaly);
  const balance = analysis.totalIncome - analysis.totalExpenses;
  const savingsRate = analysis.totalIncome > 0
    ? ((balance / analysis.totalIncome) * 100).toFixed(1)
    : '0.0';

  const reduction = (topCategory[1] as number * 0.1).toFixed(2);

  const mockInsights: { type: InsightType; content: string }[] = [
    {
      type: 'PATTERN',
      content: `A categoria com maior gasto no mês foi ${topCategory[0]}, totalizando R$ ${(topCategory[1] as number).toFixed(2)}. Isso representa ${((topCategory[1] as number / analysis.totalExpenses) * 100).toFixed(1)}% das despesas totais.`,
    },
    {
      type: 'PATTERN',
      content: `Sua taxa de poupança foi de ${savingsRate}%, com um saldo positivo de R$ ${balance.toFixed(2)}. ${Number(savingsRate) >= 20 ? 'Excelente! Você está acima da meta recomendada de 20%.' : 'Recomenda-se buscar uma taxa de poupança de pelo menos 20%.'}`,
    },
    {
      type: 'ANOMALY',
      content: anomalies.length > 0
        ? `Foram detectadas ${anomalies.length} transação(ões) com valores atípicos: ${anomalies.map((a) => `${a.description} (R$ ${a.amount.toFixed(2)})`).join(', ')}. Verifique se esses gastos estão dentro do planejado.`
        : `Nenhuma transação com valor atípico foi detectada neste mês. Seus gastos estão dentro dos padrões esperados.`,
    },
    {
      type: 'RECOMMENDATION',
      content: `Considere reduzir os gastos com ${topCategory[0]} em 10% (economia de R$ ${reduction}). Pequenas reduções consistentes geram grande impacto ao longo do ano.`,
    },
    {
      type: 'RECOMMENDATION',
      content: `Com base no saldo atual de R$ ${balance.toFixed(2)}, sugerimos reservar R$ ${(balance * 0.3).toFixed(2)} para uma reserva de emergência e R$ ${(balance * 0.2).toFixed(2)} para investimentos de longo prazo.`,
    },
  ];

  const insights = [];
  for (const item of mockInsights) {
    const insight = await prisma.insight.create({
      data: {
        analysisId,
        type: item.type,
        content: item.content,
      },
    });
    insights.push(insight);
  }

  return insights;
}

export async function generateReport(analysisId: string) {
  const analysis = await prisma.analysis.findUniqueOrThrow({
    where: { id: analysisId },
    include: {
      transactions: true,
      insights: { where: { status: 'APPROVED' } },
    },
  });

  const categoryTotals = analysis.transactions
    .filter((t) => t.type === 'EXPENSE')
    .reduce<Record<string, number>>((acc, t) => {
      const cat = t.category || 'Other';
      acc[cat] = (acc[cat] || 0) + t.amount;
      return acc;
    }, {});

  const topCategories = Object.entries(categoryTotals)
    .sort(([, a], [, b]) => b - a)
    .slice(0, 5)
    .map(([cat, amount]) => ({ category: cat, amount }));

  const balance = analysis.totalIncome - analysis.totalExpenses;
  const savingsRate = analysis.totalIncome > 0
    ? (balance / analysis.totalIncome) * 100
    : 0;

  const topCategoriesText = topCategories
    .map((c) => `${c.category} (R$ ${c.amount.toFixed(2)})`)
    .join(', ');

  const summary = `No mês ${analysis.month}/${analysis.year}, sua renda total foi de R$ ${analysis.totalIncome.toFixed(2)}, enquanto as despesas somaram R$ ${analysis.totalExpenses.toFixed(2)}. O saldo do período foi de R$ ${balance.toFixed(2)}, resultando em uma taxa de poupança de ${savingsRate.toFixed(1)}%.

As principais categorias de gasto foram: ${topCategoriesText}. ${topCategories.length > 0 ? `A categoria ${topCategories[0].category} liderou os gastos com R$ ${topCategories[0].amount.toFixed(2)}.` : ''} É importante monitorar essas categorias para identificar oportunidades de economia.

${savingsRate >= 20 ? 'Parabéns! Sua taxa de poupança está acima dos 20% recomendados. Continue mantendo esse hábito e considere direcionar o excedente para investimentos diversificados.' : `Sua taxa de poupança de ${savingsRate.toFixed(1)}% está abaixo da meta recomendada de 20%. Sugerimos revisar os gastos nas categorias principais e estabelecer um orçamento mensal para alcançar essa meta progressivamente.`}`;

  const report = await prisma.report.create({
    data: {
      analysisId,
      summary,
      topCategories: topCategories,
      totalIncome: analysis.totalIncome,
      totalExpenses: analysis.totalExpenses,
      balance,
      savingsRate,
    },
  });

  await prisma.analysis.update({
    where: { id: analysisId },
    data: { status: 'APPROVED' },
  });

  return report;
}

export async function runAnalysis(analysisId: string) {
  const analysis = await prisma.analysis.findUnique({
    where: { id: analysisId },
    include: { transactions: true },
  });

  if (!analysis) {
    throw new NotFoundError('Analysis not found');
  }

  await prisma.analysis.update({
    where: { id: analysisId },
    data: { status: 'PROCESSING' },
  });

  await categorizeTransactions(analysis.transactions);

  await generateInsights(analysisId);

  await prisma.analysis.update({
    where: { id: analysisId },
    data: { status: 'AWAITING_REVIEW' },
  });

  const updated = await prisma.analysis.findUniqueOrThrow({
    where: { id: analysisId },
    include: { transactions: true, insights: true },
  });

  return updated;
}
