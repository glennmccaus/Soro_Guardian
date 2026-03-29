/**
 * Centralized configuration
 * 
 * PURPOSE: Single source of truth for all config values
 * MIGRATION: Replace Base44 env vars with Firebase config
 */

export const CONFIG = {
  // App identification
  APP_ID: import.meta.env.VITE_APP_ID || 'soro-guardian',
  APP_VERSION: '1.0.0',
  ENVIRONMENT: import.meta.env.MODE || 'production',

  // Base44 configuration (MIGRATION: Replace with Firebase)
  BASE44: {
    // Base44-specific env vars are automatically available
    // No explicit config needed - handled by @base44/sdk
  },

  // Emergency system
  EMERGENCY: {
    DEFAULT_COUNTRY: 'AU',
    EMERGENCY_NUMBERS: {
      AU: '000',
      US: '911',
      UK: '999',
      NZ: '111'
    },
    QR_CODE_EXPIRY_HOURS: 24,
    CALL_TIMEOUT_SECONDS: 30,
    ESCALATION_DELAY_MS: 0 // No delay for Tier 1 emergencies
  },

  // AI Assistant
  AI: {
    RATE_LIMIT_DAILY: 50,
    RATE_LIMIT_HOURLY: 10,
    MAX_MESSAGE_LENGTH: 500,
    CONVERSATION_HISTORY_LIMIT: 20,
    BLOCKED_PATTERNS: [
      'diagnose',
      'diagnosis',
      'treat',
      'cure',
      'prescribe',
      'should I take',
      'what medication'
    ]
  },

  // Audit & Security
  AUDIT: {
    LOG_RETENTION_DAYS: 90,
    CRITICAL_LOG_LOCAL_STORAGE_LIMIT: 100,
    SESSION_TIMEOUT_MINUTES: 30
  },

  // File storage
  STORAGE: {
    MAX_FILE_SIZE_MB: 10,
    ALLOWED_FILE_TYPES: ['pdf', 'jpg', 'jpeg', 'png', 'doc', 'docx'],
    SIGNED_URL_EXPIRY_SECONDS: 300
  },

  // UI/UX
  UI: {
    TOAST_DURATION_MS: 3000,
    ANIMATION_DURATION_MS: 300,
    DEBOUNCE_DELAY_MS: 500,
    PAGINATION_PAGE_SIZE: 20
  },

  // Feature flags
  FEATURES: {
    VOICE_COMMANDS_ENABLED: true,
    FALL_DETECTION_ENABLED: true,
    WEARABLE_INTEGRATION_ENABLED: true,
    AI_ASSISTANT_ENABLED: true,
    OFFLINE_MODE_ENABLED: false
  },

  // API endpoints (MIGRATION: Replace with Firebase Functions URLs)
  API: {
    // Backend functions will be called via base44.functions.invoke()
    // For Firebase: replace with Cloud Functions URLs
    GEMINI_HEALTH_ASSISTANT: 'geminiHealthAssistant',
    COMPARE_MEDICATION_PRICES: 'compareMedicationPrices',
    FACTORY_JOB_MANAGER: 'factoryJobManager'
  }
};

// Validation on load
if (CONFIG.ENVIRONMENT === 'production') {
  // Add production-specific validations here
  console.log('[CONFIG] Running in production mode');
}

export default CONFIG;