# Contributing

Thanks for your interest in improving this project.

## Development setup

1. Fork the repository and clone your fork.
2. Install dependencies:

```bash
yarn install
```

3. Generate the docs and start the development server:

```bash
yarn docs:generate
yarn dev
```

## Before opening a pull request

Make sure these checks pass:

```bash
yarn docs:check
yarn typecheck
yarn lint
yarn test
yarn build
```

CI runs the same commands on every push and pull request. If `yarn docs:check`
fails, run `yarn docs:generate` and commit the updated files in `app/generated/`.

## Pull request guidelines

- Keep changes focused and small
- Add or update tests when behavior changes
- Update the documentation when a change affects it
- Use clear commit messages

By contributing, you agree to follow the [code of conduct](CODE_OF_CONDUCT.md).