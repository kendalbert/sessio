import { createFileRoute } from "@tanstack/react-router"

export const Route = createFileRoute("/statistics")({
  component: StatisticsPage,
})

function StatisticsPage() {
  return (
    <div className="flex min-h-svh flex-col items-center justify-center bg-[#f4f4f5] p-6">
      <h1 className="text-2xl font-bold text-[#1e1b2e]">Statistiques</h1>
    </div>
  )
}