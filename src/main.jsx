import { createRoot } from 'react-dom/client'
import App from './App.jsx'
import './styles.css'
import { applyTheme } from './hooks/useTheme.js'
import { loadTheme } from './lib/storage.js'

applyTheme(loadTheme()) // до первой отрисовки, чтобы не мигала не та тема
createRoot(document.getElementById('root')).render(<App />)
