'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useEffect, type ComponentType } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { ArrowRight, Lock, X } from 'lucide-react';
import { createClient } from '@/lib/supabase/client';
import {
    closeGuestPrompt,
    currentPathForReturn,
    setSignedIn,
    useAccessStore,
    useIsGuest,
    type GuestReason,
} from '@/lib/guestAccess';

const PROMPT_COPY: Record<GuestReason, { title: string; body: string }> = {
    test: {
        title: 'Create an account to finish this test',
        body: "You've tried the first question. Sign up free to answer the rest, get your estimated score, and review every question later.",
    },
    'question-bank': {
        title: 'Create an account to keep practising',
        body: "That was your free question. Sign up free to use the whole question bank and keep track of every question you solve.",
    },
    mock: {
        title: 'Mock exams need an account',
        body: 'Mocks are run by your teacher. Sign up or log in, then join with the code your teacher gives you.',
    },
    topic: {
        title: 'Create an account to practise this topic',
        body: 'Sign up free to get practice questions for any skill, with explanations, and save your results.',
    },
    classroom: {
        title: 'Create an account to join your class',
        body: "Sign up free to join your teacher's class, get assignments and send your work to them.",
    },
    'study-plan': {
        title: 'Create an account to save your plan',
        body: 'Sign up free to build a study plan around your test date and track the topics you finish.',
    },
    save: {
        title: 'Create an account for more',
        body: 'Guests can look around. Sign up free to save your progress and use everything on Target Prep.',
    },
};

const primaryButton =
    'inline-flex items-center justify-center gap-2 rounded-full bg-[linear-gradient(135deg,#1b4cb3,#2563eb)] px-5 py-2.5 text-sm font-bold text-white transition hover:brightness-110';
const secondaryButton =
    'site-button-secondary inline-flex items-center justify-center rounded-full px-5 py-2.5 text-sm font-bold transition';

/** Confirms the cookie-based guess with the real Supabase session, in the background. */
export function GuestAccessSync() {
    useEffect(() => {
        const supabase = createClient();
        supabase.auth.getSession().then(({ data: { session } }) => setSignedIn(!!session));
        const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => setSignedIn(!!session));
        return () => subscription.unsubscribe();
    }, []);
    return null;
}

/** The "create an account" pop-up. Mounted once in the root layout. */
export function GuestPromptModal() {
    const open = useAccessStore((s) => s.promptOpen);
    const reason = useAccessStore((s) => s.promptReason);
    const pathname = usePathname();

    useEffect(() => {
        closeGuestPrompt();
    }, [pathname]);

    useEffect(() => {
        if (!open) return;
        const onKey = (e: KeyboardEvent) => {
            if (e.key === 'Escape') closeGuestPrompt();
        };
        window.addEventListener('keydown', onKey);
        return () => window.removeEventListener('keydown', onKey);
    }, [open]);

    const copy = PROMPT_COPY[reason];
    const next = open ? encodeURIComponent(currentPathForReturn()) : '';

    return (
        <AnimatePresence>
            {open && (
                <div className="fixed inset-0 z-[10000] flex items-center justify-center p-4" role="dialog" aria-modal="true" aria-labelledby="guest-prompt-title">
                    <motion.div
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: 0 }}
                        transition={{ duration: 0.15 }}
                        className="absolute inset-0 bg-slate-950/45 backdrop-blur-sm"
                        onClick={closeGuestPrompt}
                    />
                    <motion.div
                        initial={{ opacity: 0, y: 10, scale: 0.97 }}
                        animate={{ opacity: 1, y: 0, scale: 1 }}
                        exit={{ opacity: 0, y: 8, scale: 0.98 }}
                        transition={{ duration: 0.16 }}
                        className="relative w-full max-w-lg rounded-[28px] site-panel p-6 sm:p-7"
                    >
                        <button
                            type="button"
                            onClick={closeGuestPrompt}
                            className="absolute right-4 top-4 inline-flex h-9 w-9 items-center justify-center rounded-full site-button-secondary"
                            aria-label="Close"
                        >
                            <X className="h-4 w-4" />
                        </button>

                        <p className="site-text-faint text-[11px] font-bold uppercase tracking-[0.24em]">Free account</p>
                        <h2 id="guest-prompt-title" className="site-text-strong mt-2 pr-8 text-2xl font-black tracking-[-0.03em]">
                            {copy.title}
                        </h2>
                        <p className="site-text mt-3 text-[16px] leading-7">{copy.body}</p>

                        <div className="mt-6 grid gap-3 sm:grid-cols-2">
                            <Link href={`/signup?next=${next}`} className={primaryButton}>
                                Create account
                            </Link>
                            <Link href={`/login?next=${next}`} className={secondaryButton}>
                                Sign in
                            </Link>
                        </div>
                        <button
                            type="button"
                            onClick={closeGuestPrompt}
                            className="site-text-muted mt-4 w-full text-center text-[13px] font-semibold hover:underline"
                        >
                            Keep looking around
                        </button>
                    </motion.div>
                </div>
            )}
        </AnimatePresence>
    );
}

/** A slim note at the top of a page, shown to guests only. */
export function GuestBanner({ message }: { message: string }) {
    const isGuest = useIsGuest();
    if (!isGuest) return null;
    const next = encodeURIComponent(currentPathForReturn());
    return (
        <div className="site-panel relative z-10 mb-6 flex flex-col gap-3 rounded-[24px] px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-start gap-3">
                <span className="mt-0.5 inline-flex flex-shrink-0 items-center rounded-full bg-blue-500/10 px-2.5 py-1 text-[10px] font-bold uppercase tracking-[0.2em] text-blue-600 dark:text-blue-400">
                    Guest
                </span>
                <p className="site-text text-[14px] leading-6">{message}</p>
            </div>
            <div className="flex flex-shrink-0 gap-2">
                <Link href={`/login?next=${next}`} className={`${secondaryButton} !px-4 !py-2`}>
                    Sign in
                </Link>
                <Link href={`/signup?next=${next}`} className={`${primaryButton} !px-4 !py-2`}>
                    Create account
                </Link>
            </div>
        </div>
    );
}

/**
 * For pages that only make sense with an account. Guests see a short
 * explanation with sign-in buttons; signed-in users see the page as usual.
 */
export function GuestLock({
    title,
    description,
    icon: Icon = Lock,
    children,
}: {
    title: string;
    description: string;
    icon?: ComponentType<{ className?: string }>;
    children: React.ReactNode;
}) {
    const isGuest = useIsGuest();
    if (!isGuest) return <>{children}</>;
    const next = encodeURIComponent(currentPathForReturn());
    return (
        <div className="relative min-h-screen px-4 pb-12 pt-4 sm:px-6 lg:px-8">
            <div className="relative z-10 mx-auto max-w-[1320px]">
                <section className="site-panel rounded-[32px] p-10 text-center">
                    <div className="mx-auto mb-5 flex h-20 w-20 items-center justify-center rounded-full border border-blue-400/20 bg-blue-500/10">
                        <Icon className="h-9 w-9 text-blue-400" />
                    </div>
                    <h1 className="site-text-strong text-3xl font-black tracking-[-0.03em]">{title}</h1>
                    <p className="site-text-muted mx-auto mt-3 max-w-xl text-lg leading-relaxed">{description}</p>
                    <div className="mt-7 flex flex-wrap justify-center gap-3">
                        <Link href={`/signup?next=${next}`} className={primaryButton}>
                            Create account <ArrowRight className="h-4 w-4" />
                        </Link>
                        <Link href={`/login?next=${next}`} className={secondaryButton}>
                            Sign in
                        </Link>
                    </div>
                </section>
            </div>
        </div>
    );
}
