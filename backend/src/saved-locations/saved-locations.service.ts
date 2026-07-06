import { Injectable, NotFoundException, ForbiddenException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { SavedLocation } from './entities/saved-location.entity';

@Injectable()
export class SavedLocationsService {
  constructor(
    @InjectRepository(SavedLocation) private readonly repo: Repository<SavedLocation>,
  ) {}

  getByUser(userId: string) {
    return this.repo.find({ where: { userId }, order: { createdAt: 'DESC' } });
  }

  async create(userId: string, name: string) {
    const loc = this.repo.create({ userId, name });
    return this.repo.save(loc);
  }

  async remove(id: string, userId: string) {
    const loc = await this.repo.findOne({ where: { id } });
    if (!loc) throw new NotFoundException();
    if (loc.userId !== userId) throw new ForbiddenException();
    await this.repo.remove(loc);
  }
}
