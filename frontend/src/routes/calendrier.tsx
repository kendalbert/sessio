import { createFileRoute } from '@tanstack/react-router'

export const Route = createFileRoute('/calendrier')({
  component: RouteComponent,
})

function RouteComponent() {
  return <div>Hello "/calendrier"!</div>
}
