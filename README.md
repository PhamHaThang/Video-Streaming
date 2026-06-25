<p align="center">
  <h1 align="center">Xemi - Video Streaming Platform</h1>
  <p align="center">
    Nền tảng xem và chia sẻ video trực tuyến được xây dựng trên kiến trúc Microservices
    <br />
    <strong>Spring Boot | React | Kafka | Elasticsearch | Machine Learning</strong>
  </p>
</p>

<p align="center">
  <img src="https://img.shields.io/badge/Java-17-orange?style=for-the-badge&logo=openjdk&logoColor=white" />
  <img src="https://img.shields.io/badge/Spring_Boot-3.5-6DB33F?style=for-the-badge&logo=springboot&logoColor=white" />
  <img src="https://img.shields.io/badge/React-19-61DAFB?style=for-the-badge&logo=react&logoColor=black" />
  <img src="https://img.shields.io/badge/Python-3.11-3776AB?style=for-the-badge&logo=python&logoColor=white" />
  <img src="https://img.shields.io/badge/Docker-Compose-2496ED?style=for-the-badge&logo=docker&logoColor=white" />
</p>

---

## Muc luc

- [Tong quan](#tong-quan)
- [Kien truc he thong](#kien-truc-he-thong)
- [Cong nghe su dung](#cong-nghe-su-dung)
- [Danh sach Microservices](#danh-sach-microservices)
- [Tinh nang chinh](#tinh-nang-chinh)
- [Yeu cau he thong](#yeu-cau-he-thong)
- [Cai dat va Chay du an](#cai-dat-va-chay-du-an)
- [Bien moi truong](#bien-moi-truong)
- [Cong dich vu](#cong-dich-vu)
- [Cau truc du an](#cau-truc-du-an)
- [Scripts ho tro](#scripts-ho-tro)

---

## Tong quan

Xemi la mot nen tang video streaming full-stack duoc xay dung tren kien truc Microservices, lay cam hung tu YouTube. Du an bao gom 13 services (12 Java/Spring Boot + 1 Python/FastAPI), ho tro day du cac tinh nang tu upload/transcoding video, xem video HLS, binh luan, tuong tac, tim kiem full-text, thong bao real-time, phan tich du lieu cho den goi y video bang Machine Learning.

### Diem noi bat

- Kien truc Microservices hoan chinh voi Service Discovery, Config Server, API Gateway
- Video Transcoding tu dong sang HLS (Adaptive Bitrate Streaming)
- Recommendation Engine su dung Collaborative Filtering (Python + scikit-learn + implicit)
- Full-text Search voi Elasticsearch va ho tro tieng Viet (ICU plugin)
- Analytics real-time voi ClickHouse (OLAP)
- Thong bao real-time qua WebSocket + Kafka event-driven
- Xac thuc JWT + OAuth2 (Google, GitHub)
- Fully Dockerized - mot lenh docker compose up de chay toan bo he thong

---

## Kien truc he thong

```
                            ┌─────────────────┐
                            │   Frontend      │
                            │  (React + Vite) │
                            └────────┬────────┘
                                     │
                            ┌────────▼────────┐
                            │   API Gateway   │
                            │  (Spring Cloud) │
                            │  JWT | Rate Limit│
                            │  Circuit Breaker │
                            └────────┬────────┘
                                     │
               ┌─────────────────────┼─────────────────────┐
               │                     │                     │
     ┌─────────▼──────┐   ┌─────────▼──────┐   ┌─────────▼──────┐
     │ Service        │   │  Config        │   │  Other         │
     │ Discovery      │   │  Server        │   │  Services      │
     │ (Eureka)       │   │                │   │  (x10)         │
     └────────────────┘   └────────────────┘   └────────┬───────┘
                                                        │
          ┌──────────┬──────────┬──────────┬─────────────┤
          │          │          │          │             │
     ┌────▼───┐ ┌───▼────┐ ┌──▼───┐ ┌───▼────┐ ┌─────▼──────┐
     │PostgreSQL│ │MongoDB │ │Redis │ │ Kafka  │ │    MinIO   │
     │   14   │ │   7    │ │  7   │ │(KRaft) │ │ (S3-compat)│
     └────────┘ └────────┘ └──────┘ └────────┘ └────────────┘
                     │                              │
              ┌──────▼──────┐              ┌───────▼────────┐
              │Elasticsearch│              │   ClickHouse   │
              │     8       │              │   (Analytics)  │
              └─────────────┘              └────────────────┘
```

---

## Cong nghe su dung

### Backend

| Cong nghe | Phien ban | Muc dich |
|---|---|---|
| Java | 17 | Ngon ngu chinh |
| Spring Boot | 3.5.13 | Framework backend |
| Spring Cloud | 2025.0.1 | Microservices infrastructure |
| Spring Cloud Gateway | - | API Gateway (Reactive) |
| Netflix Eureka | - | Service Discovery |
| Spring Cloud Config | - | Centralized Configuration |
| Resilience4j | - | Circuit Breaker |
| Apache Kafka (KRaft) | 7.6.0 | Event-driven messaging |
| Python | 3.11 | Recommendation Service |
| FastAPI | 0.115.12 | Python web framework |

### Frontend

| Cong nghe | Phien ban | Muc dich |
|---|---|---|
| React | 19 | UI framework |
| Vite | 8 | Build tool |
| TailwindCSS | 4 | CSS framework |
| Zustand | 5 | State management |
| React Query | 5 | Server state / data fetching |
| React Router | 7 | Client-side routing |
| HLS.js | 1.6 | Adaptive video playback |
| Axios | - | HTTP client |

### Co so du lieu va Infrastructure

| Cong nghe | Phien ban | Muc dich |
|---|---|---|
| PostgreSQL | 14 | Relational DB (User, Video, Channel, Reaction) |
| MongoDB | 7 | Document DB (Comment, Notification) |
| Redis | 7 | Caching & Rate Limiting |
| Elasticsearch | 8 | Full-text Search (ICU Vietnamese) |
| ClickHouse | latest | OLAP Analytics |
| MinIO | latest | S3-compatible Object Storage |
| Docker / Docker Compose | - | Container orchestration |
| Nginx | - | Frontend reverse proxy |

---

## Danh sach Microservices

| # | Service | Port | Ngon ngu | Database | Mo ta |
|---|---|---|---|---|---|
| 1 | Service Discovery | 8761 | Java | - | Eureka Server, dang ky va phat hien dich vu |
| 2 | Config Server | 8888 | Java | - | Quan ly cau hinh tap trung |
| 3 | API Gateway | 8080 | Java | Redis | Routing, JWT Auth, Rate Limiting, Circuit Breaker |
| 4 | User Service | 8081 | Java | PostgreSQL | Dang ky, dang nhap, OAuth2 (Google/GitHub), quan ly profile |
| 5 | Video Service | 8082 | Java | PostgreSQL + MinIO | Upload, quan ly video, metadata, thumbnail |
| 6 | Channel Service | 8083 | Java | PostgreSQL + Redis | Kenh nguoi dung, dang ky kenh (subscribe) |
| 7 | Comment Service | 8084 | Java | MongoDB + Redis | Binh luan video (nested comments) |
| 8 | Reaction Service | 8085 | Java | PostgreSQL + Redis | Like/Dislike video |
| 9 | Search Service | 8086 | Java | Elasticsearch | Tim kiem full-text video, kenh |
| 10 | Notification Service | 8087 | Java | MongoDB | Thong bao real-time (WebSocket + Kafka) |
| 11 | Analytics Service | 8088 | Java | ClickHouse | Thong ke luot xem, analytics dashboard |
| 12 | Recommendation Service | 8089 | Python | PostgreSQL + Redis | Goi y video bang ML (Collaborative Filtering) |
| 13 | Transcoding Service | 8090 | Java | MinIO | Chuyen doi video sang HLS (Adaptive Bitrate) |

---

## Tinh nang chinh

### Nguoi dung
- Dang ky / Dang nhap (Email + Password)
- OAuth2 dang nhap voi Google va GitHub
- Xac minh email
- Quen mat khau / Dat lai mat khau
- Quan ly ho so ca nhan

### Video
- Upload video voi drag & drop
- Tu dong transcoding sang HLS (nhieu chat luong)
- Xem video adaptive bitrate streaming
- Quan ly video metadata (title, description, tags, thumbnail)
- Trang trending / Kham pha

### Kenh (Channel)
- Tao va tuy chinh kenh
- Dang ky / Huy dang ky kenh
- Upload avatar va banner kenh

### Tuong tac
- Binh luan va tra loi binh luan (nested)
- Like / Dislike video
- Thong bao real-time

### Tim kiem
- Full-text search voi Elasticsearch
- Ho tro tieng Viet (ICU Analysis)
- Tim kiem video va kenh

### Goi y thong minh
- Collaborative Filtering su dung thu vien implicit
- Goi y dua tren lich su tuong tac nguoi dung
- Cache ket qua voi Redis

### Analytics
- Thong ke luot xem video (real-time qua Kafka)
- OLAP analytics voi ClickHouse
- Dashboard thong ke

### Quan tri (Admin)
- Quan ly nguoi dung
- Quan ly danh muc (categories)

### Studio (Creator Dashboard)
- Quan ly video da upload
- Theo doi analytics kenh

---

## Yeu cau he thong

| Yeu cau | Toi thieu | Khuyen nghi |
|---|---|---|
| RAM | 8 GB | 16 GB |
| CPU | 4 cores | 8 cores |
| Disk | 20 GB trong | 50 GB trong |
| Docker | 20.10+ | latest |
| Docker Compose | v2.0+ | latest |
| Java (neu build local) | 17 | 17+ |
| Node.js (neu chay frontend local) | 18+ | 20+ |
| Python (neu chay recommendation local) | 3.11+ | 3.11 |

---

## Cai dat va Chay du an

### 1. Clone repository

```bash
git clone https://github.com/PhamHaThang/Video-Streaming.git
cd Video-Streaming
```

### 2. Cau hinh bien moi truong

Tao file `.env` o thu muc goc:

```env
# PostgreSQL
POSTGRES_USER=postgres
POSTGRES_PASSWORD=postgres

# MongoDB
MONGO_USER=mongo_user
MONGO_PASSWORD=mongo_password

# Redis
REDIS_PASSWORD=redis_password

# MinIO
MINIO_ROOT_USER=minioadmin
MINIO_ROOT_PASSWORD=minioadmin

# Eureka
EUREKA_USERNAME=eureka
EUREKA_PASSWORD=eureka

# JWT
JWT_SECRET=dGhpc0lzQVNlY3JldEtleUZvckpXVEF1dGhlbnRpY2F0aW9uMTIzNDU2Nzg5MA==

# OAuth2 (tuy chon)
GOOGLE_CLIENT_ID=
GOOGLE_CLIENT_SECRET=
GITHUB_CLIENT_ID=
GITHUB_CLIENT_SECRET=

# Email SMTP (tuy chon)
MAIL_HOST=smtp.gmail.com
MAIL_PORT=587
MAIL_USERNAME=
MAIL_PASSWORD=
```

### 3. Chay toan bo he thong bang Docker Compose

```bash
# Khoi chay tat ca services (build + run)
docker compose up -d --build

# Theo doi logs
docker compose logs -f

# Dung tat ca services
docker compose down

# Dung + xoa volumes (reset data)
docker compose down -v
```

### 4. Chay Frontend rieng (Development)

```bash
cd frontend
npm install
npm run dev
```

Frontend se chay tai: `http://localhost:5173`

### 5. Build toan bo backend (Maven)

```bash
# Build tat ca modules
mvn clean package -DskipTests

# Build mot service cu the
mvn clean package -pl services/video-service -am -DskipTests
```

---

## Bien moi truong

| Bien | Gia tri mac dinh | Mo ta |
|---|---|---|
| POSTGRES_USER | postgres | PostgreSQL username |
| POSTGRES_PASSWORD | postgres | PostgreSQL password |
| MONGO_USER | mongo_user | MongoDB username |
| MONGO_PASSWORD | mongo_password | MongoDB password |
| REDIS_PASSWORD | redis_password | Redis password |
| MINIO_ROOT_USER | minioadmin | MinIO access key |
| MINIO_ROOT_PASSWORD | minioadmin | MinIO secret key |
| EUREKA_USERNAME | eureka | Eureka basic auth username |
| EUREKA_PASSWORD | eureka | Eureka basic auth password |
| JWT_SECRET | (Base64 string) | JWT signing secret |
| GOOGLE_CLIENT_ID | - | Google OAuth2 Client ID |
| GOOGLE_CLIENT_SECRET | - | Google OAuth2 Client Secret |
| GITHUB_CLIENT_ID | - | GitHub OAuth2 Client ID |
| GITHUB_CLIENT_SECRET | - | GitHub OAuth2 Client Secret |
| MAIL_USERNAME | - | SMTP email address |
| MAIL_PASSWORD | - | SMTP app password |
| CLICKHOUSE_USER | default | ClickHouse username |
| CLICKHOUSE_PASSWORD | (empty) | ClickHouse password |

---

## Cong dich vu

### Infrastructure

| Service | Port | URL |
|---|---|---|
| API Gateway | 8080 | http://localhost:8080 |
| Eureka Dashboard | 8761 | http://localhost:8761 |
| MinIO Console | 9001 | http://localhost:9001 |
| MinIO API | 9000 | http://localhost:9000 |
| Elasticsearch | 9200 | http://localhost:9200 |
| ClickHouse HTTP | 8123 | http://localhost:8123 |
| PostgreSQL | 5432 | localhost:5432 |
| MongoDB | 27017 | localhost:27017 |

### Frontend

| Service | Port | URL |
|---|---|---|
| Frontend (dev) | 5173 | http://localhost:5173 |
| Frontend (Docker/Nginx) | 3000 | http://localhost:3000 |

---

## Cau truc du an

```
Video-Streaming/
├── api-gateway/                 # API Gateway (Spring Cloud Gateway)
│   ├── src/
│   ├── Dockerfile
│   └── pom.xml
├── config-server/               # Config Server (Spring Cloud Config)
│   ├── src/
│   ├── Dockerfile
│   └── pom.xml
├── service-discovery/           # Service Discovery (Netflix Eureka)
│   ├── src/
│   ├── Dockerfile
│   └── pom.xml
├── common-lib/                  # Shared library (DTOs, utils, exceptions)
│   ├── src/
│   └── pom.xml
├── services/
│   ├── user-service/            # Quan ly nguoi dung va xac thuc
│   ├── video-service/           # Quan ly video va upload
│   ├── channel-service/         # Quan ly kenh
│   ├── comment-service/         # Binh luan (MongoDB)
│   ├── reaction-service/        # Like / Dislike
│   ├── search-service/          # Tim kiem (Elasticsearch)
│   ├── notification-service/    # Thong bao real-time
│   ├── analytics-service/       # Phan tich du lieu (ClickHouse)
│   ├── transcoding-service/     # Chuyen doi video sang HLS
│   └── recommendation-service/  # Goi y video bang ML (Python)
├── frontend/                    # React SPA
│   ├── src/
│   │   ├── components/          # UI components
│   │   ├── pages/               # Trang (Home, Watch, Search, Studio, Admin...)
│   │   ├── services/            # API clients
│   │   ├── stores/              # Zustand stores
│   │   ├── hooks/               # Custom React hooks
│   │   └── styles/              # Global styles
│   ├── Dockerfile
│   ├── nginx.conf
│   └── package.json
├── elasticsearch/               # Custom Elasticsearch Dockerfile (ICU plugin)
├── scripts/                     # Init scripts va data seeding
│   ├── init-multiple-dbs.sh     # Tao nhieu database PostgreSQL
│   ├── init-elasticsearch.sh    # Khoi tao Elasticsearch indices
│   ├── init-kafka-topics.sh     # Tao Kafka topics
│   ├── seed_extended.py         # Seed du lieu demo
│   └── ...
├── docker-compose.yml           # Docker Compose chinh
├── docker-compose-full.yml      # Docker Compose (ban day du voi monitoring)
├── pom.xml                      # Parent POM (Maven multi-module)
└── README.md
```

---

## Scripts ho tro

Thu muc scripts/ chua cac script tien ich:

| Script | Mo ta |
|---|---|
| init-multiple-dbs.sh | Tu dong tao cac database can thiet trong PostgreSQL |
| init-elasticsearch.sh | Khoi tao index va mapping cho Elasticsearch |
| init-kafka-topics.sh | Tao cac Kafka topics |
| init-minio-buckets.sh | Tao MinIO buckets |
| seed_extended.py | Seed du lieu demo mo rong |
| seed_demo_interactions.py | Seed du lieu tuong tac demo |
| add_demo_users.py | Them user demo |
| sync_data.py | Dong bo du lieu giua cac service |
| sync_comment_counts.py | Dong bo so luong comment |
| fix_like_dislike_counts.py | Sua loi dem like/dislike |
| fix_redis_subscriber_counts.py | Sua loi cache subscriber count trong Redis |

---

## Ghi chu them

### MinIO Buckets

He thong tu dong tao cac buckets sau khi khoi dong:

| Bucket | Muc dich | Access |
|---|---|---|
| videos | Video goc (upload) | Private |
| video-hls | Video da transcoding (HLS) | Public |
| video-thumbnails | Thumbnail video | Public |
| channel-assets | Avatar va banner kenh | Public |

### Kafka Topics

Cac service giao tiep qua Kafka events cho cac luong:
- Upload video -> Transcoding -> Update trang thai
- Tao video/kenh -> Sync Elasticsearch index
- Tuong tac (view, like, comment) -> Analytics
- Actions -> Notification

---

<p align="center">
  Duoc phat trien boi Pham Ha Thang
</p>