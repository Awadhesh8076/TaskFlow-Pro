import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { User } from '../users/entities/user.entity';
import { Task } from '../tasks/entities/task.entity';
import * as dotenv from 'dotenv';
import * as path from 'path';

// Load .env file
dotenv.config({ path: path.join(__dirname, '../../.env') });

@Module({
  imports: [
    TypeOrmModule.forRootAsync({
      useFactory: () => {
        const isPostgres = process.env.DB_TYPE === 'postgres';
        
        if (isPostgres) {
          return {
            type: 'postgres',
            host: process.env.DB_HOST || 'localhost',
            port: parseInt(process.env.DB_PORT || '5432', 10),
            username: process.env.DB_USERNAME || 'postgres',
            password: process.env.DB_PASSWORD || 'postgres',
            database: process.env.DB_NAME || 'taskflow',
            entities: [User, Task],
            synchronize: true, // For development sync schema easily
            logging: false,
          } as any;
        }

        // SQLite default (highly compatible, zero-install setup)
        return {
          type: 'better-sqlite3',
          database: path.join(__dirname, '../../../database.sqlite'),
          entities: [User, Task],
          synchronize: true, // Development sync
          logging: false,
        } as any;
      },
    }),
  ],
})
export class DatabaseModule {}
