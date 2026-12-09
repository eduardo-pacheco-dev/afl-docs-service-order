import type { OrdersApi } from '../types'
import { bridgeApi, isAppsScriptHost } from './bridge'
import { memoryApi } from './memory'

/**
 * Publicado no Apps Script: usa google.script.run e grava na planilha.
 * Rodando com `npm run dev`: usa apenas dados em memória, sem gravar nada
 * no navegador ou no celular.
 */
export const api: OrdersApi = isAppsScriptHost() ? bridgeApi : memoryApi
