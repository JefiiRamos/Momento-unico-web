import { withAuth } from 'next-auth/middleware';

export default withAuth({
  pages: {
    signIn: '/sigin',
  },
  callbacks: {
    authorized: ({ token }) => {
      return !!token;
    },
  },
});

export const config = {
  matcher: [
    '/chat/:path*',
    '/dashboard/:path*',
    '/dashboardfreela/:path*',
    '/clients/:path*',
    '/agendas/:path*',
    '/agendasfreela/:path*',
    '/eventtimeline/:path*',
    '/freelancers/:path*',
    '/works/:path*',
    '/worksfreela/:path*',
    '/profile/:path*',
    '/profileclient/:path*',
    '/profilefreela/:path*',
    '/notifications/:path*',
    '/notificationsadmin/:path*',
    '/notificationsclient/:path*',
    '/notificationsfreela/:path*',
    '/payments/:path*',
    '/notafiscal/:path*',
    '/notafiscalclient/:path*',
    '/notafiscalfreela/:path*',
    '/servicosagendados/:path*',
    '/arquivosfinais/:path*',
    '/whatsapp-config/:path*',
    '/suporte/:path*',
    '/addFreelancers/:path*',
  ],
};
