# FreshMart Supermarket Management System

FreshMart is a container-ready Node.js, PostgreSQL, Docker Compose, Jenkins, GitHub Actions, Kubernetes, and Helm practice project.

## Application

- REST API: `src/app.js`
- Static web front end: `public/index.html`
- PostgreSQL schema and seed data: `db/init.sql`
- Health endpoint: `GET /api/health`
- Inventory endpoint: `GET /api/products`
- Sale endpoint: `POST /api/sales`

Example sale request:

```powershell
Invoke-RestMethod -Method Post -Uri "http://localhost:3000/api/sales" `
  -ContentType "application/json" `
  -Body '{"productId":1,"quantity":2}'
```

## Local development with Docker Compose

Create a secret and start the full application:

```powershell
$env:POSTGRES_PASSWORD = "choose-a-strong-password"
npm ci
npm test
docker compose up --build -d
```

Open `http://localhost:3000`.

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

Configure the Jenkins agent with Node.js 20 and Docker access, then create a Pipeline job using this repository.

Semgrep runs when installed on the Jenkins agent. Dependency auditing always runs with `npm audit`.

## GitHub Actions

The `.github/workflows/ci.yml` workflow performs build and test checks, npm dependency auditing, CodeQL JavaScript/TypeScript SAST, and publishes the application image to GitHub Container Registry when a GitHub Release is published.

GitHub Packages permissions and `GITHUB_TOKEN` access must be enabled for the repository.

## Minikube and Helm

Build the application image inside the Minikube Docker daemon:

```powershell
minikube start
minikube docker-env | Invoke-Expression
docker build -t freshmart:local .
helm upgrade --install freshmart ./helm/freshmart
```

Open the service:

```powershell
minikube service freshmart-api
```

The chart uses NodePort `30080` by default. For a direct URL:

```powershell
minikube ip
# Open http://<minikube-ip>:30080
```

Upgrade or remove the release:

```powershell
helm upgrade freshmart ./helm/freshmart
helm uninstall freshmart
```
