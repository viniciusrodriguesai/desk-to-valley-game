import { defineConfig, loadEnv } from 'vite'
import { responderUrl } from './src/ui/responder'

// Only the validated public destination may enter the browser bundle.
export default defineConfig(({ mode }) => {
  const { DESK_FEEDBACK_URL } = loadEnv(mode, '.', 'DESK_FEEDBACK_URL')
  return { define: { 'import.meta.env.FEEDBACK_URL': JSON.stringify(responderUrl(DESK_FEEDBACK_URL)) } }
})
