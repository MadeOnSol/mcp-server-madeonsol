#!/usr/bin/env node
export type AuthMode = "madeonsol" | "x402" | "none";
/**
 * Pure selection of the auth mode from environment. Extracted from initAuth()
 * so the routing/auth-mode logic is unit-testable without setting up signers or
 * network. Priority: MADEONSOL_API_KEY (Bearer) > SVM_PRIVATE_KEY (x402) > none.
 */
export declare function resolveAuthMode(env?: {
    MADEONSOL_API_KEY?: string;
    SVM_PRIVATE_KEY?: string;
}): AuthMode;
/**
 * Pure path rewrite. Tools are authored against /api/x402/ paths. In x402 / none
 * mode the path is kept as-is; in madeonsol (API key) mode the prefix is
 * rewritten to /api/v1/. Extracted from query() so it is unit-testable.
 */
export declare function rewritePath(path: string, mode: AuthMode): string;
/**
 * `X-Payment-Charged` (server 2026-12-10): false on a free x402 answer (the
 * payment was verified but never settled), true when the header says so or a
 * settlement (PAYMENT-RESPONSE) came back, else null.
 */
export declare function paymentCharged(res: Response): boolean | null;
/** Additive `_x402_charged` on an object answer (unchanged when unknown). */
export declare function withCharged(data: unknown, charged: boolean | null): unknown;
