// Limits on images attached to messages, shared by the browser and the server.

/** Largest image file a founder can attach, as picked and as uploaded. */
export const MAX_IMAGE_BYTES = 5 * 1024 * 1024;
export const MAX_IMAGE_MB = MAX_IMAGE_BYTES / 1024 / 1024;

/** Images per interview message or panel question. */
export const MAX_IMAGES = 4;
