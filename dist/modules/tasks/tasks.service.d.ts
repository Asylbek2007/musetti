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
export declare class TasksService {
    private readonly tasksRepository;
    constructor(tasksRepository: TasksRepository);
    create(createTaskDto: CreateTaskDto): Promise<Task>;
    findAll(query: TaskQueryDto): Promise<Task[]>;
    findOne(id: string): Promise<Task>;
    update(id: string, updateTaskDto: UpdateTaskDto): Promise<Task>;
    remove(id: string): Promise<void>;
    getStats(): Promise<TaskStats>;
}
