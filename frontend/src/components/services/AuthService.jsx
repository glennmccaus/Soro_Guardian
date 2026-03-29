/**
 * AuthService - Authentication abstraction layer
 * 
 * PURPOSE: Isolate Base44 auth dependencies for future migration
 * MIGRATION: Replace base44.auth calls with Firebase Auth
 */

import { base44 } from "@/api/base44Client";

class AuthService {
  /**
   * Get current authenticated user
   * @returns {Promise<Object|null>} User object or null if not authenticated
   */
  async getCurrentUser() {
    try {
      return await base44.auth.me();
    } catch (error) {
      console.error("Auth error:", error);
      return null;
    }
  }

  /**
   * Check if user is authenticated
   * @returns {Promise<boolean>}
   */
  async isAuthenticated() {
    return await base44.auth.isAuthenticated();
  }

  /**
   * Update current user data
   * @param {Object} data - User data to update
   * @returns {Promise<Object>}
   */
  async updateCurrentUser(data) {
    return await base44.auth.updateMe(data);
  }

  /**
   * Logout user
   * @param {string} [redirectUrl] - Optional redirect URL after logout
   */
  logout(redirectUrl) {
    base44.auth.logout(redirectUrl);
  }

  /**
   * Redirect to login page
   * @param {string} [nextUrl] - URL to redirect to after login
   */
  redirectToLogin(nextUrl) {
    base44.auth.redirectToLogin(nextUrl);
  }

  /**
   * Invite a user to the app
   * @param {string} email - User email
   * @param {string} role - User role (admin|user)
   * @returns {Promise<Object>}
   */
  async inviteUser(email, role) {
    return await base44.users.inviteUser(email, role);
  }
}

export default new AuthService();