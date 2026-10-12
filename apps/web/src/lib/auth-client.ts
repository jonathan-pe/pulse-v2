import { createAuthClient } from 'better-auth/react'
import { emailOTPClient, oneTapClient } from 'better-auth/client/plugins'

// No baseURL: the dev proxy and prod rewrite both serve the API same-origin.
export const authClient = createAuthClient({
  plugins: [
    emailOTPClient(),
    oneTapClient({
      clientId: import.meta.env.VITE_GOOGLE_CLIENT_ID,
    }),
  ],
})
