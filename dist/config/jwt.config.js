"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.getJwtConfig = getJwtConfig;
function getJwtConfig(configService) {
    return {
        secret: configService.getOrThrow('JWT_SECRET'),
        signOptions: {
            expiresIn: configService.get('JWT_EXPIRES_IN', '1h'),
        },
    };
}
//# sourceMappingURL=jwt.config.js.map