# Copilot instructions

## Project architecture

- This is a single Angular 21 application. The app uses standalone components, configured from `src/main.ts` and `src/app.config.ts`; routes are in `src/app.routes.ts`.
- Authenticated feature pages are children of `AppLayout` and protected by `authGuard`. Authentication pages are loaded from `src/app/pages/auth/auth.routes.ts`. When adding a feature page, check whether its navigation entry also needs updating in `src/app/layout/component/app.menu.ts`.
- Feature screens live in `src/app/pages/`, domain interfaces and request DTOs in `src/app/models/`, and HTTP access in root-provided services under `src/app/services/`. Services return typed `Observable`s and use the shared `clinicalApiUrl` from `clinical-api.ts`; the API base URL is set in `src/environments/` and production builds replace the development environment.
- Keycloak login is implemented in `src/app/auth/` using authorization code with PKCE. The route guard protects the app shell, and the HTTP interceptor attaches the access token to API requests.
- The app uses zoneless change detection. Follow the surrounding component's approach to updating the view; pages that use callback-based subscriptions may call `ChangeDetectorRef.markForCheck()`.
- PrimeNG components and the Lara theme are configured in `src/app.config.ts`; global styles are wired in `angular.json` and `src/assets/styles.scss`.

## Repository conventions

- Keep page component TypeScript and HTML in separate files, generally alongside one another under the feature's page directory. Components are standalone and declare their Angular/PrimeNG imports in the component metadata.
- Follow the existing model split: response/domain interfaces use names such as `Paciente`, while request payloads have corresponding `*Request` interfaces in `*-request.model.ts`.
- Use `inject()` for Angular dependencies, as in the existing pages and services. The `@/*` TypeScript alias maps to `src/*`.
- Current application component selectors use the Angular CLI `app-` prefix and component class names do not require a `Component` suffix. Note that `eslint.config.js` currently configures its component-selector rule with the `p` prefix, so its selector expectation differs from the app's examples. Prettier uses four spaces, single quotes, semicolons, and no trailing commas.

## Build, test, and lint

Run commands from the repository root after installing dependencies with `npm install`.

| Purpose | Command |
| --- | --- |
| Development server | `npm start` |
| Production build | `npm run build` |
| Unit tests (Karma) | `npm test` |
| Unit tests without watch mode | `npm test -- --watch=false` |
| Run one spec file | `npm test -- --include=src/app/path/to/example.spec.ts --watch=false` |
| Lint source files | `npx eslint src` |
| Format JS, TS, and HTML files | `npm run format` |

There is no `lint` npm script; ESLint is configured in `eslint.config.js`. The Angular test target uses Karma. Replace the example path in the single-spec command with the spec file being tested.

For the Docker deployment described in `README.md`, use `docker compose up --build -d` to build and start the app, and `docker compose down` to stop it.
