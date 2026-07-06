import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { PriceOffer } from './entities/price-offer.entity';
import { Listing } from '../listings/entities/listing.entity';
import { Notification } from '../notifications/entities/notification.entity';
import { PriceOffersService } from './price-offers.service';
import { PriceOffersController } from './price-offers.controller';

@Module({
  imports: [TypeOrmModule.forFeature([PriceOffer, Listing, Notification])],
  controllers: [PriceOffersController],
  providers: [PriceOffersService],
})
export class PriceOffersModule {}
