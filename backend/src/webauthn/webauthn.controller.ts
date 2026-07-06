import { Body, Controller, Delete, Get, Param, Post, Query, UseGuards } from '@nestjs/common';
import { WebAuthnService } from './webauthn.service';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { CurrentUser } from '../common/decorators/current-user.decorator';
import { User } from '../users/entities/user.entity';

@Controller('webauthn')
export class WebAuthnController {
  constructor(private readonly webAuthnService: WebAuthnService) {}

  /** 등록 — 옵션 요청 (로그인 상태 필요) */
  @UseGuards(JwtAuthGuard)
  @Get('register/options')
  getRegistrationOptions(@CurrentUser() user: User) {
    return this.webAuthnService.getRegistrationOptions(user);
  }

  /** 등록 — 결과 전송 (로그인 상태 필요) */
  @UseGuards(JwtAuthGuard)
  @Post('register')
  verifyRegistration(
    @CurrentUser() user: User,
    @Body() body: { response: any; deviceName?: string },
  ) {
    return this.webAuthnService.verifyRegistration(user, body.response, body.deviceName);
  }

  /** 인증 — 옵션 요청 (비로그인, email 선택) */
  @Get('login/options')
  getAuthOptions(@Query('email') email?: string) {
    return this.webAuthnService.getAuthenticationOptions(email);
  }

  /** 인증 — 결과 전송 → JWT 반환 */
  @Post('login')
  verifyAuthentication(@Body() body: { response: any; email?: string }) {
    return this.webAuthnService.verifyAuthentication(body.response, body.email);
  }

  /** 내 등록된 생체인증 목록 */
  @UseGuards(JwtAuthGuard)
  @Get('credentials')
  getCredentials(@CurrentUser() user: User) {
    return this.webAuthnService.getUserCredentials(user.id);
  }

  /** 특정 기기 생체인증 삭제 */
  @UseGuards(JwtAuthGuard)
  @Delete('credentials/:id')
  removeCredential(@CurrentUser() user: User, @Param('id') id: string) {
    return this.webAuthnService.removeCredential(user.id, id);
  }
}
