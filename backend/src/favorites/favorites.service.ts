import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Favorite } from './entities/favorite.entity';

@Injectable()
export class FavoritesService {
  constructor(
    @InjectRepository(Favorite)
    private readonly favoriteRepo: Repository<Favorite>,
  ) {}

  async toggle(userId: string, listingId: string) {
    const existing = await this.favoriteRepo.findOne({
      where: { userId, listingId },
    });
    if (existing) {
      await this.favoriteRepo.remove(existing);
      return { favorited: false };
    }
    await this.favoriteRepo.save({ userId, listingId });
    return { favorited: true };
  }

  async getUserFavorites(userId: string) {
    const favorites = await this.favoriteRepo.find({
      where: { userId },
      relations: ['listing', 'listing.images'],
      order: { createdAt: 'DESC' },
    });

    if (!favorites.length) return favorites;

    const listingIds = favorites.map((f) => f.listingId);
    const favCounts = await this.favoriteRepo
      .createQueryBuilder('f')
      .select('f.listingId', 'listingId')
      .addSelect('COUNT(*)', 'cnt')
      .where('f.listingId IN (:...ids)', { ids: listingIds })
      .groupBy('f.listingId')
      .getRawMany();
    const favMap = Object.fromEntries(favCounts.map((r) => [r.listingId, Number(r.cnt)]));

    return favorites.map((f) => ({
      ...f,
      listing: f.listing
        ? { ...f.listing, favoriteCount: favMap[f.listingId] ?? 0, isFavorited: true }
        : null,
    }));
  }
}
