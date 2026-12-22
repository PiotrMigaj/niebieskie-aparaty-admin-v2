import { galleryTokenRepository } from '../../../../../repository/galleryTokenRepository'
import { requireGalleryToken } from '../../../../../utils/galleryTokenAccess'

export default defineEventHandler(async (event) => {
  const username = getRouterParam(event, 'username')!
  const eventId = getRouterParam(event, 'eventId')!
  const token = await requireGalleryToken(username, eventId)
  await galleryTokenRepository.delete(token)
  return { success: true }
})
