// Stub: Twilio not configured in this environment
export const createTwilioRoom = async (params) => {
  console.warn('Twilio not configured');
  return { room_name: null, error: 'Twilio not configured' };
};
