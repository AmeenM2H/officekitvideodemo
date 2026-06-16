export const CLOUDINARY_CLOUD_NAME =
  import.meta.env.VITE_CLOUDINARY_CLOUD_NAME || 'daeazz1iq';

export const CLOUDINARY_UPLOAD_PRESET =
  import.meta.env.VITE_CLOUDINARY_UPLOAD_PRESET || 'ml_default';

const CHUNK_THRESHOLD_BYTES = 100 * 1024 * 1024;
const CHUNK_SIZE = 20 * 1024 * 1024;

/** Auto poster from first video frame (no separate image upload needed). */
export function thumbnailFromVideoUrl(videoUrl: string): string {
  if (!videoUrl?.includes('res.cloudinary.com')) return '';
  return videoUrl
    .replace(/\/video\/upload\/(v\d+\/)?/, '/video/upload/so_0,w_800,h_450,c_fill,f_auto/$1')
    .replace(/\.[^/.]+$/, '.jpg');
}

export async function uploadToCloudinary(
  file: File | string | Blob,
  resourceType: 'image' | 'video' | 'auto' = 'auto',
  onProgress?: (progress: number) => void
): Promise<string> {
  if (!CLOUDINARY_CLOUD_NAME || !CLOUDINARY_UPLOAD_PRESET) {
    throw new Error(
      'Cloudinary is not configured. Set VITE_CLOUDINARY_CLOUD_NAME and VITE_CLOUDINARY_UPLOAD_PRESET in .env'
    );
  }

  const url = `https://api.cloudinary.com/v1_1/${CLOUDINARY_CLOUD_NAME}/${resourceType}/upload`;
  const isFileOrBlob = file instanceof Blob || file instanceof File;
  const fileSize = isFileOrBlob ? (file as File).size : 0;
  const useChunked = isFileOrBlob && fileSize > CHUNK_THRESHOLD_BYTES;

  if (useChunked) {
    return uploadChunked(file as File, url, onProgress);
  }

  const formData = new FormData();
  formData.append('file', file);
  formData.append('upload_preset', CLOUDINARY_UPLOAD_PRESET);
  formData.append('folder', 'officekit_videos');

  if (resourceType === 'video') {
    formData.append('resource_type', 'video');
  }

  return xhrUpload(url, formData, onProgress);
}

function uploadChunked(
  file: File,
  url: string,
  onProgress?: (progress: number) => void
): Promise<string> {
  return new Promise((resolve, reject) => {
    const uniqueUploadId = `${Date.now()}-${Math.random().toString(36).slice(2)}`;
    const totalSize = file.size;
    let start = 0;

    const uploadNextChunk = () => {
      const end = Math.min(start + CHUNK_SIZE, totalSize);
      const chunk = file.slice(start, end);

      const formData = new FormData();
      formData.append('file', chunk);
      formData.append('upload_preset', CLOUDINARY_UPLOAD_PRESET);
      formData.append('folder', 'officekit_videos');
      formData.append('resource_type', 'video');

      const xhr = new XMLHttpRequest();
      xhr.open('POST', url, true);
      xhr.setRequestHeader('X-Unique-Upload-Id', uniqueUploadId);
      xhr.setRequestHeader('Content-Range', `bytes ${start}-${end - 1}/${totalSize}`);

      xhr.upload.onprogress = (e) => {
        if (e.lengthComputable && onProgress) {
          onProgress(Math.round(((start + e.loaded) / totalSize) * 100));
        }
      };

      xhr.onload = () => {
        if (xhr.status >= 200 && xhr.status < 300) {
          if (end >= totalSize) {
            try {
              const response = JSON.parse(xhr.responseText);
              resolve(response.secure_url);
            } catch {
              reject(new Error('Invalid JSON response from Cloudinary'));
            }
          } else {
            start = end;
            uploadNextChunk();
          }
        } else {
          reject(parseCloudinaryError(xhr));
        }
      };

      xhr.onerror = () => reject(new Error('Network error during upload'));
      xhr.send(formData);
    };

    uploadNextChunk();
  });
}

function xhrUpload(
  url: string,
  formData: FormData,
  onProgress?: (progress: number) => void
): Promise<string> {
  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open('POST', url, true);
    xhr.timeout = 30 * 60 * 1000;

    xhr.upload.onprogress = (e) => {
      if (e.lengthComputable && onProgress) {
        onProgress(Math.round((e.loaded / e.total) * 100));
      }
    };

    xhr.onload = () => {
      if (xhr.status >= 200 && xhr.status < 300) {
        try {
          const response = JSON.parse(xhr.responseText);
          resolve(response.secure_url);
        } catch {
          reject(new Error('Invalid JSON response from Cloudinary'));
        }
      } else {
        reject(parseCloudinaryError(xhr));
      }
    };

    xhr.onerror = () => reject(new Error('Network error during upload'));
    xhr.ontimeout = () => reject(new Error('Upload timed out — try a smaller file or check your connection'));
    xhr.send(formData);
  });
}

function parseCloudinaryError(xhr: XMLHttpRequest): Error {
  try {
    const response = JSON.parse(xhr.responseText);
    const message = response.error?.message || 'Upload failed';
    if (message.toLowerCase().includes('preset')) {
      return new Error(
        `Upload preset "${CLOUDINARY_UPLOAD_PRESET}" not found. In Cloudinary → Settings → Upload → Add preset, set name to "${CLOUDINARY_UPLOAD_PRESET}", signing mode to Unsigned, then click Save.`
      );
    }
    return new Error(message);
  } catch {
    return new Error(`Upload failed with status ${xhr.status}`);
  }
}

export function getCloudinaryVideoUrl(url: string): string {
  if (!url || !url.includes('res.cloudinary.com')) return url;
  return url.replace('/upload/', '/upload/q_auto,f_auto/');
}
