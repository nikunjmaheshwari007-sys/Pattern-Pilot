import { motion } from 'framer-motion';
import { ArrowRight, Code2, Lightbulb, Wrench, Braces } from 'lucide-react';
import { CATEGORY_META, type PatternCategory } from '../../shared/patterns';
import { CategoryLabel } from '../components/CategoryLabel';

interface HomePageProps {
  onNavigate: (path: string) => void;
}

const STEPS = [
  {
    number: '01',
    title: 'Paste code or describe a problem',
    body: 'Drop in a snippet or explain what you are building.',
  },
  {
    number: '02',
    title: 'Click Analyze',
    body: 'PatternPilot checks your code or matches your problem.',
  },
  {
    number: '03',
    title: 'Get a clear explanation',
    body: 'See the pattern, why it fits, and a simple diagram.',
  },
];

const FEATURES = [
  {
    title: 'Identify patterns',
    body: 'Spot the pattern in Python, Java, JavaScript, or C++.',
    icon: Code2,
  },
  {
    title: 'Get recommendations',
    body: 'Turn plain-English problems into ready-made pattern examples.',
    icon: Lightbulb,
  },
  {
    title: 'Refactor messy code',
    body: 'Catch bad habits and compare original vs. clean code side by side.',
    icon: Wrench,
  },
  {
    title: 'Developer API',
    body: 'REST API with key auth, rate limits, and OpenAPI docs.',
    icon: Braces,
  },
];

const CATEGORIES: PatternCategory[] = ['Creational', 'Structural', 'Behavioral'];

export function HomePage({ onNavigate }: HomePageProps) {
  return (
    <div className="bg-white dark:bg-slate-950">
      {/* Hero Section */}
      <section className="relative overflow-hidden border-b border-slate-200/80 bg-drafting-grid dark:border-slate-800/80">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-32 right-0 h-96 w-96 rounded-full bg-gradient-to-br from-violet-400/20 to-blue-400/20 blur-3xl dark:from-violet-600/20 dark:to-blue-600/15"
        />
        <div className="relative mx-auto grid max-w-6xl items-center gap-12 px-5 py-16 sm:px-6 lg:grid-cols-12 lg:py-24">
          <motion.div
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
            className="lg:col-span-6"
          >
            <h1 className="font-display text-4xl font-extrabold leading-[1.1] tracking-tight text-slate-900 [text-wrap:balance] sm:text-5xl lg:text-[3.4rem] dark:text-white">
              Find the right{' '}
              <span className="bg-gradient-to-r from-violet-600 to-blue-600 bg-clip-text text-transparent dark:from-violet-400 dark:to-blue-400">
                design pattern
              </span>
              , instantly
            </h1>
            <div className="mt-8 flex flex-wrap items-center gap-4">
              <motion.button
                type="button"
                whileHover={{ y: -2 }}
                whileTap={{ scale: 0.98 }}
                transition={{ duration: 0.16 }}
                onClick={() => onNavigate('/app')}
                className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-violet-600 to-blue-600 px-6 py-3 text-sm font-semibold text-white shadow-md shadow-violet-600/20 transition-shadow hover:shadow-lg hover:shadow-violet-600/30 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-500 focus-visible:ring-offset-2 dark:focus-visible:ring-offset-slate-950 whitespace-nowrap"
              >
                <span>Try it now</span>
                <ArrowRight className="h-4 w-4" />
              </motion.button>
              <a
                href="/patterns"
                onClick={(e) => {
                  e.preventDefault();
                  onNavigate('/patterns');
                }}
                className="px-2 py-2 text-sm font-semibold text-slate-700 transition-colors hover:text-violet-700 dark:text-slate-300 dark:hover:text-violet-300 whitespace-nowrap"
              >
                All 23 patterns
              </a>
            </div>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, y: 20, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            transition={{ duration: 0.55, delay: 0.08, ease: [0.16, 1, 0.3, 1] }}
            className="lg:col-span-6"
          >
            <div className="overflow-hidden rounded-2xl border border-slate-200/80 bg-gradient-to-br from-violet-50 to-blue-50 shadow-sm dark:border-slate-800 dark:from-slate-900 dark:to-slate-900">
              <img
                src="/src/assets/images/hero_pattern_blueprint_1797783681922.jpg"
                alt="Isometric illustration of interlocking glass and ceramic blocks representing reusable software design patterns"
                referrerPolicy="no-referrer"
                className="aspect-[16/10] w-full object-cover"
              />
            </div>
          </motion.div>
        </div>
      </section>

      {/* What is a design pattern? */}
      <section className="mx-auto max-w-6xl px-5 py-20 sm:px-6">
        <div className="grid items-center gap-12 lg:grid-cols-12">
          <motion.div
            initial={{ opacity: 0, y: 18 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.25 }}
            transition={{ duration: 0.45 }}
            className="lg:col-span-5"
          >
            <div className="overflow-hidden rounded-2xl border border-slate-200 bg-slate-100 dark:border-slate-800 dark:bg-slate-900">
              <img
                src="/src/assets/images/analogy_blueprint_desk_1797783683195.jpg"
                alt="Overhead view of reusable geometric drafting stencils arranged neatly beside a blank notebook"
                referrerPolicy="no-referrer"
                className="aspect-[4/3] w-full object-cover"
              />
            </div>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, y: 18 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.25 }}
            transition={{ duration: 0.45, delay: 0.08 }}
            className="lg:col-span-7"
          >
            <h2 className="font-display text-3xl font-bold tracking-tight text-slate-900 [text-wrap:balance] dark:text-white">
              What is a design pattern?
            </h2>
            <p className="mt-4 text-base leading-relaxed text-slate-600 dark:text-slate-300">
              Like a <strong>reusable recipe</strong>, a design pattern is a proven blueprint programmers adapt to solve common problems cleanly.
            </p>

            <div className="mt-7 grid gap-4 sm:grid-cols-3">
              {CATEGORIES.map((cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => onNavigate(`/patterns?category=${cat}`)}
                  className="rounded-xl border border-slate-200 bg-slate-50 p-4 text-left transition-colors hover:border-slate-300 hover:bg-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-500 dark:border-slate-800 dark:bg-slate-900/70 dark:hover:border-slate-700 dark:hover:bg-slate-900"
                >
                  <CategoryLabel category={cat} />
                  <p className="mt-2 text-xs leading-relaxed text-slate-600 dark:text-slate-400">
                    {CATEGORY_META[cat].description}
                  </p>
                </button>
              ))}
            </div>
          </motion.div>
        </div>
      </section>

      {/* How it works */}
      <section className="border-y border-slate-200/80 bg-slate-50 dark:border-slate-800/80 dark:bg-slate-900/40">
        <div className="mx-auto max-w-6xl px-5 py-20 sm:px-6">
          <h2 className="font-display text-3xl font-bold tracking-tight text-slate-900 dark:text-white">
            How it works
          </h2>

          <div className="mt-10 grid gap-6 md:grid-cols-3">
            {STEPS.map((step, index) => (
              <motion.div
                key={step.number}
                initial={{ opacity: 0, y: 18 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.25 }}
                transition={{ duration: 0.4, delay: index * 0.08 }}
                className="rounded-2xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900"
              >
                <span className="font-mono text-sm font-semibold tabular-nums text-violet-600 dark:text-violet-400">
                  {step.number}.
                </span>
                <h3 className="mt-2 font-display text-lg font-bold text-slate-900 dark:text-white">
                  {step.title}
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-slate-600 dark:text-slate-400">
                  {step.body}
                </p>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* Feature cards */}
      <section className="mx-auto max-w-6xl px-5 py-20 sm:px-6">
        <h2 className="font-display text-3xl font-bold tracking-tight text-slate-900 dark:text-white">
          Features
        </h2>

        <div className="mt-10 grid gap-6 sm:grid-cols-2">
          {FEATURES.map((feature, index) => {
            const Icon = feature.icon;
            return (
              <motion.div
                key={feature.title}
                initial={{ opacity: 0, y: 16 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.25 }}
                transition={{ duration: 0.38, delay: index * 0.06 }}
                whileHover={{ y: -3 }}
                className="rounded-2xl border border-slate-200 bg-white p-6 transition-shadow hover:shadow-md dark:border-slate-800 dark:bg-slate-900"
              >
                <div className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-violet-100 to-blue-100 text-violet-700 dark:from-violet-950 dark:to-blue-950 dark:text-violet-300">
                  <Icon className="h-5 w-5" />
                </div>
                <h3 className="mt-4 font-display text-lg font-bold text-slate-900 dark:text-white">
                  {feature.title}
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-slate-600 dark:text-slate-400">
                  {feature.body}
                </p>
              </motion.div>
            );
          })}
        </div>
      </section>
    </div>
  );
}
