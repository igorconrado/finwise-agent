import fs from 'fs';
import { parse } from 'csv-parse';
import prisma from '../config/prisma';
import { BadRequestError } from '../config/errors';
import { TransactionType } from '@prisma/client';

interface ParsedTransaction {
  date: Date;
  description: string;
  amount: number;
  type: TransactionType;
}

export function parseCSV(filePath: string): Promise<ParsedTransaction[]> {
  return new Promise((resolve, reject) => {
    const transactions: ParsedTransaction[] = [];

    fs.createReadStream(filePath)
      .pipe(parse({ columns: true, trim: true, skip_empty_lines: true }))
      .on('data', (row: Record<string, string>) => {
        const date = new Date(row.date);
        const amount = parseFloat(row.amount);
        const type = row.type?.toUpperCase();

        if (isNaN(date.getTime()) || isNaN(amount) || !['INCOME', 'EXPENSE'].includes(type)) {
          return;
        }

        transactions.push({
          date,
          description: row.description,
          amount,
          type: type as TransactionType,
        });
      })
      .on('end', () => resolve(transactions))
      .on('error', reject);
  });
}

export async function createAnalysis(
  userId: string,
  month: number,
  year: number,
  transactions: ParsedTransaction[],
) {
  const existing = await prisma.analysis.findUnique({
    where: { userId_month_year: { userId, month, year } },
  });

  if (existing) {
    throw new BadRequestError(`Analysis for ${month}/${year} already exists`);
  }

  const totalIncome = transactions
    .filter((t) => t.type === 'INCOME')
    .reduce((sum, t) => sum + t.amount, 0);

  const totalExpenses = transactions
    .filter((t) => t.type === 'EXPENSE')
    .reduce((sum, t) => sum + t.amount, 0);

  const analysis = await prisma.analysis.create({
    data: {
      userId,
      month,
      year,
      totalIncome,
      totalExpenses,
      transactions: {
        create: transactions.map((t) => ({
          description: t.description,
          amount: t.amount,
          type: t.type,
          date: t.date,
        })),
      },
    },
    include: { transactions: true },
  });

  return {
    id: analysis.id,
    month: analysis.month,
    year: analysis.year,
    status: analysis.status,
    totalIncome: analysis.totalIncome,
    totalExpenses: analysis.totalExpenses,
    transactionCount: analysis.transactions.length,
  };
}
