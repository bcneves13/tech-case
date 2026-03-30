import {
  ConflictException,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import * as bcrypt from 'bcrypt';
import { RegisterDto } from './dto/register.dto';
import { LoginDto } from './dto/login.dto';
import { UserRecord, UsersRepository } from './users.repository';

const BCRYPT_ROUNDS = 10;

export type TokenResponse = {
  access_token: string;
  token_type: 'Bearer';
};

@Injectable()
export class AuthService {
  constructor(
    private readonly usersRepository: UsersRepository,
    private readonly jwtService: JwtService,
  ) {}

  async register(dto: RegisterDto): Promise<TokenResponse> {
    const username = dto.username.trim();
    const existing = await this.usersRepository.findByUsername(username);
    if (existing) {
      throw new ConflictException('Username already taken');
    }
    const passwordHash = await bcrypt.hash(dto.password, BCRYPT_ROUNDS);
    const user = await this.usersRepository.create({
      username,
      passwordHash,
    });
    return this.buildTokenResponse(user);
  }

  async login(dto: LoginDto): Promise<TokenResponse> {
    const user = await this.usersRepository.findByUsername(dto.username.trim());
    if (!user) {
      throw new UnauthorizedException('Invalid credentials');
    }
    const ok = await bcrypt.compare(dto.password, user.passwordHash);
    if (!ok) {
      throw new UnauthorizedException('Invalid credentials');
    }
    return this.buildTokenResponse(user);
  }

  buildTokenResponse(user: UserRecord): TokenResponse {
    const payload = { sub: user.id, username: user.username };
    return {
      access_token: this.jwtService.sign(payload),
      token_type: 'Bearer',
    };
  }
}
