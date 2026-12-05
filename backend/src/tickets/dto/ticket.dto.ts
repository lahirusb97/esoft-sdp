import { IsEnum, IsNotEmpty, IsString, MaxLength } from 'class-validator';
import { TicketType } from '../../common/enums.js';

export class CreateTicketDto {
  @IsEnum(TicketType)
  type: TicketType;

  @IsString()
  @IsNotEmpty()
  @MaxLength(150)
  subject: string;

  @IsString()
  @IsNotEmpty()
  @MaxLength(4000)
  description: string;
}

export class ResolveTicketDto {
  @IsString()
  @IsNotEmpty()
  @MaxLength(4000)
  resolution: string;
}
