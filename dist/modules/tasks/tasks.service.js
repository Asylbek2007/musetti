"use strict";
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
var __metadata = (this && this.__metadata) || function (k, v) {
    if (typeof Reflect === "object" && typeof Reflect.metadata === "function") return Reflect.metadata(k, v);
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.TasksService = void 0;
const common_1 = require("@nestjs/common");
const tasks_repository_1 = require("./tasks.repository");
const task_priority_enum_1 = require("./enums/task-priority.enum");
const task_status_enum_1 = require("./enums/task-status.enum");
let TasksService = class TasksService {
    tasksRepository;
    constructor(tasksRepository) {
        this.tasksRepository = tasksRepository;
    }
    async create(createTaskDto) {
        const task = this.tasksRepository.create({
            ...createTaskDto,
            status: createTaskDto.status ?? task_status_enum_1.TaskStatus.TODO,
            priority: createTaskDto.priority ?? task_priority_enum_1.TaskPriority.MEDIUM,
        });
        return this.tasksRepository.save(task);
    }
    async findAll(query) {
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
    async findOne(id) {
        const task = await this.tasksRepository.findOneById(id);
        if (!task) {
            throw new common_1.NotFoundException(`Task with id ${id} not found`);
        }
        return task;
    }
    async update(id, updateTaskDto) {
        const task = await this.findOne(id);
        const updatedTask = this.tasksRepository.create({
            ...task,
            ...updateTaskDto,
        });
        return this.tasksRepository.save(updatedTask);
    }
    async remove(id) {
        const task = await this.findOne(id);
        await this.tasksRepository.remove(task);
    }
    async getStats() {
        const total = await this.tasksRepository.count();
        const byStatusRows = await this.tasksRepository
            .createQueryBuilder('task')
            .select('task.status', 'status')
            .addSelect('COUNT(task.id)', 'count')
            .groupBy('task.status')
            .getRawMany();
        const byPriorityRows = await this.tasksRepository
            .createQueryBuilder('task')
            .select('task.priority', 'priority')
            .addSelect('COUNT(task.id)', 'count')
            .groupBy('task.priority')
            .getRawMany();
        const byStatus = {
            [task_status_enum_1.TaskStatus.TODO]: 0,
            [task_status_enum_1.TaskStatus.IN_PROGRESS]: 0,
            [task_status_enum_1.TaskStatus.DONE]: 0,
        };
        for (const row of byStatusRows) {
            byStatus[row.status] = Number(row.count);
        }
        const byPriority = {
            [task_priority_enum_1.TaskPriority.LOW]: 0,
            [task_priority_enum_1.TaskPriority.MEDIUM]: 0,
            [task_priority_enum_1.TaskPriority.HIGH]: 0,
        };
        for (const row of byPriorityRows) {
            byPriority[row.priority] = Number(row.count);
        }
        const completionRate = total === 0
            ? 0
            : Number(((byStatus[task_status_enum_1.TaskStatus.DONE] / total) * 100).toFixed(2));
        return {
            total,
            byStatus,
            byPriority,
            completionRate,
        };
    }
};
exports.TasksService = TasksService;
exports.TasksService = TasksService = __decorate([
    (0, common_1.Injectable)(),
    __metadata("design:paramtypes", [tasks_repository_1.TasksRepository])
], TasksService);
//# sourceMappingURL=tasks.service.js.map