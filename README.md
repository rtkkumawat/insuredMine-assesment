# insurance-policy-api

Node.js + Express + MongoDB. The data sheet from the assessment is in `data/data-sheet.csv` (1198 rows).

## Running

With Docker (MongoDB and the API):

```
docker compose up --build
```

Or run only MongoDB in Docker and the API locally:

```
docker compose up -d mongo
npm install
cp .env.example .env
npm start
```

`npm start` runs the server with the CPU monitor. `npm run dev` runs the server alone.

## Collections

- **agents**: agentName
- **users**: firstName, dob, address, phoneNumber, state, zipCode, email, gender, userType (unique on email + firstName, since some people in the sheet share an email)
- **accounts**: accountName, userId
- **lobs**: categoryName
- **carriers**: companyName
- **policies**: policyNumber, policyStartDate, policyEndDate, policyCategoryId, companyCollectionId, userId

## APIs

### Swagger documentation

When the server is running, open:

- Swagger UI: `http://localhost:3000/api-docs`
- OpenAPI JSON: `http://localhost:3000/api-docs/openapi.json`

### Upload file

`POST /api/upload` (form-data, key `file`, .xlsx or .csv)

```
curl -F "file=@data/data-sheet.csv" http://localhost:3000/api/upload
```

The file is processed in a worker thread. Records are upserted, so uploading the same file again won't create duplicates. Rows without email, firstname, policy number, category or carrier are skipped.

### Search policy by username

`GET /api/policies/search?username=Tom`

Searches by the user's first name (case-insensitive).

### Policies grouped by user

`GET /api/policies/by-user`

### Schedule a message

`POST /api/messages/schedule`

```json
{ "message": "Hello", "day": "2026-12-25", "time": "10:30" }
```

`day` can be a date (`YYYY-MM-DD` or `DD-MM-YYYY`) or a weekday (`monday` = next Monday). `time` can be `HH:mm` or `hh:mm AM/PM`. The server's time zone is used (`TZ` in .env).

The message is saved in `scheduledmessages`, and a job running every second inserts it into the `messages` collection when it's due. Since the jobs are stored in the DB, they aren't lost if the server restarts.

- `GET /api/messages/schedule/:id`: status of a scheduled message
- `GET /api/messages`: inserted messages

## CPU monitor

`src/monitor.js` runs the server as a child process and checks its CPU usage every second using `pidusage`. If usage is 70% or more for 3 readings in a row, it restarts the server. It also restarts the server if it crashes.

Settings in .env: `CPU_LIMIT`, `CPU_CHECK_INTERVAL_MS`, `CPU_HIGH_READINGS`.

To test it, set `ENABLE_CPU_TEST=true` and call:

```
curl "http://localhost:3000/test/cpu-load?ms=15000"
```

## Tests

Jest + Supertest.

```
npm run test:unit          # no database needed
npm run test:integration   # runs the APIs against MongoDB
npm test                   # everything
```

Unit tests cover the date and file parsing, the import logic (including the full data sheet), request validation and the CPU monitor.

Integration tests upload the data, call every endpoint and check what's stored in MongoDB. They start an in-memory MongoDB by default (the first run downloads the MongoDB binary). To use the Docker MongoDB instead:

```
docker compose up -d mongo
TEST_MONGO_URI=mongodb://127.0.0.1:27017/policy_test npm run test:integration
```
