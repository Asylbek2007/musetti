import { Injectable, UnauthorizedException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';

@Injectable()
export class AuthService {
  constructor(
    private readonly jwtService: JwtService,
    private readonly configService: ConfigService,
  ) {}

  login(username: string, password: string): { accessToken: string } {
    const expectedUsername = this.configService.get<string>(
      'AUTH_USERNAME',
      'admin',
    );
    const expectedPassword = this.configService.get<string>(
      'AUTH_PASSWORD',
      'admin123',
    );

    if (username !== expectedUsername || password !== expectedPassword) {
      throw new UnauthorizedException('Invalid credentials');
    }

    const payload = {
      sub: expectedUsername,
      username: expectedUsername,
    };

    return {
      accessToken: this.jwtService.sign(payload),
    };
  }
}
