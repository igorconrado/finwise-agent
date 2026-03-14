import { Request, Response, NextFunction } from 'express';
import fs from 'fs';
import * as uploadService from './upload.service';
import { BadRequestError } from '../config/errors';

export async function upload(req: Request, res: Response, next: NextFunction) {
  try {
    if (!req.file) {
      throw new BadRequestError('CSV file is required');
    }

    const month = parseInt(req.body.month, 10);
    const year = parseInt(req.body.year, 10);

    if (isNaN(month) || month < 1 || month > 12) {
      throw new BadRequestError('Month must be between 1 and 12');
    }

    if (isNaN(year) || year < 2000) {
      throw new BadRequestError('Year must be 2000 or later');
    }

    const transactions = await uploadService.parseCSV(req.file.path);

    if (transactions.length === 0) {
      throw new BadRequestError('No valid transactions found in CSV');
    }

    const result = await uploadService.createAnalysis(req.user!.userId, month, year, transactions);

    res.status(201).json(result);
  } catch (error) {
    next(error);
  } finally {
    if (req.file?.path) {
      fs.unlink(req.file.path, () => {});
    }
  }
}
