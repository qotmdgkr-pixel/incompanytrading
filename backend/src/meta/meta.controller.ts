import { Controller, Get, Query } from '@nestjs/common';
import { MetaService } from './meta.service';

@Controller('meta')
export class MetaController {
  constructor(private readonly metaService: MetaService) {}

  @Get('divisions')
  getDivisions() {
    return this.metaService.getDivisions();
  }

  @Get('teams')
  getTeams(@Query('divisionId') divisionId?: string) {
    return this.metaService.getTeams(divisionId);
  }
}
