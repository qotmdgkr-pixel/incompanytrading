import {
  Body, Controller, Delete, Get, HttpCode, Param, Patch,
  Post, Query, UploadedFiles, UseGuards, UseInterceptors,
} from '@nestjs/common';
import { FilesInterceptor } from '@nestjs/platform-express';
import { diskStorage } from 'multer';
import { extname } from 'path';
import { v4 as uuid } from 'uuid';
import { ListingsService } from './listings.service';
import { CreateListingDto } from './dto/create-listing.dto';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { CurrentUser } from '../common/decorators/current-user.decorator';
import { User } from '../users/entities/user.entity';
import { OptionalJwtGuard } from '../common/guards/optional-jwt.guard';

const storage = diskStorage({
  destination: process.env.UPLOAD_DIR || 'uploads',
  filename: (_req, file, cb) =>
    cb(null, `${uuid()}${extname(file.originalname)}`),
});

@Controller('listings')
export class ListingsController {
  constructor(private readonly listingsService: ListingsService) {}

  @UseGuards(JwtAuthGuard)
  @Post()
  @UseInterceptors(FilesInterceptor('images', 10, { storage }))
  create(
    @CurrentUser() user: User,
    @Body() dto: CreateListingDto,
    @UploadedFiles() files: Express.Multer.File[],
  ) {
    return this.listingsService.create(user.id, dto, files);
  }

  @UseGuards(OptionalJwtGuard)
  @Get('popular')
  findPopular() {
    return this.listingsService.findPopular();
  }

  @UseGuards(OptionalJwtGuard)
  @Get()
  findAll(
    @CurrentUser() user: User,
    @Query('keyword') keyword?: string,
    @Query('category') category?: string,
    @Query('status') status?: string,
    @Query('type') type?: string,
    @Query('minPrice') minPrice?: number,
    @Query('maxPrice') maxPrice?: number,
    @Query('sort') sort?: string,
    @Query('limit') limit?: number,
    @Query('offset') offset?: number,
    @Query('teamId') teamId?: string,
    @Query('divisionId') divisionId?: string,
    @Query('teamName') teamName?: string,
    @Query('divisionName') divisionName?: string,
  ) {
    return this.listingsService.findAll({ keyword, category, status, type, minPrice, maxPrice, sort, limit, offset, teamId, divisionId, teamName, divisionName, userId: user?.id });
  }

  @UseGuards(OptionalJwtGuard)
  @Get(':id')
  findOne(@CurrentUser() user: User, @Param('id') id: string) {
    return this.listingsService.findOne(id, user?.id);
  }

  @UseGuards(OptionalJwtGuard)
  @Post(':id/view')
  @HttpCode(204)
  recordView(@CurrentUser() user: User, @Param('id') id: string) {
    return this.listingsService.recordView(id, user?.id);
  }

  @UseGuards(JwtAuthGuard)
  @Patch(':id')
  update(
    @CurrentUser() user: User,
    @Param('id') id: string,
    @Body() dto: Partial<CreateListingDto>,
  ) {
    return this.listingsService.update(id, user.id, dto);
  }

  @UseGuards(JwtAuthGuard)
  @Patch(':id/status')
  changeStatus(
    @CurrentUser() user: User,
    @Param('id') id: string,
    @Body('status') status: any,
  ) {
    return this.listingsService.changeStatus(id, user.id, status);
  }

  @UseGuards(JwtAuthGuard)
  @Post(':id/bump')
  bump(@CurrentUser() user: User, @Param('id') id: string) {
    return this.listingsService.bump(id, user.id);
  }

  @UseGuards(JwtAuthGuard)
  @Get(':id/bump-status')
  bumpStatus(@CurrentUser() user: User, @Param('id') id: string) {
    return this.listingsService.getBumpStatus(id);
  }

  @UseGuards(JwtAuthGuard)
  @Delete(':id')
  @HttpCode(204)
  remove(@CurrentUser() user: User, @Param('id') id: string) {
    return this.listingsService.remove(id, user.id);
  }
}
