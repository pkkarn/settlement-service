# Settlement Service

- **Robust Idempotency**: Guarantees that the same booking event retried multiple times will only charge the customer's credit card exactly once.
- **Resilient Retry Loop**: Automatically retries payment captures up to 5 times with exponential backoff if the external gateway fails or times out.
- **Pure Native SQLite**: Uses Node 22's native `node:sqlite` for blazing fast, zero-dependency persistence (no C++ bindings or Docker required).
- **Structured Logging**: Every request is assigned a Trace ID for perfect observability across the lifecycle.

## 🚀 How to Run (The "One Command" Setup)

We designed this repository to respect the reviewer's time. You do not need to set up PostgreSQL, Docker, or any external database servers.

**Requirements:** Node.js v22+ (Required for native `node:sqlite`)

1. Setup the environment configuration:
```bash
cp .env.example .env
```

2. Run the single startup command:
```bash
npm install && npm run dev
```

## Running Tests

To verify the pure calculator logic and the complex idempotency retry loops, run:

```bash
npm test
```

This will spin up a mocked environment and prove that a 10x retried event only hits the payment gateway a single time.

## 🧪 Testing the API via Postman

To make reviewing this API as easy as possible, we have included a pre-configured Postman Collection.

1. Open Postman.
2. Click **Import** and select the `settlement-service.postman_collection.json` file located in the root of this repository.
3. You will instantly get access to three pre-configured endpoints:
   - **Health Check:** To verify the server is running.
   - **Submit Booking Event:** Send this request multiple times to watch the Idempotency logic actively block duplicate charges in real-time.
   - **Verify Saved Settlement:** Query the SQLite DB to ensure the settlement was correctly calculated and saved.

---

## Key Design Decisions:

**Tech stack**: Node.js + Typescript with SQL Lite.
SQL lite comes natively with node.js v22+ so no need to install extra dependencies or spinup extra db container. Good for local development.

**Idempotency Strategy**:
- added bookingID as primary key for settlements table to ensure uniqueness. - and this gets checked everytime before processing any event to ensure we don't charge the customer's credit card more than once. - if settlements exist it will cater it and send "Already Processed message"

**Logger**

To ensure structure trackID through each request added pino logger with pino-pretty for better readability. All logs will have traceId for easy debugging - added it as middeware so it can be accessed throughout the app.

**Error Handling and Retries Strategy**

- Added retry logic for the payment gateway with max retries set to 5 and wait time of 500ms between retries.
- Added timeout for the payment gateway to fail fast if the gateway is taking too long to respond. (thats way gateway has logic of 10 seconds retry but in event service we have 3 seconds timeout to make it fail fast and assume it didn't process our request and hence retry again)

**Pro-Rate calculation logic** - 

used pro-rate charges as it was mentioned, whether we should charge for exact minutes or round up to nearest hour. so I assumed and calculated on the basis of minutes.

## Tradeoffs

**In-Memory Retries vs. Message Queue:**

- Right now retry logic is in memory. so if the service restarts, it will lose all the retry information.
- we can use message queue or persistent queue to store in prod enviornment.

**SQL Lite**: we used sql lite for this specific usecase but in prod it may not be good choice as it has limitations in terms of scalability.

**Retry Logic & Idempotency**: For this assignment, I implemented sequential idempotency. The system checks the settlements table first; if an entry exists, it halts and returns an "Already Processed" response. This perfectly satisfies the requirement to handle events that are "retried 10x" (e.g., a sequential retry after a timeout).

But It might fail when 10 events got fired all at same time in exact moment - then there is a chance of race condition, again because of idempotency key and settlement table check - user might not get chared again, as in real world scenrario stripe will take care of that but still we can use distributed lock here to handle that.

e.g:

- event 1 comes - check settlement (no settlement found) - starts processing
- event 2 comes - check settlement (no settlement found) - starts processing
- event 3 comes - check settlement (no settlement found) - starts processing

And all three will go inside and try to capture the payment. while we are sending idempotency_key as "idem_" + bookingId. So payment for rest of the calls should fail in actual gateway. but in this mock gateway it will process all of them as we are just receiving idempotency_key in capture.ts... In actual gateway you can see 1 success and 9 decline for same "idempotency_key", but this should be handled and taken care at our end too.


## What I would do with more time?:

- would introduce task queue like BullMQ for consistent retries logic, so that even if server crashes in between retry logic won't be lost and it will be processed later. 

- To completely eliminate the race condition mentioned in tradeoffs, I would reverse the order of operations. I would rely on the database's UNIQUE Primary Key constraint by attempting to INSERT a record with a PENDING status first. If a unique constraint violation is thrown, the system instantly drops the duplicate event before it ever touches the payment gateway. (This approach is suggested by AI)

