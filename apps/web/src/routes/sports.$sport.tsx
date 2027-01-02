import { createFileRoute, notFound } from '@tanstack/react-router'
import { findSport } from '@pulse/shared'

export const Route = createFileRoute('/sports/$sport')({
  beforeLoad: ({ params }) => {
    if (!findSport(params.sport)) throw notFound()
  },
})
