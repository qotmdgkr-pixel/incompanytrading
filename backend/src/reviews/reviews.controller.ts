import { Body, Controller, Get, Param, Post, UseGuards } from '@nestjs/common';
import { ReviewsService } from './reviews.service';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { CurrentUser } from '../common/decorators/current-user.decorator';
import { User } from '../users/entities/user.entity';

@Controller()
export class ReviewsController {
  constructor(private readonly reviewsService: ReviewsService) {}

  @UseGuards(JwtAuthGuard)
  @Post('reviews')
  create(@CurrentUser() user: User, @Body() dto: any) {
    return this.reviewsService.create(user.id, dto);
  }

  @Get('users/:id/reviews')
  getByUser(@Param('id') id: string) {
    return this.reviewsService.getByReviewee(id);
  }

  @Get('users/:id/rating')
  getRating(@Param('id') id: string) {
    return this.reviewsService.getAverageRating(id);
  }

  @UseGuards(JwtAuthGuard)
  @Get('me/reviews/received')
  getReceived(@CurrentUser() user: User) {
    return this.reviewsService.getByReviewee(user.id);
  }

  @UseGuards(JwtAuthGuard)
  @Get('me/reviews/written')
  getWritten(@CurrentUser() user: User) {
    return this.reviewsService.getByReviewer(user.id);
  }
}
