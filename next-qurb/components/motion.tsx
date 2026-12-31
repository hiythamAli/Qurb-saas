'use client';
import {useEffect, useState, type ReactNode} from 'react';
import {usePathname} from 'next/navigation';
import {MotionConfig, motion} from 'framer-motion';

/** Shared spring language for the whole tool (dashboard, studio, cashier,
 *  landing, auth, wallet, and any future admin). */
export const qurbSpring = {type: 'spring', stiffness: 320, damping: 30, mass: 0.9} as const;
export const qurbEase = [0.22, 1, 0.36, 1] as const;

/** Global motion root: page transitions on route change, reduced-motion
 *  honoured from the OS, and fully off in eco mode (data-mode="eco"). */
export function AppMotion({children}: {children: ReactNode}) {
  const pathname = usePathname();
  const [eco, setEco] = useState(false);
  useEffect(() => {
    const doc = document.documentElement;
    const update = () => setEco(doc.dataset.mode === 'eco');
    update();
    const observer = new MutationObserver(update);
    observer.observe(doc, {attributes: true, attributeFilter: ['data-mode']});
    return () => observer.disconnect();
  }, []);
  return (
    <MotionConfig reducedMotion={eco ? 'always' : 'user'} transition={qurbSpring}>
      <motion.div
        key={pathname}
        initial={{opacity: 0, y: 14, filter: 'blur(6px)'}}
        animate={{opacity: 1, y: 0, filter: 'blur(0px)'}}
        transition={{duration: 0.45, ease: qurbEase}}
      >
        {children}
      </motion.div>
    </MotionConfig>
  );
}

/** Scroll-reveal wrapper for sections/cards outside the landing page. */
export function Reveal({children, className, delay = 0}: {children: ReactNode; className?: string; delay?: number}) {
  return (
    <motion.div
      className={className}
      initial={{opacity: 0, y: 22, scale: 0.99}}
      whileInView={{opacity: 1, y: 0, scale: 1}}
      viewport={{once: true, margin: '-60px'}}
      transition={{...qurbSpring, delay}}
    >
      {children}
    </motion.div>
  );
}
