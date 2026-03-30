import { ApiProperty } from '@nestjs/swagger';
import { IsEnum } from 'class-validator';
import { MessageStatus } from '../entities/message.entity';

export class UpdateStatusDto {
  @ApiProperty({ enum: MessageStatus, example: MessageStatus.READ })
  @IsEnum(MessageStatus)
  status!: MessageStatus;
}
