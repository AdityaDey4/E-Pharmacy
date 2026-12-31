import { Injectable } from '@nestjs/common';
import { InjectConnection } from '@nestjs/mongoose';
import { Connection } from 'mongoose';
import { PrismaService } from '../../database/postgres/prisma.service';

export type Status = 'up' | 'down';

const TIMEOUT_MS = 3000;

@Injectable()
export class HealthService {
  constructor(
    private readonly prisma: PrismaService,
    @InjectConnection() private readonly mongo: Connection,
  ) {}

  async check(): Promise<{ postgres: Status; mongodb: Status }> {
    const [postgres, mongodb] = await Promise.all([
      this.ping(async () => this.prisma.$queryRaw`SELECT 1`),
      this.ping(async () => {
        if (!this.mongo.db) throw new Error('not connected');
        await this.mongo.db.admin().ping();
      }),
    ]);
    return { postgres, mongodb };
  }

  private async ping(query: () => Promise<unknown>): Promise<Status> {
    let timer: NodeJS.Timeout | undefined;
    const timeout = new Promise<never>((_, reject) => {
      timer = setTimeout(() => reject(new Error('timeout')), TIMEOUT_MS);
    });

    try {
      await Promise.race([query(), timeout]);
      return 'up';
    } catch {
      return 'down';
    } finally {
      clearTimeout(timer);
    }
  }
}
