import { requireGalleryToken, withGalleryTokenUrl } from '../../../../../utils/galleryTokenAccess'

export default defineEventHandler(async (event) => {
  const username = getRouterParam(event, 'username')!
  const eventId = getRouterParam(event, 'eventId')!
  return withGalleryTokenUrl(await requireGalleryToken(username, eventId))
})
