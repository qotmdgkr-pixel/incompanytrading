import { Body, Controller, Delete, Get, Param, Patch, Post, UseGuards } from '@nestjs/common';
import { NoticesService } from './notices.service';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { CurrentUser } from '../common/decorators/current-user.decorator';
import { User } from '../users/entities/user.entity';

@Controller('notices')
export class NoticesController {
  constructor(private readonly noticesService: NoticesService) {}

  @Get()
  findAll() { return this.noticesService.findAll(); }

  @Get('banners')
  getBanners() { return this.noticesService.findActiveBanners(); }

  @Get(':id')
  findOne(@Param('id') id: string) { return this.noticesService.findOne(id); }

  @UseGuards(JwtAuthGuard)
  @Post()
  create(@CurrentUser() user: User, @Body() dto: any) {
    if (!user.isAdmin) throw new Error('권한 없음');
    return this.noticesService.create(user.id, dto);
  }

  @UseGuards(JwtAuthGuard)
  @Patch(':id')
  update(@CurrentUser() user: User, @Param('id') id: string, @Body() dto: any) {
    if (!user.isAdmin) throw new Error('권한 없음');
    return this.noticesService.update(id, dto);
  }

  @UseGuards(JwtAuthGuard)
  @Delete(':id')
  remove(@CurrentUser() user: User, @Param('id') id: string) {
    if (!user.isAdmin) throw new Error('권한 없음');
    return this.noticesService.remove(id);
  }
}
