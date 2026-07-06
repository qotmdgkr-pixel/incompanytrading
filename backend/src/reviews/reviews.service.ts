import { Injectable, BadRequestException, ForbiddenException, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Review } from './entities/review.entity';
import { Listing } from '../listings/entities/listing.entity';
import { ChatRoom } from '../chat/entities/chat-room.entity';

@Injectable()
export class ReviewsService {
  constructor(
    @InjectRepository(Review) private readonly reviewRepo: Repository<Review>,
    @InjectRepository(Listing) private readonly listingRepo: Repository<Listing>,
    @InjectRepository(ChatRoom) private readonly roomRepo: Repository<ChatRoom>,
  ) {}

  async create(reviewerId: string, dto: { listingId: string; rating: number; tags?: string[]; comment?: string }) {
    const listing = await this.listingRepo.findOne({ where: { id: dto.listingId } });
    if (!listing) throw new NotFoundException('게시글을 찾을 수 없습니다.');
    if (listing.status !== 'completed') throw new BadRequestException('거래완료 후에만 평가할 수 있습니다.');

    const room = await this.roomRepo.findOne({
      where: [
        { listingId: dto.listingId, buyerId: reviewerId },
        { listingId: dto.listingId, sellerId: reviewerId },
      ],
    });
    if (!room) throw new ForbiddenException('거래에 참여하지 않은 사용자입니다.');

    const revieweeId = room.sellerId === reviewerId ? room.buyerId : room.sellerId;

    const exists = await this.reviewRepo.findOne({
      where: { listingId: dto.listingId, reviewerId },
    });
    if (exists) throw new BadRequestException('이미 평가를 작성했습니다.');

    const review = this.reviewRepo.create({ ...dto, reviewerId, revieweeId });
    return this.reviewRepo.save(review);
  }

  getByReviewee(revieweeId: string) {
    return this.reviewRepo.find({
      where: { revieweeId },
      relations: ['reviewer', 'listing'],
      order: { createdAt: 'DESC' },
    });
  }

  getByReviewer(reviewerId: string) {
    return this.reviewRepo.find({
      where: { reviewerId },
      relations: ['reviewee', 'listing'],
      order: { createdAt: 'DESC' },
    });
  }

  async getAverageRating(userId: string) {
    const result = await this.reviewRepo
      .createQueryBuilder('r')
      .select('AVG(r.rating)', 'avg')
      .addSelect('COUNT(r.id)', 'count')
      .where('r.revieweeId = :userId', { userId })
      .getRawOne();
    return { avg: parseFloat(result.avg) || 0, count: parseInt(result.count) || 0 };
  }
}
