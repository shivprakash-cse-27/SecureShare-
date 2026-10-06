/**
 * Determines file preview kind and metadata based on filename and MIME type.
 * @param {string} filename 
 * @param {string} mimeType 
 * @returns {{ kind: string, label: string, canPreview: boolean, color: string }}
 */
export function getFileKind(filename = '', mimeType = '') {
  const ext = filename.split('.').pop().toLowerCase();
  const mime = (mimeType || '').toLowerCase();

  // 1. PDF
  if (ext === 'pdf' || mime === 'application/pdf') {
    return { kind: 'pdf', label: 'PDF Document', canPreview: true, color: 'text-red-500 bg-red-50 dark:bg-red-950/40' };
  }

  // 2. Images
  const imageExts = ['jpg', 'jpeg', 'png', 'gif', 'webp', 'svg', 'bmp', 'ico'];
  if (imageExts.includes(ext) || mime.startsWith('image/')) {
    return { kind: 'image', label: 'Image', canPreview: true, color: 'text-purple-500 bg-purple-50 dark:bg-purple-950/40' };
  }

  // 3. Video
  const videoExts = ['mp4', 'webm', 'mov', 'ogg', 'mkv'];
  if (videoExts.includes(ext) || mime.startsWith('video/')) {
    return { kind: 'video', label: 'Video', canPreview: true, color: 'text-pink-500 bg-pink-50 dark:bg-pink-950/40' };
  }

  // 4. Audio
  const audioExts = ['mp3', 'wav', 'ogg', 'm4a', 'aac', 'flac'];
  if (audioExts.includes(ext) || mime.startsWith('audio/')) {
    return { kind: 'audio', label: 'Audio', canPreview: true, color: 'text-amber-500 bg-amber-50 dark:bg-amber-950/40' };
  }

  // 5. Excel & Spreadsheets
  const excelExts = ['xlsx', 'xls', 'csv'];
  if (
    excelExts.includes(ext) ||
    mime.includes('spreadsheet') ||
    mime.includes('excel') ||
    mime === 'text/csv'
  ) {
    return { kind: 'excel', label: 'Spreadsheet', canPreview: true, color: 'text-emerald-500 bg-emerald-50 dark:bg-emerald-950/40' };
  }

  // 6. Word Documents
  if (
    ext === 'docx' ||
    mime === 'application/vnd.openxmlformats-officedocument.wordprocessingml.document'
  ) {
    return { kind: 'docx', label: 'Word Document', canPreview: true, color: 'text-blue-500 bg-blue-50 dark:bg-blue-950/40' };
  }

  // 7. Plain Text / Markdown / Code
  const textExts = ['txt', 'text', 'md', 'log', 'ini', 'conf'];
  if (textExts.includes(ext) || mime.startsWith('text/plain')) {
    return { kind: 'text', label: 'Text Document', canPreview: true, color: 'text-cyan-500 bg-cyan-50 dark:bg-cyan-950/40' };
  }

  // 8. PowerPoint Presentations
  const pptExts = ['pptx', 'ppt', 'ppsx', 'odp'];
  if (
    pptExts.includes(ext) ||
    mime.includes('presentation') ||
    mime.includes('powerpoint')
  ) {
    return {
      kind: 'pptx',
      label: 'PowerPoint Presentation',
      canPreview: true,
      color: 'text-orange-500 bg-orange-50 dark:bg-orange-950/40'
    };
  }

  // 9. Unsupported preview types (ZIP, RAR, Archives, Binaries, etc.)
  let fallbackLabel = `${ext.toUpperCase()} File`;
  if (['zip', 'rar', '7z', 'tar', 'gz'].includes(ext)) fallbackLabel = 'Archive / Zip';
  if (['exe', 'msi', 'apk', 'dmg'].includes(ext)) fallbackLabel = 'Application Package';

  return {
    kind: 'unsupported',
    label: fallbackLabel,
    canPreview: false,
    color: 'text-slate-500 bg-slate-100 dark:bg-slate-800'
  };
}

export default getFileKind;
