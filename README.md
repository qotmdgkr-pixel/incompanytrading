# 사내마켓 — 배포 가이드

> 프론트엔드: GitHub Pages (무료) · 백엔드: Render (무료) · DB: Supabase (무료)

---

## 아키텍처

```
[iOS Safari / PC 브라우저]
        ↓ HTTPS
[GitHub Pages]          ← 프론트엔드 정적 파일
        ↓ API 호출
[Render.com]            ← NestJS 백엔드
        ↓ SQL (SSL)
[Supabase PostgreSQL]   ← 데이터베이스 (무료, 기간 제한 없음)
```

---

## 1단계 — Supabase DB 설정

1. [supabase.com](https://supabase.com) 가입 → **New project** 클릭
2. 프로젝트 이름: `incompanytrading`, 비밀번호 설정 (메모 필수), 리전: **Northeast Asia (Seoul)**
3. 프로젝트 생성 완료 후 (약 1분) → **Project Settings → Database**
4. **Connection string** 탭 → **URI** 선택 → 복사

   ```
   postgresql://postgres.[PROJECT_REF]:[PASSWORD]@aws-0-ap-northeast-2.pooler.supabase.com:6543/postgres
   ```

5. 이 문자열을 다음 단계에서 `DATABASE_URL`로 사용

---

## 2단계 — GitHub 레포지토리 설정

```bash
git init
git remote add origin https://github.com/qotmdgkr-pixel/incompanytrading.git
git add .
git commit -m "init: Phase 1 사내마켓"
git push -u origin main
```

---

## 3단계 — Render 백엔드 배포

1. [render.com](https://render.com) 가입 (GitHub 계정으로 로그인)
2. **New → Blueprint** 선택
3. GitHub 레포 `incompanytrading` 연결 → `render.yaml` 자동 감지 → **Apply**
4. 배포 중 **Environment** 탭에서 `DATABASE_URL` 입력:

   | 키 | 값 |
   |----|----|
   | `DATABASE_URL` | Supabase에서 복사한 연결 문자열 |

5. 나머지 환경변수(`JWT_ACCESS_SECRET` 등)는 `render.yaml`이 자동 처리
6. 배포 완료 후 URL 메모: `https://incompanytrading-api.onrender.com`

---

## 4단계 — GitHub Secrets 등록

GitHub 레포 → **Settings → Secrets and variables → Actions → New repository secret**

| 이름 | 값 |
|------|----|
| `VITE_API_URL` | `https://incompanytrading-api.onrender.com` |

---

## 5단계 — GitHub Pages 활성화

GitHub 레포 → **Settings → Pages → Source: Deploy from a branch → gh-pages → Save**

---

## 6단계 — 자동 배포 확인

```
main 브랜치에 push
    ↓
GitHub Actions 실행 (2~3분)
    ├── frontend 변경 시 → GitHub Pages 배포
    └── backend 변경 시  → Render 재배포
```

완료 후 접속 주소: **`https://qotmdgkr-pixel.github.io/incompanytrading`**

---

## Face ID / Touch ID 설정 방법

> WebAuthn은 HTTPS 환경에서만 동작합니다 (GitHub Pages는 자동 HTTPS).

1. `https://qotmdgkr-pixel.github.io/incompanytrading` 접속
2. Safari에서 **공유 → 홈 화면에 추가** (선택사항, 앱처럼 실행 가능)
3. 이메일 + 비밀번호로 최초 로그인
4. **마이페이지 → Face ID / 지문 설정 → 이 기기에 등록**
5. iOS Face ID 팝업 확인
6. 이후 로그인 화면에서 **Face ID / 지문으로 로그인** 버튼 사용

---

## 로컬 개발 환경

```bash
# 1. DB 실행 (로컬은 Docker PostgreSQL 사용)
docker-compose up -d

# 2. 백엔드
cd backend
cp .env.example .env    # 기본값 그대로 사용 가능
npm install
npm run start:dev        # http://localhost:3000

# 3. 프론트엔드 (새 터미널)
cd frontend
cp .env.example .env
npm install
npm run dev              # http://localhost:5173
```

---

## 무료 플랜 제한 사항

| 서비스 | 제한 | 비고 |
|--------|------|------|
| **Render 백엔드** | 15분 비활성 시 슬립 (첫 요청 20~30초 지연) | [UptimeRobot](https://uptimerobot.com)으로 5분마다 핑하면 슬립 방지 가능 |
| **Supabase DB** | 500MB, **2주 미접속 시 일시정지** | 대시보드 접속하거나 쿼리 발생 시 자동 재개. 활성 사용 중이면 정지 없음 |
| **GitHub Pages** | 100GB 대역폭/월 | 사내 인원 규모에서는 충분 |
| **이미지 저장** | Render 디스크는 재배포 시 초기화 | 장기 운영 시 [Supabase Storage](https://supabase.com/storage) 연동 권장 |

---

## 디렉토리 구조

```
incompanytrading/
├── .github/workflows/
│   ├── deploy-frontend.yml   ← GitHub Pages 자동 배포
│   └── deploy-backend.yml    ← Render 배포 트리거
├── backend/                  ← NestJS API 서버
│   └── src/
│       ├── auth/             ← 이메일 로그인 + JWT
│       ├── webauthn/         ← Face ID / Touch ID
│       ├── listings/         ← 게시글 + 이미지 업로드
│       ├── chat/             ← 실시간 채팅 (WebSocket)
│       ├── favorites/        ← 관심 목록
│       └── notifications/    ← 알림
├── frontend/                 ← React PWA
│   └── src/
│       ├── pages/            ← 전체 화면
│       └── components/       ← 공통 컴포넌트
├── docker-compose.yml        ← 로컬 DB (개발용)
├── render.yaml               ← Render 배포 설정
└── README.md
```
