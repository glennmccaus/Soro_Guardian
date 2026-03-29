/**
 * Centralized UI copy/strings
 * 
 * PURPOSE: All user-visible text in one place
 * MIGRATION: Easy to update/translate without touching components
 */

export const STRINGS = {
  // App branding
  APP_NAME: 'SORO',
  APP_FULL_NAME: 'SORO Guardian',
  APP_TAGLINE: 'Health Assistant',

  // Emergency
  EMERGENCY: {
    SOS_BUTTON: 'EMERGENCY',
    CALL_LABEL: 'Emergency',
    ACTIVATING: 'Activating...',
    CONFIRM_TITLE: '🚨 EMERGENCY SYSTEM',
    CONFIRM_MESSAGE: (number, country) => 
      `This will:\n• Notify all your emergency contacts\n• Activate your QR code (24 hours)\n• Launch emergency heartbeat video\n• Prepare to call ${number} (${country})\n\nContinue?`,
    PROFILE_REQUIRED: '❌ Please complete your medical profile first!',
    SUCCESS: '✅ Emergency contacts notified!',
    CALL_PROMPT: (number, country) => 
      `📞 Do you also need to call ${number} (${country})?`,
    FAILURE: (number) => 
      `❌ Failed to activate emergency. Calling ${number} instead...`,
    SERVICES_CONTACTED: 'Emergency services are being contacted',
    QR_ACTIVE: 'Emergency QR code is now ACTIVE for 24 hours',
    VIDEO_LAUNCHING: 'Emergency heartbeat video is launching on patient\'s phone'
  },

  // AI Assistant
  AI: {
    WELCOME: '👋 Hello! I\'m SORO, your AI health assistant with access to your medical profile, medications, and appointments. I\'m here to help coordinate your care - not diagnose. How can I help?',
    THINKING: 'SORO is thinking...',
    LISTENING: 'Listening... Speak now',
    PLACEHOLDER: 'Ask Soro anything...',
    DISABLED: 'AI assistance disabled - Human in control',
    RATE_LIMITED: 'Usage limit reached. Please try again later.',
    ERROR: 'I\'m having trouble connecting. Please try again.',
    MEDICAL_ADVICE_BLOCKED: '🚫 I cannot provide medical diagnosis or treatment advice. For medical concerns, please consult your doctor or call emergency services.',
    DISCLAIMER: '🚫 Not a Medical Device: SORO is a health coordinator, NOT a doctor. Never rely on AI for diagnosis. For emergencies call 000. Medical concerns? See your doctor.'
  },

  // Navigation
  NAV: {
    DASHBOARD: 'Dashboard',
    MEDICATIONS: 'Medications',
    APPOINTMENTS: 'Appointments',
    EMERGENCY_CONTACTS: 'Emergency Contacts',
    MEDICAL_PROFILE: 'Medical Profile',
    SETTINGS: 'Settings',
    AI_ASSISTANT: 'AI Health Assistant',
    FALL_DETECTION: 'Fall Detection',
    SECURE_VAULT: 'Secure Vault',
    MODULE_SYSTEM: 'Module System'
  },

  // Health Status
  HEALTH_STATUS: {
    SYSTEM_ACTIVE: 'System Active',
    BLACK_BOX_ONLINE: 'Black Box Online',
    ALL_SYSTEMS_NORMAL: 'All Systems Normal',
    ALERT: 'Alert',
    WARNING: 'Warning'
  },

  // Actions
  ACTIONS: {
    SAVE: 'Save',
    CANCEL: 'Cancel',
    DELETE: 'Delete',
    EDIT: 'Edit',
    ADD: 'Add',
    CONFIRM: 'Confirm',
    CLOSE: 'Close',
    CONTINUE: 'Continue',
    BACK: 'Back',
    NEXT: 'Next',
    SEND: 'Send',
    LOADING: 'Loading...'
  },

  // Medications
  MEDICATIONS: {
    TITLE: 'Medications',
    ADD_NEW: 'Add Medication',
    EDIT: 'Edit Medication',
    DELETE_CONFIRM: 'Are you sure you want to delete this medication?',
    EXPIRING_SOON: 'Expiring Soon',
    CRITICAL: 'Critical',
    CARDIAC: 'Cardiac',
    REFILL_NEEDED: 'Refill Needed',
    TAKE_NOW: 'Take Now'
  },

  // Appointments
  APPOINTMENTS: {
    TITLE: 'Appointments',
    ADD_NEW: 'Add Appointment',
    UPCOMING: 'Upcoming',
    PAST: 'Past',
    MARK_COMPLETE: 'Mark Complete',
    CANCEL: 'Cancel Appointment',
    REMINDER_SET: 'Reminder Set'
  },

  // Medical Profile
  PROFILE: {
    TITLE: 'Medical Profile',
    EMERGENCY_INFO: 'Emergency Information',
    BLOOD_TYPE: 'Blood Type',
    ALLERGIES: 'Allergies',
    CONDITIONS: 'Medical Conditions',
    CARDIAC_HISTORY: 'Cardiac History',
    SAVE_SUCCESS: 'Profile saved successfully',
    INCOMPLETE: 'Please complete your medical profile'
  },

  // Errors
  ERRORS: {
    GENERIC: 'Something went wrong. Please try again.',
    NETWORK: 'Network error. Please check your connection.',
    UNAUTHORIZED: 'You are not authorized to perform this action.',
    NOT_FOUND: 'The requested resource was not found.',
    VALIDATION: 'Please check your input and try again.'
  },

  // Refusal
  REFUSAL: {
    ACKNOWLEDGED: 'Your refusal has been acknowledged and respected.',
    CANNOT_CANCEL: 'Emergency services have been dispatched. To cancel, call 000 directly.',
    VALID_DIRECTIVE: 'Valid advance care directive on record'
  },

  // Account Deletion
  ACCOUNT: {
    DELETE_TITLE: 'Delete Account & All Data',
    DELETE_BUTTON: 'Request Account Deletion',
    DELETE_CONFIRM: 'DELETE MY ACCOUNT',
    DELETE_WARNING: 'This action is irreversible. All your data will be permanently deleted.',
    CONFIRM_LABEL: 'Type DELETE MY ACCOUNT to confirm:',
    PERMANENTLY_DELETE: 'Permanently Delete',
    DELETING: 'Deleting…',
    DELETE_SUCCESS: 'Account deleted successfully. Redirecting...'
  }
  };

  export default STRINGS;