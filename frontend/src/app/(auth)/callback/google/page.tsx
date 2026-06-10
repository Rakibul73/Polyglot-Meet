'use client';

import { Suspense, useEffect, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { useAuthStore } from '@/stores/authStore';
import { toast } from 'sonner';

function GoogleCallbackInner() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { googleLogin } = useAuthStore();
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const handleCallback = async () => {
      const token = searchParams.get('token');
      const idToken = searchParams.get('idToken');
      const authError = searchParams.get('error');

      if (authError) {
        setError(authError);
        toast.error('Google authentication failed');
        setTimeout(() => router.push('/login'), 2000);
        return;
      }

      if (token || idToken) {
        try {
          await googleLogin(token || idToken || '');
          toast.success('Signed in with Google!');
          router.push('/dashboard');
        } catch (err: any) {
          setError(err.message || 'Failed to authenticate with Google');
          toast.error(err.message || 'Authentication failed');
          setTimeout(() => router.push('/login'), 2000);
        }
      } else {
        setError('No authentication token received');
        setTimeout(() => router.push('/login'), 2000);
      }
    };

    handleCallback();
  }, [searchParams, googleLogin, router]);

  return (
    <div className="text-center space-y-4">
      {error ? (
        <div className="space-y-2">
          <p className="text-destructive font-medium">Authentication Error</p>
          <p className="text-sm text-muted-foreground">{error}</p>
          <p className="text-sm text-muted-foreground">Redirecting to login...</p>
        </div>
      ) : (
        <div className="space-y-2">
          <div className="animate-spin h-6 w-6 border-2 border-primary border-t-transparent rounded-full mx-auto" />
          <p className="text-sm text-muted-foreground">Completing sign in with Google...</p>
        </div>
      )}
    </div>
  );
}

export default function GoogleCallbackPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen flex items-center justify-center">
          <div className="animate-spin h-6 w-6 border-2 border-primary border-t-transparent rounded-full mx-auto" />
        </div>
      }
    >
      <GoogleCallbackInner />
    </Suspense>
  );
}
