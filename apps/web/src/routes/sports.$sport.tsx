import { createFileRoute, notFound, Outlet } from '@tanstack/react-router'
import { isSportId } from '@/lib/sports'

export const Route = createFileRoute('/sports/$sport')({
  beforeLoad: ({ params }) => {
    if (!isSportId(params.sport)) {
      throw notFound()
    }
  },
  component: () => <Outlet />,
})
