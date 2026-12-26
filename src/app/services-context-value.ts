import { createContext } from 'react'
import type { AppServices } from '@/app/services'

export const ServicesContext = createContext<AppServices | null>(null)
