import { Type } from 'class-transformer';
import {
  IsArray,
  IsDateString,
  IsEmail,
  IsEnum,
  IsNotEmpty,
  IsOptional,
  IsString,
  IsUUID,
  MaxLength,
  ValidateIf,
} from 'class-validator';
import {
  AccountStatus,
  AdminLevel,
  ConsultationType,
  Gender,
  Role,
} from '../../common/enums.js';

/**
 * Optional patient details shared by the profile, registration and walk-in
 * forms. The name is declared separately in each form, because a validation
 * rule such as @IsOptional() is inherited by subclasses and cannot be removed
 * there.
 */
export class PatientDetailsDto {
  @IsOptional()
  @IsString()
  @MaxLength(30)
  phoneNumber?: string;

  @IsOptional()
  @IsDateString()
  dateOfBirth?: string;

  @IsOptional()
  @IsEnum(Gender)
  gender?: Gender;

  @IsOptional()
  @IsString()
  @MaxLength(255)
  address?: string;

  @IsOptional()
  @IsString()
  @MaxLength(255)
  apptPreferences?: string;

  @IsOptional()
  @IsUUID()
  preferredClinicId?: string;

  @IsOptional()
  @IsEnum(ConsultationType)
  preferredConsultationType?: ConsultationType;
}

export class ProfileDto extends PatientDetailsDto {
  @IsOptional()
  @IsString()
  @IsNotEmpty()
  @MaxLength(120)
  fullName?: string;
}

export class WalkInDto extends PatientDetailsDto {
  @IsString()
  @IsNotEmpty()
  @MaxLength(120)
  fullName: string;

  @IsEmail()
  email: string;
}

export class CreateUserDto {
  @IsString()
  @IsNotEmpty()
  @MaxLength(120)
  fullName: string;

  @IsEmail()
  email: string;

  @IsOptional()
  @IsString()
  @MaxLength(30)
  phoneNumber?: string;

  @IsEnum(Role)
  role: Role;

  @ValidateIf((o) => o.role === Role.DOCTOR)
  @IsString()
  @IsNotEmpty()
  specialisation?: string;

  @ValidateIf((o) => o.role === Role.DOCTOR)
  @IsString()
  @IsNotEmpty()
  licenseNumber?: string;

  @ValidateIf((o) => o.role === Role.RECEPTIONIST)
  @IsUUID()
  clinicId?: string;

  @IsOptional()
  @IsString()
  deskExtension?: string;

  @IsOptional()
  @IsEnum(AdminLevel)
  adminLevel?: AdminLevel;

  @IsOptional()
  @IsArray()
  @IsUUID(undefined, { each: true })
  @Type(() => String)
  clinicIds?: string[];

  @IsOptional()
  @IsArray()
  @IsUUID(undefined, { each: true })
  @Type(() => String)
  serviceIds?: string[];
}

export class UpdateUserDto {
  @IsOptional()
  @IsString()
  @IsNotEmpty()
  fullName?: string;

  @IsOptional()
  @IsString()
  phoneNumber?: string;

  @IsOptional()
  @IsEnum(AccountStatus)
  accountStatus?: AccountStatus;
}

export class UpdateDoctorDto {
  @IsOptional()
  @IsString()
  @IsNotEmpty()
  specialisation?: string;

  @IsOptional()
  @IsString()
  @IsNotEmpty()
  licenseNumber?: string;

  @IsOptional()
  @IsArray()
  @IsUUID(undefined, { each: true })
  clinicIds?: string[];

  @IsOptional()
  @IsArray()
  @IsUUID(undefined, { each: true })
  serviceIds?: string[];
}
