import React, { useEffect } from 'react';

/**
 * OAuth Callback Handler
 * 
 * Receives OAuth tokens from Google and sends them back to the parent window.
 * This page is opened in a popup during OAuth flow.
 */
export default function OAuthCallback() {
  useEffect(() => {
    // Extract access token from URL hash
    const hash = window.location.hash.substring(1);
    const params = new URLSearchParams(hash);
    const accessToken = params.get('access_token');

    if (accessToken && window.opener) {
      // Send token back to parent window
      window.opener.postMessage({
        type: 'google_fit_token',
        token: accessToken
      }, window.location.origin);

      // Close popup after sending token
      setTimeout(() => {
        window.close();
      }, 1000);
    }
  }, []);

  return (
    <div className="min-h-screen flex items-center justify-center bg-[rgb(10,14,39)]">
      <div className="text-center">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-500 mx-auto mb-4"></div>
        <p className="text-white">Authorization complete...</p>
        <p className="text-gray-400 text-sm mt-2">This window will close automatically</p>
      </div>
    </div>
  );
}