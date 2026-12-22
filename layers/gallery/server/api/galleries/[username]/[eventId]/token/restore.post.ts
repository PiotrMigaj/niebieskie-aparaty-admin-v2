import { galleryTokenRepository } from '../../../../../repository/galleryTokenRepository'
import { requireGalleryToken, withGalleryTokenUrl } from '../../../../../utils/galleryTokenAccess'

export default defineEventHandler(async (event) => {
  const username = getRouterParam(event, 'username')!
  const eventId = getRouterParam(event, 'eventId')!
  const token = await requireGalleryToken(username, eventId)
  if (token.status !== 'revoked') return withGalleryTokenUrl(token)
  return withGalleryTokenUrl(await galleryTokenRepository.setRevoked(token, false))
})
