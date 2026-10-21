export const keycloakConfig = {
    issuer: 'http://localhost:8081/realms/psicologia-realm',
    clientId: 'psicologia_client_front_id',
    redirectUri: `${window.location.origin}/auth/callback`,
    postLogoutRedirectUri: `${window.location.origin}/auth/login`
} as const;