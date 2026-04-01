export default function AuthLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <div className="min-h-screen flex items-center justify-center bg-[#0F1117] px-4">
      <div className="w-full max-w-md">
        {/* Logo */}
        <div className="text-center mb-8">
          <h1 className="text-3xl font-bold">
            <span className="text-blue-500">Crypto</span>
            <span className="text-white">Tracker</span>
          </h1>
          <p className="text-slate-500 text-sm mt-2">
            Self-hosted · No subscription · Your data
          </p>
        </div>

        {children}
      </div>
    </div>
  )
}
