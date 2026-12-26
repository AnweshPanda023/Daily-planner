import { useEffect } from 'react'
import { bumpDataRevision } from '@/shared/stores/dataRevisionStore'
import { todayLocalDate } from '@/shared/utils/today'

export function useLocalDateChange(): void {
  useEffect(() => {
    let current = todayLocalDate()

    function checkDate() {
      const next = todayLocalDate()
      if (next === current) return
      current = next
      bumpDataRevision()
    }

    const id = window.setInterval(checkDate, 15_000)
    window.addEventListener('focus', checkDate)
    document.addEventListener('visibilitychange', checkDate)
    return () => {
      window.clearInterval(id)
      window.removeEventListener('focus', checkDate)
      document.removeEventListener('visibilitychange', checkDate)
    }
  }, [])
}
