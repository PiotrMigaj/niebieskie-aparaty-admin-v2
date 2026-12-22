export interface Gallery {
  galleryId: string
  eventId: string
  username: string
  eventTitle: string
  isUploaded: boolean
  totalPhotos: number | null
  processedSuccessPhotos: number
  processedFailedPhotos: number
  uploadStartedAt: string | null
  uploadCompletedAt: string | null
  createdAt: Date
  updatedAt: Date
}

export type GalleryItemStatus = 'processed' | 'failed'

export interface GalleryItem {
  eventId: string
  username: string
  imageName: string
  originalFileName: string
  originalObjectKey: string
  webpObjectKey: string | null
  cloudFrontOriginalUrl: string
  cloudFrontWebpUrl: string
  width: number | null
  height: number | null
  compressedSize: number | null
  status: GalleryItemStatus
  failureReason: string | null
  processedAt: string
}

export type GalleryTokenStatus = 'active' | 'expired' | 'revoked'

export interface GalleryToken {
  tokenId: string
  eventId: string
  username: string
  /** `YYYY-MM-DD` — start of the validity window. */
  tokenCreatedAt: string
  tokenValidDays: number
  /** `YYYY-MM-DD` — last valid day, inclusive. */
  validUntil: string
  status: GalleryTokenStatus
  revokedAt: string | null
  createdAt: string
  updatedAt: string
}

/** GET response: the token plus the client link built server-side. */
export type GalleryTokenWithUrl = GalleryToken & { url: string }
