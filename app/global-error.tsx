"use client";

export default function GlobalError({ reset }: { reset: () => void }) {
  return (
    <html lang="en">
      <body>
        <main className="grid min-h-screen place-items-center p-6 text-center">
          <div>
            <h1 className="text-2xl font-semibold">AssetFlow is unavailable</h1>
            <p className="mt-2 text-sm text-neutral-600">
              A critical error occurred while loading the application.
            </p>
            <button
              className="mt-6 rounded-md bg-neutral-900 px-4 py-2 text-sm font-medium text-white"
              onClick={reset}
              type="button"
            >
              Reload application
            </button>
          </div>
        </main>
      </body>
    </html>
  );
}
