# LayerForge

LayerForge is a full-stack industrial 3D printing and hardware storefront built with **Next.js 15 (App Router)** and an integrated **Express 5 REST API**. Users can inspect interactive 3D STL/OBJ/GLB models in the browser, request custom 3D printing quotes, browse engineered hardware assemblies, manage orders and invoices, pay with Razorpay, and send technical consultancy inquiries.

## Features

- **Interactive 3D CAD Viewport**: Three.js (`@react-three/fiber` & `@react-three/drei`) STL/OBJ/GLB model inspection directly on the storefront, product pages, and quote submission workflows.
- **Custom 3D Printing Quotes**: Drag-and-drop CAD upload via Multer + Cloudinary (with local fallback storage), automatic print estimate calculation, and live quotation tracking.
- **E-Commerce & Razorpay Checkout**: Shopping cart, server-verified order pricing, Razorpay Checkout & HMAC signature verification (`/api/order/verify`), automatic payment status sync (`/api/order/sync/:orderId`), and downloadable order invoices.
- **Customer Authentication**: JWT HTTP-only cookie authentication with `bcryptjs` password hashing.
- **Consultancy & Contact Mail**: Email notifications delivered through Nodemailer (`/api/mail/send` & `/api/mail/contact`).
- **MongoDB Atlas + Resilient Fallback**: Mongoose ODM connected to MongoDB Atlas with automatic fallback persistence when Atlas credentials are unavailable.

## Tech Stack

| Layer | Technology |
| --- | --- |
| Frontend | Next.js 15, React 19, Tailwind CSS v4, Framer Motion, Three.js |
| Backend | Node.js, Express.js 5 |
| Database | MongoDB Atlas, Mongoose |
| Auth & Security | JWT (`jsonwebtoken`), `bcryptjs`, `cookie-parser` |
| Uploads & Media | Multer, Cloudinary |
| Payments | Razorpay |
| Email | Nodemailer |
| Tooling | ESLint, Prettier, Jest, Supertest, Nodemon |

## Getting Started

1. **Install dependencies**

   ```bash
   npm install
   ```

2. **Configure environment variables**

   Copy `.env.example` to `.env` and fill in your credentials:

   ```bash
   cp .env.example .env
   ```

   Key variables in `.env.example`:
   - `NEXT_PUBLIC_BACKEND_URL` (defaults to `/api` for same-origin requests)
   - `MONGODB_URI`
   - `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET`
   - `RAZORPAY_KEY_ID`, `RAZORPAY_KEY_SECRET` (runs in sandbox checkout mode when omitted)
   - `SMTP_HOST`, `SMTP_PORT`, `SMTP_SERVICE`, `SMTP_USER`, `SMTP_PASS`, `SMTP_FROM`, `SMTP_TO`

3. **Run the development server**

   ```bash
   npm run dev
   ```

   The unified Next.js + Express server runs on `http://localhost:3000`.

## Available Scripts

| Command | Purpose |
| --- | --- |
| `npm run dev` | Start Express + Next.js dev server with Nodemon |
| `npm run build` | Build the production Next.js bundle |
| `npm start` | Start the production server (`NODE_ENV=production node server.js`) |
| `npm run lint` | Run ESLint across the codebase |
| `npm run format` | Format source files with Prettier |
| `npm test` | Run API test suite with Jest & Supertest |
