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
