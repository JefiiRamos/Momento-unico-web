import { getServerSession } from 'next-auth';
import { authOptions } from '@/app/api/auth/[...nextauth]/route';
import { redirect } from 'next/navigation';

export default async function RedirectPage() {
  const session = await getServerSession(authOptions);

  if (!session) {
    redirect('/sigin');
  }

  const role = session.user.role;

  if (role === 'ADMIN') {
    redirect('/dashboard');
  }

  if (role === 'PRESTADOR') {
    redirect('/dashboardfreela');
  }

  // CLIENTE (default)
  redirect('/eventtimeline');
}
