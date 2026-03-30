import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsISO8601, IsOptional, IsString, ValidateIf } from 'class-validator';

type DateQueryFields = { startDate?: string; endDate?: string };

function hasAnyDateField(o: DateQueryFields): boolean {
  return (
    (o.startDate != null && o.startDate !== '') ||
    (o.endDate != null && o.endDate !== '')
  );
}

export class QueryMessagesDto {
  @ApiPropertyOptional({ description: 'Filter by sender id or name' })
  @IsOptional()
  @IsString()
  sender?: string;

  @ApiPropertyOptional({
    description: 'Start of period (ISO 8601). Use with endDate.',
    example: '2025-01-01T00:00:00.000Z',
  })
  @ValidateIf((o: DateQueryFields) => hasAnyDateField(o))
  @IsISO8601()
  startDate?: string;

  @ApiPropertyOptional({
    description: 'End of period (ISO 8601). Use with startDate.',
    example: '2025-12-31T23:59:59.999Z',
  })
  @ValidateIf((o: DateQueryFields) => hasAnyDateField(o))
  @IsISO8601()
  endDate?: string;
}
