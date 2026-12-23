# KrishiHaat — Server

REST API for **KrishiHaat**, a farm-to-home harvest pre-order platform for Bangladesh. Verified farmer groups (operators) list upcoming harvest batches, buyers pre-order kilograms and pay online in BDT through the SSLCommerz sandbox.

- **Live API:** https://krishihaat-server.onrender.com *(update after deploy)*
- **Client repo:** https://github.com/arafat-hossain12/krishihaat-client
- **Live site:** https://krishihaat-client.vercel.app *(update after deploy)*

## Admin credentials
Admin Email: `ahrakib3@gmail.com`  ·  Password: `Ahmed12`

## Key features
- Three roles (user, operator, admin) with `verifyToken`, `verifyUser`, `verifyOperator`, `verifyAdmin`; 401 for missing/invalid token, 403 for wrong role.
- Operators must be verified by an admin before creating batches.
- Server-side search, category/district filter, sort and pagination (9 per page) on `GET /api/batches`.
- SSLCommerz sandbox payment; the callback is validated with the validation API (val_id, tran_id and amount are all checked).
- **No overselling:** stock is reduced with one atomic `findOneAndUpdate({availableKg: {$gte: qty}}, {$inc: ...})`. If the batch sold out meanwhile, the order becomes `cancelled` with `paymentStatus: refund_pending` and the VALID payment record is kept.
- Batch status flow open → dispatched → delivered, or open → cancelled (confirmed orders become `refund_pending`).
- **AI feature (Google Gemini):** `POST /api/ai/assistant` is a shopping assistant. It reads the real open batches from MongoDB, puts them into the prompt with a system instruction, and answers only from that data. `POST /api/ai/describe` helps operators write a listing description. The API key stays on the server.
- MongoDB aggregation for dashboard cards and admin charts.

## Structure
`src/modules/{user,crop,batch,order,payment,ai,admin}` — each with model, service, controller and routes.

## Main endpoints
| Method | Path | Access |
|---|---|---|
| GET | `/api/batches?search&category&district&sort&page` | public |
| GET | `/api/batches/:id` | public |
| POST/PATCH/DELETE | `/api/batches`, `/:id`, `/:id/status` | verified operator |
| GET | `/api/crops`, `/api/crops/all` | public / admin |
| POST | `/api/orders` | user |
| POST | `/api/payment/{success,fail,cancel}/:tranId` | SSLCommerz callback |
| POST | `/api/ai/assistant`, `/api/ai/describe` | signed-in / operator |
| GET | `/api/admin/{stats,users,batches,payments}` | admin |

## Run locally
```bash
npm install
cp .env.example .env   # fill in the values
npm run dev
npm run make-admin -- you@example.com
npm run seed -- operator1@mail.com operator2@mail.com buyer@mail.com
```

## npm packages
express, mongoose, cors, dotenv, jsonwebtoken

## Environment variables
See `.env.example`. `SERVER_URL` must be the deployed server URL so SSLCommerz can reach the success/fail/cancel callbacks.
