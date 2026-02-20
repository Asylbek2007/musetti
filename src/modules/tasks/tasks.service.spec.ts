/* eslint-disable @typescript-eslint/unbound-method */
import { NotFoundException } from '@nestjs/common';
import { CreateTaskDto } from './dto/create-task.dto';
import { TaskPriority } from './enums/task-priority.enum';
import { TaskStatus } from './enums/task-status.enum';
import { TasksRepository } from './tasks.repository';
import { TasksService } from './tasks.service';

describe('TasksService', () => {
  let service: TasksService;

  const repositoryMock = {
    create: jest.fn(),
    save: jest.fn(),
    findOneById: jest.fn(),
    remove: jest.fn(),
    createQueryBuilder: jest.fn(),
    count: jest.fn(),
  } as unknown as jest.Mocked<TasksRepository>;

  beforeEach(() => {
    jest.clearAllMocks();
    service = new TasksService(repositoryMock);
  });

  it('should create a task with default status and priority', async () => {
    const dto: CreateTaskDto = {
      title: 'Write docs',
      description: 'Write project docs',
    };

    const created = {
      id: '8f3a1509-f2fd-4f10-b4d6-f47a2f7c989f',
      ...dto,
      status: TaskStatus.TODO,
      priority: TaskPriority.MEDIUM,
    };

    repositoryMock.create.mockReturnValue(created as never);
    repositoryMock.save.mockResolvedValue(created as never);

    const result = await service.create(dto);

    expect(repositoryMock.create).toHaveBeenCalledWith({
      ...dto,
      status: TaskStatus.TODO,
      priority: TaskPriority.MEDIUM,
    });
    expect(result).toEqual(created);
  });

  it('should find all tasks with filters and sorting', async () => {
    const qb = {
      andWhere: jest.fn().mockReturnThis(),
      orderBy: jest.fn().mockReturnThis(),
      getMany: jest.fn().mockResolvedValue([{ id: 'a' }]),
    };

    repositoryMock.createQueryBuilder.mockReturnValue(qb as never);

    const result = await service.findAll({
      status: TaskStatus.TODO,
      priority: TaskPriority.HIGH,
      createdFrom: '2026-01-01T00:00:00.000Z',
      createdTo: '2026-01-31T23:59:59.999Z',
      sortDirection: 'ASC' as const,
    });

    expect(repositoryMock.createQueryBuilder).toHaveBeenCalledWith('task');
    expect(qb.andWhere).toHaveBeenCalledTimes(4);
    expect(qb.orderBy).toHaveBeenCalledWith('task.createdAt', 'ASC');
    expect(result).toEqual([{ id: 'a' }]);
  });

  it('should throw NotFoundException when task is missing', async () => {
    repositoryMock.findOneById.mockResolvedValue(null as never);

    await expect(service.findOne('missing-id')).rejects.toBeInstanceOf(
      NotFoundException,
    );
  });

  it('should update existing task', async () => {
    const existingTask = {
      id: '4b83d57e-8514-4c81-8b30-5a2dcccd20c4',
      title: 'Old title',
      description: 'Old description',
      status: TaskStatus.TODO,
      priority: TaskPriority.MEDIUM,
    };

    const updatedTask = {
      ...existingTask,
      title: 'New title',
      status: TaskStatus.DONE,
    };

    repositoryMock.findOneById.mockResolvedValue(existingTask as never);
    repositoryMock.create.mockReturnValue(updatedTask as never);
    repositoryMock.save.mockResolvedValue(updatedTask as never);

    const result = await service.update(existingTask.id, {
      title: 'New title',
      status: TaskStatus.DONE,
    });

    expect(repositoryMock.create).toHaveBeenCalledWith({
      ...existingTask,
      title: 'New title',
      status: TaskStatus.DONE,
    });
    expect(result).toEqual(updatedTask);
  });

  it('should remove task when it exists', async () => {
    const task = {
      id: '4f9ff0bf-4f06-4241-8a2d-982b25ea2fe6',
      title: 'Task',
      description: 'Description',
      status: TaskStatus.IN_PROGRESS,
      priority: TaskPriority.LOW,
    };

    repositoryMock.findOneById.mockResolvedValue(task as never);
    repositoryMock.remove.mockResolvedValue(task as never);

    await service.remove(task.id);

    expect(repositoryMock.remove).toHaveBeenCalledWith(task);
  });

  it('should return calculated stats', async () => {
    const statusQb = {
      select: jest.fn().mockReturnThis(),
      addSelect: jest.fn().mockReturnThis(),
      groupBy: jest.fn().mockReturnThis(),
      getRawMany: jest.fn().mockResolvedValue([
        { status: TaskStatus.TODO, count: '1' },
        { status: TaskStatus.IN_PROGRESS, count: '1' },
        { status: TaskStatus.DONE, count: '2' },
      ]),
    };

    const priorityQb = {
      select: jest.fn().mockReturnThis(),
      addSelect: jest.fn().mockReturnThis(),
      groupBy: jest.fn().mockReturnThis(),
      getRawMany: jest.fn().mockResolvedValue([
        { priority: TaskPriority.LOW, count: '2' },
        { priority: TaskPriority.MEDIUM, count: '1' },
        { priority: TaskPriority.HIGH, count: '1' },
      ]),
    };

    repositoryMock.count.mockResolvedValue(4 as never);
    repositoryMock.createQueryBuilder
      .mockReturnValueOnce(statusQb as never)
      .mockReturnValueOnce(priorityQb as never);

    const stats = await service.getStats();

    expect(stats).toEqual({
      total: 4,
      byStatus: {
        [TaskStatus.TODO]: 1,
        [TaskStatus.IN_PROGRESS]: 1,
        [TaskStatus.DONE]: 2,
      },
      byPriority: {
        [TaskPriority.LOW]: 2,
        [TaskPriority.MEDIUM]: 1,
        [TaskPriority.HIGH]: 1,
      },
      completionRate: 50,
    });
  });
});
