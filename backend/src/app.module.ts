import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { TypeOrmModule } from '@nestjs/typeorm';
import { AuthModule } from './auth/auth.module';
import { UsersModule } from './users/users.module';
import { MetaModule } from './meta/meta.module';
import { ListingsModule } from './listings/listings.module';
import { FavoritesModule } from './favorites/favorites.module';
import { ChatModule } from './chat/chat.module';
import { NotificationsModule } from './notifications/notifications.module';
import { WebAuthnModule } from './webauthn/webauthn.module';
import { ReviewsModule } from './reviews/reviews.module';
import { ReportsModule } from './reports/reports.module';
import { NoticesModule } from './notices/notices.module';
import { AdminModule } from './admin/admin.module';
import { PriceOffersModule } from './price-offers/price-offers.module';
import { SavedLocationsModule } from './saved-locations/saved-locations.module';

import { WebAuthnCredential } from './webauthn/entities/webauthn-credential.entity';
import { User } from './users/entities/user.entity';
import { Division } from './meta/entities/division.entity';
import { Team } from './meta/entities/team.entity';
import { Listing } from './listings/entities/listing.entity';
import { ListingImage } from './listings/entities/listing-image.entity';
import { BumpLog } from './listings/entities/bump-log.entity';
import { Favorite } from './favorites/entities/favorite.entity';
import { ChatRoom } from './chat/entities/chat-room.entity';
import { Message } from './chat/entities/message.entity';
import { Notification } from './notifications/entities/notification.entity';
import { NotificationSetting } from './notifications/entities/notification-setting.entity';
import { Review } from './reviews/entities/review.entity';
import { Report } from './reports/entities/report.entity';
import { Notice } from './notices/entities/notice.entity';
import { PriceOffer } from './price-offers/entities/price-offer.entity';
import { SavedLocation } from './saved-locations/entities/saved-location.entity';

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true }),
    TypeOrmModule.forRoot({
      type: 'postgres',
      url: process.env.DATABASE_URL,
      entities: [
        User, Division, Team,
        Listing, ListingImage, BumpLog,
        Favorite,
        ChatRoom, Message,
        Notification, NotificationSetting,
        WebAuthnCredential,
        Review, Report, Notice,
        PriceOffer, SavedLocation,
      ],
      synchronize: true,
      logging: false,
      ssl: process.env.DATABASE_URL?.includes('supabase.co') ? { rejectUnauthorized: false } : false,
    }),
    AuthModule,
    UsersModule,
    MetaModule,
    ListingsModule,
    FavoritesModule,
    ChatModule,
    NotificationsModule,
    WebAuthnModule,
    ReviewsModule,
    ReportsModule,
    NoticesModule,
    AdminModule,
    PriceOffersModule,
    SavedLocationsModule,
  ],
})
export class AppModule {}
