// Moodify Local Backend Server - Real API Documentation Based
const express = require('express');
const cors = require('cors');

const { GoogleGenerativeAI } = require('@google/generative-ai');
const SpotifyWebApi = require('spotify-web-api-node');
const path = require('path');
const dotenv = require('dotenv');
// Load environment variables from .env.local to ensure alignment with team documentation
dotenv.config({ path: path.resolve(__dirname, '.env.local') });

// Canonicalize redirect URI: normalize localhost -> 127.0.0.1
try {
  const raw = process.env.SPOTIFY_REDIRECT_URI;
  if (raw && typeof raw === 'string') {
    const u = new URL(raw);
    if (u.hostname === 'localhost') {
      u.hostname = '127.0.0.1';
      process.env.SPOTIFY_REDIRECT_URI = u.toString();
      console.log(`🔧 Normalized SPOTIFY_REDIRECT_URI to: ${process.env.SPOTIFY_REDIRECT_URI}`);
    }
  } else if (!raw) {
    process.env.SPOTIFY_REDIRECT_URI = 'http://127.0.0.1:3000/auth/spotify/callback';
    console.log(`🔧 Defaulted SPOTIFY_REDIRECT_URI to: ${process.env.SPOTIFY_REDIRECT_URI}`);
  }
} catch (e) {
  console.warn('⚠️ Failed to normalize SPOTIFY_REDIRECT_URI:', e?.message || e);
}
const app = express();
const PORT = 8000;

// OpenAI configuration - REQUIRED for real AI functionality


// Gemini configuration (optional)
const genAI = process.env.GEMINI_API_KEY ? new GoogleGenerativeAI(process.env.GEMINI_API_KEY) : null;

// Spotify API configuration - REQUIRED for real music data
const spotifyApi = new SpotifyWebApi({
  clientId: process.env.SPOTIFY_CLIENT_ID || (() => {
    console.error('❌ SPOTIFY_CLIENT_ID environment variable is required');
    console.error('   Please set your Spotify Client ID in .env.local file');
    return null;
  })(),
  clientSecret: process.env.SPOTIFY_CLIENT_SECRET || (() => {
    console.error('❌ SPOTIFY_CLIENT_SECRET environment variable is required');
    console.error('   Please set your Spotify Client Secret in .env.local file');
    return null;
  })()
});

// CORS configuration
app.use(cors({
  origin: (origin, callback) => {
    // Development için güvenli orijinlere izin ver
    const allowedOrigins = [
      'http://localhost:3000',
      'http://127.0.0.1:3000',
      'https://localhost:3000',
      'https://127.0.0.1:3000'
    ];
    if (!origin || allowedOrigins.indexOf(origin) !== -1) {
      callback(null, true);
    } else {
      callback(new Error('CORS policy: This origin is not allowed'));
    }
  },
  credentials: true
}));

app.use(express.json());

// Health check endpoint - Based on real API documentation
app.get('/health', (req, res) => {
  // Check if required environment variables are set
  const requiredEnvVars = {
    SPOTIFY_CLIENT_ID: process.env.SPOTIFY_CLIENT_ID,
    SPOTIFY_CLIENT_SECRET: process.env.SPOTIFY_CLIENT_SECRET
  };

  const missingVars = Object.entries(requiredEnvVars)
    .filter(([key, value]) => !value)
    .map(([key]) => key);

  const status = missingVars.length === 0 ? 'OK' : 'WARNING';
  const message = missingVars.length === 0
    ? 'Moodify API is running with real backend configuration'
    : `Moodify API is running but missing environment variables: ${missingVars.join(', ')}`;

  res.json({
    status: status,
    message: message,
    timestamp: new Date().toISOString(),
    version: '1.0.0',
    environment: 'development',
    configuration: {
      gemini: !!process.env.GEMINI_API_KEY,
      spotify: !!(process.env.SPOTIFY_CLIENT_ID && process.env.SPOTIFY_CLIENT_SECRET)
    },
    ...(missingVars.length > 0 && {
      warnings: [
        'Some environment variables are missing.',
        'Please check .env.local file and set required API keys.',
        'Without proper configuration, AI features will not work.'
      ]
    })
  });
});

// Spotify Auth URL endpoint - Based on real API documentation
// Redirect URI resolver (deterministic)
function resolveRedirectUriFromRequest(req) {
  try {
    const origin = req.headers.origin || req.get && req.get('Origin');
    if (origin) {
      console.log(`[resolveRedirectUriFromRequest] Origin header detected: ${origin}`);
      const o = new URL(origin);
      const callback = new URL('/auth/spotify/callback', origin);
      // localhost’u 127.0.0.1’e normalize et, portu koru
      if (callback.hostname === 'localhost') {
        callback.hostname = '127.0.0.1';
      }
      console.log(`[resolveRedirectUriFromRequest] Resolved callback: ${callback.toString()}`);
      return callback.toString();
    }
  } catch (_) {
    // Origin parse edilemezse env’e düş
    console.log('[resolveRedirectUriFromRequest] Origin parse failed, falling back to env');
  }

  const envUri = process.env.SPOTIFY_REDIRECT_URI;
  if (envUri && typeof envUri === 'string' && envUri.trim().length > 0) {
    try {
      const u = new URL(envUri.trim());
      if (u.hostname === 'localhost') {
        u.hostname = '127.0.0.1';
        process.env.SPOTIFY_REDIRECT_URI = u.toString();
      }
      console.log(`[resolveRedirectUriFromRequest] Using env SPOTIFY_REDIRECT_URI: ${u.toString()}`);
      return u.toString();
    } catch (_) {
      console.log(`[resolveRedirectUriFromRequest] Env URI parse failed, using raw: ${envUri.trim()}`);
      return envUri.trim();
    }
  }
  // Env yoksa her zaman 127.0.0.1:3000/callback
  console.log('[resolveRedirectUriFromRequest] No env set, defaulting to 127.0.0.1:3000');
  return 'http://127.0.0.1:3000/auth/spotify/callback';
}
app.get('/api/auth/spotify', (req, res) => {
  if (!process.env.SPOTIFY_CLIENT_ID) {
    return res.status(500).json({
      success: false,
      error: {
        message: 'Spotify configuration missing',
        code: 'SPOTIFY_CONFIG_MISSING',
        details: [
          {
            field: 'SPOTIFY_CLIENT_ID',
            message: 'Spotify Client ID is required. Please set SPOTIFY_CLIENT_ID in .env.local file.'
          }
        ]
      }
    });
  }

  const clientId = process.env.SPOTIFY_CLIENT_ID;
  const redirectUriValue = resolveRedirectUriFromRequest(req);
  console.log(`[AuthURL] env.SPOTIFY_REDIRECT_URI=${process.env.SPOTIFY_REDIRECT_URI} | resolved=${redirectUriValue}`);
  const scopesValue = process.env.SPOTIFY_SCOPES || 'user-read-private user-read-email playlist-read-private user-top-read';
  const stateValue = process.env.SPOTIFY_AUTH_STATE || 'moodify_auth';

  const redirectUri = encodeURIComponent(redirectUriValue);
  const scopes = encodeURIComponent(scopesValue);
  const state = encodeURIComponent(stateValue);

  const authUrl = `https://accounts.spotify.com/authorize?response_type=code&client_id=${clientId}&scope=${scopes}&redirect_uri=${redirectUri}&state=${state}`;

  res.json({
    success: true,
    data: {
      authUrl: authUrl,
      message: "Spotify OAuth URL'si oluşturuldu",
      // Hassas konfigürasyon detaylarını frontend'e göndermiyoruz
    }
  });
});
const handleSpotifyCallback = async (req, res) => {
  // GET request'te query params, POST request'te body'den al
  const code = req.method === 'GET' ? req.query.code : req.body.code;
  const state = req.method === 'GET' ? req.query.state : req.body.state;



  // Validation
  if (!code) {
    return res.status(400).json({
      success: false,
      error: {
        message: 'Authorization code is required',
        code: 'MISSING_CODE'
      }
    });
  }

  // Check if Spotify credentials are configured
  if (!process.env.SPOTIFY_CLIENT_ID || !process.env.SPOTIFY_CLIENT_SECRET) {
    return res.status(500).json({
      success: false,
      error: {
        message: 'Spotify configuration missing',
        code: 'SPOTIFY_CONFIG_MISSING',
        details: 'Please set SPOTIFY_CLIENT_ID and SPOTIFY_CLIENT_SECRET in .env.local file.'
      }
    });
  }

  try {
    const redirectUriValue = resolveRedirectUriFromRequest(req);
    if (!redirectUriValue) {
      return res.status(500).json({
        success: false,
        error: { message: 'SPOTIFY_REDIRECT_URI is not configured', code: 'SPOTIFY_REDIRECT_URI_MISSING' }
      });
    }
    console.log(`[Callback] Using redirect URI: ${redirectUriValue}`);
    spotifyApi.setRedirectURI(redirectUriValue);

    const data = await spotifyApi.authorizationCodeGrant(code);

    res.json({
      success: true,
      data: {
        access_token: data.body['access_token'],
        token_type: 'Bearer',
        expires_in: data.body['expires_in'],
        refresh_token: data.body['refresh_token'],
        scope: data.body['scope'],
        message: 'Spotify OAuth başarıyla tamamlandı'
        // Hassas konfigürasyon detaylarını frontend'e göndermiyoruz
      }
    });
  } catch (error) {
    console.error('❌ Spotify token exchange failed:', error);
    res.status(500).json({
      success: false,
      error: {
        message: 'Failed to exchange authorization code for tokens',
        code: 'TOKEN_EXCHANGE_FAILED',
        details: error.message
      }
    });
  }
};

// Support both GET and POST for callback
app.get('/api/auth/spotify/callback', handleSpotifyCallback);
app.post('/api/auth/spotify/callback', handleSpotifyCallback);

// Token refresh endpoint - Based on real API documentation
app.post('/api/auth/spotify/refresh', async (req, res) => {
  const refreshToken = req.body.refresh_token || req.body.refreshToken;



  // Validation
  if (!refreshToken) {
    return res.status(400).json({
      message: 'Refresh token is required',
      code: 'MISSING_REFRESH_TOKEN'
    });
  }

  // Check if Spotify credentials are configured
  if (!process.env.SPOTIFY_CLIENT_ID || !process.env.SPOTIFY_CLIENT_SECRET) {
    return res.status(500).json({
      message: 'Spotify configuration missing',
      code: 'SPOTIFY_CONFIG_MISSING',
      details: 'Please set SPOTIFY_CLIENT_ID and SPOTIFY_CLIENT_SECRET in .env.local file.'
    });
  }

  try {
    // Set refresh token and refresh access token
    spotifyApi.setRefreshToken(refreshToken);
    const data = await spotifyApi.refreshAccessToken();

    // Return raw SpotifyAuthResponse shape expected by frontend
    res.json({
      access_token: data.body['access_token'],
      token_type: 'Bearer',
      expires_in: data.body['expires_in'],
      scope: data.body['scope'] || ''
    });
  } catch (error) {
    console.error('❌ Token refresh failed:', error);
    res.status(500).json({
      message: 'Failed to refresh access token',
      code: 'TOKEN_REFRESH_FAILED',
      details: error.message
    });
  }
});

// Logout endpoint - Based on real API documentation
app.post('/api/auth/logout', (req, res) => {
  const authHeader = req.headers.authorization;
  const token = authHeader && authHeader.split(' ')[1]; // Bearer TOKEN



  // Validation - token required for logout
  if (!token) {
    return res.status(401).json({
      success: false,
      message: 'Erişim reddedildi. Token bulunamadı.',
      error: {
        code: 'MISSING_TOKEN',
        timestamp: new Date().toISOString()
      }
    });
  }

  // In real implementation, invalidate token on server side
  // For now, return success response matching API documentation
  res.json({
    success: true,
    message: 'Başarıyla çıkış yapıldı'
  });
});

// User profile endpoint - Based on real API documentation
app.get('/api/auth/profile', async (req, res) => {
  const authHeader = req.headers.authorization;
  const token = authHeader && authHeader.split(' ')[1]; // Bearer TOKEN
  const masked = token ? token.substring(0, 8) : 'none';
  console.log(`[Profile] Authorization header received: Bearer ${masked}...`);

  // Validation - token required for profile
  if (!token) {
    return res.status(401).json({
      success: false,
      error: {
        message: 'Authentication token is missing or invalid',
        code: 'MISSING_TOKEN',
        details: [
          {
            field: 'authorization',
            message: 'Bearer token is required'
          }
        ]
      }
    });
  }

  try {
    // Set access token and get user profile from Spotify API
    spotifyApi.setAccessToken(token);
    const data = await spotifyApi.getMe();

    // Prefer images from getMe(); if empty, try public profile as fallback
    let userImages = (data.body.images && data.body.images.length > 0) ? data.body.images : [];
    if (!userImages || userImages.length === 0) {
      try {
        const pub = await spotifyApi.getUser(data.body.id);
        if (pub.body && Array.isArray(pub.body.images)) {
          userImages = pub.body.images;
        }
      } catch (e) {
        console.warn('[Profile] Public profile fallback failed:', e?.message || e);
      }
    }
    const profileImage = userImages && userImages.length > 0 ? userImages[0].url : null;
    console.log(`[Profile] images length: ${userImages ? userImages.length : 0}`);

    res.json({
      success: true,
      data: {
        id: data.body.id,
        spotifyId: data.body.id,
        displayName: data.body.display_name || data.body.id,
        email: data.body.email,
        profileImage,
        country: data.body.country,
        isActive: true,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
        lastLoginAt: new Date().toISOString()
      },
      message: 'User profile retrieved successfully'
    });
  } catch (error) {
    console.error('❌ Profile fetch failed:', error);
    res.status(401).json({
      success: false,
      error: {
        message: 'Failed to fetch user profile',
        code: 'PROFILE_FETCH_FAILED',
        details: error.message
      }
    });
  }
});

// Suggestions endpoint - Based on real API documentation


// POST Suggestions endpoint - Create mood-based song/playlist suggestions
app.post('/api/suggestions', async (req, res) => {


  const { mood, genre, limit = 6 } = req.body;

  // Validate required fields
  if (!mood) {
    return res.status(400).json({
      success: false,
      error: {
        message: 'Missing required field: mood',
        code: 'MISSING_FIELDS',
        details: [
          {
            field: 'mood',
            message: 'Mood field is required'
          }
        ]
      }
    });
  }

  try {
    // Step 1: Analyze mood (AI provider: OpenAI/Gemini) veya heuristik
    let moodAnalysis;
    const mode = process.env.MOODIFY_SUGGESTIONS_MODE || 'heuristic';
    const provider = (process.env.MOODIFY_AI_PROVIDER || '').toLowerCase();
    const wantsAI = mode === 'ai';

    if (!wantsAI) {
      moodAnalysis = deriveMoodAnalysisHeuristically(mood, genre);
    } else {
      const resolvedProvider = provider || (process.env.GEMINI_API_KEY ? 'gemini' : 'heuristic');

      if (resolvedProvider === 'gemini' && process.env.GEMINI_API_KEY && genAI) {
        try {
          moodAnalysis = await analyzeMoodWithGemini(mood);
        } catch (err) {
          const msg = err && err.message ? err.message : '';
          const quota = /\b429\b|quota|rate/i.test(msg);
          const unauthorized = /\b401\b|unauthorized|api key/i.test(msg);
          moodAnalysis = deriveMoodAnalysisHeuristically(mood, genre);
        }
      } else {
        moodAnalysis = deriveMoodAnalysisHeuristically(mood, genre);
      }
    }
    // Step 2: Get Spotify access token
    await getSpotifyAccessToken();

    // Step 3: Search for songs based on mood analysis
    const tracks = await searchSongsBasedOnMood(moodAnalysis, genre, limit);

    // Return successful response
    res.json({
      success: true,
      data: {
        tracks: tracks,
        mood: mood,
        total: tracks.length,
        moodAnalysis: moodAnalysis
      },
      message: 'Mood-based suggestions generated successfully'
    });

  } catch (error) {
    console.error('Error generating suggestions:', error);

    const errMsg = (error && error.message) ? error.message : 'AI or Spotify service is currently unavailable';
    const isQuota = /insufficient_quota|\b429\b/i.test(errMsg);
    const isUnauthorized = /invalid api key|unauthorized|\b401\b/i.test(errMsg);

    const statusCode = isQuota ? 429 : (isUnauthorized ? 401 : 500);
    const errorCode = isQuota
      ? 'AI_QUOTA_EXCEEDED'
      : (isUnauthorized ? 'AI_AUTH_FAILED' : 'SUGGESTION_GENERATION_FAILED');

    // Return structured JSON error with top-level message for frontend parsing
    res.status(statusCode).json({
      success: false,
      message: errMsg,
      error: {
        code: errorCode,
        details: [
          {
            field: 'service',
            message: errMsg
          }
        ]
      }
    });
  }
});
// Helper Functions for AI and Spotify Integration


// Analyze mood using Gemini
async function analyzeMoodWithGemini(moodText) {
  if (!process.env.GEMINI_API_KEY || !genAI) {
    throw new Error('Gemini API key is not configured. Please set GEMINI_API_KEY in .env.local file.');
  }
  try {
    const modelName = process.env.GEMINI_MODEL || 'gemini-1.5-flash';
    const model = genAI.getGenerativeModel({ model: modelName });
    const prompt = `You are a music mood analyzer. Analyze the given mood/text and return a JSON object with the following structure:\n{\n  "mood": "primary mood (happy, sad, energetic, calm, etc.)",\n  "energy": "energy level from 0.0 to 1.0",\n  "valence": "positivity from 0.0 to 1.0",\n  "genres": ["suggested", "music", "genres"],\n  "keywords": ["relevant", "search", "keywords"]\n}\nReturn ONLY valid JSON.`;
    const resp = await model.generateContent(prompt + `\nMood: "${moodText}"`);
    const text = resp.response.text();
    // Try direct JSON parse first, then extract braces if needed
    let parsed;
    try {
      parsed = JSON.parse(text);
    } catch {
      const m = text.match(/\{[\s\S]*\}/);
      if (!m) throw new Error('Failed to parse Gemini JSON output');
      parsed = JSON.parse(m[0]);
    }
    return parsed;
  } catch (error) {
    console.error('Gemini analysis failed:', error);
    throw new Error(`AI mood analysis failed: ${error.message}`);
  }
}

// Heuristik analiz yardımcı fonksiyonu (ücretsiz akış)
function deriveMoodAnalysisHeuristically(moodText, genre) {
  const text = (moodText || '').toLowerCase();
  let keywords = [];
  let baseGenres = [];

  if (/happy|joy|mutlu|energetic|enerji|positive|pozitif/.test(text)) {
    keywords = ['upbeat', 'feel-good', 'dance', 'pop', 'happy'];
    baseGenres = ['pop', 'dance', 'electropop'];
  } else if (/sad|üzgün|melancholy|melankolik|depressed|hüzün/.test(text)) {
    keywords = ['melancholic', 'acoustic', 'ballad', 'slow', 'sad'];
    baseGenres = ['acoustic', 'indie', 'singer-songwriter'];
  } else if (/calm|sakin|chill|relax|rahat|lofi|lo-fi/.test(text)) {
    keywords = ['chill', 'ambient', 'lo-fi', 'relax', 'calm'];
    baseGenres = ['lo-fi', 'ambient', 'chillhop'];
  } else if (/angry|öfkeli|rage|aggressive|sert/.test(text)) {
    keywords = ['heavy', 'aggressive', 'hard', 'rock', 'metal'];
    baseGenres = ['rock', 'metal', 'hard rock'];
  } else if (/focus|odak|study|çalış/.test(text)) {
    keywords = ['focus', 'instrumental', 'ambient', 'study', 'no vocals'];
    baseGenres = ['ambient', 'classical', 'instrumental'];
  } else {
    keywords = ['mood', 'spotify', 'popular', 'top hits'];
    baseGenres = ['pop', 'indie', 'alternative'];
  }

  if (genre) {
    keywords.push(genre);
    baseGenres.unshift(genre);
  }

  return {
    mood: text || 'unknown',
    energy: 0.5,
    valence: 0.5,
    genres: Array.from(new Set(baseGenres)).slice(0, 3),
    keywords: Array.from(new Set(keywords)).slice(0, 6),
  };
}

// Get Spotify access token
async function getSpotifyAccessToken() {
  // Check if Spotify credentials are configured
  if (!process.env.SPOTIFY_CLIENT_ID || !process.env.SPOTIFY_CLIENT_SECRET) {
    throw new Error('Spotify credentials are not configured. Please set SPOTIFY_CLIENT_ID and SPOTIFY_CLIENT_SECRET in .env.local file.');
  }

  try {
    const data = await spotifyApi.clientCredentialsGrant();
    spotifyApi.setAccessToken(data.body['access_token']);

    return data.body['access_token'];
  } catch (error) {
    console.error('❌ Spotify access token failed:', error);
    throw new Error(`Failed to get Spotify access token: ${error.message}`);
  }
}

// Küçük yardımcılar: diziyi karıştırma ve ID ile tekilleştirme
function shuffleArray(arr) {
  return [...arr].sort(() => Math.random() - 0.5);
}
function dedupeTracksById(items) {
  const map = new Map();
  for (const t of items) {
    if (!map.has(t.id)) map.set(t.id, t);
  }
  return Array.from(map.values());
}

// Search songs based on mood analysis
async function searchSongsBasedOnMood(moodAnalysis, genre, limit = 6) {
  try {
    const market = (process.env.SPOTIFY_MARKET || 'TR');
    const preferTurkish = (market || '').toUpperCase() === 'TR';

    // Anahtar kelimeleri karıştırıp bir alt küme seçelim
    const baseKeywords = Array.isArray(moodAnalysis?.keywords) && moodAnalysis.keywords.length > 0
      ? shuffleArray(moodAnalysis.keywords).slice(0, Math.min(4, moodAnalysis.keywords.length))
      : ['mood', 'spotify', 'popular'];

    // TR odaklı arama için Türkçe anahtar kelimeler ekleyelim
    const trKeywords = preferTurkish ? ['Türkçe', 'Turkish', 'TR', 'türkçe pop', 'türkçe rock', 'rap türkiye'] : [];
    const keywords = Array.from(new Set([...trKeywords, ...baseKeywords]));

    let searchQuery = keywords.join(' ');
    const genres = Array.isArray(moodAnalysis?.genres) ? moodAnalysis.genres : [];
    const seeds = [genre, ...genres].filter(Boolean);

    // Rastgele offset ile arama yaparak her çağrıda farklı sayfa çekelim
    const offset = Math.floor(Math.random() * 50);
    const searchResults = await spotifyApi.searchTracks(searchQuery, {
      limit: limit * 3, // filtreleme için daha fazla çekelim
      offset,
      market,
    });

    const searchItems = (searchResults.body.tracks && searchResults.body.tracks.items) ? searchResults.body.tracks.items : [];

    // Spotify Recommendations ile sonuçları zenginleştirme
    let recItems = [];
    if (seeds.length > 0) {
      try {
        const recOpts = {
          seed_genres: seeds.slice(0, 3),
          limit: limit * 3,
          market,
        };
        // Enerji/valence hedefleri varsa ekle
        if (typeof moodAnalysis?.energy === 'number') recOpts.target_energy = Math.max(0, Math.min(1, moodAnalysis.energy));
        if (typeof moodAnalysis?.valence === 'number') recOpts.target_valence = Math.max(0, Math.min(1, moodAnalysis.valence));

        const rec = await spotifyApi.getRecommendations(recOpts);
        recItems = (rec.body.tracks || []);
      } catch (e) {
        console.warn('Recommendations çağrısı başarısız, sadece arama sonuçları kullanılacak:', e.message);
      }
    }

    // Türkçe odaklı zenginleştirme: türkiye/"turkish" türündeki sanatçıları bul ve en iyi şarkılarını ekle
    let trTopTracks = [];
    if (preferTurkish) {
      try {
        const trArtistsRes = await spotifyApi.searchArtists('genre:turkish', { limit: 10, market });
        const trArtistItems = (trArtistsRes.body.artists && trArtistsRes.body.artists.items) ? trArtistsRes.body.artists.items : [];
        const trIds = trArtistItems.slice(0, 5).map(a => a.id);
        for (const id of trIds) {
          try {
            const tops = await spotifyApi.getArtistTopTracks(id, market);
            trTopTracks.push(...(tops.body.tracks || []));
          } catch (e) {
            console.warn('getArtistTopTracks başarısız:', e.message);
          }
        }
      } catch (e) {
        console.warn('TR sanatçı zenginleştirme başarısız:', e.message);
      }
    }

    // Arama, öneri ve Türkçe top parçaları birleştir, ID ile tekilleştir
    const combined = dedupeTracksById([...searchItems, ...recItems, ...trTopTracks]);

    // Önce preview_url içerenleri öne al, ardından karıştır
    const withPreview = combined.filter(t => t.preview_url);
    const withoutPreview = combined.filter(t => !t.preview_url);
    const mixed = shuffleArray([...withPreview, ...withoutPreview]);

    // Sonuçları formatla ve limit’e göre kes
    const selected = mixed.slice(0, limit);
    const tracks = selected.map(track => ({
      id: track.id,
      name: track.name,
      artists: (track.artists || []).map(artist => ({
        id: artist.id,
        name: artist.name,
      })),
      album: {
        id: track.album?.id,
        name: track.album?.name,
        images: track.album?.images || [],
      },
      preview_url: track.preview_url || null,
      external_urls: track.external_urls || { spotify: '' },
    }));

    // Eğer sonuç çok azsa, offset=0 ile bir kez daha deneyelim (basit fallback)
    if (tracks.length < Math.max(3, Math.floor(limit / 2))) {
      try {
        const retry = await spotifyApi.searchTracks(searchQuery, {
          limit: limit * 3,
          offset: 0,
          market,
        });
        const retryItems = (retry.body.tracks && retry.body.tracks.items) ? retry.body.tracks.items : [];
        const retryCombined = dedupeTracksById([...selected, ...retryItems]).slice(0, limit);
        return retryCombined.map(track => ({
          id: track.id,
          name: track.name,
          artists: (track.artists || []).map(artist => ({ id: artist.id, name: artist.name })),
          album: {
            id: track.album?.id,
            name: track.album?.name,
            images: track.album?.images || [],
          },
          preview_url: track.preview_url || null,
          external_urls: track.external_urls || { spotify: '' },
        }));
      } catch (_) {
        // fallback başarısızsa mevcut tracks’i döndür
      }
    }

    return tracks;
  } catch (error) {
    console.error('Spotify search failed:', error);
    throw new Error('Failed to search songs on Spotify');
  }
}

// Get mock tracks for fallback
// This function has been removed - now using real Spotify API calls in searchSongsBasedOnMood









// GET /api/suggestions - List user's suggestions (stub)
app.get('/api/suggestions', (req, res) => {
  const authHeader = req.headers.authorization;
  const token = authHeader && authHeader.split(' ')[1]; // Bearer TOKEN

  if (!token) {
    return res.status(401).json({
      success: false,
      error: { message: 'Authentication token is missing or invalid', code: 'MISSING_TOKEN' }
    });
  }

  return res.status(501).json({
    success: false,
    error: {
      message: 'Suggestions listing not implemented',
      code: 'SUGGESTIONS_LIST_NOT_IMPLEMENTED',
      details: [{ field: 'service', message: 'This endpoint requires persistence/database.' }]
    }
  });
});

// GET /api/suggestions/{id} - Get specific suggestion by ID (stub)
app.get('/api/suggestions/:id', (req, res) => {
  const authHeader = req.headers.authorization;
  const token = authHeader && authHeader.split(' ')[1]; // Bearer TOKEN

  if (!token) {
    return res.status(401).json({
      success: false,
      error: { message: 'Authentication token is missing or invalid', code: 'UNAUTHORIZED' }
    });
  }

  const { id } = req.params;

  if (!id || id.length < 10) {
    return res.status(404).json({
      success: false,
      error: {
        message: 'Suggestion not found',
        code: 'SUGGESTION_NOT_FOUND',
        details: [{ field: 'id', message: 'Invalid or non-existent suggestion id' }]
      }
    });
  }

  return res.status(404).json({
    success: false,
    error: {
      message: 'Suggestion not found',
      code: 'SUGGESTION_NOT_FOUND',
      details: [{ field: 'id', message: 'No persisted suggestion. Use POST /api/suggestions.' }]
    }
  });
});

// GET /api/playlists - List user's playlists (stub)
app.get('/api/playlists', (req, res) => {
  const authHeader = req.headers.authorization;
  const token = authHeader && authHeader.split(' ')[1]; // Bearer TOKEN

  if (!token) {
    return res.status(401).json({
      success: false,
      error: { message: 'Authentication token is missing or invalid', code: 'MISSING_TOKEN' }
    });
  }

  return res.status(501).json({
    success: false,
    error: {
      message: 'Playlists listing not implemented',
      code: 'PLAYLISTS_NOT_IMPLEMENTED',
      details: [{ field: 'service', message: 'Requires real backend integration' }]
    }
  });
});

// POST /api/playlists - Create new playlist (stub)
app.post('/api/playlists', (req, res) => {
  const authHeader = req.headers.authorization;
  const token = authHeader && authHeader.split(' ')[1]; // Bearer TOKEN

  if (!token) {
    return res.status(401).json({
      success: false,
      error: { message: 'Authentication token is missing or invalid', code: 'MISSING_TOKEN' }
    });
  }

  const { name } = req.body || {};
  if (!name || name.trim().length === 0) {
    return res.status(400).json({
      success: false,
      error: {
        message: 'Validation failed',
        code: 'VALIDATION_ERROR',
        details: [{ field: 'name', message: 'Playlist name is required' }]
      }
    });
  }

  return res.status(501).json({
    success: false,
    error: {
      message: 'Playlist creation not implemented',
      code: 'PLAYLIST_CREATION_NOT_IMPLEMENTED',
      details: [{ field: 'service', message: 'Requires real backend integration' }]
    }
  });
});

// Start server
app.listen(PORT, () => {
  console.log(`🚀 Moodify Local Backend running on http://localhost:${PORT}`);
  console.log(`📋 Health check: http://localhost:${PORT}/health`);

  console.log(`📖 Ready for real API documentation implementation`);
});

// Graceful shutdown
process.on('SIGINT', () => {
  console.log('\n👋 Shutting down Moodify Local Backend...');
  process.exit(0);
});

// GET /api/suggestions - List user's suggestions (stub)
app.get('/api/suggestions', (req, res) => {
  const authHeader = req.headers.authorization;
  const token = authHeader && authHeader.split(' ')[1]; // Bearer TOKEN

  if (!token) {
    return res.status(401).json({
      success: false,
      error: { message: 'Authentication token is missing or invalid', code: 'MISSING_TOKEN' }
    });
  }

  return res.status(501).json({
    success: false,
    error: {
      message: 'Suggestions listing not implemented',
      code: 'SUGGESTIONS_LIST_NOT_IMPLEMENTED',
      details: [{ field: 'service', message: 'This endpoint requires persistence/database.' }]
    }
  });
});

// GET /api/suggestions/{id} - Get specific suggestion by ID (stub)
app.get('/api/suggestions/:id', (req, res) => {
  const authHeader = req.headers.authorization;
  const token = authHeader && authHeader.split(' ')[1]; // Bearer TOKEN

  if (!token) {
    return res.status(401).json({
      success: false,
      error: { message: 'Authentication token is missing or invalid', code: 'UNAUTHORIZED' }
    });
  }

  const { id } = req.params;

  if (!id || id.length < 10) {
    return res.status(404).json({
      success: false,
      error: {
        message: 'Suggestion not found',
        code: 'SUGGESTION_NOT_FOUND',
        details: [{ field: 'id', message: 'Invalid or non-existent suggestion id' }]
      }
    });
  }

  return res.status(404).json({
    success: false,
    error: {
      message: 'Suggestion not found',
      code: 'SUGGESTION_NOT_FOUND',
      details: [{ field: 'id', message: 'No persisted suggestion. Use POST /api/suggestions.' }]
    }
  });
});

// GET /api/playlists - List user's playlists (stub)
app.get('/api/playlists', (req, res) => {
  const authHeader = req.headers.authorization;
  const token = authHeader && authHeader.split(' ')[1]; // Bearer TOKEN

  if (!token) {
    return res.status(401).json({
      success: false,
      error: { message: 'Authentication token is missing or invalid', code: 'MISSING_TOKEN' }
    });
  }

  return res.status(501).json({
    success: false,
    error: {
      message: 'Playlists listing not implemented',
      code: 'PLAYLISTS_NOT_IMPLEMENTED',
      details: [{ field: 'service', message: 'Requires real backend integration' }]
    }
  });
});

// POST /api/playlists - Create new playlist (stub)
app.post('/api/playlists', (req, res) => {
  const authHeader = req.headers.authorization;
  const token = authHeader && authHeader.split(' ')[1]; // Bearer TOKEN

  if (!token) {
    return res.status(401).json({
      success: false,
      error: { message: 'Authentication token is missing or invalid', code: 'MISSING_TOKEN' }
    });
  }

  const { name } = req.body || {};
  if (!name || name.trim().length === 0) {
    return res.status(400).json({
      success: false,
      error: {
        message: 'Validation failed',
        code: 'VALIDATION_ERROR',
        details: [{ field: 'name', message: 'Playlist name is required' }]
      }
    });
  }

  return res.status(501).json({
    success: false,
    error: {
      message: 'Playlist creation not implemented',
      code: 'PLAYLIST_CREATION_NOT_IMPLEMENTED',
      details: [{ field: 'service', message: 'Requires real backend integration' }]
    }
  });
});

// Start the server
app.listen(PORT, () => {
  console.log(`🚀 Moodify Local Backend running on http://localhost:${PORT}`);
  console.log(`📖 Ready for real API documentation implementation`);
  console.log(`\n🔧 Configuration:`);
  console.log(`   - Spotify API: ${!!(process.env.SPOTIFY_CLIENT_ID && process.env.SPOTIFY_CLIENT_SECRET) ? '✅ Configured' : '❌ Not configured'}`);
  console.log(`   - Gemini AI: ${process.env.GEMINI_API_KEY ? '✅ Configured' : '❌ Not configured'}`);
  console.log(`   - Redirect URI: ${process.env.SPOTIFY_REDIRECT_URI || 'http://127.0.0.1:3000/auth/spotify/callback'}`);
  console.log(`\n📍 Available endpoints:`);
  console.log(`   GET  /health`);
  console.log(`   GET  /api/auth/spotify`);
  console.log(`   POST /api/auth/spotify/callback`);
  console.log(`   POST /api/auth/spotify/refresh`);
  console.log(`   POST /api/auth/logout`);
  console.log(`   GET  /api/auth/profile`);
  console.log(`   POST /api/suggestions`);
});