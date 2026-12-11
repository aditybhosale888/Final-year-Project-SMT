import { m } from 'framer-motion';

export default function MgHookQuestion() {
  return (
    <div className="mt-5 min-w-0">
      <m.h2
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.55, ease: [0.22, 1, 0.36, 1] }}
        className="text-2xl font-semibold leading-tight tracking-tight text-slate-900 sm:text-3xl"
      >
        Build your future.
        <span className="block bg-gradient-to-r from-indigo-600 to-violet-600 bg-clip-text text-transparent">
          Be present for it.
        </span>
      </m.h2>
      <m.p
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.55, delay: 0.12, ease: [0.22, 1, 0.36, 1] }}
        className="mt-3 max-w-lg text-sm leading-6 text-slate-600 sm:text-base"
      >
        One campus, many disciplines. Keep track of every class, every session, and every step
        forward.
      </m.p>
    </div>
  );
}
