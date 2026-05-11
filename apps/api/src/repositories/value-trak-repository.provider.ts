import { ConfigService } from '@nestjs/config';
import { InMemoryValueTrakRepository } from './in-memory-value-trak.repository';
import { PostgresValueTrakRepository } from './postgres-value-trak.repository';
import { VALUE_TRAK_REPOSITORY } from './value-trak.repository';

export const valueTrakRepositoryProvider = {
  provide: VALUE_TRAK_REPOSITORY,
  inject: [ConfigService],
  useFactory: async (config: ConfigService) => {
    const connectionString = config.get<string>('DATABASE_URL') ?? process.env.DATABASE_URL;
    if (!connectionString) {
      return new InMemoryValueTrakRepository();
    }

    const postgresRepository = new PostgresValueTrakRepository(connectionString);
    try {
      await postgresRepository.verifyConnection();
      return postgresRepository;
    } catch (error) {
      // Preserve demo bootability when local Postgres is not running.
      console.warn(`Postgres repository unavailable, falling back to in-memory data: ${(error as Error).message}`);
      return new InMemoryValueTrakRepository();
    }
  },
};
