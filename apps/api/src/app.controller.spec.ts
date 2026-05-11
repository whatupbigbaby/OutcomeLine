import { Test } from '@nestjs/testing';
import { HealthController } from './value-trak.controller';

describe('HealthController', () => {
  let controller: HealthController;

  beforeEach(async () => {
    const app = await Test.createTestingModule({
      controllers: [HealthController],
    }).compile();

    controller = app.get<HealthController>(HealthController);
  });

  describe('health', () => {
    it('returns an ok envelope', () => {
      expect(controller.health().data.status).toBe('ok');
    });
  });
});
