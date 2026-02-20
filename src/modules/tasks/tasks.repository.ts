import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { DeepPartial, Repository, SelectQueryBuilder } from 'typeorm';
import { Task } from './entities/task.entity';

@Injectable()
export class TasksRepository {
  constructor(
    @InjectRepository(Task)
    private readonly repository: Repository<Task>,
  ) {}

  create(data: DeepPartial<Task>): Task {
    return this.repository.create(data);
  }

  save(task: Task): Promise<Task> {
    return this.repository.save(task);
  }

  findOneById(id: string): Promise<Task | null> {
    return this.repository.findOne({ where: { id } });
  }

  remove(task: Task): Promise<Task> {
    return this.repository.remove(task);
  }

  createQueryBuilder(alias: string): SelectQueryBuilder<Task> {
    return this.repository.createQueryBuilder(alias);
  }

  count(): Promise<number> {
    return this.repository.count();
  }
}
