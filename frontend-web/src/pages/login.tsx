import { useState, type FormEvent } from "react";
import { Eye, EyeOff, Loader2, LogIn } from "lucide-react";
import { useAuthStore } from "../store/useAuthStore";

export function LoginPage() {
  const iniciarSesion = useAuthStore((s) => s.iniciarSesion);
  const aviso = useAuthStore((s) => s.aviso);

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [verPassword, setVerPassword] = useState(false);
  const [enviando, setEnviando] = useState(false);
  const [error, setError] = useState("");

  const enviar = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setEnviando(true);
    setError("");
    try {
      await iniciarSesion(email.trim(), password);
    } catch (err) {
      setError(err instanceof Error ? err.message : "No se pudo iniciar sesión.");
      setPassword("");
    } finally {
      setEnviando(false);
    }
  };

  const mensaje = error || aviso;

  return (
    <div className="flex min-h-screen items-center justify-center bg-[#FDF9FA] px-4">
      <div className="w-full max-w-sm">
        <div className="motion-enter mb-8 text-center">
          <h1 className="font-serif text-4xl font-bold tracking-tight text-pink-700">Chulamía</h1>
          <p className="mt-2 text-sm text-slate-500">Punto de venta · Inicia sesión para continuar</p>
        </div>

        <form
          onSubmit={enviar}
          className="motion-enter motion-delay-1 space-y-4 rounded-2xl border border-pink-100 bg-white p-5 shadow-sm sm:p-6"
        >
          {mensaje && (
            <div
              role="alert"
              className="rounded-xl border border-rose-200 bg-rose-50 px-3 py-2.5 text-xs font-semibold text-rose-700"
            >
              {mensaje}
            </div>
          )}

          <div>
            <label htmlFor="email" className="mb-1 block text-xs font-semibold text-slate-700">
              Correo
            </label>
            <input
              id="email"
              type="email"
              required
              autoFocus
              autoComplete="username"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="tu@correo.com"
              className="w-full rounded-xl border border-slate-300 px-3 py-2.5 text-sm focus:border-[#B82B6E] focus:outline-none"
            />
          </div>

          <div>
            <label htmlFor="password" className="mb-1 block text-xs font-semibold text-slate-700">
              Contraseña
            </label>
            <div className="relative">
              <input
                id="password"
                type={verPassword ? "text" : "password"}
                required
                autoComplete="current-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full rounded-xl border border-slate-300 px-3 py-2.5 pr-10 text-sm focus:border-[#B82B6E] focus:outline-none"
              />
              <button
                type="button"
                onClick={() => setVerPassword((v) => !v)}
                aria-label={verPassword ? "Ocultar contraseña" : "Mostrar contraseña"}
                className="absolute inset-y-0 right-0 flex items-center px-3 text-slate-400 hover:text-slate-600"
              >
                {verPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
            </div>
          </div>

          <button
            type="submit"
            disabled={enviando}
            className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#B82B6E] py-2.5 text-sm font-semibold text-white transition hover:bg-[#9d245d] disabled:opacity-60"
          >
            {enviando ? <Loader2 className="h-4 w-4 animate-spin" /> : <LogIn className="h-4 w-4" />}
            {enviando ? "Entrando..." : "Entrar"}
          </button>
        </form>
      </div>
    </div>
  );
}

export default LoginPage;
