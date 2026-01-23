// app/chat-interno/page.tsx
export const dynamic = 'force-dynamic';

import { getServerSession } from 'next-auth';
import { authOptions } from '@/app/api/auth/[...nextauth]/route';
import ChatInternoClient from './chatInternoClient';
import { redirect } from 'next/navigation';

export default async function ChatInternoPage() {
  const session = await getServerSession(authOptions);

  if (!session) {
    redirect('/sigin');
  }

  return <ChatInternoClient />;
}
