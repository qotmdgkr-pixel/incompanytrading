import { Controller, Get, Param, Post, UseGuards } from '@nestjs/common';
import { FavoritesService } from './favorites.service';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { CurrentUser } from '../common/decorators/current-user.decorator';
import { User } from '../users/entities/user.entity';

@Controller()
@UseGuards(JwtAuthGuard)
export class FavoritesController {
  constructor(private readonly favoritesService: FavoritesService) {}

  @Post('listings/:id/favorites')
  toggle(@CurrentUser() user: User, @Param('id') listingId: string) {
    return this.favoritesService.toggle(user.id, listingId);
  }

  @Get('me/favorites')
  getUserFavorites(@CurrentUser() user: User) {
    return this.favoritesService.getUserFavorites(user.id);
  }
}
