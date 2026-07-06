import { Injectable, NotFoundException, ForbiddenException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, LessThanOrEqual, MoreThanOrEqual } from 'typeorm';
import { Notice } from './entities/notice.entity';

@Injectable()
export class NoticesService {
  constructor(@InjectRepository(Notice) private readonly noticeRepo: Repository<Notice>) {}

  findAll() {
    return this.noticeRepo.find({ order: { createdAt: 'DESC' } });
  }

  findActiveBanners() {
    const now = new Date();
    return this.noticeRepo.find({
      where: { isBanner: true },
      order: { createdAt: 'DESC' },
    }).then((notices) =>
      notices.filter((n) => {
        if (n.publishedFrom && new Date(n.publishedFrom) > now) return false;
        if (n.publishedUntil && new Date(n.publishedUntil) < now) return false;
        return true;
      }),
    );
  }

  async findOne(id: string) {
    const notice = await this.noticeRepo.findOne({ where: { id } });
    if (!notice) throw new NotFoundException();
    return notice;
  }

  create(adminId: string, dto: Partial<Notice>) {
    const notice = this.noticeRepo.create({ ...dto, adminId } as any);
    return this.noticeRepo.save(notice);
  }

  async update(id: string, dto: Partial<Notice>) {
    await this.noticeRepo.update(id, dto as any);
    return this.findOne(id);
  }

  async remove(id: string) {
    const notice = await this.findOne(id);
    await this.noticeRepo.remove(notice);
  }
}
