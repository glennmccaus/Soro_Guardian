// Stub: Twilio not configured in this environment
export const getTwilioToken = async (params) => {
  console.warn('Twilio not configured');
  return { token: null, error: 'Twilio not configured' };
};
