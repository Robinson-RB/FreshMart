# FreshMart Supermarket Management System

FreshMart is a container-ready Node.js, PostgreSQL, Docker Compose, Jenkins, GitHub Actions, Kubernetes, and Helm practice project.

## Application

- REST API: `src/app.js`
- Static web front end: `public/index.html`
- PostgreSQL schema and seed data: `db/init.sql`
- Health endpoint: `GET /api/health`
- Dashboard summary: `GET /api/dashboard/summary`
- Product operations: `GET`, `POST`, `PUT`, and `DELETE /api/products`
- Checkout and sales history: `POST` and `GET /api/sales`

The dashboard provides an overview, inventory management, point of sale, and sales history. It has no login and is intended for local practice only. Tailwind CSS is loaded from its browser CDN, so the browser needs internet access to style the page.

Example sale request:

```powershell
Invoke-RestMethod -Method Post -Uri "http://localhost:3000/api/sales" `
  -ContentType "application/json" `
  -Body '{"productId":1,"quantity":2}'
```

## Local development with Docker Compose

Set a local database password and start the application:

```powershell
$env:POSTGRES_PASSWORD = "choose-a-strong-password"
docker compose up --build -d
```

Open `http://localhost:3000`. The API creates any missing database tables and seed data when it starts.

Run the API tests in a separate, disposable test database (this does not clear the application database):

```powershell
docker compose run --rm test
```

For local Node.js development, install dependencies and run the test suite with:

```powershell
npm.cmd ci
npm.cmd test
```

The local test command requires `DATABASE_URL` to point to a PostgreSQL test database.

Stop the stack:

```powershell
docker compose down
```

Remove the database volume when a clean database is required:

```powershell
docker compose down -v
```

## Jenkins

The root `Jenkinsfile` provides a declarative build, tests, dependency/SAST checks, container build, and main-branch Docker Compose deployment.

Configure the Jenkins agent with Node.js 20 and Docker access, then create a Pipeline job using this repository. Jenkins polls GitHub for changes every few minutes and deploys the Docker Compose copy. After changing the trigger, run the job once manually so Jenkins registers SCM polling. The test stage uses a separate PostgreSQL test database through Docker Compose.

## GitHub Actions

The `.github/workflows/ci.yml` workflow performs build and test checks, npm dependency auditing, CodeQL JavaScript/TypeScript SAST, and publishes the application image to GitHub Container Registry when a GitHub Release is published.

GitHub Packages permissions and `GITHUB_TOKEN` access must be enabled for the repository.

## Minikube and Helm

Build and load the application image into Minikube, package the chart, and deploy it:

```powershell
minikube start --driver=docker
docker build -t freshmart:minikube .
minikube image load freshmart:minikube
helm package ./helm/freshmart --destination ./helm
helm upgrade --install freshmart ./helm/freshmart-1.0.0.tgz --set image.tag=minikube --wait
```

Open the application through a local port forward:

```powershell
kubectl port-forward service/freshmart-api 3002:3000
```

Then browse to `http://localhost:3002`. Keep the port-forward command running while using the app.

Upgrade or remove the release:

```powershell
helm upgrade freshmart ./helm/freshmart
helm uninstall freshmart
```
