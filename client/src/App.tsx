import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import { Layout } from './components/Layout'
import { Dashboard } from './pages/Dashboard'
import { Accounts } from './pages/Accounts'
import { Contents } from './pages/Contents'
import { Comments } from './pages/Comments'
import { AIConfig } from './pages/AIConfig'
import { Strategies } from './pages/Strategies'
import { Whitelist } from './pages/Whitelist'
import { Logs } from './pages/Logs'

function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<Layout />}>
          <Route index element={<Navigate to="/dashboard" replace />} />
          <Route path="dashboard" element={<Dashboard />} />
          <Route path="accounts" element={<Accounts />} />
          <Route path="contents" element={<Contents />} />
          <Route path="comments" element={<Comments />} />
          <Route path="ai" element={<AIConfig />} />
          <Route path="strategies" element={<Strategies />} />
          <Route path="whitelist" element={<Whitelist />} />
          <Route path="logs" element={<Logs />} />
        </Route>
      </Routes>
    </BrowserRouter>
  )
}

export default App