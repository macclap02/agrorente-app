import { useState } from 'react'
import { useAuth } from '../../context/AuthContext'

export default function ResetPassword() {
  const { resetPasswordForEmail } = useAuth()
  const [email, setEmail] = useState('')
  const [msg, setMsg] = useState<string | null>(null)

  async function onSubmit(e: any) {
    e.preventDefault()
    const { error } = await resetPasswordForEmail(email)
    if (error) setMsg('Erreur: ' + error)
    else setMsg('Email envoyé ✅')
  }

  return (
    <div className="max-w-sm mx-auto p-4 border rounded-2xl">
      <h2 className="text-xl font-semibold mb-3">Réinitialiser le mot de passe</h2>
      <form onSubmit={onSubmit} className="space-y-2">
        <input className="w-full p-3 border rounded-xl" placeholder="Email" value={email} onChange={e => setEmail(e.target.value)} />
        <button className="w-full py-3 rounded-xl bg-green-700 text-white">Envoyer le lien</button>
      </form>
      {msg && <p className="text-sm mt-2">{msg}</p>}
    </div>
  )
}
