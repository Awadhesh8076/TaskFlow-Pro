import { Controller, Get, Post, Put, Delete, Param, Body, Query, UseGuards, BadRequestException } from '@nestjs/common';
import { TasksService } from './tasks.service';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import { User } from '../users/entities/user.entity';

@Controller('tasks')
@UseGuards(JwtAuthGuard)
export class TasksController {
  constructor(private readonly tasksService: TasksService) {}

  // 1. Get task statistics dashboard metrics
  @Get('stats/summary')
  async getStatsSummary(@CurrentUser() user: User) {
    return this.tasksService.getStatsSummary(user.id);
  }

  // 2. Query tasks (paginated, filtered, searched)
  @Get()
  async getTasks(
    @CurrentUser() user: User,
    @Query('page') page?: number,
    @Query('limit') limit?: number,
    @Query('search') search?: string,
    @Query('status') status?: string,
    @Query('priority') priority?: string,
    @Query('sortBy') sortBy?: string,
  ) {
    return this.tasksService.findAll(user.id, {
      page,
      limit,
      search,
      status,
      priority,
      sortBy,
    });
  }

  // 3. Get single task details
  @Get(':id')
  async getTask(@CurrentUser() user: User, @Param('id') id: string) {
    return this.tasksService.findOne(id, user.id);
  }

  // 4. Create task
  @Post()
  async createTask(
    @CurrentUser() user: User,
    @Body('title') title: string,
    @Body('description') description?: string,
    @Body('priority') priority?: string,
    @Body('status') status?: string,
    @Body('dueDate') dueDate?: string,
  ) {
    if (!title || title.trim() === '') {
      throw new BadRequestException('Task title is required');
    }

    const taskData: any = {
      title,
      description,
      priority: priority || 'medium',
      status: status || 'todo',
    };

    if (dueDate) {
      taskData.dueDate = new Date(dueDate);
    }

    return this.tasksService.create(user.id, taskData);
  }

  // 5. Update task
  @Put(':id')
  async updateTask(
    @CurrentUser() user: User,
    @Param('id') id: string,
    @Body('title') title?: string,
    @Body('description') description?: string,
    @Body('priority') priority?: string,
    @Body('status') status?: string,
    @Body('dueDate') dueDate?: string,
  ) {
    const taskData: any = {};
    if (title !== undefined) taskData.title = title;
    if (description !== undefined) taskData.description = description;
    if (priority !== undefined) taskData.priority = priority;
    if (status !== undefined) taskData.status = status;
    
    if (dueDate !== undefined) {
      taskData.dueDate = dueDate ? new Date(dueDate) : null;
    }

    return this.tasksService.update(id, user.id, taskData);
  }

  // 6. Delete task
  @Delete(':id')
  async deleteTask(@CurrentUser() user: User, @Param('id') id: string) {
    await this.tasksService.remove(id, user.id);
    return { message: 'Task deleted successfully' };
  }
}
