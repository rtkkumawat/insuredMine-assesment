# Insurance Policy API

A Node.js and Express API for importing insurance data into MongoDB, searching policies, scheduling messages, and monitoring CPU usage.

## Technology

- Node.js and Express
- MongoDB and Mongoose
- Multer for file uploads
- Worker threads for CSV/XLSX import processing
- Swagger UI with a static OpenAPI 3 specification
- Jest and Supertest

## Running the Project

### Docker

Start MongoDB and the API:

```bash
docker compose up --build
```

The API runs at `http://localhost:3000` by default.

### MongoDB with Docker, API locally

```bash
docker compose up -d mongo
npm install
cp .env.example .env
npm run dev
```

Use `npm start` to run the server through the CPU monitor.

### Environment Variables

```env
PORT=3000
MONGO_URI=mongodb://127.0.0.1:27017/insurance_db
TZ=Asia/Kolkata

CPU_LIMIT=70
CPU_CHECK_INTERVAL_MS=1000
CPU_HIGH_READINGS=3
CPU_STARTUP_DELAY_MS=5000
ENABLE_CPU_TEST=false
SCHEDULER_INTERVAL_MS=1000
```

## Swagger Documentation

Open Swagger UI:

```text
http://localhost:3000/api-docs
```

Swagger uses the static OpenAPI specification in `src/config/swagger.js`. The route mounting is centralized in `src/routes/mainRouter.js`, while Multer configuration is stored in `src/middlewares/uploadMiddleware.js`.

## API Endpoints

Base URL:

```text
http://localhost:3000
```

### Health

```http
GET /health
```

Example:

```bash
curl http://localhost:3000/health
```

### Upload Insurance Data

```http
POST /api/upload
```

Content type: `multipart/form-data`

Field name:

```text
file
```

Supported formats:

- `.csv`
- `.xlsx`

Maximum file size:

- `50 MB`

Example:

```bash
curl -F "file=@data/data-sheet.csv" http://localhost:3000/api/upload
```

The upload is parsed and imported in a separate worker thread, so file-processing work does not execute on the main Express event loop. Records are upserted to prevent duplicate imports.

Rows are skipped when required values such as email, first name, policy number, category, or carrier are missing.

### Search Policies by Username

```http
GET /api/policies/search?username=Tom
```

Example:

```bash
curl "http://localhost:3000/api/policies/search?username=Tom"
```

Search is case-insensitive.

### Policies Grouped by User

```http
GET /api/policies/by-user
```

Example:

```bash
curl http://localhost:3000/api/policies/by-user
```

### Schedule a Message

```http
POST /api/messages/schedule
Content-Type: application/json
```

Request example:

```json
{
  "message": "Renewal reminder",
  "day": "2026-12-25",
  "time": "10:30"
}
```

Example:

```bash
curl -X POST http://localhost:3000/api/messages/schedule \
  -H "Content-Type: application/json" \
  -d '{"message":"Renewal reminder","day":"2026-12-25","time":"10:30"}'
```

Day formats:

- `YYYY-MM-DD`, for example `2026-12-25`
- `DD-MM-YYYY`, for example `25-12-2026`
- A weekday name such as `monday`

Time formats:

- `HH:mm`, for example `10:30`
- `hh:mm AM/PM`, for example `10:30 AM`

A scheduler checks for due jobs every second. Jobs remain in MongoDB and are recovered after a server restart.

### Get Scheduled Message Status

```http
GET /api/messages/schedule/:id
```

Example:

```bash
curl http://localhost:3000/api/messages/schedule/<message-id>
```

### Get Inserted Messages

```http
GET /api/messages
```

Example:

```bash
curl http://localhost:3000/api/messages
```

## CPU Monitor

`npm start` runs `src/monitor.js`, which starts the API as a child process and checks CPU usage every second.

The server restarts after the configured number of consecutive high CPU readings and also restarts when it crashes.

Enable CPU load testing:

```env
ENABLE_CPU_TEST=true
```

Then call:

```http
GET /test/cpu-load?ms=15000
```

Example:

```bash
curl "http://localhost:3000/test/cpu-load?ms=15000"
```

The duration is limited to 60,000 milliseconds.

## Project Structure

```text
src/
  app.js
  server.js
  monitor.js
  config/
  controllers/
  helpers/
  jobs/
  middlewares/
  models/
  routes/
  workers/
 tests/
 uploads/
 data/
```

`src/routes/mainRouter.js` centrally registers the API route modules.

## Tests

```bash
npm run test:unit
npm run test:integration
npm test
```

The integration tests run against an in-memory MongoDB server by default. To use Docker MongoDB:

```bash
docker compose up -d mongo
TEST_MONGO_URI=mongodb://127.0.0.1:27017/policy_test npm run test:integration
```
