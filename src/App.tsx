import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom'
import { CharacterProvider } from './context/CharacterContext'
import { AppShell } from './components/layout/AppShell'
import { HomePage } from './pages/HomePage'
import { CharacterPage } from './pages/CharacterPage'

export default function App() {
  return (
    <CharacterProvider>
      <BrowserRouter>
        <Routes>
          <Route element={<AppShell />}>
            <Route path="/" element={<HomePage />} />
            <Route path="/characters/:id" element={<CharacterPage />} />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Route>
        </Routes>
      </BrowserRouter>
    </CharacterProvider>
  )
}
