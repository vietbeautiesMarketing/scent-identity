import { Component, type ErrorInfo, type ReactNode } from 'react';

interface Props {
  children: ReactNode;
  /** `scene`: only the 3D view failed, so the rest of the interface stays usable. */
  scope?: 'app' | 'scene';
}

/** Shows a reload card instead of a blank page when rendering throws. */
export class ErrorBoundary extends Component<Props, { failed: boolean }> {
  state = { failed: false };

  static getDerivedStateFromError() {
    return { failed: true };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('[miyako] render error', error, info.componentStack);
  }

  render() {
    if (!this.state.failed) return this.props.children;
    return <ReloadCard reason={this.props.scope === 'scene' ? 'Khung cảnh 3D gặp sự cố.' : 'Trò chơi gặp sự cố.'} />;
  }
}

export function ReloadCard({ reason }: { reason: string }) {
  return (
    <div
      role="alert"
      className="pointer-events-auto fixed inset-0 z-[90] flex items-center justify-center bg-[#1C1626]/70 p-4"
    >
      <div className="w-full max-w-sm rounded-[26px] bg-[#FFFDF9] border-2 border-orange-200 shadow-2xl p-6 text-center space-y-3">
        <p className="text-3xl" aria-hidden="true">
          🍃
        </p>
        <p className="text-base font-black text-[#1E1726]">{reason}</p>
        <p className="text-[13px] font-semibold text-stone-600 leading-relaxed">
          Tiến trình của bạn đã được lưu. Tải lại trang để chơi tiếp nhé.
        </p>
        <button
          type="button"
          onClick={() => window.location.reload()}
          className="rounded-full bg-gradient-to-r from-[#FB923C] to-[#F97316] text-white px-5 py-2.5 text-sm font-black"
        >
          Tải lại
        </button>
      </div>
    </div>
  );
}
