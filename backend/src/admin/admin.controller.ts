import {
  Body, Controller, Delete, ForbiddenException, Get,
  Param, Patch, Query, UseGuards,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { CurrentUser } from '../common/decorators/current-user.decorator';
import { User } from '../users/entities/user.entity';
import { Listing } from '../listings/entities/listing.entity';
import { Report } from '../reports/entities/report.entity';
import { ReportsService } from '../reports/reports.service';

@Controller('admin')
@UseGuards(JwtAuthGuard)
export class AdminController {
  constructor(
    @InjectRepository(User) private readonly userRepo: Repository<User>,
    @InjectRepository(Listing) private readonly listingRepo: Repository<Listing>,
    private readonly reportsService: ReportsService,
  ) {}

  private guard(user: User) {
    if (!user.isAdmin) throw new ForbiddenException('관리자 권한이 필요합니다.');
  }

  /* ─── 통계 ─── */
  @Get('stats/overview')
  async getOverview(@CurrentUser() user: User) {
    this.guard(user);
    const [totalUsers, activeListings, completedTrades, pendingReports] = await Promise.all([
      this.userRepo.count(),
      this.listingRepo.count({ where: { status: 'sale' } }),
      this.listingRepo.count({ where: { status: 'completed' } }),
      this.reportsService.countPending(),
    ]);
    return { totalUsers, activeListings, completedTrades, pendingReports };
  }

  @Get('stats/categories')
  async getCategories(@CurrentUser() user: User) {
    this.guard(user);
    return this.listingRepo.createQueryBuilder('l')
      .select('l.category', 'category')
      .addSelect('COUNT(*)', 'count')
      .groupBy('l.category')
      .orderBy('count', 'DESC')
      .getRawMany();
  }

  @Get('stats/daily')
  async getDaily(@CurrentUser() user: User) {
    this.guard(user);
    const since = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);
    return this.listingRepo.createQueryBuilder('l')
      .select("DATE(l.created_at)", 'date')
      .addSelect("COUNT(*)", 'newListings')
      .addSelect("SUM(CASE WHEN l.status = 'completed' THEN 1 ELSE 0 END)", 'completedTrades')
      .where('l.created_at >= :since', { since })
      .groupBy("DATE(l.created_at)")
      .orderBy('date', 'ASC')
      .getRawMany();
  }

  /* ─── 사용자 ─── */
  @Get('users')
  async getUsers(@CurrentUser() user: User, @Query('keyword') keyword?: string) {
    this.guard(user);
    const qb = this.userRepo.createQueryBuilder('u')
      .select(['u.id', 'u.email', 'u.name', 'u.nickname', 'u.divisionName', 'u.teamName', 'u.status', 'u.isAdmin', 'u.createdAt']);
    if (keyword) qb.where('u.name ILIKE :kw OR u.email ILIKE :kw', { kw: `%${keyword}%` });
    return qb.orderBy('u.createdAt', 'DESC').getMany();
  }

  @Patch('users/:id/status')
  async updateUserStatus(@CurrentUser() user: User, @Param('id') id: string, @Body('status') status: string) {
    this.guard(user);
    await this.userRepo.update(id, { status });
    return { id, status };
  }

  @Patch('users/:id/admin')
  async toggleAdmin(@CurrentUser() user: User, @Param('id') id: string, @Body('isAdmin') isAdmin: boolean) {
    this.guard(user);
    await this.userRepo.update(id, { isAdmin });
    return { id, isAdmin };
  }

  /* ─── 게시글 ─── */
  @Get('listings')
  async getListings(@CurrentUser() user: User, @Query('keyword') keyword?: string, @Query('status') status?: string) {
    this.guard(user);
    const qb = this.listingRepo.createQueryBuilder('l')
      .leftJoinAndSelect('l.user', 'u')
      .leftJoinAndSelect('l.images', 'img');
    if (keyword) qb.andWhere('l.title ILIKE :kw', { kw: `%${keyword}%` });
    if (status) qb.andWhere('l.status = :status', { status });
    return qb.orderBy('l.createdAt', 'DESC').getMany();
  }

  @Delete('listings/:id')
  async deleteListing(@CurrentUser() user: User, @Param('id') id: string) {
    this.guard(user);
    await this.listingRepo.delete(id);
    return { deleted: id };
  }

  @Patch('listings/:id/status')
  async updateListingStatus(@CurrentUser() user: User, @Param('id') id: string, @Body('status') status: string) {
    this.guard(user);
    await this.listingRepo.update(id, { status: status as any });
    return { id, status };
  }

  /* ─── 신고 ─── */
  @Get('reports')
  async getReports(@CurrentUser() user: User, @Query('status') status?: string) {
    this.guard(user);
    return this.reportsService.findAll(status);
  }

  @Patch('reports/:id')
  async resolveReport(
    @CurrentUser() user: User,
    @Param('id') id: string,
    @Body() body: { status: 'approved' | 'rejected'; adminNote?: string },
  ) {
    this.guard(user);
    return this.reportsService.resolve(id, body.status, body.adminNote);
  }
}
