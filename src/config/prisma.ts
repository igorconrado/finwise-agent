import { PrismaPg } from '@prisma/adapter-pg';
import { PrismaClient } from '@prisma/client';

const url = new URL(process.env.DATABASE_URL!);
const adapter = new PrismaPg({
  host: url.hostname,
  port: Number(url.port) || 5432,
  user: url.username,
  password: decodeURIComponent(url.password),
  database: url.pathname.slice(1),
});
const prisma = new PrismaClient({ adapter });

export default prisma;
