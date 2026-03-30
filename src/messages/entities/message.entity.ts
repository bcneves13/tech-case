import { ApiProperty } from '@nestjs/swagger';

export enum MessageStatus {
  SENT = 'sent',
  RECEIVED = 'received',
  READ = 'read',
}

export const DATE_INDEX_PARTITION = 'ALL';

export class Message {
  @ApiProperty({ format: 'uuid' })
  id!: string;

  @ApiProperty()
  content!: string;

  @ApiProperty()
  sender!: string;

  @ApiProperty({ description: 'ISO 8601 timestamp' })
  sentAt!: string;

  @ApiProperty({ enum: MessageStatus })
  status!: MessageStatus;

  /** Internal GSI partition for date-range queries */
  dateIndexKey!: string;
}
