import React from 'react'
import { createRoot } from 'react-dom/client'
import { Theme } from '@carbon/react'
import App from './App'
import './styles.scss'

const container = document.getElementById('root')

if (!container) {
  throw new Error('Elemento #root não encontrado.')
}

createRoot(container).render(
  <React.StrictMode>
    <Theme theme="g10">
      <App />
    </Theme>
  </React.StrictMode>,
)
