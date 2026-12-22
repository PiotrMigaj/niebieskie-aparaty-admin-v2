import { z } from 'zod'

export const CreateGallerySchema = z.object({
  username: z.string().min(1, { message: 'Username is required' }),
  eventId: z.string().min(1),
  eventTitle: z.string().min(1),
})

export type CreateGalleryInput = z.infer<typeof CreateGallerySchema>

export const GalleryUploadUrlsSchema = z.object({
  files: z
    .array(
      z.object({
        filename: z.string().min(1),
        contentType: z.string().min(1),
        size: z.number().int().positive(),
      }),
    )
    .min(1)
    .max(2000),
})

export type GalleryUploadUrlsInput = z.infer<typeof GalleryUploadUrlsSchema>

export const GalleryFinalizeUploadSchema = z.object({
  totalPhotos: z.number().int().min(0),
})

export type GalleryFinalizeUploadInput = z.infer<typeof GalleryFinalizeUploadSchema>

export const GalleryTokenCreateSchema = z.object({
  validDays: z
    .number({ message: 'validDays must be a number' })
    .int({ message: 'validDays must be a whole number' })
    .min(1, { message: 'validDays must be at least 1' })
    .max(3650, { message: 'validDays must be at most 3650' }),
})

export type GalleryTokenCreateInput = z.infer<typeof GalleryTokenCreateSchema>

export const GalleryTokenExtendSchema = z.object({
  days: z
    .number({ message: 'days must be a number' })
    .int({ message: 'days must be a whole number' })
    .min(1, { message: 'days must be at least 1' })
    .max(3650, { message: 'days must be at most 3650' }),
})

export type GalleryTokenExtendInput = z.infer<typeof GalleryTokenExtendSchema>
