import { galleryTokenRepository } from '../repository/galleryTokenRepository'
import type { GalleryToken, GalleryTokenWithUrl } from '../../shared/types/types'

/** Loads the event's token and 404s when missing or owned by another username (IDOR guard). */
export async function requireGalleryToken(username: string, eventId: string): Promise<GalleryToken> {
  const token = await galleryTokenRepository.findByEventId(eventId)
  if (!token || token.username !== username) {
    throw createError({ statusCode: 404, message: 'Token not found' })
  }
  return token
}

export function withGalleryTokenUrl(token: GalleryToken): GalleryTokenWithUrl {
  const base = useRuntimeConfig().galleryPublicUrl.replace(/\/+$/, '')
  return { ...token, url: `${base}/?tokenId=${encodeURIComponent(token.tokenId)}` }
}
