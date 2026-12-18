import { AxiosError } from "axios"

type ApiErrorData = {
  detail?: unknown
}

function extractErrorMessage(err: Error): string {
  if (err instanceof AxiosError) {
    const errDetail = (err.response?.data as ApiErrorData | undefined)?.detail
    if (Array.isArray(errDetail) && errDetail.length > 0) {
      const first: unknown = errDetail[0]
      if (
        first &&
        typeof first === "object" &&
        "msg" in first &&
        typeof first.msg === "string"
      ) {
        return first.msg
      }
    }
    if (typeof errDetail === "string") {
      return errDetail
    }
    return err.message
  }
  return "Une erreur est survenue."
}

export const handleError = function (this: (msg: string) => void, err: Error) {
  this(extractErrorMessage(err))
}
