'use client';
import {motion} from 'framer-motion';
import {qurbEase, qurbSpring} from './motion';

const links = [
  ['/cashier/', 'الكاشير'],
  ['/wallet/', 'بطاقتي'],
  ['/studio/', 'الاستوديو'],
  ['/dashboard/', 'التقارير'],
] as const;

/** Shared chrome for auth / wallet (and future admin): glass header,
 *  staggered entrance, tactile nav press. */
export function Shell({title, children, className=''}: {title: string; children: React.ReactNode; className?: string}) {
  return (
    <main className={"q-shell "+className}>
      <motion.header
        initial={{opacity: 0, y: -14}}
        animate={{opacity: 1, y: 0}}
        transition={{duration: 0.5, ease: qurbEase}}
      >
        <motion.a className="q-word" href="/" whileTap={{scale: 0.96}} transition={qurbSpring}>
          قُرب
        </motion.a>
        <nav>
          {links.map(([href, label], i) => (
            <motion.a
              key={href}
              href={href}
              initial={{opacity: 0, y: -8}}
              animate={{opacity: 1, y: 0}}
              transition={{delay: 0.08 + i * 0.05, ...qurbSpring}}
              whileTap={{scale: 0.94}}
            >
              {label}
            </motion.a>
          ))}
        </nav>
      </motion.header>
      <motion.section
        className="q-section"
        initial={{opacity: 0, y: 24, filter: 'blur(6px)'}}
        animate={{opacity: 1, y: 0, filter: 'blur(0px)'}}
        transition={{delay: 0.1, duration: 0.55, ease: qurbEase}}
      >
        <h1>{title}</h1>
        {children}
      </motion.section>
    </main>
  );
}
