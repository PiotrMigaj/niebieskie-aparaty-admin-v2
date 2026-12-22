export default defineNuxtConfig({
  runtimeConfig: {
    galleryUploadBucketName: '',
    galleryFinalizeQueueUrl: '',
    // Public gallery origin used to build client token links (env NUXT_GALLERY_PUBLIC_URL).
    galleryPublicUrl: 'https://gallery.niebieskie-aparaty.pl',
  },
})
