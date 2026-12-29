import { Component, type ErrorInfo, type ReactNode } from "react";

interface Props {
  children: ReactNode;
}

interface State {
  error: Error | null;
}

export class ErrorBoundary extends Component<Props, State> {
  state: State = { error: null };

  static getDerivedStateFromError(error: Error): State {
    return { error };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error("Prompty: error de render", error, info.componentStack);
  }

  render() {
    if (!this.state.error) return this.props.children;
    return (
      <div className="flex h-screen w-screen flex-col items-center justify-center gap-4 bg-[#0E0E0E] px-8 text-center text-[#FFFFFF]">
        <div className="rounded-2xl border border-white/[0.10] bg-[#141414] px-8 py-7 shadow-[0_30px_90px_-20px_rgba(0,0,0,0.95)]">
          <p className="text-[10px] font-medium uppercase tracking-[0.18em] text-[#FF6200]">Prompty</p>
          <h1 className="mt-2 text-[20px] font-medium">Algo salió mal</h1>
          <p className="mx-auto mt-2 max-w-sm text-[12px] leading-relaxed text-[#FFFFFF]/50">
            La interfaz encontró un error inesperado. Tus datos siguen guardados localmente; recargá para
            volver a intentar.
          </p>
          <p className="mx-auto mt-3 max-w-sm truncate rounded-lg border border-white/[0.08] bg-black/30 px-3 py-2 text-[11px] text-[#FFFFFF]/40">
            {this.state.error.message}
          </p>
          <button
            type="button"
            onClick={() => window.location.reload()}
            className="mt-5 inline-flex h-9 cursor-pointer items-center gap-2 rounded-lg border border-[#FF6200]/45 bg-[#FF6200]/[0.1] px-4 text-[12px] font-medium text-[#FF6200] transition-colors hover:border-[#FF6200]/70 hover:bg-[#FF6200]/[0.18]"
          >
            Recargar Prompty
          </button>
        </div>
      </div>
    );
  }
}
