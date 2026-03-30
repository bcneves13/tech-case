import { Global, Module } from '@nestjs/common';
import { dynamoDbProviders } from './dynamodb.provider';
import { DynamoDbTablesService } from './dynamodb-tables.service';

@Global()
@Module({
  providers: [...dynamoDbProviders, DynamoDbTablesService],
  exports: [...dynamoDbProviders],
})
export class DatabaseModule {}
