import {
  Injectable, ConflictException, UnauthorizedException, NotFoundException,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import * as bcrypt from 'bcrypt';
import { v4 as uuidv4 } from 'uuid';
import { User } from '../users/entities/user.entity';
import { RegisterDto } from './dto/register.dto';
import { LoginDto } from './dto/login.dto';

@Injectable()
export class AuthService {
  constructor(
    @InjectRepository(User)
    private readonly userRepo: Repository<User>,
    private readonly jwtService: JwtService,
  ) {}

  async register(dto: RegisterDto) {
    const exists = await this.userRepo.findOne({ where: { email: dto.email } });
    if (exists) throw new ConflictException('이미 사용 중인 이메일입니다.');

    const hashed = await bcrypt.hash(dto.password, 10);
    const user = this.userRepo.create({
      ...dto,
      password: hashed,
      nickname: dto.nickname || dto.name,
    });
    await this.userRepo.save(user);
    return this.issueTokens(user);
  }

  async login(dto: LoginDto) {
    const user = await this.userRepo.findOne({ where: { email: dto.email } });
    if (!user) throw new UnauthorizedException('이메일 또는 비밀번호를 확인하세요.');
    const valid = await bcrypt.compare(dto.password, user.password);
    if (!valid) throw new UnauthorizedException('이메일 또는 비밀번호를 확인하세요.');
    if (user.status !== 'active') throw new UnauthorizedException('정지된 계정입니다.');
    return this.issueTokens(user);
  }

  async refresh(refreshToken: string) {
    try {
      const payload = this.jwtService.verify(refreshToken, {
        secret: process.env.JWT_REFRESH_SECRET || 'refresh-secret',
      });
      const user = await this.userRepo.findOne({ where: { id: payload.sub } });
      if (!user || user.refreshToken !== refreshToken) throw new Error();
      return this.issueTokens(user);
    } catch {
      throw new UnauthorizedException('유효하지 않은 토큰입니다.');
    }
  }

  async logout(userId: string) {
    await this.userRepo.update(userId, { refreshToken: null });
  }

  async setBiometricToken(userId: string) {
    const token = uuidv4();
    await this.userRepo.update(userId, { biometricToken: token });
    return { biometricToken: token };
  }

  async loginWithBiometric(biometricToken: string) {
    const user = await this.userRepo.findOne({ where: { biometricToken } });
    if (!user) throw new UnauthorizedException('생체인증 토큰이 유효하지 않습니다.');
    return this.issueTokens(user);
  }

  private async issueTokens(user: User) {
    const payload = { sub: user.id, email: user.email };
    const accessToken = this.jwtService.sign(payload, {
      secret: process.env.JWT_ACCESS_SECRET || 'access-secret',
      expiresIn: '15m',
    });
    const refreshToken = this.jwtService.sign(payload, {
      secret: process.env.JWT_REFRESH_SECRET || 'refresh-secret',
      expiresIn: '30d',
    });
    await this.userRepo.update(user.id, { refreshToken });
    return {
      accessToken,
      refreshToken,
      user: this.sanitize(user),
    };
  }

  private sanitize(user: User) {
    const { password, refreshToken, biometricToken, ...rest } = user;
    return rest;
  }
}
