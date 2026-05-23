import { Controller, Get, Delete, Put, Param, Body, UseGuards, BadRequestException } from '@nestjs/common';
import { UsersService } from './users.service';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { Roles } from '../auth/decorators/roles.decorator';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import { User } from './entities/user.entity';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Task } from '../tasks/entities/task.entity';
import * as bcrypt from 'bcryptjs';

@Controller('users')
@UseGuards(JwtAuthGuard, RolesGuard)
export class UsersController {
  constructor(
    private readonly usersService: UsersService,
    @InjectRepository(Task)
    private readonly taskRepository: Repository<Task>,
  ) {}

  // Admin only: Get all users
  @Get()
  @Roles('admin')
  async getAllUsers() {
    return this.usersService.findAll();
  }

  // Admin only: Delete user
  @Delete(':id')
  @Roles('admin')
  async deleteUser(@Param('id') id: string) {
    await this.usersService.remove(id);
    return { message: 'User deleted successfully' };
  }

  // Admin only: Get tasks of specific user
  @Get(':id/tasks')
  @Roles('admin')
  async getUserTasks(@Param('id') id: string) {
    return this.taskRepository.find({
      where: { userId: id },
      order: { createdAt: 'DESC' },
    });
  }

  // User Profile: Update Name
  @Put('profile')
  async updateProfile(@CurrentUser() user: User, @Body('name') name: string) {
    if (!name || name.trim() === '') {
      throw new BadRequestException('Name is required');
    }
    return this.usersService.update(user.id, { name });
  }

  // User Profile: Change Password
  @Put('change-password')
  async changePassword(
    @CurrentUser() user: User,
    @Body('oldPassword') oldPass: string,
    @Body('newPassword') newPass: string,
  ) {
    if (!oldPass || !newPass) {
      throw new BadRequestException('Current and new passwords are required');
    }
    if (newPass.length < 6) {
      throw new BadRequestException('New password must be at least 6 characters');
    }

    // Refresh complete user with password column
    const dbUser = await this.usersService.findById(user.id);
    
    const isMatch = await bcrypt.compare(oldPass, dbUser.password!);
    if (!isMatch) {
      throw new BadRequestException('Incorrect current password');
    }

    const salt = await bcrypt.genSalt(10);
    const hashedNewPassword = await bcrypt.hash(newPass, salt);

    await this.usersService.update(user.id, { password: hashedNewPassword });
    return { message: 'Password updated successfully' };
  }
}
