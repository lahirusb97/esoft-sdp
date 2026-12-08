import {
  IsDateString,
  IsEnum,
  IsOptional,
  IsUUID,
  Matches,
} from 'class-validator';
import { ConsultationType } from '../../common/enums.js';

const TIME = /^([01]\d|2[0-3]):[0-5]\d(:00)?$/;
const DATE = /^\d{4}-\d{2}-\d{2}$/;

export class CreateScheduleDto {
  @IsUUID()
  clinicId: string;

  @Matches(DATE)
  @IsDateString()
  date: string;

  @Matches(TIME)
  startTime: string;

  @Matches(TIME)
  endTime: string;

  @IsOptional()
  @IsEnum(ConsultationType)
  consultationType?: ConsultationType;
}

export class UpdateScheduleDto {
  @IsOptional()
  @IsUUID()
  clinicId?: string;

  @IsOptional()
  @Matches(DATE)
  @IsDateString()
  date?: string;

  @IsOptional()
  @Matches(TIME)
  startTime?: string;

  @IsOptional()
  @Matches(TIME)
  endTime?: string;

  @IsOptional()
  @IsEnum(ConsultationType)
  consultationType?: ConsultationType;
}

export class SlotQueryDto {
  @IsOptional()
  @IsUUID()
  doctorId?: string;

  @IsOptional()
  @IsUUID()
  clinicId?: string;

  @IsOptional()
  @IsUUID()
  serviceId?: string;

  @IsOptional()
  @Matches(DATE)
  @IsDateString()
  date?: string;

  @IsOptional()
  @IsEnum(ConsultationType)
  consultationType?: ConsultationType;
}
