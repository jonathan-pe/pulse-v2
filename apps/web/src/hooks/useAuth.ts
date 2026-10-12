import { authClient } from '../lib/auth-client'

export function useAuth() {
  const { data, isPending, error, refetch } = authClient.useSession()

  return {
    user: data?.user ?? null,
    session: data?.session ?? null,
    isPending,
    error,
    refetch,
    signIn: authClient.signIn,
    signUp: authClient.signUp,
    signOut: authClient.signOut,
    oneTap: authClient.oneTap,
  }
}
