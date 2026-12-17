import { useQuery } from "@tanstack/react-query"
import { useState } from "react"
import { PoliciesService } from "@/client"
import { settingsError } from "@/hooks/useSettings"

const options = {
  staleTime: Infinity,
  refetchOnWindowFocus: false,
  refetchOnReconnect: false,
  retry: false,
} as const
// Render plain text, never raw HTML from the server. Preserve the document's contents.
export function PoliciesPanel() {
  const [document, setDocument] = useState<"terms" | "privacy">("terms")
  const query = useQuery({
    queryKey: ["policies"],
    queryFn: async ({ signal }) =>
      (await PoliciesService.readPolicies({ signal })).data,
    ...options,
  })
  return (
    <div className="space-y-3">
      <p className="rounded-xl bg-amber-50 p-3 text-xs text-amber-900">
        Documents provisoires du prototype, à valider par l'établissement avant
        un déploiement public.
      </p>
      <div className="flex gap-2">
        {(
          [
            ["terms", "CGU"],
            ["privacy", "Confidentialité"],
          ] as const
        ).map(([id, label]) => (
          <button
            key={id}
            type="button"
            aria-pressed={document === id}
            onClick={() => setDocument(id)}
            className={`flex-1 rounded-xl p-3 text-xs font-bold ${document === id ? "bg-[#5a4fcf] text-white" : "bg-white text-[#4840a8]"}`}
          >
            {label}
          </button>
        ))}
      </div>
      {query.isPending && (
        <p role="status" className="text-sm">
          Chargement…
        </p>
      )}
      {query.isError && (
        <p
          role="alert"
          className="rounded-xl bg-red-50 p-3 text-sm text-red-700"
        >
          {settingsError(query.error)}{" "}
          <button
            type="button"
            className="underline"
            onClick={() => void query.refetch()}
          >
            Réessayer
          </button>
        </p>
      )}
      {query.data && (
        <article className="whitespace-pre-wrap break-words rounded-2xl bg-white p-4 text-sm leading-relaxed">
          {query.data[document]}
        </article>
      )}
    </div>
  )
}
