import { GalleryTokenExtendSchema } from '../../../../../../shared/types/schemas'
import { galleryTokenRepository } from '../../../../../repository/galleryTokenRepository'
import { requireGalleryToken, withGalleryTokenUrl } from '../../../../../utils/galleryTokenAccess'

export default defineEventHandler(async (event) => {
  const username = getRouterParam(event, 'username')!
  const eventId = getRouterParam(event, 'eventId')!
  const body = await readValidatedBody(event, (b) => GalleryTokenExtendSchema.parse(b))

  const token = await requireGalleryToken(username, eventId)
  if (token.status === 'revoked') {
    throw createError({ statusCode: 409, message: 'Token is revoked — restore it before extending' })
  }
  return withGalleryTokenUrl(await galleryTokenRepository.extend(token, body.days))
})
