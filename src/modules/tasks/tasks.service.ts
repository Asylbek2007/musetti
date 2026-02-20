import { Injectable, NotFoundException } from '@nestjs/common';
import { Task } from './entities/task.entity';
import { CreateTaskDto } from './dto/create-task.dto';
import { UpdateTaskDto } from './dto/update-task.dto';
import { TaskQueryDto } from './dto/task-query.dto';
import { TasksRepository } from './tasks.repository';
import { TaskPriority } from './enums/task-priority.enum';
import { TaskStatus } from './enums/task-status.enum';

export interface TaskStats {
  total: number;
  byStatus: Record<TaskStatus, number>;
  byPriority: Record<TaskPriority, number>;
  completionRate: number;
}

@Injectable()
export class TasksService {
  constructor(private readonly tasksRepository: TasksRepository) {}

  async create(createTaskDto: CreateTaskDto): Promise<Task> {
    const task = this.tasksRepository.create({
      ...createTaskDto,
      status: createTaskDto.status ?? TaskStatus.TODO,
      priority: createTaskDto.priority ?? TaskPriority.MEDIUM,
    });

    return this.tasksRepository.save(task);
  }

  async findAll(query: TaskQueryDto): Promise<Task[]> {
    const qb = this.tasksRepository.createQueryBuilder('task');

    if (query.status) {
      qb.andWhere('task.status = :status', { status: query.status });
    }

    if (query.priority) {
      qb.andWhere('task.priority = :priority', { priority: query.priority });
    }

    if (query.createdFrom) {
      qb.andWhere('task.createdAt >= :createdFrom', {
        createdFrom: new Date(query.createdFrom),
      });
    }

    if (query.createdTo) {
      qb.andWhere('task.createdAt <= :createdTo', {
        createdTo: new Date(query.createdTo),
      });
    }

    qb.orderBy('task.createdAt', query.sortDirection ?? 'DESC');

    return qb.getMany();
  }

  async findOne(id: string): Promise<Task> {
    const task = await this.tasksRepository.findOneById(id);
    if (!task) {
      throw new NotFoundException(`Task with id ${id} not found`);
    }

    return task;
  }

  async update(id: string, updateTaskDto: UpdateTaskDto): Promise<Task> {
    const task = await this.findOne(id);

    const updatedTask = this.tasksRepository.create({
      ...task,
      ...updateTaskDto,
    });

    return this.tasksRepository.save(updatedTask);
  }

  async remove(id: string): Promise<void> {
    const task = await this.findOne(id);
    await this.tasksRepository.remove(task);
  }

  async getStats(): Promise<TaskStats> {
    const total = await this.tasksRepository.count();

    const byStatusRows = await this.tasksRepository
      .createQueryBuilder('task')
      .select('task.status', 'status')
      .addSelect('COUNT(task.id)', 'count')
      .groupBy('task.status')
      .getRawMany<{ status: TaskStatus; count: string }>();

    const byPriorityRows = await this.tasksRepository
      .createQueryBuilder('task')
      .select('task.priority', 'priority')
      .addSelect('COUNT(task.id)', 'count')
      .groupBy('task.priority')
      .getRawMany<{ priority: TaskPriority; count: string }>();

    const byStatus: Record<TaskStatus, number> = {
      [TaskStatus.TODO]: 0,
      [TaskStatus.IN_PROGRESS]: 0,
      [TaskStatus.DONE]: 0,
    };

    for (const row of byStatusRows) {
      byStatus[row.status] = Number(row.count);
    }

    const byPriority: Record<TaskPriority, number> = {
      [TaskPriority.LOW]: 0,
      [TaskPriority.MEDIUM]: 0,
      [TaskPriority.HIGH]: 0,
    };

    for (const row of byPriorityRows) {
      byPriority[row.priority] = Number(row.count);
    }

    const completionRate =
      total === 0
        ? 0
        : Number(((byStatus[TaskStatus.DONE] / total) * 100).toFixed(2));

    return {
      total,
      byStatus,
      byPriority,
      completionRate,
    };
  }
}
