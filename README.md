This is a [Next.js](https://nextjs.org) project bootstrapped with [`create-next-app`](https://nextjs.org/docs/app/api-reference/cli/create-next-app).

## Getting Started

First, run the development server:

```bash
npm run dev
# or
yarn dev
# or
pnpm dev
# or
bun dev
```

Open [http://localhost:3000](http://localhost:3000) with your browser to see the result.

You can start editing the page by modifying `app/page.tsx`. The page auto-updates as you edit the file.

## Supabase backend setup

1. Create a Supabase project and open its SQL Editor.
2. Run [`supabase/migrations/20261215000000_initial_backend.sql`](./supabase/migrations/20261215000000_initial_backend.sql) to create the schema, row-level security policies, and initial product rows.
3. Run [`supabase/migrations/20261215000001_experts.sql`](./supabase/migrations/20261215000001_experts.sql) to create and seed the public experts directory used by Nearby Help. Replace the sample expert records with real, verified contact and location data before publishing.
4. Run [`supabase/migrations/20261215000002_api_grants.sql`](./supabase/migrations/20261215000002_api_grants.sql) to grant API roles table privileges while retaining row-level security.
5. Optionally run [`supabase/migrations/20261215000003_sahiwal_sample_expert.sql`](./supabase/migrations/20261215000003_sahiwal_sample_expert.sql) to add a demo expert in Sahiwal.
6. Copy `.env.example` to `.env.local` and fill in the project URL and anon/public key from the Supabase project settings. Keep `.env.local` private; it is ignored by Git.
7. In Supabase Authentication URL Configuration, allow the local redirect `http://localhost:3000/reset-password` (and your production URL when deployed).
8. To enable crop-image diagnosis, configure `ROBOFLOW_API_KEY` and the URL for the correct accessible Roboflow model. Diagnosis is unavailable until both are set.
9. Start the app with `npm run dev`.

The app uses Supabase Auth for accounts and stores experts, reviews, field boundaries, orders (cash on delivery), and consultation requests in Supabase. Nearby Help selects the closest active expert to the visitor's location, using availability only to break distance ties. Crop diagnosis calls the configured Roboflow model. It is an image-model prediction, not a confirmed diagnosis or treatment recommendation. A live Supabase project and model credentials are required to use these backend features.

This project uses [`next/font`](https://nextjs.org/docs/app/building-your-application/optimizing/fonts) to automatically optimize and load [Geist](https://vercel.com/font), a new font family for Vercel.

## Learn More

To learn more about Next.js, take a look at the following resources:

- [Next.js Documentation](https://nextjs.org/docs) - learn about Next.js features and API.
- [Learn Next.js](https://nextjs.org/learn) - an interactive Next.js tutorial.

You can check out [the Next.js GitHub repository](https://github.com/vercel/next.js) - your feedback and contributions are welcome!

## Deploy on Vercel

The easiest way to deploy your Next.js app is to use the [Vercel Platform](https://vercel.com/new?utm_medium=default-template&filter=next.js&utm_source=create-next-app&utm_campaign=create-next-app-readme) from the creators of Next.js.

Check out our [Next.js deployment documentation](https://nextjs.org/docs/app/building-your-application/deploying) for more details.
