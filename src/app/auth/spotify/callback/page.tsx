'use client';

import { useEffect, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { moodifyAPI, tokenStorage } from '@/lib/api';
import Logo from '@/app/components/Logo';

export default function SpotifyCallbackPage() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [status, setStatus] = useState<'loading' | 'authenticating' | 'success' | 'error'>('loading');
  const [error, setError] = useState<string>('');

  useEffect(() => {
    const handleCallback = async () => {
      const code = searchParams.get('code');
      const error = searchParams.get('error');
      const state = searchParams.get('state');

      // Check if user denied access
      if (error) {
        setStatus('error');
        if (error === 'access_denied') {
          setError('Spotify erişimi reddedildi. Lütfen tekrar deneyin.');
        } else {
          setError(`Spotify authentication hatası: ${error}`);
        }
        return;
      }

      // Check if we have the authorization code
      if (!code) {
        setStatus('error');
        setError('Authorization code bulunamadı. Lütfen tekrar deneyin.');
        return;
      }

      // Verify state parameter (optional security check)
      if (state !== 'moodify_auth') {
        console.warn('State parameter mismatch');
      }

      // Exchange code for tokens
      setStatus('authenticating');
      try {
        console.log('Attempting to authenticate with code:', code.substring(0, 20) + '...');
        console.log('Making request to backend...');
        
        const response = await moodifyAPI.auth.handleCallback(code);
        console.log('Backend response received:', response);
        
        // Store tokens
        tokenStorage.setTokens(
          response.access_token,
          response.refresh_token,
          response.expires_in
        );

        console.log('Tokens stored successfully');
        setStatus('success');
        
        // Redirect to main page after successful authentication
        setTimeout(() => {
          router.push('/demo');
        }, 2000);
        
      } catch (err) {
        console.error('Authentication error details:', err);
        console.error('Error type:', typeof err);
        console.error('Error message:', err instanceof Error ? err.message : 'Unknown error');
        
        setStatus('error');
        
        // Provide detailed error messages
        if (err instanceof Error) {
          console.log('Error is instance of Error');
          if (err.message.includes('404')) {
            setError('Backend servisi bulunamadı (404). Server çalışıyor mu kontrol edin.');
          } else if (err.message.includes('Network') || err.message.includes('fetch')) {
            setError('Ağ bağlantısı hatası. Backend server çalışıyor mu kontrol edin.');
          } else if (err.message.includes('CORS')) {
            setError('CORS hatası. Backend CORS ayarlarını kontrol edin.');
          } else {
            setError(`Authentication başarısız: ${err.message}`);
          }
        } else {
          console.log('Error is not instance of Error:', err);
          setError(`Bilinmeyen hata: ${JSON.stringify(err)}`);
        }
      }
    };

    handleCallback();
  }, [searchParams, router]);

  const handleRetry = () => {
    router.push('/auth/spotify');
  };

  const handleGoHome = () => {
    router.push('/');
  };

  return (
    <div className="min-h-screen bg-[#081c15] flex items-center justify-center p-4">
      <div className="text-center space-y-6 max-w-md">
        <Logo size={64} withBackground={true} />
        
        {status === 'loading' && (
          <>
            <h2 className="text-2xl font-bold text-white">Spotify Callback</h2>
            <p className="text-gray-300">Spotify'dan gelen yanıt işleniyor...</p>
            <div className="flex justify-center">
              <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-[#1db954]"></div>
            </div>
          </>
        )}

        {status === 'authenticating' && (
          <>
            <h2 className="text-2xl font-bold text-white">Kimlik Doğrulanıyor</h2>
            <p className="text-gray-300">Spotify kimlik bilgileriniz işleniyor...</p>
            <div className="flex justify-center">
              <div className="animate-pulse rounded-full h-8 w-8 bg-[#1db954]"></div>
            </div>
          </>
        )}

        {status === 'success' && (
          <>
            <h2 className="text-2xl font-bold text-[#1db954]">Başarılı!</h2>
            <p className="text-gray-300">Spotify'a başarıyla bağlandı. Moodify'a yönlendiriliyor...</p>
            <div className="flex justify-center">
              <div className="animate-bounce rounded-full h-8 w-8 bg-[#1db954]"></div>
            </div>
          </>
        )}

        {status === 'error' && (
          <>
            <h2 className="text-2xl font-bold text-red-400">Hata!</h2>
            <p className="text-gray-300 mb-4">{error}</p>
            <div className="space-y-3">
              <button
                onClick={handleRetry}
                className="w-full px-6 py-3 bg-[#1db954] text-black font-semibold rounded-lg hover:bg-[#1ed760] transition-colors"
              >
                Tekrar Dene
              </button>
              <button
                onClick={handleGoHome}
                className="w-full px-6 py-3 border border-gray-600 text-gray-300 font-semibold rounded-lg hover:bg-gray-800 transition-colors"
              >
                Ana Sayfaya Dön
              </button>
            </div>
          </>
        )}
      </div>
    </div>
  );
}