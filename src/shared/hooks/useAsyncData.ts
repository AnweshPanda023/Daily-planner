import { useCallback, useEffect, useState } from 'react'
import { getErrorMessage } from '@/shared/errors/AppError'
import { useDataRevisionStore } from '@/shared/stores/dataRevisionStore'

interface AsyncState<T> {
  data: T | null
  error: string | null
  loading: boolean
  reload: () => void
}

interface RequestState {
  revision: number
  reloadToken: number
  deps: ReadonlyArray<unknown>
  generation: number
}

function depsChanged(
  previous: ReadonlyArray<unknown>,
  next: ReadonlyArray<unknown>,
): boolean {
  if (previous.length !== next.length) return true
  return next.some((value, index) => !Object.is(value, previous[index]))
}

export function useAsyncData<T>(
  loader: () => Promise<T>,
  deps: ReadonlyArray<unknown>,
): AsyncState<T> {
  const revision = useDataRevisionStore((state) => state.revision)
  const [data, setData] = useState<T | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [settledGeneration, setSettledGeneration] = useState(0)
  const [reloadToken, setReloadToken] = useState(0)
  const [request, setRequest] = useState<RequestState>({
    revision,
    reloadToken,
    deps,
    generation: 1,
  })

  const inputsChanged =
    request.revision !== revision ||
    request.reloadToken !== reloadToken ||
    depsChanged(request.deps, deps)

  if (inputsChanged) {
    setRequest({
      revision,
      reloadToken,
      deps,
      generation: request.generation + 1,
    })
  }

  const generation = request.generation

  const reload = useCallback(() => {
    setReloadToken((value) => value + 1)
  }, [])

  useEffect(() => {
    let cancelled = false
    loader()
      .then((value) => {
        if (!cancelled) {
          setData(value)
          setError(null)
          setSettledGeneration(generation)
        }
      })
      .catch((caught: unknown) => {
        if (!cancelled) {
          setError(getErrorMessage(caught))
          setSettledGeneration(generation)
        }
      })

    return () => {
      cancelled = true
    }
    // The loader is recreated by callers; generation covers deps and persistence.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [generation])

  return {
    data,
    error,
    loading: inputsChanged || settledGeneration !== generation,
    reload,
  }
}
