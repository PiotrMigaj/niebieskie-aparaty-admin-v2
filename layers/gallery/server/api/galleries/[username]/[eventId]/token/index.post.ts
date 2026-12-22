import { GalleryTokenCreateSchema } from '../../../../../../shared/types/schemas'
import { galleryTokenRepository } from '../../../../../repository/galleryTokenRepository'
import { withGalleryTokenUrl } from '../../../../../utils/galleryTokenAccess'

export default defineEventHandler(async (event) => {
  const username = getRouterParam(event, 'username')!
  const eventId = getRouterParam(event, 'eventId')!
  const body = await readValidatedBody(event, (b) => GalleryTokenCreateSchema.parse(b))

  const existing = await galleryTokenRepository.findByEventId(eventId)
  if (existing) {
    throw createError({ statusCode: 409, message: 'A token already exists for this gallery' })
  }

  return withGalleryTokenUrl(await galleryTokenRepository.create(username, eventId, body.validDays))
})
