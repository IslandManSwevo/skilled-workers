import multer from 'multer';

export const proofUpload = multer({
  storage: multer.memoryStorage(),
  limits: {
    // Force mobile photo compression upstream; 3MB keeps bandwidth sane.
    fileSize: 3 * 1024 * 1024
  }
});
