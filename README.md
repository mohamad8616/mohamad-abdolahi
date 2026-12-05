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

4. Run the development server:

```bash
pnpm dev
```

5. Open [http://localhost:3000](http://localhost:3000) in your browser to see the result.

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
