import { TaskPriority } from '../enums/task-priority.enum';
import { TaskStatus } from '../enums/task-status.enum';
export declare enum SortDirection {
    ASC = "ASC",
    DESC = "DESC"
}
export declare class TaskQueryDto {
    status?: TaskStatus;
    priority?: TaskPriority;
    createdFrom?: string;
    createdTo?: string;
    sortDirection?: SortDirection;
}
