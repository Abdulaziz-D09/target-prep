'use client';

import { useCallback, useSyncExternalStore } from 'react';
import { create } from 'zustand';

/**
 * Guest mode: who is signed in, known instantly (no network, no spinner).
 *
 * Supabase keeps the session in a readable `sb-<project>-auth-token` cookie, so
 * the first guess comes straight from document.cookie. <GuestAccessSync />
 * then confirms it with the real session in the background.
 */

export type GuestReason = 'test' | 'question-bank' | 'mock' | 'topic' | 'classroom' | 'study-plan' | 'save';

type AccessState = {
    status: 'guest' | 'member' | null;
    promptOpen: boolean;
    promptReason: GuestReason;
};

const SESSION_COOKIE = /(?:^|;\s*)sb-[^=;]+-auth-token(?:\.\d+)?=/;

function statusFromCookie(): AccessState['status'] {
    if (typeof document === 'undefined') return null;
    return SESSION_COOKIE.test(document.cookie) ? 'member' : 'guest';
}

export const useAccessStore = create<AccessState>(() => ({
    status: statusFromCookie(),
    promptOpen: false,
    promptReason: 'save',
}));

export function setSignedIn(signedIn: boolean) {
    useAccessStore.setState({ status: signedIn ? 'member' : 'guest' });
}

export function openGuestPrompt(reason: GuestReason = 'save') {
    useAccessStore.setState({ promptOpen: true, promptReason: reason });
}

export function closeGuestPrompt() {
    useAccessStore.setState({ promptOpen: false });
}

/** true for guests, false for signed-in users, null only while the server renders. */
export function useIsGuest(): boolean | null {
    const status = useSyncExternalStore(
        useAccessStore.subscribe,
        () => useAccessStore.getState().status,
        () => null
    );
    return status === null ? null : status === 'guest';
}

/** Synchronous check for event handlers. */
export function isGuestNow() {
    const status = useAccessStore.getState().status ?? statusFromCookie();
    return status === 'guest';
}

/**
 * Returns a guard to call before anything that needs an account.
 * For guests it opens the sign-up prompt and returns false.
 */
export function useRequireAccount() {
    return useCallback((reason: GuestReason = 'save') => {
        if (isGuestNow()) {
            openGuestPrompt(reason);
            return false;
        }
        return true;
    }, []);
}

/** Current page, so login/sign-up can bring the student straight back. */
export function currentPathForReturn() {
    if (typeof window === 'undefined') return '/dashboard';
    return window.location.pathname + window.location.search;
}
