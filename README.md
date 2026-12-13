# IT Support Ticket Management System

**Мэдээллийн технологийн тусламж, үйлчилгээний хүсэлт удирдах систем**

## 1. Төслийн тухай

IT Support Ticket Management System нь байгууллагын ажилтнууд мэдээллийн технологитой холбоотой асуудлаа системээр дамжуулан бүртгүүлж, IT Support ажилтнууд тухайн хүсэлтийг хүлээн авч, шийдвэрлэх үйл явцыг удирдах зориулалттай веб систем юм.

Энэхүү төслийн зорилго нь IT үйлчилгээний хүсэлтийг нэг дор төвлөрүүлж, хүсэлтийн төлөв, ангилал, зэрэглэл болон шийдвэрлэлтийн явцыг хянах боломж бүрдүүлэх юм.

## 2. Ашигласан технологи

| Технологи | Зориулалт |
|---|---|
| React.js | Хэрэглэгчийн интерфэйс |
| JavaScript | Програмчлалын хэл |
| CSS | Загвар, дизайн |
| Node.js | Backend орчин |
| Express.js | REST API |
| MySQL | Өгөгдлийн сан |
| JWT | Хэрэглэгчийн нэвтрэлт, эрхийн баталгаажуулалт |
| bcryptjs | Нууц үгийн hash |
| Docker | Контейнер орчин |
| Docker Compose | Үйлчилгээнүүдийг хамтад нь ажиллуулах |
| Git, GitHub | Хувилбарын удирдлага |

## 3. Системийн үндсэн боломжууд

### 3.1. Хэрэглэгчийн эрхийн түвшин

Систем нь гурван төрлийн хэрэглэгчтэй.

- **Employee (Ажилтан):** Системд нэвтэрч IT тусламжийн хүсэлт үүсгэх, өөрийн хүсэлтийн мэдээлэл болон төлөвийг харах.
- **IT Support:** Хүсэлтүүдийг хянах, хүсэлтийн төлөв, ангилал, зэрэглэлийг удирдах.
- **Admin:** Хэрэглэгч болон хүсэлтийн удирдлагыг хийх.

### 3.2. Ticket Management

- Шинэ хүсэлт бүртгэх.
- Хүсэлтийн жагсаалт харах.
- Хүсэлт хайх, шүүх.
- Хүсэлтийн төлөв өөрчлөх.
- Хүсэлтийн зэрэглэл тохируулах.
- Хүсэлтийн ангилал сонгох.

**Хүсэлтийн төлөвүүд:**
- Open
- In Progress
- Pending
- Resolved

**Хүсэлтийн ангиллууд:**
- Network
- Hardware
- Software
- Account
- Other

**Зэрэглэл:**
- Low
- Medium
- High

### 3.3. Dashboard

- Нийт хүсэлтийн тоо.
- Open хүсэлтийн тоо.
- In Progress хүсэлтийн тоо.
- Resolved хүсэлтийн тоо.
- Pending хүсэлтийн тоо.

### 3.4. Нэмэлт боломжууд

- JWT ашигласан нэвтрэлт.
- Хэрэглэгчийн эрхийн түвшний хяналт.
- Хүсэлтийн өөрчлөлтийн түүх (Ticket History).
- Мэдэгдлийн систем (Notifications).
- Хэрэглэгчийн удирдлага.
- REST API.
- Docker Compose ашиглан ажиллуулах боломж.

## 4. Системийн бүтэц

```text
it-support-ticket-system/
│
├── backend/
│   ├── src/
│   │   ├── server.js
│   │   └── db.js
│   ├── test/
│   ├── Dockerfile
│   └── package.json
│
├── frontend/
│   ├── src/
│   │   ├── App.jsx
│   │   ├── App.css
│   │   └── main.jsx
│   ├── Dockerfile
│   ├── nginx.conf
│   └── package.json
│
├── database/
│   ├── init.sql
│   └── migrations/
│
├── docker-compose.yml
├── .env.example
├── .gitignore
└── README.md
```

## 5. Системийг ажиллуулах

### Шаардлагатай програмууд

- Docker Desktop
- Git
- VS Code (сонголтоор)

### Алхам 1. Repository татах

```bash
git clone https://github.com/Scarlety01/it-support-ticket-system.git
```

### Алхам 2. Төслийн хавтас руу орох

```bash
cd it-support-ticket-system
```

### Алхам 3. Environment тохиргоо хийх

```bash
cp .env.example .env
```

`.env` файл доторх тохиргоонуудыг өөрийн орчинд тохируулна. `JWT_SECRET` нь дор хаяж 32 тэмдэгттэй байх шаардлагатай.

### Алхам 4. Docker Compose ажиллуулах

```bash
docker compose up --build -d
```

### Алхам 5. Контейнерүүдийн төлөв шалгах

```bash
docker compose ps
```

### Алхам 6. Backend лог шалгах

```bash
docker compose logs --tail=50 backend
```

## 6. Системд хандах

| Үйлчилгээ | Хаяг |
|---|---|
| Frontend | http://localhost:5173 |
| Backend API | http://localhost:5001 |
| Backend Health Check | http://localhost:5001/api/health |

## 7. API тест хийх

Postman ашиглан REST API хүсэлтүүдийг шалгах боломжтой.

| Method | Endpoint | Тайлбар |
|---|---|---|
| GET | `/api/health` | Серверийн төлөв шалгах |
| POST | `/api/auth/login` | Нэвтрэх |
| GET | `/api/auth/me` | Нэвтэрсэн хэрэглэгчийн мэдээлэл |
| GET | `/api/dashboard` | Dashboard мэдээлэл |
| GET | `/api/tickets` | Хүсэлтийн жагсаалт |
| POST | `/api/tickets` | Шинэ хүсэлт үүсгэх |
| GET | `/api/users` | Хэрэглэгчдийн жагсаалт |
| GET | `/api/notifications` | Мэдэгдэл харах |

> API endpoint-уудын дэлгэрэнгүй мэдээллийг backend-ийн `server.js` файлаас шалгана.

## 8. Ашигласан мэдлэг, ур чадвар

Энэхүү төслийг хөгжүүлэх явцад дараахыг ашигласан:

- React ашиглан веб интерфэйс хөгжүүлэх.
- Node.js болон Express ашиглан Backend API үүсгэх.
- MySQL өгөгдлийн сантай холбогдох.
- REST API боловсруулах, тестлэх.
- JWT ашиглан хэрэглэгчийн нэвтрэлт хэрэгжүүлэх.
- Хэрэглэгчийн эрхийн түвшний хяналт хийх.
- Docker болон Docker Compose ашиглах.
- Git, GitHub ашиглан кодын хувилбар удирдах.

## 9. Хөгжүүлэгч

**Төсөл:** IT Support Ticket Management System  
**Төрөл:** Personal Project 
**GitHub:** https://github.com/Scarlety01/it-support-ticket-system

