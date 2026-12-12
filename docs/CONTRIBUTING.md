# Contributing

## Branches

- `main` is protected and only changes through pull requests
- New work goes on `feature/<short-name>`, fixes on `bugfix/<short-name>`

## Commit messages

Format: `type(scope): message`

| Type | Use |
|---|---|
| `feat` | New feature |
| `fix` | Bug fix |
| `refactor` | Code change without new behavior |
| `docs` | Documentation |
| `test` | Tests |
| `chore` | Build, config, dependencies |

Scopes: `auth`, `users`, `shifts`, `menu`, `stock`, `orders`, `payments`, `kitchen`, `dashboard`, `db`, `ui`, `deploy`

Example: `feat(orders): validate status transitions by role`

## Pull requests

1. Rebase on the latest `main`
2. Make sure the backend tests and the frontend build pass
3. Describe what changed and how to test it
4. One approval is needed before merging
