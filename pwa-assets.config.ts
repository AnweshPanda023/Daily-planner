import {
  defineConfig,
  minimal2023Preset as preset,
} from '@vite-pwa/assets-generator/config'

export default defineConfig({
  headLinkOptions: {
    preset: '2023',
  },
  preset: {
    ...preset,
    maskable: {
      sizes: [512],
      padding: 0.3,
      resizeOptions: { background: '#0f766e' },
    },
    apple: {
      sizes: [180],
      padding: 0.3,
      resizeOptions: { background: '#0f766e' },
    },
  },
  images: ['public/logo.svg'],
})
