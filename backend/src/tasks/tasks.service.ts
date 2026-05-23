import { Injectable, NotFoundException, ForbiddenException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, Like, Between } from 'typeorm';
import { Task } from './entities/task.entity';

@Injectable()
export class TasksService {
  constructor(
    @InjectRepository(Task)
    private readonly taskRepository: Repository<Task>,
  ) {}

  // 1. Create a task
  async create(userId: string, taskData: Partial<Task>): Promise<Task> {
    const task = this.taskRepository.create({
      ...taskData,
      userId,
    });
    return this.taskRepository.save(task);
  }

  // 2. Find one task by ID and owner
  async findOne(id: string, userId: string): Promise<Task> {
    const task = await this.taskRepository.findOne({ where: { id } });
    if (!task) {
      throw new NotFoundException('Task not found');
    }
    if (task.userId !== userId) {
      throw new ForbiddenException('You do not have permission to access this task');
    }
    return task;
  }

  // 3. Update task
  async update(id: string, userId: string, taskData: Partial<Task>): Promise<Task> {
    const task = await this.findOne(id, userId);
    
    // Allow updating fields
    if (taskData.title !== undefined) task.title = taskData.title;
    if (taskData.description !== undefined) task.description = taskData.description;
    if (taskData.priority !== undefined) task.priority = taskData.priority;
    if (taskData.status !== undefined) task.status = taskData.status;
    if (taskData.dueDate !== undefined) task.dueDate = taskData.dueDate;

    return this.taskRepository.save(task);
  }

  // 4. Delete task
  async remove(id: string, userId: string): Promise<void> {
    const task = await this.findOne(id, userId);
    await this.taskRepository.remove(task);
  }

  // 5. Query list of tasks with filters, search, sort, pagination
  async findAll(
    userId: string,
    query: {
      page?: number;
      limit?: number;
      search?: string;
      status?: string;
      priority?: string;
      sortBy?: string;
    },
  ): Promise<{ data: Task[]; total: number; page: number; limit: number; totalPages: number }> {
    const page = parseInt(query.page as any || '1', 10);
    const limit = parseInt(query.limit as any || '10', 10);
    const skip = (page - 1) * limit;

    // Build query conditions
    const whereConditions: any = { userId };

    if (query.search) {
      whereConditions.title = Like(`%${query.search}%`);
    }

    if (query.status) {
      whereConditions.status = query.status;
    }

    if (query.priority) {
      whereConditions.priority = query.priority;
    }

    // Build sorting options
    let order: any = { createdAt: 'DESC' }; // default sort
    if (query.sortBy) {
      const [field, dir] = query.sortBy.split(':');
      const sortDirection = dir && dir.toUpperCase() === 'ASC' ? 'ASC' : 'DESC';
      
      if (field === 'due_date') {
        order = { dueDate: sortDirection };
      } else if (field === 'priority') {
        // Simple priority sort handles alphabetical order or we can default to SQL order
        order = { priority: sortDirection };
      } else if (field === 'created_at') {
        order = { createdAt: sortDirection };
      }
    }

    // Execute queries
    const [data, total] = await this.taskRepository.findAndCount({
      where: whereConditions,
      order,
      take: limit,
      skip,
    });

    const totalPages = Math.ceil(total / limit);

    return {
      data,
      total,
      page,
      limit,
      totalPages,
    };
  }

  // 6. Calculate dashboard statistics & charts metrics
  async getStatsSummary(userId: string): Promise<any> {
    // Total, Completed, Pending
    const totalTasks = await this.taskRepository.count({ where: { userId } });
    const completedTasks = await this.taskRepository.count({ where: { userId, status: 'completed' } });
    const pendingTasks = totalTasks - completedTasks;

    // Breakdown by Priority
    const low = await this.taskRepository.count({ where: { userId, priority: 'low' } });
    const medium = await this.taskRepository.count({ where: { userId, priority: 'medium' } });
    const high = await this.taskRepository.count({ where: { userId, priority: 'high' } });

    // Recent 5 tasks
    const recentTasks = await this.taskRepository.find({
      where: { userId, status: 'todo' }, // Get active todo items
      order: { createdAt: 'DESC' },
      take: 5,
    });

    // 7-day trend calculations (rolling last 7 days)
    const trendLabels: string[] = [];
    const trendCompleted: number[] = [];
    const trendCreated: number[] = [];

    const dayNames = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

    for (let i = 6; i >= 0; i--) {
      const d = new Date();
      d.setDate(d.getDate() - i);
      
      const dayLabel = dayNames[d.getDay()];
      trendLabels.push(dayLabel);

      // Boundaries for SQL search
      const startOfDay = new Date(d);
      startOfDay.setHours(0, 0, 0, 0);

      const endOfDay = new Date(d);
      endOfDay.setHours(23, 59, 59, 999);

      // Count tasks created on this day
      const createdCount = await this.taskRepository.count({
        where: {
          userId,
          createdAt: Between(startOfDay, endOfDay),
        },
      });
      trendCreated.push(createdCount);

      // Count tasks completed on this day
      // Wait, since status is completed, let's look for completed tasks.
      // For a proper completed trend, we can assume tasks currently marked 'completed' and created around the period,
      // or we can count tasks currently marked completed. Let's count tasks created/completed.
      const completedCount = await this.taskRepository.count({
        where: {
          userId,
          status: 'completed',
          createdAt: Between(startOfDay, endOfDay), // Simplification: count completed tasks that were created on this day
        },
      });
      trendCompleted.push(completedCount);
    }

    return {
      totalTasks,
      completedTasks,
      pendingTasks,
      priorities: { low, medium, high },
      recentTasks,
      trend: {
        labels: trendLabels,
        completed: trendCompleted,
        created: trendCreated,
      },
    };
  }
}
