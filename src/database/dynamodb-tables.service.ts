import {
  CreateTableCommand,
  DescribeTableCommand,
  DynamoDBClient,
  ResourceInUseException,
} from '@aws-sdk/client-dynamodb';
import { Inject, Injectable, Logger, OnModuleInit } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { DYNAMODB_CLIENT } from './dynamodb.constants';

@Injectable()
export class DynamoDbTablesService implements OnModuleInit {
  private readonly logger = new Logger(DynamoDbTablesService.name);

  constructor(
    @Inject(DYNAMODB_CLIENT) private readonly client: DynamoDBClient,
    private readonly config: ConfigService,
  ) {}

  async onModuleInit(): Promise<void> {
    await Promise.all([this.ensureMessagesTable(), this.ensureUsersTable()]);
  }

  private async ensureMessagesTable(): Promise<void> {
    const tableName = this.config.getOrThrow<string>('MESSAGES_TABLE');
    if (await this.tableExists(tableName)) {
      this.logger.log(`DynamoDB table "${tableName}" already exists`);
      return;
    }
    try {
      await this.client.send(
        new CreateTableCommand({
          TableName: tableName,
          BillingMode: 'PAY_PER_REQUEST',
          AttributeDefinitions: [
            { AttributeName: 'id', AttributeType: 'S' },
            { AttributeName: 'sender', AttributeType: 'S' },
            { AttributeName: 'sentAt', AttributeType: 'S' },
            { AttributeName: 'dateIndexKey', AttributeType: 'S' },
          ],
          KeySchema: [{ AttributeName: 'id', KeyType: 'HASH' }],
          GlobalSecondaryIndexes: [
            {
              IndexName: 'SenderIndex',
              KeySchema: [
                { AttributeName: 'sender', KeyType: 'HASH' },
                { AttributeName: 'sentAt', KeyType: 'RANGE' },
              ],
              Projection: { ProjectionType: 'ALL' },
            },
            {
              IndexName: 'DateIndex',
              KeySchema: [
                { AttributeName: 'dateIndexKey', KeyType: 'HASH' },
                { AttributeName: 'sentAt', KeyType: 'RANGE' },
              ],
              Projection: { ProjectionType: 'ALL' },
            },
          ],
        }),
      );
      this.logger.log(`Created DynamoDB table "${tableName}"`);
    } catch (err) {
      if (err instanceof ResourceInUseException) {
        this.logger.log(`DynamoDB table "${tableName}" already exists (race)`);
        return;
      }
      throw err;
    }
  }

  private async ensureUsersTable(): Promise<void> {
    const tableName = this.config.getOrThrow<string>('USERS_TABLE');
    if (await this.tableExists(tableName)) {
      this.logger.log(`DynamoDB table "${tableName}" already exists`);
      return;
    }
    try {
      await this.client.send(
        new CreateTableCommand({
          TableName: tableName,
          BillingMode: 'PAY_PER_REQUEST',
          AttributeDefinitions: [
            { AttributeName: 'id', AttributeType: 'S' },
            { AttributeName: 'username', AttributeType: 'S' },
          ],
          KeySchema: [{ AttributeName: 'id', KeyType: 'HASH' }],
          GlobalSecondaryIndexes: [
            {
              IndexName: 'UsernameIndex',
              KeySchema: [{ AttributeName: 'username', KeyType: 'HASH' }],
              Projection: { ProjectionType: 'ALL' },
            },
          ],
        }),
      );
      this.logger.log(`Created DynamoDB table "${tableName}"`);
    } catch (err) {
      if (err instanceof ResourceInUseException) {
        this.logger.log(`DynamoDB table "${tableName}" already exists (race)`);
        return;
      }
      throw err;
    }
  }

  private async tableExists(tableName: string): Promise<boolean> {
    try {
      await this.client.send(
        new DescribeTableCommand({ TableName: tableName }),
      );
      return true;
    } catch {
      return false;
    }
  }
}
