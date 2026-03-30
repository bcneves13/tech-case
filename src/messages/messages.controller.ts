import {
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
  Query,
  UseGuards,
} from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiOperation,
  ApiParam,
  ApiTags,
} from '@nestjs/swagger';
import { AuthGuard } from '@nestjs/passport';
import { CreateMessageDto } from './dto/create-message.dto';
import { QueryMessagesDto } from './dto/query-messages.dto';
import { UpdateStatusDto } from './dto/update-status.dto';
import { Message } from './entities/message.entity';
import { MessagesService } from './messages.service';

@ApiTags('messages')
@ApiBearerAuth('JWT-auth')
@UseGuards(AuthGuard('jwt'))
@Controller('messages')
export class MessagesController {
  constructor(private readonly messagesService: MessagesService) {}

  @Post()
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({ summary: 'Create a new message' })
  create(@Body() dto: CreateMessageDto): Promise<Message> {
    return this.messagesService.create(dto);
  }

  @Get()
  @ApiOperation({
    summary: 'List messages by sender and/or by date range',
    description:
      'Use `?sender=` or `?startDate=&endDate=` (ISO 8601), or combine sender with date range.',
  })
  findMany(@Query() query: QueryMessagesDto): Promise<Message[]> {
    return this.messagesService.findMany(query);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get a message by id' })
  @ApiParam({ name: 'id', format: 'uuid' })
  findOne(@Param('id', ParseUUIDPipe) id: string): Promise<Message> {
    return this.messagesService.findOne(id);
  }

  @Patch(':id/status')
  @ApiOperation({ summary: 'Update message status (sent, received, read)' })
  @ApiParam({ name: 'id', format: 'uuid' })
  updateStatus(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: UpdateStatusDto,
  ): Promise<Message> {
    return this.messagesService.updateStatus(id, dto);
  }
}
