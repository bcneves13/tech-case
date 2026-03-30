import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { CreateMessageDto } from './dto/create-message.dto';
import { QueryMessagesDto } from './dto/query-messages.dto';
import { UpdateStatusDto } from './dto/update-status.dto';
import { Message } from './entities/message.entity';
import { MessagesRepository } from './messages.repository';

@Injectable()
export class MessagesService {
  constructor(private readonly messagesRepository: MessagesRepository) {}

  async create(dto: CreateMessageDto): Promise<Message> {
    return this.messagesRepository.create({
      content: dto.content,
      sender: dto.sender,
    });
  }

  async findOne(id: string): Promise<Message> {
    const message = await this.messagesRepository.findById(id);
    if (!message) {
      throw new NotFoundException(`Message ${id} not found`);
    }
    return message;
  }

  async findMany(query: QueryMessagesDto): Promise<Message[]> {
    const hasSender = query.sender != null && query.sender.trim() !== '';
    const hasStart = query.startDate != null && query.startDate !== '';
    const hasEnd = query.endDate != null && query.endDate !== '';

    if (hasStart !== hasEnd) {
      throw new BadRequestException(
        'startDate and endDate must be provided together',
      );
    }

    if (!hasSender && !hasStart && !hasEnd) {
      throw new BadRequestException(
        'Provide sender and/or startDate+endDate query parameters',
      );
    }

    if (hasStart && hasEnd && hasSender) {
      return this.messagesRepository.queryBySender(
        query.sender!.trim(),
        query.startDate,
        query.endDate,
      );
    }

    if (hasSender && !hasStart) {
      return this.messagesRepository.queryBySender(query.sender!.trim());
    }

    if (hasStart && hasEnd && !hasSender) {
      return this.messagesRepository.queryByDateRange(
        query.startDate!,
        query.endDate!,
      );
    }

    throw new BadRequestException(
      'Invalid query: use sender alone, startDate+endDate alone, or sender with startDate+endDate',
    );
  }

  async updateStatus(id: string, dto: UpdateStatusDto): Promise<Message> {
    await this.findOne(id);
    try {
      return await this.messagesRepository.updateStatus(id, dto.status);
    } catch {
      throw new NotFoundException(`Message ${id} not found`);
    }
  }
}
