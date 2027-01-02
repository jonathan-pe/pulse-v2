import type { ReactNode } from 'react'
import { Link, type ErrorComponentProps } from '@tanstack/react-router'
import { Button, buttonVariants } from '@/components/ui/button'

function Fallback({ title, message, children }: { title: string; message: string; children: ReactNode }) {
  return (
    <div className="flex flex-col items-center justify-center gap-3 px-4 py-24 text-center">
      <h1 className="my-0 text-lg font-semibold">{title}</h1>
      <p className="max-w-sm text-sm text-muted-foreground">{message}</p>
      {children}
    </div>
  )
}

export function RouteError({ error, reset }: ErrorComponentProps) {
  return (
    <Fallback title="Something went wrong" message={error.message || 'An unexpected error occurred.'}>
      <Button onClick={reset}>Try again</Button>
    </Fallback>
  )
}

export function RouteNotFound() {
  return (
    <Fallback title="Page not found" message="There's nothing at this address.">
      <Link to="/" className={buttonVariants()}>
        See popular games
      </Link>
    </Fallback>
  )
}
