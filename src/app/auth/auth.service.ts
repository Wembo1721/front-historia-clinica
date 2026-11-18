import { Injectable, signal } from '@angular/core';
import { keycloakConfig } from './keycloak.config';

interface TokenResponse {
    access_token: string;
    expires_in: number;
    refresh_token: string;
    refresh_expires_in: number;
    token_type: string;
    id_token?: string;
}

interface StoredTokens extends TokenResponse {
    obtained_at: number;
}

interface UserClaims {
    name?: string;
    given_name?: string;
    family_name?: string;
    preferred_username?: string;
    email?: string;
    realm_access?: {
        roles?: string[];
    };
    resource_access?: Record<string, { roles?: string[] }>;
}

@Injectable({ providedIn: 'root' })
export class AuthService {
    private readonly tokensKey = 'psicoinner.auth.tokens';
    private readonly verifierKey = 'psicoinner.auth.pkce_verifier';
    private readonly stateKey = 'psicoinner.auth.state';
    private readonly backendClientId = 'psicologia_client_back_id';

    private refreshTimer: number | undefined;
    private readonly authenticatedSignal = signal(false);
    private readonly userNameSignal = signal('Usuario');
    private readonly rolesSignal = signal<string[]>([]);

    readonly isAuthenticated = this.authenticatedSignal.asReadonly();
    readonly userName = this.userNameSignal.asReadonly();
    readonly roles = this.rolesSignal.asReadonly();

    async initialize(): Promise<void> {
        const callbackResult = await this.processCallback();
        if (!callbackResult) {
            const tokens = this.readTokens();
            if (tokens && !this.isExpired(tokens)) {
                this.authenticatedSignal.set(true);
                this.updateUserInfo(tokens);
                this.scheduleRefresh(tokens);
            } else if (tokens) {
                await this.refresh();
            }
        }
    }

    async login(): Promise<void> {
        const verifier = this.randomString(64);
        const state = this.randomString(32);
        sessionStorage.setItem(this.verifierKey, verifier);
        sessionStorage.setItem(this.stateKey, state);

        const challenge = await this.createChallenge(verifier);
        const params = new URLSearchParams({
            client_id: keycloakConfig.clientId,
            redirect_uri: keycloakConfig.redirectUri,
            response_type: 'code',
            scope: 'openid profile email',
            state,
            code_challenge: challenge,
            code_challenge_method: 'S256'
        });

        window.location.assign(`${keycloakConfig.issuer}/protocol/openid-connect/auth?${params}`);
    }

    async logout(): Promise<void> {
        const tokens = this.readTokens();
        this.clearSession();
        const params = new URLSearchParams({
            client_id: keycloakConfig.clientId,
            post_logout_redirect_uri: keycloakConfig.postLogoutRedirectUri
        });
        if (tokens?.id_token) {
            params.set('id_token_hint', tokens.id_token);
        }
        window.location.assign(`${keycloakConfig.issuer}/protocol/openid-connect/logout?${params}`);
    }

    getAccessToken(): string | null {
        const tokens = this.readTokens();
        return tokens && !this.isExpired(tokens) ? tokens.access_token : null;
    }

    async refresh(): Promise<void> {
        const tokens = this.readTokens();
        if (!tokens?.refresh_token) {
            this.clearSession();
            return;
        }

        const body = new URLSearchParams({
            grant_type: 'refresh_token',
            client_id: keycloakConfig.clientId,
            refresh_token: tokens.refresh_token
        });
        const response = await fetch(`${keycloakConfig.issuer}/protocol/openid-connect/token`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
            body
        });
        if (!response.ok) {
            this.clearSession();
            throw new Error('No fue posible renovar la sesión de Keycloak.');
        }
        this.storeTokens(await response.json() as TokenResponse);
    }

    private async processCallback(): Promise<boolean> {
        const query = new URLSearchParams(window.location.search);
        const code = query.get('code');
        const returnedState = query.get('state');
        if (!code && !query.get('error')) {
            return false;
        }
        if (query.get('error')) {
            throw new Error(query.get('error_description') ?? 'Keycloak rechazó el inicio de sesión.');
        }

        const state = sessionStorage.getItem(this.stateKey);
        const verifier = sessionStorage.getItem(this.verifierKey);
        if (!state || state !== returnedState || !verifier) {
            throw new Error('La respuesta de autenticación de Keycloak no es válida.');
        }

        const body = new URLSearchParams({
            grant_type: 'authorization_code',
            client_id: keycloakConfig.clientId,
            code: code as string,
            redirect_uri: keycloakConfig.redirectUri,
            code_verifier: verifier
        });
        const response = await fetch(`${keycloakConfig.issuer}/protocol/openid-connect/token`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
            body
        });
        if (!response.ok) {
            throw new Error('Keycloak no pudo completar el inicio de sesión.');
        }

        this.storeTokens(await response.json() as TokenResponse);
        sessionStorage.removeItem(this.stateKey);
        sessionStorage.removeItem(this.verifierKey);
        window.history.replaceState({}, document.title, window.location.pathname);
        return true;
    }

    private storeTokens(tokens: TokenResponse): void {
        const existingTokens = this.readTokens();
        const stored: StoredTokens = {
            ...tokens,
            id_token: tokens.id_token ?? existingTokens?.id_token,
            obtained_at: Date.now()
        };
        sessionStorage.setItem(this.tokensKey, JSON.stringify(stored));
        this.authenticatedSignal.set(true);
        this.updateUserInfo(stored);
        this.scheduleRefresh(stored);
    }

    private updateUserInfo(tokens: StoredTokens): void {
        const idClaims = this.decodeClaims(tokens.id_token);
        const accessClaims = this.decodeClaims(tokens.access_token);
        const claims = idClaims ?? accessClaims;

        const fullName = [claims?.given_name, claims?.family_name].filter(Boolean).join(' ').trim();
        this.userNameSignal.set(
            claims?.name?.trim() ||
            fullName ||
            claims?.preferred_username?.trim() ||
            claims?.email?.trim() ||
            'Usuario'
        );

        // Extrae roles del cliente backend (y también revisa el cliente front o realm por si acaso)
        const backendRoles = accessClaims?.resource_access?.[this.backendClientId]?.roles ?? [];
        const frontRoles = accessClaims?.resource_access?.[keycloakConfig.clientId]?.roles ?? [];
        const realmRoles = accessClaims?.realm_access?.roles ?? [];

        const allRoles = Array.from(new Set([...backendRoles, ...frontRoles, ...realmRoles]));
        this.rolesSignal.set(allRoles);
    }

    private decodeClaims(token: string | undefined): UserClaims | null {
        const payload = token?.split('.')[1];
        if (!payload) return null;

        try {
            const base64 = payload.replace(/-/g, '+').replace(/_/g, '/');
            const paddedBase64 = base64.padEnd(Math.ceil(base64.length / 4) * 4, '=');
            const bytes = Uint8Array.from(atob(paddedBase64), (character) => character.charCodeAt(0));
            const claims: unknown = JSON.parse(new TextDecoder().decode(bytes));
            if (typeof claims !== 'object' || claims === null) return null;
            return claims as UserClaims;
        } catch {
            return null;
        }
    }

    private readTokens(): StoredTokens | null {
        const raw = sessionStorage.getItem(this.tokensKey);
        if (!raw) return null;
        try {
            return JSON.parse(raw) as StoredTokens;
        } catch {
            this.clearSession();
            return null;
        }
    }

    private isExpired(tokens: StoredTokens): boolean {
        return Date.now() >= tokens.obtained_at + (tokens.expires_in - 30) * 1000;
    }

    private scheduleRefresh(tokens: StoredTokens): void {
        if (this.refreshTimer !== undefined) {
            window.clearTimeout(this.refreshTimer);
        }
        const delay = Math.max(5000, tokens.expires_in * 1000 - 30000);
        this.refreshTimer = window.setTimeout(() => void this.refresh(), delay);
    }

    private clearSession(): void {
        sessionStorage.removeItem(this.tokensKey);
        this.authenticatedSignal.set(false);
        this.userNameSignal.set('Usuario');
        this.rolesSignal.set([]);
        if (this.refreshTimer !== undefined) {
            window.clearTimeout(this.refreshTimer);
            this.refreshTimer = undefined;
        }
    }

    private randomString(length: number): string {
        const bytes = new Uint8Array(length);
        crypto.getRandomValues(bytes);
        return btoa(String.fromCharCode(...bytes)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
    }

    private async createChallenge(verifier: string): Promise<string> {
        const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(verifier));
        return btoa(String.fromCharCode(...new Uint8Array(digest))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
    }
}
