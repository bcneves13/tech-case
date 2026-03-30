import {
  DynamoDBDocumentClient,
  PutCommand,
  QueryCommand,
} from '@aws-sdk/lib-dynamodb';
import { Inject, Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { randomUUID } from 'crypto';
import { DYNAMODB_DOC_CLIENT } from '../database/dynamodb.constants';

export type UserRecord = {
  id: string;
  username: string;
  passwordHash: string;
  createdAt: string;
};

@Injectable()
export class UsersRepository {
  private readonly tableName: string;

  constructor(
    @Inject(DYNAMODB_DOC_CLIENT) private readonly doc: DynamoDBDocumentClient,
    config: ConfigService,
  ) {
    this.tableName = config.getOrThrow<string>('USERS_TABLE');
  }

  async findByUsername(username: string): Promise<UserRecord | undefined> {
    const out = await this.doc.send(
      new QueryCommand({
        TableName: this.tableName,
        IndexName: 'UsernameIndex',
        KeyConditionExpression: 'username = :u',
        ExpressionAttributeValues: { ':u': username },
        Limit: 1,
      }),
    );
    const item = out.Items?.[0];
    return item as UserRecord | undefined;
  }

  async create(data: {
    username: string;
    passwordHash: string;
  }): Promise<UserRecord> {
    const id = randomUUID();
    const createdAt = new Date().toISOString();
    const record: UserRecord = {
      id,
      username: data.username,
      passwordHash: data.passwordHash,
      createdAt,
    };
    await this.doc.send(
      new PutCommand({
        TableName: this.tableName,
        Item: record,
        ConditionExpression: 'attribute_not_exists(id)',
      }),
    );
    return record;
  }
}
