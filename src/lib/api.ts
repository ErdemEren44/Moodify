// Moodify Backend API Service Layer
function resolveApiBase(): string {
  if (typeof process !== 'undefined' && (process.env as any).NEXT_PUBLIC_API_BASE) {
    return (process.env as any).NEXT_PUBLIC_API_BASE as string;
  }
  if (typeof window !== 'undefined') {
    const isHttps = window.location.protocol === 'https:';
    const host = window.location.hostname;
    const port = isHttps ? '8443' : '8000';

    // Mevcut host IP ise (ör. 192.168.x.x), API aynı host üzerinde çalışsın
    if (/^\d{1,3}(\.\d{1,3}){3}$/.test(host)) {
      return `${isHttps ? 'https' : 'http'}://${host}:${port}`;
    }

    // localhost veya 127.0.0.1 için aynı hostu kullan
    if (host === 'localhost' || host === '127.0.0.1') {
      return `${isHttps ? 'https' : 'http'}://${host}:${port}`;
    }

    // Diğer durumlarda da mevcut hostu baz al
    return `${isHttps ? 'https' : 'http'}://${host}:${port}`;
  }
  return 'http://localhost:8000';
}
const API_BASE_URL = resolveApiBase();

// API Response Types
export interface SpotifyAuthResponse {
  access_token: string;
  token_type: string;
  expires_in: number;
  refresh_token?: string;
  scope: string;
}

export interface MoodSuggestion {
  id: string;
  name: string;
  artists: Array<{
    id: string;
    name: string;
  }>;
  album: {
    id: string;
    name: string;
    images: Array<{
      url: string;
      height: number;
      width: number;
    }>;
  };
  preview_url?: string;
  external_urls: {
    spotify: string;
  };
}

// Kullanıcı profili tipi
export interface UserProfile {
  id: string;
  spotifyId: string;
  displayName: string;
  email?: string;
  profileImage: string | null;
  country?: string;
  isActive?: boolean;
  createdAt?: string;
  updatedAt?: string;
  lastLoginAt?: string;
}

export interface SuggestionsRequest {
  mood: string;
  genre?: string;
  limit?: number;
}

export interface SuggestionsResponse {
  tracks: MoodSuggestion[];
  mood: string;
  total: number;
}

// API Error Types
export class APIError extends Error {
  constructor(
    message: string,
    public status: number,
    public response?: unknown
  ) {
    super(message);
    this.name = 'APIError';
  }
}

// HTTP Client with error handling
class APIClient {
  private baseURL: string;
  private accessToken: string | null = null;

  constructor(baseURL: string) {
    this.baseURL = baseURL;
  }

  setAccessToken(token: string) {
    this.accessToken = token;
  }

  private async request<T>(
    endpoint: string,
    options: RequestInit = {}
  ): Promise<T> {
    const url = `${this.baseURL}${endpoint}`;
    
    console.log('Making API request to:', url);
    console.log('Request options:', options);
    
    const headers: Record<string, string> = {};
    // Accept her zaman JSON; GET isteklerinde Content-Type eklemeyelim
    headers['Accept'] = 'application/json';

    // Add custom headers if provided
    if (options.headers) {
      Object.entries(options.headers).forEach(([key, value]) => {
        if (typeof value === 'string') {
          headers[key] = value;
        }
      });
    }

    if (this.accessToken) {
      headers.Authorization = `Bearer ${this.accessToken}`;
    }

    // Content-Type yalnızca body varsa ayarla
    if (options.body && !headers['Content-Type']) {
      headers['Content-Type'] = 'application/json';
    }

    // Debug: log masked Authorization header for diagnostics
    if (headers.Authorization) {
      const masked = headers.Authorization.replace(/^Bearer\s+/, '').slice(0, 8);
      console.log(`Auth header: Bearer ${masked}...`);
    }

    try {
      const response = await fetch(url, {
        ...options,
        headers,
        mode: 'cors',
      });

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        throw new APIError(
          (errorData as any).message || `HTTP ${response.status}: ${response.statusText}`,
          response.status,
          errorData
        );
      }

      const data = await response.json();
      return data;
    } catch (error) {
      if (error instanceof APIError) {
        throw error;
      }

      // Otomatik base fallback: host ve protokol varyasyonları
      const candidates: string[] = [];
      try {
        const u = new URL(this.baseURL);
        const isHttps = u.protocol === 'https:';
        const isLocalHost = u.hostname === 'localhost' || u.hostname === '127.0.0.1';

        // 1) Host toggle: localhost <-> 127.0.0.1 (aynı protokol ve port)
        if (isLocalHost) {
          const toggledHost = u.hostname.includes('127.0.0.1') ? 'localhost' : '127.0.0.1';
          const alt1 = `${u.protocol}//${toggledHost}:${u.port || (isHttps ? '8443' : '8000')}`;
          candidates.push(alt1);
        }

        // 2) Protocol+port toggle: https:8443 <-> http:8000 (aynı host)
        const toggledProtocol = isHttps ? 'http:' : 'https:';
        const toggledPort = isHttps ? '8000' : '8443';
        const alt2 = `${toggledProtocol}//${u.hostname}:${toggledPort}`;
        candidates.push(alt2);

        // 3) Host + protocol birlikte toggle
        if (isLocalHost) {
          const toggledHost2 = u.hostname.includes('127.0.0.1') ? 'localhost' : '127.0.0.1';
          const alt3 = `${toggledProtocol}//${toggledHost2}:${toggledPort}`;
          candidates.push(alt3);
        }
      } catch (_) {
        // URL parse başarısızsa basit fallback uygula
        if (this.baseURL.includes('127.0.0.1')) candidates.push(this.baseURL.replace('127.0.0.1', 'localhost'));
        if (this.baseURL.includes('localhost')) candidates.push(this.baseURL.replace('localhost', '127.0.0.1'));
      }

      for (const altBase of candidates) {
        try {
          console.warn(`Primary base unreachable (${this.baseURL}). Trying alt base: ${altBase}`);
          const altResponse = await fetch(`${altBase}${endpoint}`, {
            ...options,
            headers,
            mode: 'cors',
          });

          if (!altResponse.ok) {
            const errData = await altResponse.json().catch(() => ({}));
            throw new APIError(
              (errData as any).message || `HTTP ${altResponse.status}: ${altResponse.statusText}`,
              altResponse.status,
              errData
            );
          }

          const altData = await altResponse.json();
          // Gelecek istekler için kalıcı olarak alt base’i kullan
          this.baseURL = altBase;
          return altData;
        } catch (e2) {
          // Bu alt base başarısızsa sıradakine geç
        }
      }

      throw new APIError(
        `Network error: ${error instanceof Error ? error.message : 'Unknown error'}`,
        0
      );
    }
  }

  // Authentication Methods
  async getSpotifyAuthURL(): Promise<{ authUrl: string }> {
    const response = await this.request<{ success: boolean; data: { authUrl: string } }>("/api/auth/spotify");
    let url = response.data.authUrl;
    try {
      const u = new URL(url);
      const redirectParam = u.searchParams.get('redirect_uri');
      if (redirectParam) {
        // URLSearchParams.get zaten decode eder; tekrar decode etmeye gerek yok
        const ru = new URL(redirectParam);
        if (ru.hostname === 'localhost') {
          ru.hostname = '127.0.0.1';
          // Çift-encode olmaması için ham değeri set et
          u.searchParams.set('redirect_uri', ru.toString());
          url = u.toString();
          console.warn('Normalized authUrl redirect_uri to 127.0.0.1');
        }
      }
    } catch (_) {
      // ignore parse errors, return original URL
    }
    return { authUrl: url };
  }

  async handleSpotifyCallback(code: string): Promise<SpotifyAuthResponse> {
    const response = await this.request<{ success: boolean; data: SpotifyAuthResponse }>("/api/auth/spotify/callback", {
      method: "POST",
      body: JSON.stringify({ code }),
    });
    return response.data;
  }

  async refreshSpotifyToken(refreshToken: string): Promise<SpotifyAuthResponse> {
    return this.request<SpotifyAuthResponse>("/api/auth/spotify/refresh", {
      method: "POST",
      body: JSON.stringify({ refresh_token: refreshToken }),
    });
  }

  // Kullanıcı profili
  async getUserProfile(): Promise<UserProfile> {
    const response = await this.request<{ success: boolean; data: UserProfile }>("/api/auth/profile");
    return response.data;
  }

  // Music Suggestions Methods
  async getMoodSuggestions(request: SuggestionsRequest): Promise<SuggestionsResponse> {
    const response = await this.request<{ success: boolean; data: SuggestionsResponse }>("/api/suggestions", {
      method: "POST",
      body: JSON.stringify({
        mood: request.mood,
        genre: request.genre,
        limit: request.limit,
      }),
    });
    return response.data;
  }

  // Health Check
  async healthCheck(): Promise<{ status: string; timestamp: string }> {
    return this.request<{ status: string; timestamp: string }>("/health");
  }

  // Add Logout method
  async logout(): Promise<{ success: boolean; message: string }> {
    return this.request<{ success: boolean; message: string }>("/api/auth/logout", {
      method: "POST",
    });
  }
}

// Singleton API client instance
export const apiClient = new APIClient(API_BASE_URL);

// Convenience functions for common operations
export const moodifyAPI = {
  // Authentication
  auth: {
    getSpotifyAuthURL: () => apiClient.getSpotifyAuthURL(),
    handleCallback: (code: string) => apiClient.handleSpotifyCallback(code),
    handleSpotifyCallback: (code: string) => apiClient.handleSpotifyCallback(code),
    refreshToken: (refreshToken: string) => apiClient.refreshSpotifyToken(refreshToken),
    setAccessToken: (token: string) => apiClient.setAccessToken(token),
    logout: () => apiClient.logout(),
    getProfile: () => apiClient.getUserProfile(),
  },

  // Music Suggestions
  suggestions: {
    getByMood: (mood: string, options?: { genre?: string; limit?: number }) =>
      apiClient.getMoodSuggestions({ mood, ...options }),
  },

  // Utility
  health: () => apiClient.healthCheck(),
};

// Local Storage helpers for token management
export const tokenStorage = {
  setTokens: (accessToken: string, refreshToken?: string, expiresIn?: number) => {
    if (typeof window === 'undefined') return; // Server-side check
    
    localStorage.setItem("moodify_access_token", accessToken);
    if (refreshToken) {
      localStorage.setItem("moodify_refresh_token", refreshToken);
    }
    if (expiresIn) {
      const expiresAt = Date.now() + expiresIn * 1000;
      localStorage.setItem("moodify_token_expires_at", expiresAt.toString());
    }
    apiClient.setAccessToken(accessToken);
  },

  getAccessToken: (): string | null => {
    if (typeof window === 'undefined') return null; // Server-side check
    return localStorage.getItem("moodify_access_token");
  },

  getRefreshToken: (): string | null => {
    if (typeof window === 'undefined') return null; // Server-side check
    return localStorage.getItem("moodify_refresh_token");
  },

  isTokenExpired: (): boolean => {
    if (typeof window === 'undefined') return true; // Server-side check
    const expiresAt = localStorage.getItem("moodify_token_expires_at");
    if (!expiresAt) return true;
    return Date.now() > parseInt(expiresAt);
  },

  clearTokens: () => {
    if (typeof window === 'undefined') return; // Server-side check
    localStorage.removeItem("moodify_access_token");
    localStorage.removeItem("moodify_refresh_token");
    localStorage.removeItem("moodify_token_expires_at");
    apiClient.setAccessToken("");
  },

  initializeFromStorage: () => {
    if (typeof window === 'undefined') return false; // Server-side check
    
    const token = tokenStorage.getAccessToken();
    if (token && !tokenStorage.isTokenExpired()) {
      apiClient.setAccessToken(token);
      console.log('Token initialized from storage:', token.substring(0, 20) + '...');
      return true;
    } else {
      console.log('No valid token found in storage');
      // ÖNEMLİ: Refresh token'ı koru; UI otomatik refresh yapabilsin
      // Eski davranış tokenStorage.clearTokens() idi, bu refresh token'ı da siliyordu
      return false;
    }
  },
};