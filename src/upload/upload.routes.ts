import { Router, Request, Response, NextFunction } from 'express';
import multer from 'multer';
import path from 'path';
import { authenticate } from '../middleware/auth.middleware';
import { BadRequestError } from '../config/errors';
import * as uploadController from './upload.controller';

const storage = multer.diskStorage({
  destination: 'uploads/',
  filename: (_req, file, cb) => {
    const uniqueName = `${Date.now()}-${file.originalname}`;
    cb(null, uniqueName);
  },
});

const multerUpload = multer({
  storage,
  limits: { fileSize: 5 * 1024 * 1024 },
  fileFilter: (_req, file, cb) => {
    const ext = path.extname(file.originalname).toLowerCase();
    if (ext !== '.csv') {
      cb(new Error('Only CSV files are allowed'));
      return;
    }
    cb(null, true);
  },
});

function handleMulterUpload(req: Request, res: Response, next: NextFunction) {
  multerUpload.single('file')(req, res, (err) => {
    if (err) {
      next(new BadRequestError(err.message));
      return;
    }
    next();
  });
}

const router = Router();

router.post('/', authenticate, handleMulterUpload, uploadController.upload);

export default router;
