import {
  Injectable, NotFoundException, ForbiddenException, BadRequestException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { In, Repository } from 'typeorm';
import { Listing, ListingStatus } from './entities/listing.entity';
import { ListingImage } from './entities/listing-image.entity';
import { BumpLog } from './entities/bump-log.entity';
import { Favorite } from '../favorites/entities/favorite.entity';
import { Notification } from '../notifications/entities/notification.entity';
import { CreateListingDto } from './dto/create-listing.dto';

@Injectable()
export class ListingsService {
  constructor(
    @InjectRepository(Listing)
    private readonly listingRepo: Repository<Listing>,
    @InjectRepository(ListingImage)
    private readonly imageRepo: Repository<ListingImage>,
    @InjectRepository(BumpLog)
    private readonly bumpRepo: Repository<BumpLog>,
    @InjectRepository(Favorite)
    private readonly favoriteRepo: Repository<Favorite>,
    @InjectRepository(Notification)
    private readonly notifRepo: Repository<Notification>,
  ) {}

  async create(userId: string, dto: CreateListingDto, files: Express.Multer.File[]) {
    const listing = this.listingRepo.create({ ...dto, userId, price: dto.price ?? 0 } as any) as unknown as Listing;
    await this.listingRepo.save(listing);

    if (files?.length) {
      const images = files.map((f, i) =>
        this.imageRepo.create({
          listingId: listing.id,
          url: `/uploads/${f.filename}`,
          order: i,
          isRepresentative: i === 0,
        }),
      );
      await this.imageRepo.save(images);
    }

    return this.findOne(listing.id);
  }

  async findAll(query: {
    keyword?: string;
    category?: string;
    status?: string;
    type?: string;
    minPrice?: number;
    maxPrice?: number;
    sort?: string;
    limit?: number;
    offset?: number;
    teamId?: string;
    divisionId?: string;
    teamName?: string;
    divisionName?: string;
    userId?: string;
  }) {
    const qb = this.listingRepo.createQueryBuilder('l')
      .leftJoinAndSelect('l.images', 'img')
      .leftJoinAndSelect('l.user', 'u');

    if (query.keyword) {
      qb.andWhere('(l.title ILIKE :kw OR l.description ILIKE :kw)', { kw: `%${query.keyword}%` });
    }
    if (query.category) qb.andWhere('l.category = :category', { category: query.category });
    if (query.type) qb.andWhere('l.type = :type', { type: query.type });
    if (query.status) qb.andWhere('l.status = :status', { status: query.status });
    else qb.andWhere('l.status != :hidden', { hidden: 'hidden' });

    const minP = Number(query.minPrice);
    const maxP = Number(query.maxPrice);
    if (query.minPrice != null && !isNaN(minP)) qb.andWhere('l.price >= :minPrice', { minPrice: minP });
    if (query.maxPrice != null && !isNaN(maxP)) qb.andWhere('l.price <= :maxPrice', { maxPrice: maxP });

    if (query.teamId) qb.andWhere('u.teamId = :teamId', { teamId: query.teamId });
    else if (query.divisionId) qb.andWhere('u.divisionId = :divisionId', { divisionId: query.divisionId });
    else if (query.teamName) qb.andWhere('u.teamName = :teamName', { teamName: query.teamName });
    else if (query.divisionName) qb.andWhere('u.divisionName = :divisionName', { divisionName: query.divisionName });

    switch (query.sort) {
      case 'price_asc':  qb.orderBy('l.price', 'ASC'); break;
      case 'price_desc': qb.orderBy('l.price', 'DESC'); break;
      case 'view':       qb.orderBy('l.viewCount', 'DESC'); break;
      default:           qb.orderBy('l.updatedAt', 'DESC');
    }

    const takeN = parseInt(String(query.limit), 10);
    const skipN = parseInt(String(query.offset), 10);
    qb.take(Number.isFinite(takeN) && takeN > 0 ? takeN : 20)
      .skip(Number.isFinite(skipN) && skipN >= 0 ? skipN : 0);
    const [items, total] = await qb.getManyAndCount();

    if (!items.length) return { items, total };

    const ids = items.map((l) => l.id);

    const favCounts = await this.favoriteRepo.createQueryBuilder('f')
      .select('f.listingId', 'listingId')
      .addSelect('COUNT(*)', 'cnt')
      .where('f.listingId IN (:...ids)', { ids })
      .groupBy('f.listingId')
      .getRawMany();
    const favMap = Object.fromEntries(favCounts.map((r) => [r.listingId, Number(r.cnt)]));

    let myFavSet = new Set<string>();
    if (query.userId) {
      const myFavs = await this.favoriteRepo.find({ where: { userId: query.userId, listingId: In(ids) } });
      myFavSet = new Set(myFavs.map((f) => f.listingId));
    }

    return {
      items: items.map((l) => ({ ...l, favoriteCount: favMap[l.id] ?? 0, isFavorited: myFavSet.has(l.id) })),
      total,
    };
  }

  async findPopular() {
    const since = new Date(Date.now() - 72 * 60 * 60 * 1000);
    const listings = await this.listingRepo.createQueryBuilder('l')
      .leftJoinAndSelect('l.images', 'img')
      .leftJoinAndSelect('l.user', 'u')
      .where('l.status = :status', { status: 'sale' })
      .andWhere('l.createdAt >= :since', { since })
      .getMany();

    if (!listings.length) return [];

    const ids = listings.map((l) => l.id);
    const favCounts = await this.favoriteRepo.createQueryBuilder('f')
      .select('f.listingId', 'listingId')
      .addSelect('COUNT(*)', 'cnt')
      .where('f.listingId IN (:...ids)', { ids })
      .groupBy('f.listingId')
      .getRawMany();

    const favMap = Object.fromEntries(favCounts.map((r) => [r.listingId, Number(r.cnt)]));

    return listings
      .map((l) => {
        const fav = favMap[l.id] ?? 0;
        return { ...l, favoriteCount: fav, _score: fav * 3 + l.viewCount };
      })
      .sort((a, b) => b._score - a._score)
      .slice(0, 10);
  }

  async findOne(id: string, userId?: string) {
    const listing = await this.listingRepo.findOne({
      where: { id },
      relations: ['user', 'user.division', 'user.team', 'images'],
    });
    if (!listing) throw new NotFoundException('게시글을 찾을 수 없습니다.');

    const favoriteCount = await this.favoriteRepo.count({ where: { listingId: id } });
    const isFavorited = userId
      ? !!(await this.favoriteRepo.findOne({ where: { userId, listingId: id } }))
      : false;

    return { ...listing, favoriteCount, isFavorited };
  }

  async recordView(id: string, userId?: string) {
    const listing = await this.listingRepo.findOne({ where: { id }, select: ['id', 'userId'] });
    if (!listing) return;
    if (!userId || userId !== listing.userId) {
      await this.listingRepo.increment({ id }, 'viewCount', 1);
    }
  }

  async update(id: string, userId: string, dto: Partial<CreateListingDto>) {
    const listing = await this.listingRepo.findOne({ where: { id } });
    if (!listing) throw new NotFoundException();
    if (listing.userId !== userId) throw new ForbiddenException();
    if (listing.status === 'completed') throw new ForbiddenException('거래완료 게시글은 수정할 수 없습니다.');
    await this.listingRepo.update(id, dto as any);
    return this.findOne(id);
  }

  async changeStatus(id: string, userId: string, status: ListingStatus) {
    const listing = await this.listingRepo.findOne({ where: { id } });
    if (!listing) throw new NotFoundException();
    if (listing.userId !== userId) throw new ForbiddenException();
    await this.listingRepo.update(id, { status });

    if (status === 'reserved' || status === 'completed') {
      const favs = await this.favoriteRepo.find({ where: { listingId: id } });
      const msgs = {
        reserved: `관심 게시글 "${listing.title}"이 예약중으로 변경되었습니다.`,
        completed: `관심 게시글 "${listing.title}"이 거래완료 되었습니다.`,
      };
      const notifs = favs.map((f) =>
        this.notifRepo.create({
          userId: f.userId,
          type: 'listing_status',
          title: '관심 게시글 상태 변경',
          body: msgs[status],
          targetUrl: `/listings/${id}`,
        }),
      );
      if (notifs.length) await this.notifRepo.save(notifs);
    }

    return this.findOne(id);
  }

  async bump(id: string, userId: string) {
    const listing = await this.listingRepo.findOne({ where: { id } });
    if (!listing) throw new NotFoundException();
    if (listing.userId !== userId) throw new ForbiddenException();
    if (listing.status !== 'sale') throw new BadRequestException('판매중인 게시글만 끌올할 수 있습니다.');

    const last = await this.bumpRepo.findOne({
      where: { listingId: id },
      order: { createdAt: 'DESC' },
    });
    if (last) {
      const diffHours = (Date.now() - last.createdAt.getTime()) / 3600000;
      if (diffHours < 24) {
        throw new BadRequestException(`끌올은 24시간에 한 번만 가능합니다. (${Math.ceil(24 - diffHours)}시간 후 가능)`);
      }
    }

    await this.bumpRepo.save(this.bumpRepo.create({ listingId: id }));
    await this.listingRepo.update(id, { updatedAt: new Date() } as any);
    return { success: true };
  }

  async getBumpStatus(id: string) {
    const last = await this.bumpRepo.findOne({
      where: { listingId: id },
      order: { createdAt: 'DESC' },
    });
    if (!last) return { canBump: true, nextBumpAt: null };
    const diffHours = (Date.now() - last.createdAt.getTime()) / 3600000;
    const canBump = diffHours >= 24;
    const nextBumpAt = canBump ? null : new Date(last.createdAt.getTime() + 24 * 3600000);
    return { canBump, nextBumpAt };
  }

  async remove(id: string, userId: string) {
    const listing = await this.listingRepo.findOne({ where: { id } });
    if (!listing) throw new NotFoundException();
    if (listing.userId !== userId) throw new ForbiddenException();
    await this.listingRepo.remove(listing);
  }
}
