import { Body, Controller, Delete, Get, HttpCode, Param, Post, UseGuards } from '@nestjs/common';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { CurrentUser } from '../common/decorators/current-user.decorator';
import { User } from '../users/entities/user.entity';
import { SavedLocationsService } from './saved-locations.service';

@Controller('me/saved-locations')
@UseGuards(JwtAuthGuard)
export class SavedLocationsController {
  constructor(private readonly service: SavedLocationsService) {}

  @Get()
  getAll(@CurrentUser() user: User) {
    return this.service.getByUser(user.id);
  }

  @Post()
  create(@CurrentUser() user: User, @Body('name') name: string) {
    return this.service.create(user.id, name);
  }

  @Delete(':id')
  @HttpCode(204)
  remove(@CurrentUser() user: User, @Param('id') id: string) {
    return this.service.remove(id, user.id);
  }
}
