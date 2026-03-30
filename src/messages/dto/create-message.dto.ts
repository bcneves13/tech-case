import { ApiProperty } from '@nestjs/swagger';
import { IsNotEmpty, IsString, MaxLength, MinLength } from 'class-validator';

export class CreateMessageDto {
  @ApiProperty({ example: 'Hello from the API', minLength: 1, maxLength: 4000 })
  @IsString()
  @IsNotEmpty()
  @MinLength(1)
  @MaxLength(4000)
  content!: string;

  @ApiProperty({ example: 'user-123' })
  @IsString()
  @IsNotEmpty()
  @MinLength(1)
  @MaxLength(256)
  sender!: string;
}
