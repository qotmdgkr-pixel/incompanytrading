import {
  Body, Controller, Delete, Get, HttpCode, Param, Patch, Post, UseGuards,
} from '@nestjs/common';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { CurrentUser } from '../common/decorators/current-user.decorator';
import { User } from '../users/entities/user.entity';
import { PriceOffersService } from './price-offers.service';

@Controller()
@UseGuards(JwtAuthGuard)
export class PriceOffersController {
  constructor(private readonly service: PriceOffersService) {}

  @Post('listings/:listingId/offers')
  createOffer(
    @CurrentUser() user: User,
    @Param('listingId') listingId: string,
    @Body('price') price: number,
    @Body('message') message?: string,
  ) {
    return this.service.create(listingId, user.id, Number(price), message);
  }

  @Get('listings/:listingId/offers')
  getOffers(@CurrentUser() user: User, @Param('listingId') listingId: string) {
    return this.service.getByListing(listingId, user.id);
  }

  @Get('me/offers')
  getMyOffers(@CurrentUser() user: User) {
    return this.service.getMyOffers(user.id);
  }

  @Patch('offers/:id')
  respond(
    @CurrentUser() user: User,
    @Param('id') id: string,
    @Body('status') status: 'accepted' | 'rejected',
  ) {
    return this.service.respond(id, user.id, status);
  }

  @Delete('offers/:id')
  @HttpCode(204)
  cancel(@CurrentUser() user: User, @Param('id') id: string) {
    return this.service.cancel(id, user.id);
  }
}
