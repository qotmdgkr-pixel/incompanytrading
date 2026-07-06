import { Injectable, ConflictException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Report } from './entities/report.entity';
import { Listing } from '../listings/entities/listing.entity';

@Injectable()
export class ReportsService {
  constructor(
    @InjectRepository(Report) private readonly reportRepo: Repository<Report>,
    @InjectRepository(Listing) private readonly listingRepo: Repository<Listing>,
  ) {}

  async create(reporterId: string, dto: { targetType: string; targetId: string; reason: string; detail?: string }) {
    const exists = await this.reportRepo.findOne({
      where: { reporterId, targetType: dto.targetType as any, targetId: dto.targetId },
    });
    if (exists) throw new ConflictException('이미 신고한 대상입니다.');

    const report = this.reportRepo.create({ ...dto, reporterId } as any);
    await this.reportRepo.save(report);

    if (dto.targetType === 'listing') {
      const count = await this.reportRepo.count({
        where: { targetType: 'listing', targetId: dto.targetId, status: 'pending' },
      });
      if (count >= 3) {
        await this.listingRepo.update(dto.targetId, { status: 'hidden' });
      }
    }

    return { success: true };
  }

  findAll(status?: string) {
    const where = status ? { status } : {};
    return this.reportRepo.find({
      where: where as any,
      relations: ['reporter'],
      order: { createdAt: 'DESC' },
    });
  }

  async resolve(id: string, status: 'approved' | 'rejected', adminNote?: string) {
    await this.reportRepo.update(id, { status, adminNote, resolvedAt: new Date() });
    return this.reportRepo.findOne({ where: { id } });
  }

  countPending() {
    return this.reportRepo.count({ where: { status: 'pending' } });
  }
}
