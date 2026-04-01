import { redirect } from 'next/navigation'

// Redirige la racine vers /dashboard
export default function HomePage() {
  redirect('/dashboard')
}
