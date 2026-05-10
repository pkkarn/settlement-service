# AI Usage

## 1 AI Tools USED:

- Antigravity IDE with Gemini 3.1 Pro model.(70%)

# 2 Working Prompts

These prompts were highly effective because they established clear boundaries, specific constraints, and prevented the AI from making unwanted assumptions.

### 1. Scaffolding Prompt

**Prompt used:**
> *"I am building a backend `settlement-service` using Node.js, TypeScript, and Express. Please set up the initial project structure. Do the following: 1. Generate a package.json with necessary dependencies... 2. Create a basic Express server... 3. Create a middleware function that generates a UUID... 4. Keep it clean and well-commented. Do not add any database or domain logic yet. Stop after this is done so I can review."*

> It generated boilerplate and initial structure quickly that i extend upon.

### 2. The "Resilient Architecture" Prompt

**Prompt used:**

> *"Now let's build the POST /events/booking-completed route. Add a retry loop: it must try calling the gateway up to 5 times with a 500ms delay between attempts if the gateway fails. Ensure we check the database first so we don't process the same bookingId twice. Use an AbortController to enforce a 3-second timeout on the fetch call. - so that we don't have to wait for 10 seconds... just because they timeout"*

---

## ⚠️ 1 Hallucination / AI Mistake

### The "Missing Payload Data" Hallucination
**The Mistake:**
During the initial implementation of the `BookingCompleted` event, the AI hallucinated the event structure. Instead of using the actual data provided by the upstream service, the AI wrote code that randomly generated its own `preAuthId` and mock amounts.

**My Correction:**
> *"I mentioned it that we already have preAuthId and all then why you made even object half like that - use given payload instead of generating random number up like that - "*
