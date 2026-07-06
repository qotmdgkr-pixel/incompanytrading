import { Injectable, UnauthorizedException, BadRequestException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import {
  generateRegistrationOptions,
  verifyRegistrationResponse,
  generateAuthenticationOptions,
  verifyAuthenticationResponse,
} from '@simplewebauthn/server';
import { JwtService } from '@nestjs/jwt';
import { WebAuthnCredential } from './entities/webauthn-credential.entity';
import { User } from '../users/entities/user.entity';

const RP_NAME = '사내마켓';
const RP_ID = process.env.WEBAUTHN_RP_ID || 'localhost';
const ORIGIN = process.env.WEBAUTHN_ORIGIN || 'http://localhost:5173';

// 임시 챌린지 저장소 (운영 시 Redis 사용 권장)
const challengeStore = new Map<string, { challenge: string; expiresAt: number }>();

@Injectable()
export class WebAuthnService {
  constructor(
    @InjectRepository(WebAuthnCredential)
    private readonly credRepo: Repository<WebAuthnCredential>,
    @InjectRepository(User)
    private readonly userRepo: Repository<User>,
    private readonly jwtService: JwtService,
  ) {}

  async getRegistrationOptions(user: User) {
    const existingCreds = await this.credRepo.find({ where: { userId: user.id } });

    const options = await generateRegistrationOptions({
      rpName: RP_NAME,
      rpID: RP_ID,
      userID: user.id,
      userName: user.email,
      userDisplayName: user.nickname || user.name,
      attestationType: 'none',
      excludeCredentials: existingCreds.map((c) => ({
        id: Buffer.from(c.credentialId, 'base64url'),
        type: 'public-key',
      })),
      authenticatorSelection: {
        authenticatorAttachment: 'platform',
        userVerification: 'required',
        residentKey: 'preferred',
      },
    });

    challengeStore.set(user.id, {
      challenge: options.challenge,
      expiresAt: Date.now() + 5 * 60 * 1000,
    });

    return options;
  }

  async verifyRegistration(user: User, response: any, deviceName?: string) {
    const stored = challengeStore.get(user.id);
    if (!stored || Date.now() > stored.expiresAt) {
      throw new BadRequestException('챌린지가 만료되었습니다. 다시 시도하세요.');
    }
    challengeStore.delete(user.id);

    const verification = await verifyRegistrationResponse({
      response,
      expectedChallenge: stored.challenge,
      expectedOrigin: ORIGIN,
      expectedRPID: RP_ID,
      requireUserVerification: true,
    });

    if (!verification.verified || !verification.registrationInfo) {
      throw new BadRequestException('생체인증 등록에 실패했습니다.');
    }

    const { credentialID, credentialPublicKey, counter } = verification.registrationInfo;

    const credIdStr = Buffer.from(credentialID).toString('base64url');
    const existing = await this.credRepo.findOne({ where: { credentialId: credIdStr } });
    if (existing) {
      await this.credRepo.update(existing.id, { counter });
      return { registered: true };
    }

    await this.credRepo.save({
      userId: user.id,
      credentialId: credIdStr,
      publicKey: Buffer.from(credentialPublicKey).toString('base64'),
      counter,
      deviceName: deviceName || 'iPhone',
    });

    return { registered: true };
  }

  async getAuthenticationOptions(email?: string) {
    const tempKey = email || 'anonymous';
    const allowCredentials = email
      ? await this.credRepo
          .createQueryBuilder('c')
          .innerJoin('c.user', 'u')
          .where('u.email = :email', { email })
          .getMany()
          .then((creds) =>
            creds.map((c) => ({
              id: Buffer.from(c.credentialId, 'base64url'),
              type: 'public-key' as const,
            })),
          )
      : [];

    const options = await generateAuthenticationOptions({
      rpID: RP_ID,
      userVerification: 'required',
      allowCredentials,
    });

    challengeStore.set(`auth:${tempKey}`, {
      challenge: options.challenge,
      expiresAt: Date.now() + 5 * 60 * 1000,
    });

    return options;
  }

  async verifyAuthentication(response: any, email?: string) {
    const tempKey = `auth:${email || 'anonymous'}`;
    const stored = challengeStore.get(tempKey);
    if (!stored || Date.now() > stored.expiresAt) {
      throw new BadRequestException('챌린지가 만료되었습니다. 다시 시도하세요.');
    }
    challengeStore.delete(tempKey);

    const credId = response.id;
    const credRecord = await this.credRepo.findOne({
      where: { credentialId: credId },
      relations: ['user'],
    });
    if (!credRecord) throw new UnauthorizedException('등록된 생체인증 정보를 찾을 수 없습니다.');

    const verification = await verifyAuthenticationResponse({
      response,
      expectedChallenge: stored.challenge,
      expectedOrigin: ORIGIN,
      expectedRPID: RP_ID,
      requireUserVerification: true,
      authenticator: {
        credentialID: Buffer.from(credRecord.credentialId, 'base64url'),
        credentialPublicKey: Buffer.from(credRecord.publicKey, 'base64'),
        counter: credRecord.counter,
      },
    });

    if (!verification.verified) throw new UnauthorizedException('생체인증에 실패했습니다.');

    await this.credRepo.update(credRecord.id, {
      counter: verification.authenticationInfo.newCounter,
    });

    const user = credRecord.user;
    const payload = { sub: user.id, email: user.email };
    const accessToken = this.jwtService.sign(payload, {
      secret: process.env.JWT_ACCESS_SECRET || 'access-secret',
      expiresIn: '15m',
    });
    const refreshToken = this.jwtService.sign(payload, {
      secret: process.env.JWT_REFRESH_SECRET || 'refresh-secret',
      expiresIn: '30d',
    });
    await this.userRepo.update(user.id, { refreshToken });

    const { password, refreshToken: rt, biometricToken, ...safeUser } = user as any;
    return { accessToken, refreshToken, user: safeUser };
  }

  async getUserCredentials(userId: string) {
    return this.credRepo.find({
      where: { userId },
      select: ['id', 'deviceName', 'createdAt'],
    });
  }

  async removeCredential(userId: string, credId: string) {
    await this.credRepo.delete({ id: credId, userId });
  }
}
