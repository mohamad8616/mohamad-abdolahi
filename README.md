# Modern Animated Portfolio

live-demo: [LIVE-DEMO:](https://mohamad-abdolahi.vercel.app)

A stunning, responsive portfolio website built with Next.js and Framer Motion, featuring smooth animations and a modern design aesthetic.

![Portfolio Preview](public/readme/coffeedev-v2.png)

## ✨ Features

- 🎨 Modern and clean design with glass-morphism effects
- ⚡ Built with Next.js 15 and React 19
- 🎭 Smooth animations powered by Framer Motion
- 📱 Fully responsive design
- 🌙 Dark mode support
- 🎯 Interactive project showcase
- 🔍 SEO optimized
- 🚀 Fast performance and optimized loading

![Portfolio Preview](public/readme/coffeedevabout.png)

## 🛠️ Technologies Used

- [Next.js](https://nextjs.org/) - React framework for production
- [React](https://reactjs.org/) - JavaScript library for building user interfaces
- [Framer Motion](https://www.framer.com/motion/) - Animation library
- [Tailwind CSS](https://tailwindcss.com/) - Utility-first CSS framework
- [React Icons](https://react-icons.github.io/react-icons/) - Icon library
- [Date-fns](https://date-fns.org/) - Date utility library
- [Prisma](https://www.prisma.io/) - ORM for PostgreSQL
- [Better Auth](https://www.better-auth.com/) - Authentication for the admin dashboard

## 🚀 Getting Started

### Prerequisites

- Node.js 20 or newer
- pnpm (this repo uses `pnpm-lock.yaml`)

### Installation

1. Clone the repository:

```bash
git clone https://github.com/mohamad8616/portfolio.git
```

2. Navigate to the project directory:

```bash
cd mohamad-abdolahi-nextAuth
```

3. Install dependencies:

```bash
pnpm install
```

4. Create a `.env` file with the required variables (see below), then apply the
   schema and seed the starting content:

```bash
pnpm db:migrate   # prisma migrate dev
pnpm db:seed      # content blocks, projects, skills, experiences, links
```

5. Create the admin account. Public sign-up is disabled, so this is the only way
   to get in:

```bash
npx auth@latest create-admin \
  --email you@example.com \
  --name "Your Name" \
  --role admin \
  --password "a-long-real-password"
```

6. Run the development server:

```bash
pnpm dev
```

7. Open [http://localhost:3000](http://localhost:3000) for the site, and
   [http://localhost:3000/admin](http://localhost:3000/admin) for the dashboard.

### Required environment variables

| Variable | Purpose |
| --- | --- |
| `DATABASE_URL` | PostgreSQL connection string |
| `BETTER_AUTH_SECRET` | Signing secret for session cookies (falls back to `AUTH_SECRET`) |
| `BETTER_AUTH_URL` | `http://localhost:3000` locally, the real origin in production |
| `BLOB_READ_WRITE_TOKEN` | Vercel Blob token, required for photo uploads only |

Photo uploads stay disabled until a real `BLOB_READ_WRITE_TOKEN` is set; the
placeholder value is rejected with an explanatory error rather than failing
deep inside the upload call. To check the token and the store in one command:

```bash
pnpm blob:probe
```

It uploads a 70-byte PNG, fetches it back over its public URL, lists it, then
deletes it — so it proves read, write and public access all work without
leaving anything behind.

### Admin workflow

- **Content** — every editable string on the public pages, grouped by page and
  section. Fields come from `src/server/content/registry.ts`; add a field there
  and it appears in the form, in the seed, and in the offline fallback.
- **Projects** — full CRUD with slug, technologies, links, gallery and
  publish/featured flags, plus drag-free reordering.
- **Media** — multi-file upload to Vercel Blob with per-image dimensions,
  editable alt text, search and folder filters, a running file count and total
  size, and an "In use" badge for images already referenced on the site. Delete
  asks for confirmation and refuses to remove a referenced image. Only alt text
  is editable: the folder and filename are part of the blob pathname, so
  changing them in the database would misreport where the file lives.
- **Collections** — skills, experiences, offer cards and social links.

A database outage never takes the public site down: pages fall back to the
bundled defaults in `prisma/seed-data.ts` after a 3 second timeout.

## 📁 Project Structure

```
├── src/
│   ├── app/              # App router pages, API routes, admin dashboard
│   ├── components/       # React components
│   ├── lib/              # Client-side helpers (auth client)
│   └── server/           # Server-only: Prisma, auth, queries, content registry
├── prisma/               # Schema, migrations, seed
├── public/               # Static assets
└── ...
```

## 🎨 Customization

Site content, projects and photos are managed from the admin dashboard at `/admin`
rather than by editing files. See `docs/ADMIN_DASHBOARD_PLAN.md` for the architecture.

## 📱 Responsive Design

The portfolio is fully responsive and optimized for:

- Desktop
- Tablet
- Mobile devices

## 🚀 Deployment

The easiest way to deploy your Next.js app is to use the [Vercel Platform](https://vercel.com/new).

## 📝 License

This project is licensed under the MIT License - see the [LICENSE](LICENSE) file for details.

## 👨‍💻 Author

### Mohamad Abdolahi

- GitHub: [@mohamad8616](https://github.com/mohamad8616)
- LinkedIn: [Mohamad Abdolahi](https://www.linkedin.com/in/mohamad-abdolahi)

## 🙏 Acknowledgments

- Design inspiration from various modern portfolios
- Icons from [React Icons](https://react-icons.github.io/react-icons/)
- Animation patterns from [Framer Motion](https://www.framer.com/motion/)
