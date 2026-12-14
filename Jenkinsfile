pipeline {
  agent any

  triggers {
    githubPush()
  }

  environment {
    IMAGE_NAME = "freshmart"
    IMAGE_TAG = "${env.BUILD_NUMBER}"
  }

  stages {
    stage("Checkout") {
      steps {
        checkout scm
      }
    }

    stage("Install dependencies") {
      steps {
        script {
          if (isUnix()) {
            sh "npm ci"
          } else {
            bat "npm.cmd ci"
          }
        }
      }
    }

    stage("Build") {
      steps {
        script {
          if (isUnix()) {
            sh "npm run build"
          } else {
            bat "npm.cmd run build"
          }
        }
      }
    }

    stage("Unit and integration tests") {
      steps {
        script {
          if (isUnix()) {
            sh "npm test"
          } else {
            bat "npm.cmd test"
          }
        }
      }
    }

    stage("SAST") {
      steps {
        script {
          if (isUnix()) {
            sh "npm audit --audit-level=high"
            sh """
              if command -v semgrep >/dev/null 2>&1; then
                semgrep scan --config auto --error --exclude test .
              else
                echo "Semgrep is not installed on this agent; npm audit completed."
              fi
            """
          } else {
            bat "npm.cmd audit --audit-level=high"
            bat """
              where semgrep >nul 2>nul
              if %ERRORLEVEL% EQU 0 (
                semgrep scan --config auto --error --exclude test .
              ) else (
                echo Semgrep is not installed on this agent; npm audit completed.
              )
            """
          }
        }
      }
    }

    stage("Build container") {
      steps {
        script {
          if (isUnix()) {
            sh "docker build -t ${IMAGE_NAME}:${IMAGE_TAG} ."
          } else {
            bat "docker.exe build -t ${IMAGE_NAME}:${IMAGE_TAG} ."
          }
        }
      }
    }

    stage("Deploy with Docker Compose") {
      when {
        branch "main"
      }
      steps {
        script {
          if (isUnix()) {
            sh "docker compose up -d --build"
          } else {
            bat "docker.exe compose up -d --build"
          }
        }
      }
    }
  }

  post {
    always {
      junit allowEmptyResults: true, testResults: "test-results/*.xml"
    }
  }
}
