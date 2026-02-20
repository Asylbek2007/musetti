"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.getDatabaseConfig = getDatabaseConfig;
function getDatabaseConfig(configService) {
    return {
        type: 'postgres',
        host: configService.get('DB_HOST', 'localhost'),
        port: configService.get('DB_PORT', 5432),
        username: configService.get('DB_USER', 'postgres'),
        password: configService.get('DB_PASSWORD', 'postgres'),
        database: configService.get('DB_NAME', 'task_manager'),
        autoLoadEntities: true,
        synchronize: configService.get('NODE_ENV') !== 'production',
        uuidExtension: 'pgcrypto',
    };
}
//# sourceMappingURL=database.config.js.map