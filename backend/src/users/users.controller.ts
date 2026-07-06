import { Body, Controller, Delete, Get, HttpCode, Patch, Post, UploadedFile, UseGuards, UseInterceptors } from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { diskStorage } from 'multer';
import { extname } from 'path';
import { v4 as uuid } from 'uuid';
import { UsersService } from './users.service';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { CurrentUser } from '../common/decorators/current-user.decorator';
import { User } from './entities/user.entity';

const storage = diskStorage({
  destination: process.env.UPLOAD_DIR || 'uploads',
  filename: (_req, file, cb) => cb(null, `${uuid()}${extname(file.originalname)}`),
});

@Controller()
@UseGuards(JwtAuthGuard)
export class UsersController {
  constructor(private readonly usersService: UsersService) {}

  @Get('me')
  async getMe(@CurrentUser() user: User) {
    const full = await this.usersService.findById(user.id);
    return this.usersService.sanitize(full);
  }

  @Patch('me')
  async updateMe(@CurrentUser() user: User, @Body() dto: Partial<User>) {
    const updated = await this.usersService.update(user.id, dto);
    return this.usersService.sanitize(updated);
  }

  @Post('me/profile-image')
  @UseInterceptors(FileInterceptor('profileImage', { storage }))
  async uploadProfileImage(
    @CurrentUser() user: User,
    @UploadedFile() file: Express.Multer.File,
  ) {
    const url = `/uploads/${file.filename}`;
    const updated = await this.usersService.update(user.id, { profileImageUrl: url } as any);
    return this.usersService.sanitize(updated);
  }

  @Delete('me')
  @HttpCode(204)
  removeMe(@CurrentUser() user: User) {
    return this.usersService.remove(user.id);
  }
}
