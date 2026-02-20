import { DeepPartial, Repository, SelectQueryBuilder } from 'typeorm';
import { Task } from './entities/task.entity';
export declare class TasksRepository {
    private readonly repository;
    constructor(repository: Repository<Task>);
    create(data: DeepPartial<Task>): Task;
    save(task: Task): Promise<Task>;
    findOneById(id: string): Promise<Task | null>;
    remove(task: Task): Promise<Task>;
    createQueryBuilder(alias: string): SelectQueryBuilder<Task>;
    count(): Promise<number>;
}
