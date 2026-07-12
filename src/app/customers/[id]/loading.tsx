export default function CustomerLoading() {
  return (
    <main className="flex min-h-screen items-center justify-center bg-[#f2eadc] p-5 text-[#302d26]">
      <section className="flex flex-col items-center rounded-[2rem] border border-[#d5c6a6] bg-[#fffdf8] px-10 py-9 shadow-2xl shadow-[#705729]/10">
        <div className="size-12 animate-spin rounded-full border-4 border-[#d8c9a6] border-t-[#285b39]" aria-label="載入中" />
        <p className="mt-4 text-sm font-bold text-[#285b39]">載入中…</p>
      </section>
    </main>
  );
}
