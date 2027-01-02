import { useState } from 'react'
import { Button } from '@/components/ui/button'
import { authClient } from '@/lib/auth-client'

export function GoogleButton() {
  const [isPending, setIsPending] = useState(false)

  return (
    <Button
      type="button"
      variant="outline"
      className="w-full"
      disabled={isPending}
      onClick={async () => {
        setIsPending(true)
        const { error } = await authClient.signIn.social({ provider: 'google', callbackURL: '/' })
        if (error) setIsPending(false)
      }}
    >
      {isPending ? 'Redirecting…' : 'Continue with Google'}
    </Button>
  )
}
