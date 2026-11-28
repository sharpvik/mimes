# Migrations

Plain SQL, applied in filename order by [dbmate](https://github.com/amacneil/dbmate).
Each file has a `-- migrate:up` section and a `-- migrate:down` section, and
runs in a transaction. Applied versions are recorded in `schema_migrations`.

```sh
npm run db:new -- add_project_archived   # creates migrations/<timestamp>_add_project_archived.sql
npm run db:migrate                       # applies pending migrations to the local database
```

On every push to `main` that touches this folder, CI builds this folder's image
and runs it on Gagarin as the `mimes/migrate` job before deploying `web`. If a
migration fails, the deploy doesn't happen.

Never edit a migration that has reached `main`: it has already run in
production. Write a new one.
