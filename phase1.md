# Phase 1 — MVP

> **기간:** 약 8주
> **목표:** 사내 중고거래의 핵심 흐름(가입 → 등록 → 채팅 → 거래완료)을 동작하는 수준으로 출시한다.
> **배포 범위:** 웹(PC) + 모바일 앱(iOS·Android)

---

## 1. 스코프 개요

| 영역 | 포함 여부 |
|------|-----------|
| 회원가입 · 로그인 | ✅ |
| 생체인증 로그인 (앱) | ✅ |
| 게시글 CRUD + 이미지 첨부 | ✅ |
| 관심(하트) 기능 | ✅ |
| 1:1 채팅 (실시간) | ✅ |
| 게시글 상태 관리 | ✅ |
| 기본 알림 | ✅ |
| 검색·필터 고도화 | ❌ Phase 2 |
| 거래 후 평가 | ❌ Phase 2 |
| 신고 기능 | ❌ Phase 2 |
| 관리자 페이지 | ❌ Phase 2 |
| 나눔·대여·가격제안 | ❌ Phase 3 |

---

## 2. 기능 상세

### 2.1 회원 관리

#### 회원가입
- 이름, 사내 이메일, 비밀번호 입력
- 소속본부 선택 (드롭다운 — 관리자가 사전 등록한 목록)
- 팀 선택 (소속본부 선택 시 하위 목록 연동)
- 담당(직책/역할) 직접 입력
- 프로필 사진 업로드 (선택, 최대 5MB)
- 닉네임 설정 (미입력 시 이름으로 대체)
- 가입 완료 후 이메일 인증 링크 발송 → 인증 후 서비스 이용 가능

#### 로그인
- 이메일 + 비밀번호 로그인 (웹·앱 공통)
- 로그인 상태 유지 옵션 (30일 자동 로그인, JWT Refresh Token)
- 비밀번호 5회 오류 시 10분 잠금
- 비밀번호 찾기: 이메일 인증 링크 발송 → 재설정

#### 생체인증 로그인 (모바일 앱 전용)
- 최초 1회 이메일+비밀번호 로그인 후 생체인증 활성화 팝업 노출
- Face ID(iOS) / 지문(Android) 통합 처리 (`react-native-biometrics`)
- 인증 실패 시 이메일+비밀번호 로그인으로 자동 폴백
- 마이페이지에서 생체인증 On/Off 토글
- 생체인증 토큰은 디바이스 Secure Enclave / Keystore에 저장 (서버 미전송)

#### 로그아웃 / 탈퇴
- 로그아웃: Refresh Token 서버 측 폐기
- 회원탈퇴: 게시글·채팅 익명 처리 후 계정 삭제 (30일 유예)

---

### 2.2 게시글 (Listing)

#### 게시글 등록
- 거래 유형: **판매** 단일 (Phase 1 — 나눔·대여는 Phase 3)
- 제목 (최대 50자)
- 본문 설명 (최대 2,000자)
- 희망가격 (숫자 입력, "가격 협의" 체크 시 비활성)
- 카테고리 선택 (전자기기 / 의류·잡화 / 도서·문구 / 가구·인테리어 / 식품·음료 / 스포츠·취미 / 생활용품 / 기타)
- 이미지 첨부: 최대 10장, JPG·PNG·HEIC, 장당 10MB 이하, 대표 이미지 1장 지정
- 희망 거래 장소: 사내 건물·층 목록 선택 또는 직접 입력
- 임시저장(Draft) — 미완성 게시글 보관

#### 게시글 수정 / 삭제
- 작성자 본인만 가능
- 거래완료 상태에서는 수정 불가 (삭제만 가능)

#### 게시글 상태 전환
```
판매중 ──→ 예약중 ──→ 거래완료
              ↑
         (예약취소 시 복귀)
```
- 상태 변경은 작성자 본인 또는 채팅방 내 버튼으로 처리
- 예약중 시 다른 채팅방에 "예약 중" 배지 표시

#### 게시글 목록 / 상세
- 홈 피드: 최신순 기본 정렬, 카테고리 탭 필터
- 게시글 카드: 대표 이미지, 제목, 가격, 상태 배지, 관심 수, 시간
- 상세 페이지: 이미지 슬라이더, 판매자 프로필(이름·본부·팀·평균별점), 관심 버튼, 채팅하기 버튼
- 조회수 내부 집계 (Phase 1에서는 UI 미노출)
- 기본 키워드 검색 (제목 기준)

---

### 2.3 관심(하트) 기능

- 게시글 카드·상세에서 하트 버튼 클릭 → 토글 저장
- 관심 수 실시간 반영
- 마이페이지 > 관심 목록 페이지에서 저장한 게시글 확인
- 관심 등록한 게시글가 **예약중·거래완료**로 상태 변경 시 인앱 알림 발송

---

### 2.4 1:1 채팅

#### 채팅방 개설
- 게시글 상세 > "채팅하기" 버튼 → 채팅방 자동 생성 (동일 게시글·동일 사용자 간 중복 방지)
- 본인 게시글에는 채팅하기 버튼 미노출

#### 메시지
- 텍스트 실시간 송수신 (WebSocket / Socket.io)
- 이미지 전송 (최대 5장, 채팅 내 업로드)
- 메시지 읽음 / 안읽음 표시 (✓ / ✓✓)
- 타임스탬프 (오늘은 시간만, 이전은 날짜+시간)

#### 거래 협의 UI
- 채팅방 상단 게시글 정보 카드 (이미지 썸네일·제목·가격·상태)
- 판매자 전용: 채팅방 내 상태 변경 버튼 ("예약중으로 변경" / "거래완료")
- 거래완료 전환 시 "거래가 완료되었습니다" 시스템 메시지 자동 삽입

#### 채팅 목록
- 최근 메시지 미리보기, 시간, 읽지 않은 메시지 수 배지
- 예약중인 채팅방 상단 고정

#### 채팅방 나가기
- 나가도 상대방 채팅방은 유지
- 나간 사용자는 이전 메시지 조회 불가 (새 메시지는 수신 안됨)

---

### 2.5 기본 알림

| 알림 유형 | 웹 (브라우저) | 앱 (Push) |
|-----------|--------------|-----------|
| 새 채팅 메시지 | ✅ 인앱 배지 | ✅ FCM Push |
| 관심 게시글 상태변경 | ✅ 인앱 배지 | ✅ FCM Push |
| 내 게시글에 채팅 시작 | ✅ 인앱 배지 | ✅ FCM Push |

- 알림 아이콘 배지 (읽지 않은 수)
- 알림 탭에서 전체 목록 확인 및 클릭 시 해당 페이지 이동
- 알림 전체 읽음 처리

---

### 2.6 마이페이지 (Phase 1 기본)

- 프로필 정보 조회·수정 (이름·본부·팀·담당·프로필사진·닉네임)
- 내 판매 게시글 목록 (전체 / 판매중 / 예약중 / 거래완료)
- 관심 목록
- 생체인증 설정 (앱 전용)
- 로그아웃 / 회원탈퇴

---

## 3. 기술 스택 (Phase 1)

### 프론트엔드 — 웹
| 항목 | 선택 |
|------|------|
| Framework | React 18 + TypeScript |
| 스타일 | Tailwind CSS |
| 상태관리 | Zustand + TanStack Query |
| 실시간 | Socket.io-client |
| 빌드 | Vite |

### 모바일 앱
| 항목 | 선택 |
|------|------|
| Framework | React Native (Expo) |
| 생체인증 | expo-local-authentication |
| Push | Firebase Cloud Messaging (FCM) |
| 실시간 | Socket.io-client |

### 백엔드
| 항목 | 선택 |
|------|------|
| Runtime | Node.js 20 LTS |
| Framework | NestJS + TypeScript |
| 인증 | JWT (Access 15분 / Refresh 30일) |
| 실시간 | Socket.io (Gateway) |
| ORM | TypeORM |

### 데이터베이스 · 인프라
| 항목 | 선택 |
|------|------|
| 주 DB | PostgreSQL 16 |
| 캐시·세션 | Redis 7 |
| 파일 스토리지 | AWS S3 또는 사내 MinIO |
| 컨테이너 | Docker + Docker Compose |
| 프록시 | Nginx |

---

## 4. 데이터 모델 (핵심 테이블)

```
users
  id, email, password_hash, name, nickname, profile_image_url
  division_id (FK), team_id (FK), role_name
  biometric_enabled, created_at

divisions
  id, name

teams
  id, division_id (FK), name

listings
  id, user_id (FK), title, description, price, negotiate_price (bool)
  category, status (sale|reserved|completed|hidden)
  location, view_count, created_at, updated_at

listing_images
  id, listing_id (FK), url, order, is_representative

favorites
  id, user_id (FK), listing_id (FK), created_at

chat_rooms
  id, listing_id (FK), seller_id (FK), buyer_id (FK), created_at

messages
  id, room_id (FK), sender_id (FK), type (text|image|system)
  content, read_at, created_at

notifications
  id, user_id (FK), type, title, body, target_url, read_at, created_at
```

---

## 5. API 엔드포인트 목록 (주요)

```
POST   /auth/register          회원가입
POST   /auth/login             로그인
POST   /auth/refresh           토큰 갱신
POST   /auth/logout            로그아웃
POST   /auth/biometric-token   생체인증 토큰 발급

GET    /listings               게시글 목록 (쿼리: category, keyword, status)
POST   /listings               게시글 등록
GET    /listings/:id           게시글 상세
PATCH  /listings/:id           게시글 수정
DELETE /listings/:id           게시글 삭제
PATCH  /listings/:id/status    상태 변경

POST   /listings/:id/favorites 관심 토글
GET    /me/favorites           관심 목록

GET    /chat/rooms             채팅 목록
POST   /chat/rooms             채팅방 생성
GET    /chat/rooms/:id/messages  메시지 조회
WS     /chat                  Socket.io 실시간 채팅

GET    /notifications          알림 목록
PATCH  /notifications/read-all 전체 읽음

GET    /me                     내 프로필
PATCH  /me                     프로필 수정
DELETE /me                     회원탈퇴

GET    /meta/divisions         본부 목록
GET    /meta/teams?divisionId= 팀 목록
```

---

## 6. 마일스톤

| 주차 | 목표 |
|------|------|
| 1주차 | 개발 환경 셋업, DB 스키마 확정, 디자인 시스템 구성 |
| 2주차 | 회원가입·로그인·생체인증 구현 |
| 3주차 | 게시글 CRUD, 이미지 업로드 구현 |
| 4주차 | 홈 피드·검색(기본)·게시글 상세 구현 |
| 5주차 | 관심 기능, 게시글 상태 관리 구현 |
| 6주차 | 1:1 채팅 (실시간 WebSocket) 구현 |
| 7주차 | 알림, 마이페이지 구현 |
| 8주차 | QA·버그수정·성능 점검·배포 |

---

## 7. 완료 기준 (Definition of Done)

- [ ] 회원가입 → 로그인 → 게시글 등록 → 채팅 → 거래완료 전체 흐름 오류 없이 동작
- [ ] 생체인증 로그인 iOS / Android 각 1대 이상 기기에서 검증
- [ ] 이미지 첨부·슬라이더 웹·앱 모두 정상 동작
- [ ] WebSocket 채팅 2인 동시 접속 기준 메시지 지연 200ms 이내
- [ ] 알림 Push 웹·앱 각각 정상 수신
- [ ] 주요 화면 반응형 (모바일 375px / 태블릿 768px / PC 1280px) 레이아웃 이상 없음
- [ ] 비밀번호 bcrypt 해싱, JWT 만료 관리 보안 점검 완료
