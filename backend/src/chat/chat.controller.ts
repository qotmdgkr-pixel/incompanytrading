import {
  Body, Controller, Delete, Get, HttpCode, Param, Post,
  UploadedFile, UseGuards, UseInterceptors,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { diskStorage } from 'multer';
import { extname } from 'path';
import { v4 as uuid } from 'uuid';
import { ChatService } from './chat.service';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { CurrentUser } from '../common/decorators/current-user.decorator';
import { User } from '../users/entities/user.entity';

@Controller('chat')
@UseGuards(JwtAuthGuard)
export class ChatController {
  constructor(private readonly chatService: ChatService) {}

  @Post('rooms')
  createRoom(
    @CurrentUser() user: User,
    @Body('listingId') listingId: string,
  ) {
    return this.chatService.getOrCreateRoom(listingId, user.id);
  }

  @Get('rooms')
  getRooms(@CurrentUser() user: User) {
    return this.chatService.getUserRooms(user.id);
  }

  @Delete('rooms/:id')
  @HttpCode(204)
  leaveRoom(@CurrentUser() user: User, @Param('id') roomId: string) {
    return this.chatService.leaveRoom(roomId, user.id);
  }

  @Get('rooms/:id/messages')
  getMessages(@CurrentUser() user: User, @Param('id') roomId: string) {
    return this.chatService.getMessages(roomId, user.id);
  }

  @Post('rooms/:id/images')
  @UseInterceptors(
    FileInterceptor('image', {
      storage: diskStorage({
        destination: process.env.UPLOAD_DIR || 'uploads',
        filename: (_req, file, cb) =>
          cb(null, `${uuid()}${extname(file.originalname)}`),
      }),
    }),
  )
  async uploadChatImage(
    @CurrentUser() user: User,
    @Param('id') roomId: string,
    @UploadedFile() file: Express.Multer.File,
  ) {
    return this.chatService.saveMessage(roomId, user.id, `/uploads/${file.filename}`, 'image');
  }
}
