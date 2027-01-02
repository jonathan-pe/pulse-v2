import { useQueryClient } from '@tanstack/react-query'
import { useRouter } from '@tanstack/react-router'
import { authClient } from '@/lib/auth-client'

export function useAuth() {
  const { data, isPending } = authClient.useSession()
  const queryClient = useQueryClient()
  const router = useRouter()

  async function signOut() {
    const { error } = await authClient.signOut()
    if (error) return
    // Leaves signed-in pages first, then drops cached responses that hold this user's picks.
    await router.invalidate()
    await queryClient.resetQueries()
  }

  return { user: data?.user ?? null, isPending, signOut }
}
