import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  build: {
    rolldownOptions: {
      output: {
        // Level metadata loads up front (the map, routing and progress need it). Quiz questions for
        // the newer tracks live in *.quiz.ts files and load on demand, one chunk per track.
        codeSplitting: {
          groups: [
            ...['ds', 'java', 'sd', 'spring', 'db'].map((t) => ({
              name: `quiz-${t}`,
              test: new RegExp(`src[\\\\/]data[\\\\/]${t}[\\\\/][^\\\\/]+\\.quiz\\.ts$`),
              priority: 2,
            })),
            { name: 'levels', test: /src[\\/]data[\\/](?!.*\.quiz\.ts$)/, priority: 1 },
            { name: 'react', test: /node_modules[\\/](react|react-dom|scheduler)[\\/]/ },
          ],
        },
      },
    },
    // Chunks are mostly text and gzip to about a third. A track's quiz chunk past this
    // means it's time to split that track's chunk by module.
    chunkSizeWarningLimit: 600,
  },
})
