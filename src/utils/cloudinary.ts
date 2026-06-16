export const CLOUDINARY_CLOUD_NAME =
  import.meta.env.VITE_CLOUDINARY_CLOUD_NAME || 'daeazz1iq';

export const CLOUDINARY_UPLOAD_PRESET =
  import.meta.env.VITE_CLOUDINARY_UPLOAD_PRESET || 'officekit_unsigned';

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
  const CHUNK_SIZE = 10 * 1024 * 1024;
  const isFileOrBlob = file instanceof Blob || file instanceof File;

  if (isFileOrBlob && (file as File).size > CHUNK_SIZE) {
    return new Promise((resolve, reject) => {
      const uniqueUploadId = Math.random().toString(36).substring(2) + Date.now().toString(36);
      const totalSize = (file as File).size;
      let start = 0;

      const uploadNextChunk = () => {
        const end = Math.min(start + CHUNK_SIZE, totalSize);
        const chunk = (file as File).slice(start, end);

        const formData = new FormData();
        formData.append('file', chunk);
        formData.append('upload_preset', CLOUDINARY_UPLOAD_PRESET);
        formData.append('folder', 'officekit_videos');

        const xhr = new XMLHttpRequest();
        xhr.open('POST', url, true);
        xhr.setRequestHeader('X-Unique-Upload-Id', uniqueUploadId);
        xhr.setRequestHeader('Content-Range', `bytes ${start}-${end - 1}/${totalSize}`);

        xhr.upload.onprogress = (e) => {
          if (e.lengthComputable && onProgress) {
            const loadedSoFar = start + e.loaded;
            onProgress(Math.round((loadedSoFar / totalSize) * 100));
          }
        };

        xhr.onload = () => {
          if (xhr.status >= 200 && xhr.status < 300) {
            if (end === totalSize) {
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
            try {
              const response = JSON.parse(xhr.responseText);
              reject(new Error(response.error?.message || 'Upload failed'));
            } catch {
              reject(new Error(`Upload failed with status ${xhr.status}`));
            }
          }
        };

        xhr.onerror = () => reject(new Error('Network error during chunk upload'));
        xhr.send(formData);
      };

      uploadNextChunk();
    });
  }

  const formData = new FormData();
  formData.append('file', file);
  formData.append('upload_preset', CLOUDINARY_UPLOAD_PRESET);
  formData.append('folder', 'officekit_videos');

  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open('POST', url, true);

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
        try {
          const response = JSON.parse(xhr.responseText);
          reject(new Error(response.error?.message || 'Upload failed'));
        } catch {
          reject(new Error(`Upload failed with status ${xhr.status}`));
        }
      }
    };

    xhr.onerror = () => reject(new Error('Network error during upload'));
    xhr.send(formData);
  });
}

export function getCloudinaryVideoUrl(url: string): string {
  if (!url || !url.includes('res.cloudinary.com')) return url;
  return url.replace('/upload/', '/upload/q_auto,f_auto/');
}
