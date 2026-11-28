import react from '@vitejs/plugin-react'
import { defineConfig, loadEnv } from 'vite'

// npm start honours HOST and PORT. The API URL may come as VITE_API_BASE_URL, API_BASE_URL or REACT_APP_API_BASE_URL.
export default defineConfig(({ mode }) => {
  const file = loadEnv(mode, process.cwd(), '')
  const env = { ...file, ...process.env }
  // Shell variables beat the .env file; within each, VITE_ beats API_ beats REACT_APP_.
  const names = ['VITE_API_BASE_URL', 'API_BASE_URL', 'REACT_APP_API_BASE_URL']
  const apiBase = names.map((n) => process.env[n]).find(Boolean) || names.map((n) => file[n]).find(Boolean)
  const server = { host: env.HOST || 'localhost', port: Number(env.PORT) || 5173, strictPort: true }
  return {
    plugins: [react()],
    define: apiBase ? { 'import.meta.env.VITE_API_BASE_URL': JSON.stringify(apiBase) } : {},
    server,
    preview: server,
  }
})
