/**
 * StorageService - File storage abstraction layer
 * 
 * PURPOSE: Isolate Base44 file storage dependencies
 * MIGRATION: Replace with Firebase Storage
 */

import { base44 } from "@/api/base44Client";

class StorageService {
  /**
   * Upload a public file
   * @param {File} file - File to upload
   * @returns {Promise<{file_url: string}>}
   */
  async uploadPublicFile(file) {
    return await base44.integrations.Core.UploadFile({ file });
  }

  /**
   * Upload a private file
   * @param {File} file - File to upload
   * @returns {Promise<{file_uri: string}>}
   */
  async uploadPrivateFile(file) {
    return await base44.integrations.Core.UploadPrivateFile({ file });
  }

  /**
   * Create signed URL for private file access
   * @param {string} fileUri - Private file URI
   * @param {number} expiresIn - Expiry time in seconds (default: 300)
   * @returns {Promise<{signed_url: string}>}
   */
  async createSignedUrl(fileUri, expiresIn = 300) {
    return await base44.integrations.Core.CreateFileSignedUrl({
      file_uri: fileUri,
      expires_in: expiresIn
    });
  }
}

export default new StorageService();