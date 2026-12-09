import InterceptorViewer from "@/components/ship/InterceptorViewer";

export default function ShipLabPage() {
  return (
    <main className="min-h-screen bg-[#0B080D] px-6 py-12 text-[#F2EDE8]">
      <div className="mx-auto max-w-7xl">

        <div className="mb-8">
          <p className="mb-3 text-xs tracking-[0.3em] text-[#FF6B67]">
            ZEKKO / FLIGHT SYSTEMS
          </p>

          <h1 className="text-4xl font-semibold tracking-tight">
            The Interceptor
          </h1>

          <p className="mt-3 text-sm text-[#B8AAB8]">
            Primary spacecraft · Asset Preview v0.1
          </p>
        </div>

        <InterceptorViewer />

        <div className="mt-5 flex flex-wrap justify-between gap-3 text-xs text-[#B8AAB8]">
          <span>DRAG TO ROTATE</span>
          <span>SCROLL TO ZOOM</span>
          <span>MIDNIGHT PLUM × ELECTRIC CORAL</span>
        </div>

      </div>
    </main>
  );
}
