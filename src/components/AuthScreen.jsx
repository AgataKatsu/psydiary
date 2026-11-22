import { useState } from 'react'
import { Alert } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs'

// Экран гостя: вход и регистрация. Имитация: данные не защищены.
export default function AuthScreen({ onLogin, onRegister }) {
  const [mode, setMode] = useState('login') // 'login' | 'register'
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [repeat, setRepeat] = useState('')
  const [error, setError] = useState(null)
  const [busy, setBusy] = useState(false)
  const isRegister = mode === 'register'

  const changeMode = (next) => {
    setMode(next)
    setError(null)
    setPassword('')
    setRepeat('')
  }

  const submit = async (e) => {
    e.preventDefault()
    if (busy) return
    setBusy(true)
    setError(null)
    const message = isRegister ? await onRegister(email, password, repeat) : await onLogin(email, password)
    if (message) {
      setError(message)
      setBusy(false)
    }
    // при успехе экран заменяется дневником
  }

  return (
    <div className="auth">
      <Card asChild className="auth-card p-6">
        <main>
          <h1>Дневник</h1>
          <Tabs value={mode} onValueChange={changeMode}>
            <TabsList aria-label="Вход или регистрация" className="grid-cols-2">
              <TabsTrigger value="login">Вход</TabsTrigger>
              <TabsTrigger value="register">Регистрация</TabsTrigger>
            </TabsList>
          </Tabs>
          <form className="auth-form" onSubmit={submit} noValidate>
            <Label>
              Email
              <Input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                autoComplete="email"
                placeholder="demo@example.com"
                autoFocus
              />
            </Label>
            <Label>
              Пароль
              <Input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                autoComplete={isRegister ? 'new-password' : 'current-password'}
              />
            </Label>
            {isRegister && (
              <Label>
                Повторите пароль
                <Input
                  type="password"
                  value={repeat}
                  onChange={(e) => setRepeat(e.target.value)}
                  autoComplete="new-password"
                />
              </Label>
            )}
            {error && <Alert variant="destructive">{error}</Alert>}
            <Button type="submit" disabled={busy}>{isRegister ? 'Зарегистрироваться' : 'Войти'}</Button>
          </form>
          <p className="auth-note">
            Это имитация входа для демонстрации. Данные хранятся в этом браузере и не защищены.
          </p>
        </main>
      </Card>
    </div>
  )
}
