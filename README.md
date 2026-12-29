# So chi tieu

Household expense log for two people. Type `caphe 100k, mua dau 10k`; amounts and categories are filled in.

## Run locally

    npm install
    cp .env.example .env     # fill in APP_PASSWORD and SESSION_SECRET
    docker compose up -d
    npm run db:push
    npm run dev

Checks: `npm test`, `npm run typecheck`.
