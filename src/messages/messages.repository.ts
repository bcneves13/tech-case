import {
  DynamoDBDocumentClient,
  GetCommand,
  PutCommand,
  QueryCommand,
  UpdateCommand,
} from '@aws-sdk/lib-dynamodb';
import { Inject, Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { randomUUID } from 'crypto';
import { DYNAMODB_DOC_CLIENT } from '../database/dynamodb.constants';
import {
  DATE_INDEX_PARTITION,
  Message,
  MessageStatus,
} from './entities/message.entity';

@Injectable()
export class MessagesRepository {
  private readonly tableName: string;

  constructor(
    @Inject(DYNAMODB_DOC_CLIENT) private readonly doc: DynamoDBDocumentClient,
    config: ConfigService,
  ) {
    this.tableName = config.getOrThrow<string>('MESSAGES_TABLE');
  }

  async create(data: { content: string; sender: string }): Promise<Message> {
    const id = randomUUID();
    const sentAt = new Date().toISOString();
    const item: Message = {
      id,
      content: data.content,
      sender: data.sender,
      sentAt,
      status: MessageStatus.SENT,
      dateIndexKey: DATE_INDEX_PARTITION,
    };
    await this.doc.send(
      new PutCommand({
        TableName: this.tableName,
        Item: item,
        ConditionExpression: 'attribute_not_exists(id)',
      }),
    );
    return item;
  }

  async findById(id: string): Promise<Message | undefined> {
    const out = await this.doc.send(
      new GetCommand({
        TableName: this.tableName,
        Key: { id },
      }),
    );
    return out.Item as Message | undefined;
  }

  async queryBySender(
    sender: string,
    startDate?: string,
    endDate?: string,
  ): Promise<Message[]> {
    const keyCondition =
      startDate && endDate
        ? 'sender = :s AND sentAt BETWEEN :a AND :b'
        : 'sender = :s';
    const exprValues: Record<string, string> = { ':s': sender };
    if (startDate && endDate) {
      exprValues[':a'] = startDate;
      exprValues[':b'] = endDate;
    }
    const out = await this.doc.send(
      new QueryCommand({
        TableName: this.tableName,
        IndexName: 'SenderIndex',
        KeyConditionExpression: keyCondition,
        ExpressionAttributeValues: exprValues,
        ScanIndexForward: true,
      }),
    );
    return (out.Items ?? []) as Message[];
  }

  async queryByDateRange(
    startDate: string,
    endDate: string,
  ): Promise<Message[]> {
    const out = await this.doc.send(
      new QueryCommand({
        TableName: this.tableName,
        IndexName: 'DateIndex',
        KeyConditionExpression:
          'dateIndexKey = :d AND sentAt BETWEEN :a AND :b',
        ExpressionAttributeValues: {
          ':d': DATE_INDEX_PARTITION,
          ':a': startDate,
          ':b': endDate,
        },
        ScanIndexForward: true,
      }),
    );
    return (out.Items ?? []) as Message[];
  }

  async updateStatus(id: string, status: MessageStatus): Promise<Message> {
    const out = await this.doc.send(
      new UpdateCommand({
        TableName: this.tableName,
        Key: { id },
        UpdateExpression: 'SET #st = :status',
        ExpressionAttributeNames: { '#st': 'status' },
        ExpressionAttributeValues: { ':status': status },
        ConditionExpression: 'attribute_exists(id)',
        ReturnValues: 'ALL_NEW',
      }),
    );
    return out.Attributes as Message;
  }
}
