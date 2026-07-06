import {
  Injectable, NotFoundException, ForbiddenException, BadRequestException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { PriceOffer } from './entities/price-offer.entity';
import { Listing } from '../listings/entities/listing.entity';
import { Notification } from '../notifications/entities/notification.entity';

@Injectable()
export class PriceOffersService {
  constructor(
    @InjectRepository(PriceOffer) private readonly offerRepo: Repository<PriceOffer>,
    @InjectRepository(Listing) private readonly listingRepo: Repository<Listing>,
    @InjectRepository(Notification) private readonly notifRepo: Repository<Notification>,
  ) {}

  async create(listingId: string, buyerId: string, price: number, message?: string) {
    const listing = await this.listingRepo.findOne({ where: { id: listingId } });
    if (!listing) throw new NotFoundException('게시글을 찾을 수 없습니다.');
    if (listing.userId === buyerId) throw new ForbiddenException('본인 게시글에는 가격 제안을 할 수 없습니다.');
    if (listing.status !== 'sale') throw new BadRequestException('판매중인 게시글에만 가격 제안이 가능합니다.');

    const existing = await this.offerRepo.findOne({ where: { listingId, buyerId, status: 'pending' } });
    if (existing) throw new BadRequestException('이미 제안 중인 가격이 있습니다.');

    const offer = this.offerRepo.create({ listingId, buyerId, price, message });
    await this.offerRepo.save(offer);

    await this.notifRepo.save(this.notifRepo.create({
      userId: listing.userId,
      type: 'price_offer',
      title: '새 가격 제안',
      body: `"${listing.title}"에 ${price.toLocaleString()}원 가격 제안이 왔습니다.`,
      targetUrl: `/listings/${listingId}`,
    }));

    return this.offerRepo.findOne({ where: { id: offer.id }, relations: ['buyer'] });
  }

  async getByListing(listingId: string, userId: string) {
    const listing = await this.listingRepo.findOne({ where: { id: listingId } });
    if (!listing) throw new NotFoundException();
    if (listing.userId !== userId) throw new ForbiddenException('판매자만 볼 수 있습니다.');
    return this.offerRepo.find({
      where: { listingId },
      relations: ['buyer'],
      order: { createdAt: 'DESC' },
    });
  }

  async getMyOffers(buyerId: string) {
    return this.offerRepo.find({
      where: { buyerId },
      relations: ['listing', 'listing.images'],
      order: { createdAt: 'DESC' },
    });
  }

  async respond(offerId: string, userId: string, status: 'accepted' | 'rejected') {
    const offer = await this.offerRepo.findOne({ where: { id: offerId }, relations: ['listing'] });
    if (!offer) throw new NotFoundException();
    if (offer.listing.userId !== userId) throw new ForbiddenException();
    if (offer.status !== 'pending') throw new BadRequestException('이미 처리된 제안입니다.');

    offer.status = status;
    await this.offerRepo.save(offer);

    const msg = status === 'accepted'
      ? `가격 제안(${offer.price.toLocaleString()}원)이 수락되었습니다.`
      : `가격 제안(${offer.price.toLocaleString()}원)이 거절되었습니다.`;

    await this.notifRepo.save(this.notifRepo.create({
      userId: offer.buyerId,
      type: 'price_offer',
      title: status === 'accepted' ? '가격 제안 수락' : '가격 제안 거절',
      body: msg,
      targetUrl: `/listings/${offer.listingId}`,
    }));

    return offer;
  }

  async cancel(offerId: string, buyerId: string) {
    const offer = await this.offerRepo.findOne({ where: { id: offerId } });
    if (!offer) throw new NotFoundException();
    if (offer.buyerId !== buyerId) throw new ForbiddenException();
    if (offer.status !== 'pending') throw new BadRequestException('이미 처리된 제안은 취소할 수 없습니다.');
    await this.offerRepo.remove(offer);
  }
}
