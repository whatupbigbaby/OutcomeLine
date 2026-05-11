import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  Optional,
  Param,
  Patch,
  Post,
  Query,
} from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import { ok } from './common/envelope';
import {
  CreateInitiativeDto,
  CreateProgramDto,
  CreateRepairActionDto,
  CreateSavedViewDto,
  CreateValueItemFromTemplateDto,
  CreateValueItemDto,
  CreateValueTemplateCategoryDto,
  CreateValueTemplateDto,
  CreateValueTemplateSubtypeDto,
  GenerateValueSuggestionsDto,
  LoginDto,
  AddEvidenceSignalDto,
  PatchContributionClaimReviewDto,
  PatchEvidenceSignalDto,
  RecordRepairActionReviewDto,
  SuggestValueItemOutcomeMappingDto,
  UpdateInitiativeDto,
  UpdateProgramDto,
  UpdateRepairActionDto,
  UpdateSavedViewDto,
  UpdateValueItemDto,
  UpdateValueTemplateCategoryDto,
  UpdateValueTemplateDto,
  UpdateValueTemplateSubtypeDto,
} from './value-trak.dto';
import { ValueTrakService } from './value-trak.service';

@ApiTags('auth')
@Controller('auth')
export class AuthController {
  constructor(private readonly valueTrak: ValueTrakService) {}

  @Post('login')
  @HttpCode(200)
  @ApiOperation({ summary: 'Authenticate with the demo local auth flow.' })
  async login(@Body() body: LoginDto) {
    return ok(await this.valueTrak.login(body.email));
  }

  @Get('me')
  @ApiOperation({ summary: 'Return the current demo user.' })
  async me() {
    return ok(await this.valueTrak.currentUser());
  }
}

@ApiTags('reference')
@Controller('business-areas')
export class BusinessAreasController {
  constructor(private readonly valueTrak: ValueTrakService) {}

  @Get()
  @ApiOperation({ summary: 'List seeded business areas.' })
  async list() {
    return ok(await this.valueTrak.listBusinessAreas());
  }
}

@ApiTags('programs')
@Controller('programs')
export class ProgramsController {
  constructor(private readonly valueTrak: ValueTrakService) {}

  @Get()
  @ApiOperation({ summary: 'List program groups with value rollups.' })
  async list() {
    return ok(await this.valueTrak.listPrograms());
  }

  @Post()
  @ApiOperation({ summary: 'Create a program grouping container.' })
  async create(@Body() body: CreateProgramDto) {
    return ok(await this.valueTrak.createProgram(body));
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get a program value workspace detail payload.' })
  async detail(@Param('id') id: string) {
    return ok(await this.valueTrak.getProgramDetail(id));
  }

  @Patch(':id')
  @ApiOperation({ summary: 'Update a program grouping container.' })
  async update(@Param('id') id: string, @Body() body: UpdateProgramDto) {
    return ok(await this.valueTrak.updateProgram(id, body));
  }
}

@ApiTags('initiatives')
@Controller('initiatives')
export class InitiativesController {
  constructor(private readonly valueTrak: ValueTrakService) {}

  @Get()
  @ApiOperation({
    summary: 'List initiatives with optional search and filters.',
  })
  async list(
    @Query('programId') programId?: string | string[],
    @Query('programIds') programIds?: string,
    @Query('businessAreaId') businessAreaId?: string,
    @Query('search') search?: string,
  ) {
    return ok(
      await this.valueTrak.listInitiatives({
        programId: firstQueryValue(programId),
        programIds: parseProgramIds(programId, programIds),
        businessAreaId,
        search,
      }),
    );
  }

  @Post()
  @ApiOperation({ summary: 'Create a roadmap initiative.' })
  async create(@Body() body: CreateInitiativeDto) {
    return ok(await this.valueTrak.createInitiative(body));
  }

  @Patch(':id')
  @ApiOperation({ summary: 'Update a roadmap initiative.' })
  async update(@Param('id') id: string, @Body() body: UpdateInitiativeDto) {
    return ok(await this.valueTrak.updateInitiative(id, body));
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get initiative detail.' })
  async detail(@Param('id') id: string) {
    return ok(await this.valueTrak.getInitiative(id));
  }

  @Get(':id/value-items')
  @ApiOperation({ summary: 'List value items attached to an initiative.' })
  async values(@Param('id') id: string) {
    return ok(await this.valueTrak.listValueItems({ initiativeId: id }));
  }
}

@ApiTags('value-items')
@Controller('value-items')
export class ValueItemsController {
  constructor(private readonly valueTrak: ValueTrakService) {}

  @Get()
  @ApiOperation({ summary: 'List incremental value items.' })
  async list(
    @Query('initiativeId') initiativeId?: string,
    @Query('valueCategoryId') valueCategoryId?: string,
    @Query('businessAreaId') businessAreaId?: string,
    @Query('programId') programId?: string | string[],
    @Query('programIds') programIds?: string,
    @Query('confidence') confidence?: 'low' | 'medium' | 'high',
  ) {
    return ok(
      await this.valueTrak.listValueItems({
        initiativeId,
        valueCategoryId,
        businessAreaId,
        programId: firstQueryValue(programId),
        programIds: parseProgramIds(programId, programIds),
        confidence,
      }),
    );
  }

  @Post()
  @ApiOperation({ summary: 'Create an incremental value item.' })
  async create(@Body() body: CreateValueItemDto) {
    return ok(await this.valueTrak.createValueItem(body));
  }

  @Patch(':id')
  @ApiOperation({ summary: 'Update an incremental value item.' })
  async update(@Param('id') id: string, @Body() body: UpdateValueItemDto) {
    return ok(await this.valueTrak.updateValueItem(id, body));
  }

  @Patch(':valueItemId/contribution-claims/:claimId/review')
  @ApiOperation({
    summary:
      'Patch narrow contribution-claim review fields for value-story governance.',
  })
  async patchClaimReview(
    @Param('valueItemId') valueItemId: string,
    @Param('claimId') claimId: string,
    @Body() body: PatchContributionClaimReviewDto,
  ) {
    return ok(
      await this.valueTrak.patchContributionClaimReview(
        valueItemId,
        claimId,
        body,
      ),
    );
  }

  @Post(':valueItemId/contribution-claims/:claimId/evidence-signals')
  @ApiOperation({
    summary:
      'Add a narrow evidence signal under a contribution claim for governance repair.',
  })
  async addEvidenceSignal(
    @Param('valueItemId') valueItemId: string,
    @Param('claimId') claimId: string,
    @Body() body: AddEvidenceSignalDto,
  ) {
    return ok(
      await this.valueTrak.addEvidenceSignal(valueItemId, claimId, body),
    );
  }

  @Patch(':valueItemId/contribution-claims/:claimId/evidence-signals/:evidenceSignalId')
  @ApiOperation({
    summary:
      'Patch narrow evidence source and strength fields for governance repair.',
  })
  async patchEvidenceSignal(
    @Param('valueItemId') valueItemId: string,
    @Param('claimId') claimId: string,
    @Param('evidenceSignalId') evidenceSignalId: string,
    @Body() body: PatchEvidenceSignalDto,
  ) {
    return ok(
      await this.valueTrak.patchEvidenceSignal(
        valueItemId,
        claimId,
        evidenceSignalId,
        body,
      ),
    );
  }
}

@ApiTags('repair-actions')
@Controller('repair-actions')
export class RepairActionsController {
  constructor(private readonly valueTrak: ValueTrakService) {}

  @Get()
  @ApiOperation({
    summary:
      'List persisted Roadmap Value Governance repair actions.',
  })
  async list(
    @Query('scopeType') scopeType?: CreateRepairActionDto['scopeType'],
    @Query('scopeId') scopeId?: string,
    @Query('status') status?: UpdateRepairActionDto['status'],
    @Query('includeResolved') includeResolved?: string,
  ) {
    return ok(
      await this.valueTrak.listRepairActions({
        scopeType,
        scopeId,
        status,
        includeResolved: includeResolved === 'true',
      }),
    );
  }

  @Post()
  @ApiOperation({
    summary:
      'Create a persisted governance repair action attached to a value-story scope.',
  })
  async create(@Body() body: CreateRepairActionDto) {
    return ok(await this.valueTrak.createRepairAction(body));
  }

  @Patch(':id')
  @ApiOperation({
    summary:
      'Assign, resolve, reopen, or update a governance repair action.',
  })
  async update(@Param('id') id: string, @Body() body: UpdateRepairActionDto) {
    return ok(await this.valueTrak.updateRepairAction(id, body));
  }

  @Post(':id/reviews')
  @HttpCode(200)
  @ApiOperation({
    summary:
      'Record review notes on a persisted governance repair action.',
  })
  async recordReview(
    @Param('id') id: string,
    @Body() body: RecordRepairActionReviewDto,
  ) {
    return ok(await this.valueTrak.recordRepairActionReview(id, body));
  }
}

@ApiTags('roadmap')
@Controller('roadmap')
export class RoadmapController {
  constructor(private readonly valueTrak: ValueTrakService) {}

  @Get('timeline')
  @ApiOperation({
    summary:
      'Return program > initiative > value marker data for the timeline.',
  })
  async timeline(
    @Query('view') view?: 'quarter' | 'half_year' | 'year' | 'two_year',
    @Query('startDate') startDate?: string,
    @Query('endDate') endDate?: string,
    @Query('businessAreaId') businessAreaId?: string,
    @Query('programId') programId?: string | string[],
    @Query('programIds') programIds?: string,
    @Query('valueCategoryId') valueCategoryId?: string,
    @Query('impactScore') impactScore?: string,
    @Query('confidence') confidence?: 'low' | 'medium' | 'high',
    @Query('preset')
    preset?:
      | 'full'
      | 'value_focus'
      | 'recent_wins'
      | 'upcoming'
      | 'presentation',
    @Query('displayMode')
    displayMode?:
      | 'full'
      | 'value_focus'
      | 'recent_wins'
      | 'upcoming'
      | 'presentation',
    @Query('recentWindowDays') recentWindowDays?: string,
    @Query('upcomingWindowDays') upcomingWindowDays?: string,
  ) {
    return ok(
      await this.valueTrak.timeline({
        view,
        startDate,
        endDate,
        businessAreaId,
        programId: firstQueryValue(programId),
        programIds:
          parseProgramIds(programId, programIds).join(',') || undefined,
        valueCategoryId,
        impactScore,
        confidence,
        preset,
        displayMode,
        recentWindowDays,
        upcomingWindowDays,
      }),
    );
  }
}

@ApiTags('value-library')
@Controller()
export class ValueLibraryController {
  constructor(private readonly valueTrak: ValueTrakService) {}

  @Get('value-categories')
  @ApiOperation({ summary: 'List business value categories.' })
  async categories() {
    return ok(await this.valueTrak.listCategories());
  }

  @Post('value-categories')
  @ApiOperation({ summary: 'Create a custom business value category.' })
  async createCategory(@Body() body: CreateValueTemplateCategoryDto) {
    return ok(await this.valueTrak.createCategory(body));
  }

  @Patch('value-categories/:id')
  @ApiOperation({ summary: 'Update a business value category.' })
  async updateCategory(
    @Param('id') id: string,
    @Body() body: UpdateValueTemplateCategoryDto,
  ) {
    return ok(await this.valueTrak.updateCategory(id, body));
  }

  @Get('value-categories/:id/subtypes')
  @ApiOperation({ summary: 'List subtypes for one value category.' })
  async subTypesByCategory(@Param('id') id: string) {
    return ok(await this.valueTrak.listSubTypes(id));
  }

  @Get('value-subtypes')
  @ApiOperation({ summary: 'List all value subtypes.' })
  async subTypes(@Query('valueCategoryId') valueCategoryId?: string) {
    return ok(await this.valueTrak.listSubTypes(valueCategoryId));
  }

  @Post('value-subtypes')
  @ApiOperation({ summary: 'Create a custom subtype under a value category.' })
  async createSubType(@Body() body: CreateValueTemplateSubtypeDto) {
    return ok(await this.valueTrak.createSubType(body));
  }

  @Patch('value-subtypes/:id')
  @ApiOperation({ summary: 'Update a value subtype.' })
  async updateSubType(
    @Param('id') id: string,
    @Body() body: UpdateValueTemplateSubtypeDto,
  ) {
    return ok(await this.valueTrak.updateSubType(id, body));
  }

  @Get('value-templates')
  @ApiOperation({ summary: 'List/search reusable value templates.' })
  async templates(
    @Query('search') search?: string,
    @Query('valueCategoryId') valueCategoryId?: string,
    @Query('valueSubTypeId') valueSubTypeId?: string,
    @Query('kpiTag') kpiTag?: string,
    @Query('measureStyle') measureStyle?: string,
    @Query('evidenceType') evidenceType?: string,
    @Query('source') source?: 'seeded' | 'custom',
    @Query('onlyCustom') onlyCustom?: string,
    @Query('onlySeeded') onlySeeded?: string,
    @Query('hasSuggestedKpis') hasSuggestedKpis?: string,
  ) {
    return ok(
      await this.valueTrak.listTemplates({
        search,
        valueCategoryId,
        valueSubTypeId,
        kpiTag,
        measureStyle,
        evidenceType,
        source,
        onlyCustom: onlyCustom === 'true',
        onlySeeded: onlySeeded === 'true',
        hasSuggestedKpis: hasSuggestedKpis === 'true',
      }),
    );
  }

  @Post('value-templates')
  @ApiOperation({ summary: 'Create a custom reusable value template.' })
  async createTemplate(@Body() body: CreateValueTemplateDto) {
    return ok(await this.valueTrak.createTemplate(body));
  }

  @Patch('value-templates/:id')
  @ApiOperation({ summary: 'Update a reusable value template.' })
  async updateTemplate(
    @Param('id') id: string,
    @Body() body: UpdateValueTemplateDto,
  ) {
    return ok(await this.valueTrak.updateTemplate(id, body));
  }

  @Post('value-templates/:id/duplicate')
  @ApiOperation({ summary: 'Duplicate a seeded template into a custom template.' })
  async duplicateTemplate(@Param('id') id: string) {
    return ok(await this.valueTrak.duplicateTemplate(id));
  }

  @Post('value-templates/:id/value-items')
  @ApiOperation({
    summary:
      'Create an incremental value item snapshot from the current template version.',
  })
  async createValueItemFromTemplate(
    @Param('id') id: string,
    @Body() body: CreateValueItemFromTemplateDto,
  ) {
    return ok(await this.valueTrak.createValueItemFromTemplate(id, body));
  }
}

@ApiTags('suggestions')
@Controller('suggestions')
export class SuggestionsController {
  constructor(private readonly valueTrak: ValueTrakService) {}

  @Post('value-items')
  @HttpCode(200)
  @ApiOperation({
    summary:
      'Generate business-facing value suggestions from technical language.',
  })
  async generate(@Body() body: GenerateValueSuggestionsDto) {
    return ok({ suggestions: await this.valueTrak.generateSuggestions(body) });
  }
}

@ApiTags('kpis')
@Controller('kpis')
export class KpisController {
  constructor(private readonly valueTrak: ValueTrakService) {}

  @Get()
  @ApiOperation({ summary: 'List/search KPI definitions.' })
  async list(@Query('search') search?: string) {
    return ok(await this.valueTrak.listKpis(search));
  }
}

@ApiTags('dashboard')
@Controller('dashboard')
export class DashboardController {
  constructor(private readonly valueTrak: ValueTrakService) {}

  @Get('summary')
  @ApiOperation({ summary: 'Return executive dashboard rollups.' })
  async summary(
    @Query('startDate') startDate?: string,
    @Query('endDate') endDate?: string,
    @Query('businessAreaId') businessAreaId?: string,
    @Query('programId') programId?: string | string[],
    @Query('programIds') programIds?: string,
    @Query('valueCategoryId') valueCategoryId?: string,
    @Query('impactScore') impactScore?: string,
    @Query('confidence') confidence?: 'low' | 'medium' | 'high',
    @Query('preset')
    preset?:
      | 'full'
      | 'value_focus'
      | 'recent_wins'
      | 'upcoming'
      | 'presentation',
    @Query('recentWindowDays') recentWindowDays?: string,
    @Query('upcomingWindowDays') upcomingWindowDays?: string,
  ) {
    return ok(
      await this.valueTrak.dashboard({
        startDate,
        endDate,
        businessAreaId,
        programId: firstQueryValue(programId),
        programIds:
          parseProgramIds(programId, programIds).join(',') || undefined,
        valueCategoryId,
        impactScore,
        confidence,
        preset,
        recentWindowDays,
        upcomingWindowDays,
      }),
    );
  }
}

@ApiTags('benefits')
@Controller('benefits')
export class BenefitsController {
  constructor(private readonly valueTrak: ValueTrakService) {}

  @Get('summary')
  @ApiOperation({
    summary:
      'Return the executive-facing benefit realization summary derived from roadmap governance data.',
  })
  async summary() {
    return ok(await this.valueTrak.benefitSummary());
  }

  @Get('trends')
  @ApiOperation({
    summary:
      'Return forecast-vs-actual benefit trend projection derived from value items and evidence.',
  })
  async trends() {
    return ok(await this.valueTrak.benefitTrends());
  }
}

@ApiTags('outcome-mapping')
@Controller('outcome-mapping')
export class OutcomeMappingController {
  constructor(private readonly valueTrak: ValueTrakService) {}

  @Get()
  @ApiOperation({
    summary:
      'Return the roadmap-to-business-outcome mapping workbench projection.',
  })
  async overview() {
    return ok(await this.valueTrak.outcomeMapping());
  }

  @Post('suggest-value-item')
  @HttpCode(200)
  @ApiOperation({
    summary:
      'Suggest outcome mapping defaults for a value item using deterministic aerospace rules.',
  })
  async suggestValueItem(@Body() body: SuggestValueItemOutcomeMappingDto) {
    return ok(await this.valueTrak.suggestValueItemOutcomeMapping(body));
  }
}

@ApiTags('saved-views')
@Controller('saved-views')
export class SavedViewsController {
  constructor(private readonly valueTrak: ValueTrakService) {}

  @Get()
  @ApiOperation({
    summary:
      'List saved cadence views for recurring leadership review settings.',
  })
  async list() {
    return ok(await this.valueTrak.listSavedViews());
  }

  @Post()
  @ApiOperation({
    summary:
      'Save the current storytelling view state as a named cadence view.',
  })
  async create(@Body() body: CreateSavedViewDto) {
    return ok(await this.valueTrak.createSavedView(body));
  }

  @Patch(':id')
  @ApiOperation({
    summary: 'Update or overwrite an existing saved cadence view.',
  })
  async update(@Param('id') id: string, @Body() body: UpdateSavedViewDto) {
    return ok(await this.valueTrak.updateSavedView(id, body));
  }

  @Delete(':id')
  @ApiOperation({ summary: 'Delete a saved cadence view.' })
  async delete(@Param('id') id: string) {
    return ok(await this.valueTrak.deleteSavedView(id));
  }
}

@ApiTags('health')
@Controller()
export class HealthController {
  constructor(@Optional() private readonly valueTrak?: ValueTrakService) {}

  @Get('health')
  health() {
    return ok({ status: 'ok', service: 'incremental-value-tracker-api' });
  }

  @Get('version')
  version() {
    return ok({
      version: '0.1.0',
      slice: 'timeline-value-storytelling',
      repositoryMode: this.valueTrak?.repositoryMode() ?? 'unknown',
    });
  }
}

function parseProgramIds(programId?: string | string[], programIds?: string) {
  const values = [
    programIds,
    ...(Array.isArray(programId) ? programId : [programId]),
  ];
  return Array.from(
    new Set(
      values
        .flatMap((value) => (value ?? '').split(','))
        .map((value) => value.trim())
        .filter(Boolean),
    ),
  );
}

function firstQueryValue(value?: string | string[]) {
  return Array.isArray(value) ? value[0] : value;
}
