export function App() {
  return (
    <div className="min-h-screen bg-[#FAFAF9] text-[#171717]">
      <header className="border-b border-[#E7E5E4] bg-white">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-4">
          <span className="text-xl font-bold tracking-tight text-[#171717]">
            Event<span className="text-[#F97316]">ly</span>
          </span>
        </div>
      </header>
      <main className="mx-auto max-w-6xl px-4 py-12">
        <h1 className="text-3xl font-bold tracking-tight">
          Live Concert & Event Tickets
        </h1>
        <p className="mt-2 text-[#737373]">
          Discover upcoming concerts and reserve seats cleanly.
        </p>
      </main>
    </div>
  );
}

export default App;
