import { Provider } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { DynamoDBClient } from '@aws-sdk/client-dynamodb';
import { DynamoDBDocumentClient } from '@aws-sdk/lib-dynamodb';
import { DYNAMODB_CLIENT, DYNAMODB_DOC_CLIENT } from './dynamodb.constants';

export const dynamoDbProviders: Provider[] = [
  {
    provide: DYNAMODB_CLIENT,
    inject: [ConfigService],
    useFactory: (config: ConfigService) => {
      const endpoint = config.get<string>('DYNAMODB_ENDPOINT');
      return new DynamoDBClient({
        region: config.get<string>('AWS_REGION', 'us-east-1'),
        ...(endpoint ? { endpoint } : {}),
        credentials: {
          accessKeyId: config.get<string>('AWS_ACCESS_KEY_ID', 'local'),
          secretAccessKey: config.get<string>('AWS_SECRET_ACCESS_KEY', 'local'),
        },
      });
    },
  },
  {
    provide: DYNAMODB_DOC_CLIENT,
    inject: [DYNAMODB_CLIENT],
    useFactory: (client: DynamoDBClient) =>
      DynamoDBDocumentClient.from(client, {
        marshallOptions: { removeUndefinedValues: true },
      }),
  },
];
