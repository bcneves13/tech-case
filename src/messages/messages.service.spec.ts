import { BadRequestException, NotFoundException } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { MessageStatus } from './entities/message.entity';
import { MessagesRepository } from './messages.repository';
import { MessagesService } from './messages.service';

describe('MessagesService', () => {
  let service: MessagesService;
  let repository: jest.Mocked<
    Pick<MessagesRepository, keyof MessagesRepository>
  >;

  const sampleMessage = {
    id: '550e8400-e29b-41d4-a716-446655440000',
    content: 'hello',
    sender: 'alice',
    sentAt: '2025-06-01T12:00:00.000Z',
    status: MessageStatus.SENT,
    dateIndexKey: 'ALL',
  };

  beforeEach(async () => {
    repository = {
      create: jest.fn(),
      findById: jest.fn(),
      queryBySender: jest.fn(),
      queryByDateRange: jest.fn(),
      updateStatus: jest.fn(),
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        MessagesService,
        { provide: MessagesRepository, useValue: repository },
      ],
    }).compile();

    service = module.get(MessagesService);
  });

  it('creates a message', async () => {
    repository.create.mockResolvedValue(sampleMessage);
    const result = await service.create({
      content: 'hello',
      sender: 'alice',
    });
    expect(result).toEqual(sampleMessage);
    expect(repository.create).toHaveBeenCalledWith({
      content: 'hello',
      sender: 'alice',
    });
  });

  it('findOne throws when missing', async () => {
    repository.findById.mockResolvedValue(undefined);
    await expect(service.findOne(sampleMessage.id)).rejects.toBeInstanceOf(
      NotFoundException,
    );
  });

  it('findOne returns message', async () => {
    repository.findById.mockResolvedValue(sampleMessage);
    await expect(service.findOne(sampleMessage.id)).resolves.toEqual(
      sampleMessage,
    );
  });

  it('findMany rejects when no filters', async () => {
    await expect(service.findMany({})).rejects.toBeInstanceOf(
      BadRequestException,
    );
  });

  it('findMany rejects partial date range', async () => {
    await expect(
      service.findMany({ startDate: '2025-01-01T00:00:00.000Z' }),
    ).rejects.toBeInstanceOf(BadRequestException);
  });

  it('findMany by sender', async () => {
    repository.queryBySender.mockResolvedValue([sampleMessage]);
    const result = await service.findMany({ sender: 'alice' });
    expect(result).toEqual([sampleMessage]);
    expect(repository.queryBySender).toHaveBeenCalledWith('alice');
  });

  it('findMany by date range', async () => {
    repository.queryByDateRange.mockResolvedValue([sampleMessage]);
    const result = await service.findMany({
      startDate: '2025-01-01T00:00:00.000Z',
      endDate: '2025-12-31T23:59:59.999Z',
    });
    expect(repository.queryByDateRange).toHaveBeenCalledWith(
      '2025-01-01T00:00:00.000Z',
      '2025-12-31T23:59:59.999Z',
    );
    expect(result).toEqual([sampleMessage]);
  });

  it('findMany by sender and date range', async () => {
    repository.queryBySender.mockResolvedValue([sampleMessage]);
    await service.findMany({
      sender: 'alice',
      startDate: '2025-01-01T00:00:00.000Z',
      endDate: '2025-12-31T23:59:59.999Z',
    });
    expect(repository.queryBySender).toHaveBeenCalledWith(
      'alice',
      '2025-01-01T00:00:00.000Z',
      '2025-12-31T23:59:59.999Z',
    );
  });

  it('updateStatus updates after findOne', async () => {
    repository.findById.mockResolvedValue(sampleMessage);
    const updated = { ...sampleMessage, status: MessageStatus.READ };
    repository.updateStatus.mockResolvedValue(updated);
    const result = await service.updateStatus(sampleMessage.id, {
      status: MessageStatus.READ,
    });
    expect(result.status).toBe(MessageStatus.READ);
    expect(repository.updateStatus).toHaveBeenCalledWith(
      sampleMessage.id,
      MessageStatus.READ,
    );
  });
});
