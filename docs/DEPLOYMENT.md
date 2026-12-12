# Deployment

DineEase runs online as one Docker image on **Render** (free web service) with a **Neon** PostgreSQL database (free plan). The image builds the React app and serves it from Spring Boot together with the API, so the site and the API share one address.

| Part | Service | Plan |
| --- | --- | --- |
| App (React + Spring Boot) | Render web service, Docker | Free |
| Database (PostgreSQL 16) | Neon | Free |

Live URL: _add after the first deploy_

## Before you start

- The latest code is on the `main` branch of the GitHub repository.
- You have a Render account and a Neon account.

## 1. Create the database on Neon

1. In the Neon console, create a project named `dineease` with Postgres 16, in the region closest to your users (Asia Pacific, Singapore).
2. Open **Connect**, turn **Connection pooling** off, and copy the host, database name, user and password.
3. Write the JDBC address from those values:

   ```
   jdbc:postgresql://<host>/<database>?sslmode=require
   ```

The tables and sample data are created automatically when the app starts for the first time.

## 2. Create the web service on Render

1. In the Render dashboard, choose **New → Web Service** and connect the GitHub repository.
2. Use these settings:

   | Setting | Value |
   | --- | --- |
   | Language | Docker |
   | Branch | `main` |
   | Dockerfile path | `./Dockerfile` |
   | Region | Singapore |
   | Instance type | Free |
   | Health check path | `/actuator/health` |

3. Add the environment variables:

   | Key | Value |
   | --- | --- |
   | `DB_URL` | the JDBC address from step 1 |
   | `DB_USER` | Neon user |
   | `DB_PASSWORD` | Neon password |
   | `COOKIE_SECURE` | `true` |

4. Select **Create Web Service**. The first build takes about 10 minutes.

## 3. Check the deployment

1. Open `https://<service-name>.onrender.com`; the menu should load.
2. Sign in as `admin@dineease.vn` with password `Password123` and open the dashboard.
3. Open `/swagger-ui.html` to see the API documentation.
4. Put the URL at the top of this file and in the README.

Every push to `main` deploys a new version automatically.

## Free plan limits

- The service sleeps after 15 minutes without visitors; the next visit takes about a minute to wake it. Open the site a minute before a demo.
- Uploaded pictures are lost when the service restarts or redeploys. Data in the database is kept.
- Neon free: 1 GB storage and 100 compute hours per month; the database sleeps after 5 minutes idle and wakes on the next query.
- The sample accounts share one public password. Change the manager password after the demo if the link is shared widely.

## Troubleshooting

| Symptom | Fix |
| --- | --- |
| Deploy fails with a database connection error | `DB_URL` must start with `jdbc:postgresql://` and end with `?sslmode=require`; check user and password. |
| Deploy fails with "Validate failed: Migrations have failed validation" | The database already holds an older copy of the schema. Create a fresh Neon branch or database and point `DB_URL` at it. |
| First page shows Render's loading screen | The service is waking up; wait about a minute. |
| `429 Too Many Requests` | More than 10 sign-ins a minute from one network; wait a minute. |
