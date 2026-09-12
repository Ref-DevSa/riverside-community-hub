import { Link } from 'react-router-dom';

export function HomePage() {
  return (
    <section className="grid gap-10 py-12 md:grid-cols-2 md:items-center">
      <div>
        <p className="mb-3 font-semibold text-emerald-700">Riverside Community Hub</p>
        <h1 className="text-4xl font-bold tracking-tight md:text-6xl">One place for our community to connect, book and give.</h1>
        <p className="mt-5 max-w-xl text-lg text-slate-600">
          Join programmes, reserve community facilities and help us keep food parcels moving to families who need them.
        </p>
        <div className="mt-7 flex flex-wrap gap-3">
          <Link className="rounded-lg bg-slate-900 px-5 py-3 font-semibold text-white" to="/signup">Become a member</Link>
          <Link className="rounded-lg border bg-white px-5 py-3 font-semibold" to="/donate">Support the food drive</Link>
        </div>
      </div>
      <div className="rounded-3xl bg-slate-900 p-8 text-white">
        <h2 className="text-2xl font-bold">What Riverside offers</h2>
        <ul className="mt-5 space-y-4 text-slate-200">
          <li>• Youth programmes and skills sessions</li>
          <li>• A small community gym</li>
          <li>• Meeting and event spaces</li>
          <li>• Winter food-parcel donation drive</li>
        </ul>
      </div>
    </section>
  );
}
