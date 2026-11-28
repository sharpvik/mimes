# The migration job: dbmate with this folder baked in. CI builds it and runs it
# on Gagarin with `gg run mimes/migrate … --deps db`, which hands it DB_URL.
FROM ghcr.io/amacneil/dbmate:2.38.2
COPY *.sql /migrations/
ENV DBMATE_MIGRATIONS_DIR=/migrations \
    DBMATE_NO_DUMP_SCHEMA=true \
    DBMATE_WAIT=true \
    DBMATE_MIGRATION_LOCK=true
ENTRYPOINT ["dbmate", "--env", "DB_URL"]
CMD ["up"]
