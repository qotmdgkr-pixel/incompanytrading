import { Injectable, OnApplicationBootstrap } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Division } from './entities/division.entity';
import { Team } from './entities/team.entity';

const SEED_DATA = [
  { division: '경영본부', teams: ['경영지원팀', '재무팀', '법무팀'] },
  { division: '개발본부', teams: ['서비스개발팀', '인프라팀', 'QA팀'] },
  { division: '마케팅본부', teams: ['브랜드팀', '디지털마케팅팀', '콘텐츠팀'] },
  { division: '영업본부', teams: ['국내영업팀', '해외영업팀', '고객지원팀'] },
  { division: '인사본부', teams: ['인사팀', '교육팀', '복지팀'] },
];

@Injectable()
export class MetaService implements OnApplicationBootstrap {
  constructor(
    @InjectRepository(Division)
    private readonly divisionRepo: Repository<Division>,
    @InjectRepository(Team)
    private readonly teamRepo: Repository<Team>,
  ) {}

  async onApplicationBootstrap() {
    const count = await this.divisionRepo.count();
    if (count > 0) return;
    for (const item of SEED_DATA) {
      const div = await this.divisionRepo.save({ name: item.division });
      for (const tName of item.teams) {
        await this.teamRepo.save({ name: tName, divisionId: div.id });
      }
    }
    console.log('조직 기초 데이터 시드 완료');
  }

  getDivisions() {
    return this.divisionRepo.find({ order: { name: 'ASC' } });
  }

  getTeams(divisionId?: string) {
    return this.teamRepo.find({
      where: divisionId ? { divisionId } : {},
      relations: ['division'],
      order: { name: 'ASC' },
    });
  }
}
