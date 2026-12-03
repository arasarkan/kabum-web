import { defineConfig } from 'vite';
import basicSsl from '@vitejs/plugin-basic-ssl';

// Motion and microphone only work on secure pages, so phones on the network need HTTPS.
export default defineConfig(({ mode }) => ({
  base: './',
  plugins: mode === 'phone' ? [basicSsl()] : [],
}));
