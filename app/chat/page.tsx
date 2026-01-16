// app/chat/page.tsx
export const dynamic = 'force-dynamic';

import { getServerSession } from 'next-auth';
import { authOptions } from '@/app/api/auth/[...nextauth]/route';
import ChatClient from './chatClient';
import { redirect } from 'next/navigation';

export default async function ChatPage() {
  const session = await getServerSession(authOptions);

  if (!session) {
    redirect('/sigin');
  }

  return <ChatClient />;
}
