import { ConflictException, UnauthorizedException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { Test, TestingModule } from '@nestjs/testing';
import * as bcrypt from 'bcrypt';
import { AuthService } from './auth.service';
import { UsersRepository } from './users.repository';

jest.mock('bcrypt');

describe('AuthService', () => {
  let service: AuthService;
  let usersRepository: jest.Mocked<
    Pick<UsersRepository, 'findByUsername' | 'create'>
  >;
  let jwtService: jest.Mocked<Pick<JwtService, 'sign'>>;

  const userRecord = {
    id: 'user-id',
    username: 'alice',
    passwordHash: 'hashed',
    createdAt: '2025-01-01T00:00:00.000Z',
  };

  beforeEach(async () => {
    usersRepository = {
      findByUsername: jest.fn(),
      create: jest.fn(),
    };
    jwtService = {
      sign: jest.fn().mockReturnValue('jwt-token'),
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        AuthService,
        { provide: UsersRepository, useValue: usersRepository },
        { provide: JwtService, useValue: jwtService },
      ],
    }).compile();

    service = module.get(AuthService);
    jest.mocked(bcrypt.hash).mockResolvedValue('hashed' as never);
    jest.mocked(bcrypt.compare).mockResolvedValue(true as never);
  });

  it('register creates user and returns token', async () => {
    usersRepository.findByUsername.mockResolvedValue(undefined);
    usersRepository.create.mockResolvedValue(userRecord);

    const result = await service.register({
      username: 'alice',
      password: 'password123',
    });

    expect(result).toEqual({
      access_token: 'jwt-token',
      token_type: 'Bearer',
    });
    expect(usersRepository.create).toHaveBeenCalled();
    expect(jwtService.sign).toHaveBeenCalledWith({
      sub: userRecord.id,
      username: userRecord.username,
    });
  });

  it('register throws when username exists', async () => {
    usersRepository.findByUsername.mockResolvedValue(userRecord);
    await expect(
      service.register({ username: 'alice', password: 'password123' }),
    ).rejects.toBeInstanceOf(ConflictException);
  });

  it('login returns token for valid credentials', async () => {
    usersRepository.findByUsername.mockResolvedValue(userRecord);
    const result = await service.login({
      username: 'alice',
      password: 'password123',
    });
    expect(result.access_token).toBe('jwt-token');
    expect(bcrypt.compare).toHaveBeenCalled();
  });

  it('login rejects unknown user', async () => {
    usersRepository.findByUsername.mockResolvedValue(undefined);
    await expect(
      service.login({ username: 'nobody', password: 'x' }),
    ).rejects.toBeInstanceOf(UnauthorizedException);
  });

  it('login rejects bad password', async () => {
    usersRepository.findByUsername.mockResolvedValue(userRecord);
    jest.mocked(bcrypt.compare).mockResolvedValue(false as never);
    await expect(
      service.login({ username: 'alice', password: 'wrong' }),
    ).rejects.toBeInstanceOf(UnauthorizedException);
  });
});
