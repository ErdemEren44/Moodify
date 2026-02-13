'use client';

import { useEffect, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { moodifyAPI, tokenStorage } from '@/lib/api';
import Logo from '@/app/components/Logo';

export default function SpotifyAuthPage() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [status, setStatus] = useState<'loading' | 'authenticating' | 'success' | 'error'>('loading');
  const [error, setError] = useState<string>('');

  useEffect(() => {
    const handleAuth = async () => {
      const code = searchParams.get('code');
      const error = searchParams.get('error');

      if (error) {
        setStatus('error');
        setError('Spotify authentication was cancelled or failed.');
        return;
      }

      if (code) {
        // Handle callback from Spotify
        setStatus('authenticating');
        try {
          const response = await moodifyAPI.auth.handleCallback(code);
          
          // Store tokens
          tokenStorage.setTokens(
            response.access_token,
            response.refresh_token,
            response.expires_in
          );

          setStatus('success');
          
          // Redirect to main page after successful authentication
          setTimeout(() => {
            router.push('/demo');
          }, 2000);
          
        } catch (err) {
          console.error('Authentication error:', err);
          setStatus('error');
          
          // Provide more detailed error messages
          if (err instanceof Error) {
            if (err.message.includes('404')) {
              setError('Authentication service is currently unavailable. Please try again later.');
            } else if (err.message.includes('Network')) {
              setError('Network connection error. Please check your internet connection and try again.');
            } else {
              setError(`Authentication failed: ${err.message}`);
            }
          } else {
            setError('Authentication failed due to an unknown error. Please try again.');
          }
        }
      } else {
        // Initiate Spotify OAuth flow
        try {
          const { authUrl } = await moodifyAPI.auth.getSpotifyAuthURL();
          window.location.href = authUrl;
        } catch (err) {
          console.error('Failed to get auth URL:', err);
          setStatus('error');
          
          // Provide more detailed error messages for initialization
          if (err instanceof Error) {
            if (err.message.includes('404')) {
              setError('Spotify authentication service is currently unavailable. Please try again later.');
            } else if (err.message.includes('Network')) {
              setError('Network connection error. Please check your internet connection and try again.');
            } else {
              setError(`Failed to initialize Spotify authentication: ${err.message}`);
            }
          } else {
            setError('Failed to initialize Spotify authentication due to an unknown error.');
          }
        }
      }
    };

    handleAuth();
  }, [searchParams, router]);

  const handleRetry = async () => {
    setStatus('loading');
    setError('');
    try {
      const { authUrl } = await moodifyAPI.auth.getSpotifyAuthURL();
      window.location.href = authUrl;
    } catch (err) {
      setStatus('error');
      setError('Failed to initialize Spotify authentication');
    }
  };

  return (
    <div className="min-h-screen bg-[#081c15] flex items-center justify-center p-4">
      <div className="text-center space-y-6 max-w-md">
        <Logo size={64} withBackground={true} />
        
        {status === 'loading' && (
          <>
            <h2 className="text-2xl font-bold text-white">Connecting to Spotify</h2>
            <p className="text-gray-300">Redirecting to Spotify authentication...</p>
            <div className="flex justify-center">
              <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-[#1db954]"></div>
            </div>
          </>
        )}

        {status === 'authenticating' && (
          <>
            <h2 className="text-2xl font-bold text-white">Authenticating</h2>
            <p className="text-gray-300">Processing your Spotify credentials...</p>
            <div className="flex justify-center">
              <div className="animate-pulse rounded-full h-8 w-8 bg-[#1db954]"></div>
            </div>
          </>
        )}

        {status === 'success' && (
          <>
            <h2 className="text-2xl font-bold text-[#1db954]">Success!</h2>
            <p className="text-gray-300">Successfully connected to Spotify. Redirecting to Moodify...</p>
            <div className="flex justify-center">
              <div className="animate-bounce rounded-full h-8 w-8 bg-[#1db954]"></div>
            </div>
          </>
        )}

        {status === 'error' && (
          <>
            <h2 className="text-2xl font-bold text-red-400">Authentication Failed</h2>
            <p className="text-gray-300">{error}</p>
            <button
              onClick={handleRetry}
              className="bg-[#1db954] hover:bg-[#1ed760] text-white font-semibold py-3 px-6 rounded-lg transition-colors duration-200"
            >
              Try Again
            </button>
            <button
              onClick={() => router.push('/login')}
              className="block w-full text-gray-400 hover:text-white transition-colors duration-200 mt-2"
            >
              Back to Login
            </button>
          </>
        )}
      </div>
    </div>
  );
}