import axios from 'axios';

// Base API URL with fallback
const API_BASE_URL = import.meta.env.VITE_API_URL || '/api';

export const api = axios.create({
  baseURL: API_BASE_URL,
  timeout: 60000, // 60s timeout for large uploads
  headers: {
    'Accept': 'application/json'
  }
});

/**
 * Upload a file with optional expiryHours and optional custom 6-digit File ID
 * @param {File} file 
 * @param {number} expiryHours 
 * @param {string} customFileId
 * @param {Function} onProgress 
 */
export const uploadFileApi = async (file, expiryHours, customFileId, onProgress) => {
  const formData = new FormData();
  formData.append('file', file);
  if (expiryHours) {
    formData.append('expiryHours', expiryHours);
  }
  if (customFileId && customFileId.trim()) {
    formData.append('customFileId', customFileId.trim());
  }

  const response = await api.post('/files/upload', formData, {
    headers: {
      'Content-Type': 'multipart/form-data'
    },
    onUploadProgress: (progressEvent) => {
      if (progressEvent.total && onProgress) {
        const percentCompleted = Math.round((progressEvent.loaded * 100) / progressEvent.total);
        onProgress(percentCompleted);
      }
    }
  });

  return response.data;
};

/**
 * Fetch file metadata (unauthenticated info endpoint)
 * @param {string} fileId 
 */
export const getFileInfoApi = async (fileId) => {
  const response = await api.get(`/files/${fileId}/info`);
  return response.data;
};

/**
 * Check if a 6-digit File ID is available or already assigned
 * @param {string} fileId 
 */
export const checkFileIdApi = async (fileId) => {
  const response = await api.get(`/files/${fileId}/check`);
  return response.data;
};

/**
 * Verify / Access file directly
 * @param {string} fileId 
 */
export const verifyPasswordApi = async (fileId) => {
  const response = await api.post(`/files/${fileId}/verify`, {});
  return response.data;
};

/**
 * Generate stream URL (direct 6-digit access)
 * @param {string} fileId 
 */
export const getStreamUrl = (fileId) => {
  return `${API_BASE_URL}/files/${fileId}/stream`;
};

/**
 * Generate download URL (direct 6-digit access)
 * @param {string} fileId 
 */
export const getDownloadUrl = (fileId) => {
  return `${API_BASE_URL}/files/${fileId}/download`;
};

export default api;
