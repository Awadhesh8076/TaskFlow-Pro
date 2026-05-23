import { Injectable, NotFoundException, ConflictException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { User } from './entities/user.entity';

@Injectable()
export class UsersService {
  constructor(
    @InjectRepository(User)
    private readonly userRepository: Repository<User>,
  ) {}

  async create(userData: Partial<User>): Promise<User> {
    const existing = await this.findByEmail(userData.email!);
    if (existing) {
      throw new ConflictException('Email is already registered');
    }
    const user = this.userRepository.create(userData);
    return this.userRepository.save(user);
  }

  async findByEmail(email: string): Promise<User | null> {
    if (!email) return null;
    return this.userRepository.findOne({ where: { email: email.toLowerCase() } });
  }

  async findById(id: string): Promise<User> {
    const user = await this.userRepository.findOne({ where: { id } });
    if (!user) {
      throw new NotFoundException('User not found');
    }
    return user;
  }

  async update(id: string, updateData: Partial<User>): Promise<User> {
    const user = await this.findById(id);
    Object.assign(user, updateData);
    return this.userRepository.save(user);
  }

  async remove(id: string): Promise<void> {
    const user = await this.findById(id);
    await this.userRepository.remove(user);
  }

  // Admin: View all users with task counts mapped
  async findAll(): Promise<any[]> {
    const users = await this.userRepository
      .createQueryBuilder('user')
      .leftJoinAndSelect('user.tasks', 'task')
      .select([
        'user.id',
        'user.name',
        'user.email',
        'user.role',
        'user.isVerified',
        'user.createdAt',
      ])
      .getMany();

    // Map to include counts for front-end analytics
    return users.map(user => {
      const tasks = user.tasks || [];
      const completed = tasks.filter(t => t.status === 'completed').length;
      
      const userCopy: any = { ...user };
      delete userCopy.tasks; // Remove array of tasks to optimize payload size
      userCopy.tasksCount = tasks.length;
      userCopy.completedTasksCount = completed;
      return userCopy;
    });
  }
}
