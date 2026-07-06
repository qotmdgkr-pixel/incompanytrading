import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { IsNull, Repository } from 'typeorm';
import { Notification } from './entities/notification.entity';
import { NotificationSetting } from './entities/notification-setting.entity';

@Injectable()
export class NotificationsService {
  constructor(
    @InjectRepository(Notification) private readonly notifRepo: Repository<Notification>,
    @InjectRepository(NotificationSetting) private readonly settingRepo: Repository<NotificationSetting>,
  ) {}

  getUserNotifications(userId: string) {
    return this.notifRepo.find({
      where: { userId },
      order: { createdAt: 'DESC' },
      take: 50,
    });
  }

  async markAllRead(userId: string) {
    await this.notifRepo
      .createQueryBuilder()
      .update(Notification)
      .set({ readAt: new Date() })
      .where('userId = :userId AND readAt IS NULL', { userId })
      .execute();
  }

  getUnreadCount(userId: string) {
    return this.notifRepo.count({ where: { userId, readAt: IsNull() } });
  }

  async getSettings(userId: string) {
    let setting = await this.settingRepo.findOne({ where: { userId } });
    if (!setting) {
      setting = this.settingRepo.create({ userId });
      await this.settingRepo.save(setting);
    }
    return setting;
  }

  async updateSettings(userId: string, dto: Partial<NotificationSetting>) {
    await this.settingRepo.upsert({ ...dto, userId }, ['userId']);
    return this.getSettings(userId);
  }
}
