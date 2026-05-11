import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import {
  AuthController,
  BenefitsController,
  BusinessAreasController,
  DashboardController,
  HealthController,
  InitiativesController,
  KpisController,
  OutcomeMappingController,
  ProgramsController,
  RepairActionsController,
  RoadmapController,
  SavedViewsController,
  SuggestionsController,
  ValueItemsController,
  ValueLibraryController,
} from './value-trak.controller';
import { valueTrakRepositoryProvider } from './repositories/value-trak-repository.provider';
import { ValueTrakService } from './value-trak.service';

@Module({
  imports: [ConfigModule.forRoot({ isGlobal: true })],
  controllers: [
    AuthController,
    BusinessAreasController,
    ProgramsController,
    InitiativesController,
    ValueItemsController,
    RepairActionsController,
    RoadmapController,
    SavedViewsController,
    ValueLibraryController,
    SuggestionsController,
    KpisController,
    DashboardController,
    BenefitsController,
    OutcomeMappingController,
    HealthController,
  ],
  providers: [valueTrakRepositoryProvider, ValueTrakService],
})
export class AppModule {}
