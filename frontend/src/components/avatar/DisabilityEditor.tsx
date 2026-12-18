import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
import { isAxiosError } from "axios"
import { Plus } from "lucide-react"
import { useState } from "react"
import { type BodyPart, BodypartsService } from "@/client"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog"

function SelectionForm({
  parts,
  initial,
  busy,
  onSave,
}: {
  parts: BodyPart[]
  initial: number[]
  busy: boolean
  onSave: (ids: number[]) => void
}) {
  const [selected, setSelected] = useState(initial)
  const available = parts.filter(
    (part): part is BodyPart & { disability_id: number } =>
      typeof part.disability_id === "number" &&
      Number.isInteger(part.disability_id) &&
      part.disability_id >= 0 &&
      part.disability_id <= 100,
  )
  return (
    <form
      className="space-y-3"
      onSubmit={(event) => {
        event.preventDefault()
        if (!busy) onSave(selected)
      }}
    >
      <p className="text-xs text-[#52525b]">
        Choisis les zones à ménager. Plusieurs choix possibles. Aucun diagnostic
        ni texte médical n'est demandé.
      </p>
      <div className="max-h-[34dvh] space-y-2 overflow-y-auto">
        {available.map((part) => (
          <label
            key={part.disability_id}
            className="flex cursor-pointer items-center gap-3 rounded-xl border border-[#ded9ef] bg-white p-3 text-sm"
          >
            <input
              type="checkbox"
              disabled={busy}
              checked={selected.includes(part.disability_id)}
              onChange={(event) => {
                setSelected((old) =>
                  event.target.checked
                    ? [...old, part.disability_id]
                    : old.filter((id) => id !== part.disability_id),
                )
              }}
              className="h-4 w-4 accent-[#5a4fcf]"
            />
            <span>{part.name}</span>
          </label>
        ))}
        {available.length === 0 && (
          <p className="text-sm">Aucune zone disponible dans le catalogue.</p>
        )}
      </div>
      <p className="text-xs text-[#52525b]">
        Les choix sont facultatifs, enregistrés sur ton compte et utilisés pour
        préparer les prochaines séances. Ils ne sont pas affichés aux autres
        participants. Une séance déjà lancée ne change pas.
      </p>
      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          disabled={busy}
          onClick={() => setSelected([])}
          className="flex-1 rounded-xl border border-[#c7c4e8] px-3 py-2.5 text-xs font-bold text-[#4840a8] disabled:opacity-50"
        >
          Tout retirer
        </button>
        <button
          type="submit"
          disabled={busy}
          className="flex-1 rounded-xl bg-[#5a4fcf] px-3 py-2.5 text-xs font-bold text-white disabled:opacity-50"
        >
          {busy ? "Enregistrement…" : "Enregistrer"}
        </button>
      </div>
    </form>
  )
}

export function DisabilityEditor({ userId }: { userId: string | undefined }) {
  const [open, setOpen] = useState(false)
  const [notice, setNotice] = useState("")
  const queryClient = useQueryClient()
  const selectionKey = ["disabilities", "me", userId] as const
  const catalog = useQuery({
    queryKey: ["bodyparts", "catalog"],
    queryFn: async ({ signal }) =>
      (await BodypartsService.readBodyparts({ signal })).data,
    enabled: open && !!userId,
    staleTime: Infinity,
    refetchOnWindowFocus: false,
  })
  const selection = useQuery({
    queryKey: selectionKey,
    queryFn: async ({ signal }) =>
      (await BodypartsService.readMyDisabilities({ signal })).data,
    enabled: open && !!userId,
    staleTime: 0,
    refetchOnWindowFocus: false,
    refetchOnReconnect: false,
  })
  const save = useMutation({
    mutationFn: async (ids: number[]) => {
      const token = localStorage.getItem("access_token")
      if (!token || !userId) throw new Error("Session absente")
      const { data } = await BodypartsService.updateMyDisabilities({
        body: { disability_ids: ids },
      })
      return { data, token }
    },
    onSuccess: async ({ data, token }) => {
      if (localStorage.getItem("access_token") !== token) return
      await queryClient.cancelQueries({ queryKey: selectionKey })
      if (localStorage.getItem("access_token") !== token) return
      queryClient.setQueryData(selectionKey, data)
      setNotice("Adaptations enregistrées.")
      setOpen(false)
    },
    retry: false,
  })
  const loading = catalog.isFetching || selection.isFetching
  const failed = catalog.isError || selection.isError
  return (
    <div className="mt-4">
      <Dialog
        open={open}
        onOpenChange={(next) => {
          if (save.isPending) return
          if (next) {
            save.reset()
            setNotice("")
          }
          setOpen(next)
        }}
      >
        <DialogTrigger asChild>
          <button
            type="button"
            disabled={!userId}
            className="inline-flex w-fit items-center justify-center gap-2 whitespace-nowrap rounded-xl bg-[#fbe4ee] px-3 py-2.5 text-sm font-bold text-[#1e1b2e] disabled:opacity-50"
          >
            <Plus className="h-4 w-4" aria-hidden="true" /> Ajouter un handicap
          </button>
        </DialogTrigger>
        <DialogContent
          showCloseButton={!save.isPending}
          className="max-h-[90dvh] overflow-y-auto rounded-3xl bg-[#f4f4f5] text-[#1e1b2e]"
          onEscapeKeyDown={(event) => {
            if (save.isPending) event.preventDefault()
          }}
          onInteractOutside={(event) => {
            if (save.isPending) event.preventDefault()
          }}
        >
          <DialogTitle>Adapter mes mouvements</DialogTitle>
          <DialogDescription>
            Indique uniquement les zones que tu souhaites ménager.
          </DialogDescription>
          {save.isError && (
            <p
              role="alert"
              className="rounded-xl bg-red-50 p-3 text-xs text-red-800"
            >
              {isAxiosError(save.error) && save.error.response?.status === 422
                ? "Une zone n'est plus disponible. Ferme puis rouvre cette fenêtre."
                : "Enregistrement non confirmé. Tu peux réessayer ou fermer puis rouvrir pour vérifier tes choix."}
            </p>
          )}
          {loading ? (
            <p role="status" className="text-sm">
              Chargement…
            </p>
          ) : failed ? (
            <div className="space-y-2">
              <p role="alert" className="text-sm">
                Impossible de récupérer les adaptations.
              </p>
              <button
                type="button"
                className="text-sm font-bold text-[#4840a8]"
                onClick={() => {
                  void catalog.refetch()
                  void selection.refetch()
                }}
              >
                Réessayer
              </button>
            </div>
          ) : catalog.data && selection.data ? (
            <SelectionForm
              parts={catalog.data}
              initial={selection.data.disability_ids}
              busy={save.isPending}
              onSave={(ids) => save.mutate(ids)}
            />
          ) : null}
        </DialogContent>
      </Dialog>
      {notice && (
        <p
          role="status"
          className="mt-2 text-center text-xs font-medium text-[#4840a8]"
        >
          {notice}
        </p>
      )}
    </div>
  )
}
