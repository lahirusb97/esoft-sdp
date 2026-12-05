import {
  IsEnum,
  IsIn,
  IsOptional,
  IsString,
  IsUUID,
  MaxLength,
} from 'class-validator';
import { AppointmentStatus } from '../../common/enums.js';

export class BookDto {
  @IsUUID()
  scheduleId: string;

  @IsOptional()
  @IsUUID()
  serviceId?: string;

  /** Required when a receptionist books for a patient. */
  @IsOptional()
  @IsUUID()
  patientId?: string;

  @IsOptional()
  @IsString()
  @MaxLength(255)
  reason?: string;
}

export class RescheduleDto {
  @IsUUID()
  scheduleId: string;
}

export class CancelDto {
  @IsOptional()
  @IsString()
  @MaxLength(255)
  reason?: string;
}

export class OutcomeDto {
  @IsIn([AppointmentStatus.COMPLETED, AppointmentStatus.NO_SHOW])
  status: AppointmentStatus.COMPLETED | AppointmentStatus.NO_SHOW;
}

export class AppointmentQueryDto {
  @IsOptional()
  @IsEnum(AppointmentStatus)
  status?: AppointmentStatus;

  @IsOptional()
  @IsIn(['upcoming', 'history'])
  view?: 'upcoming' | 'history';

  @IsOptional()
  @IsUUID()
  patientId?: string;
}
