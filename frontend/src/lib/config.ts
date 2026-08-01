/// <reference types="vite/client" />

// config.ts — Centralized configuration for TrainFlow
// All environment-specific settings live here, not scattered across files.

/** Backend API base URL. Override with VITE_API_BASE env var. */
export const API_BASE = import.meta.env.VITE_API_BASE || 'http://localhost:8420';

/** WebSocket URL for real-time events. Derived from API_BASE. */
export const WS_URL = API_BASE.replace(/^http/, 'ws') + '/ws';

/** Whether to enable debug logging */
export const DEBUG = import.meta.env.VITE_DEBUG === 'true';
