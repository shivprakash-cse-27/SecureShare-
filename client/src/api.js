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
 * Upload a file with password, optional expiryHours, and optional custom 6-digit File ID
 * @param {File} file 
 * @param {string} password 
 * @param {number} expiryHours 
 * @param {string} customFileId
 * @param {Function} onProgress 
 */
export const uploadFileApi = async (file, password, expiryHours, customFileId, onProgress) => {
  const formData = new FormData();
  formData.append('file', file);
  formData.append('password', password);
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
 * Verify password to unlock file and obtain JWT
 * @param {string} fileId 
 * @param {string} password 
 */
export const verifyPasswordApi = async (fileId, password) => {
  const response = await api.post(`/files/${fileId}/verify`, { password });
  return response.data;
};

/**
 * Generate stream URL with query token
 * @param {string} fileId 
 * @param {string} token 
 */
export const getStreamUrl = (fileId, token) => {
  return `${API_BASE_URL}/files/${fileId}/stream?token=${encodeURIComponent(token)}`;
};

/**
 * Generate download URL with query token
 * @param {string} fileId 
 * @param {string} token 
 */
export const getDownloadUrl = (fileId, token) => {
  return `${API_BASE_URL}/files/${fileId}/download?token=${encodeURIComponent(token)}`;
};

export default api;
