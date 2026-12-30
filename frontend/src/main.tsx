import '@fontsource/noto-sans-devanagari/400.css'
import '@fontsource/noto-sans-devanagari/600.css'
import React from 'react'
import ReactDOM from 'react-dom/client'
import { BrowserRouter } from 'react-router-dom'
import App from './App'
import './styles.css'
import './anatomy.css'
import './bilingual.css'
import './theme.css'
import './server-waking.css'
import './lib/theme'

// Start waking the free API server as soon as the site opens, so it is usually
// ready by the time the visitor signs in. The answer is not needed here.
void fetch('/api/health',{cache:'no-store'}).catch(()=>{})

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode><BrowserRouter><App /></BrowserRouter></React.StrictMode>,
)
