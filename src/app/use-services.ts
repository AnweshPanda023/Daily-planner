import { useContext } from 'react'
import { ServicesContext } from '@/app/services-context-value'
import type { AppServices } from '@/app/services'

export function useServices(): AppServices {
  const services = useContext(ServicesContext)
  if (!services) {
    throw new Error('ServicesProvider is missing from the component tree.')
  }
  return services
}
