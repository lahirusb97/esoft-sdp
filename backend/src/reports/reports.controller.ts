import { Controller, Get, Query, StreamableFile } from '@nestjs/common';
import { IsDateString, IsOptional, IsUUID, Matches } from 'class-validator';
import { Roles } from '../common/decorators.js';
import { Role } from '../common/enums.js';
import { ReportsService } from './reports.service.js';

const DATE = /^\d{4}-\d{2}-\d{2}$/;

export class ReportQueryDto {
  @Matches(DATE)
  @IsDateString()
  from: string;

  @Matches(DATE)
  @IsDateString()
  to: string;

  @IsOptional()
  @IsUUID()
  clinicId?: string;
}

@Controller('reports')
@Roles(Role.ADMIN)
export class ReportsController {
  constructor(private readonly reports: ReportsService) {}

  @Get('summary')
  summary(@Query() q: ReportQueryDto) {
    return this.reports.summary(q.from, q.to, q.clinicId);
  }

  @Get('summary.pdf')
  async pdf(@Query() q: ReportQueryDto) {
    return new StreamableFile(
      await this.reports.pdf(q.from, q.to, q.clinicId),
      {
        type: 'application/pdf',
        disposition: `attachment; filename="report-${q.from}-to-${q.to}.pdf"`,
      },
    );
  }
}
