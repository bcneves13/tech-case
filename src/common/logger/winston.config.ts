import { utilities as nestWinstonModuleUtilities } from 'nest-winston';
import * as winston from 'winston';

export const winstonModuleOptions = {
  transports: [
    new winston.transports.Console({
      format: winston.format.combine(
        winston.format.timestamp(),
        nestWinstonModuleUtilities.format.nestLike('MessagesAPI', {
          colors: true,
          prettyPrint: true,
        }),
      ),
    }),
  ],
  level: process.env.LOG_LEVEL ?? 'info',
};
