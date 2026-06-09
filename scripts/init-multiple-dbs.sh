#!/bin/bash
# scripts/init-multiple-dbs.sh
set -e
set -u

echo "Creating multiple databases..."

psql -v ON_ERROR_STOP=1 --username "$POSTGRES_USER" --dbname "$POSTGRES_DB" <<-EOSQL
    -- Create databases for each service
    CREATE DATABASE user_db;
    CREATE DATABASE video_db;
    CREATE DATABASE channel_db;
    CREATE DATABASE reaction_db;
    CREATE DATABASE recommendation_db;

    -- Grant privileges
    GRANT ALL PRIVILEGES ON DATABASE user_db TO $POSTGRES_USER;
    GRANT ALL PRIVILEGES ON DATABASE video_db TO $POSTGRES_USER;
    GRANT ALL PRIVILEGES ON DATABASE channel_db TO $POSTGRES_USER;
    GRANT ALL PRIVILEGES ON DATABASE reaction_db TO $POSTGRES_USER;
    GRANT ALL PRIVILEGES ON DATABASE recommendation_db TO $POSTGRES_USER;

    -- Enable UUID extension for each database
    \c user_db
    CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

    \c video_db
    CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

    \c channel_db
    CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

    \c reaction_db
    CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

    \c recommendation_db
    CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
EOSQL

echo "All databases created successfully!"