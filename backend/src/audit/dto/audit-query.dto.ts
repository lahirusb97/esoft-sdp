import { Type } from 'class-transformer';
import {
  IsDateString,
  IsInt,
  IsOptional,
  IsString,
  Matches,
  Max,
  MaxLength,
  Min,
} from 'class-validator';

const DATE = /^\d{4}-\d{2}-\d{2}$/;

export class AuditQueryDto {
  /** Part of an action name, for example "login" or "schedule.". */
  @IsOptional()
  @IsString()
  @MaxLength(60)
  action?: string;

  /** Part of the user's name or email. */
  @IsOptional()
  @IsString()
  @MaxLength(120)
  user?: string;

  @IsOptional()
  @Matches(DATE)
  @IsDateString()
  from?: string;

  @IsOptional()
  @Matches(DATE)
  @IsDateString()
  to?: string;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  page: number = 1;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(100)
  pageSize: number = 25;
}
