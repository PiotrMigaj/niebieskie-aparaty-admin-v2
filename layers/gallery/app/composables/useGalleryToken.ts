import type { GalleryTokenWithUrl } from '#layers/gallery/shared/types/types'

/** The event's gallery access token; a 404 (no token yet) leaves `data` null with `error` set. */
export function useGalleryToken(username: string, eventId: string) {
  return useFetch<GalleryTokenWithUrl>(`/api/galleries/${username}/${eventId}/token`, {
    key: `gallery-token-${username}-${eventId}`,
    lazy: true,
  })
}
