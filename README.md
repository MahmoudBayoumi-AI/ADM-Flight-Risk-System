# ADM Flight Risk System

A TypeScript workspace for a flight risk tool, scaffolded as a pnpm monorepo on Replit.

## What is here

- `artifacts/adm-tool` the React front end (Vite), currently a single placeholder route
- `artifacts/api-server` an Express 5 API server
- `lib/api-spec` the OpenAPI spec, with Orval codegen for the client and Zod schemas
- `lib/db` PostgreSQL access through Drizzle ORM
- `lib/api-zod`, `lib/api-client-react` generated schemas and client

## Status

This is a scaffold, not a working tool. The front end has only a not-found page, and the database schema is still empty. The plumbing (monorepo, API server, typed client, migration setup) is in place for the domain logic to be built on top.

## Run it

    pnpm install
    pnpm run typecheck
    pnpm run build
    pnpm --filter @workspace/api-server run dev

`DATABASE_URL` must be set for anything that touches the database.

## Stack

TypeScript, pnpm workspaces, React, Express 5, PostgreSQL, Drizzle ORM, Zod, Orval, esbuild
