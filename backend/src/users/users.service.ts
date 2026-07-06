import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { User } from './entities/user.entity';

@Injectable()
export class UsersService {
  constructor(
    @InjectRepository(User)
    private readonly userRepo: Repository<User>,
  ) {}

  async findById(id: string) {
    const user = await this.userRepo.findOne({
      where: { id },
      relations: ['division', 'team'],
    });
    if (!user) throw new NotFoundException('사용자를 찾을 수 없습니다.');
    return user;
  }

  async findByEmail(email: string) {
    return this.userRepo.findOne({ where: { email } });
  }

  async update(id: string, dto: Partial<User>) {
    await this.userRepo.update(id, dto);
    return this.findById(id);
  }

  async remove(id: string) {
    await this.userRepo.update(id, { status: 'deleted' });
  }

  sanitize(user: User) {
    const { password, refreshToken, biometricToken, ...rest } = user as any;
    return rest;
  }
}
